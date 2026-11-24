// M06.F10 calc 段：POST /api/calc/evaluate + GET /api/calc/records/:recordId。
// evaluate = 业务查找式（2026-11-24 spec 裁定 1/2/3/4 改形）：请求只带
//   parameterCode + testingStandardCode + contexts(+sample)，formula/守卫旗标/
//   techReq 全服务端读——请求键 formula/techReq/resultNonNegative 退役。
// records = 只读复现链（plan R2 裁定：不落库），选择链与 evaluate 共用
//   calc-lookup helper（选行/techReq 单源，2026-11-24 查找式批）：
//   test_record（tenant 收口，无/他租户 → 404 NOT_FOUND）
//   → calc_methods 行（param+std，obj 升序首个）→ 无行 / formula 空 → 404
//   → contexts = [ext 数值键值集]（typeof number 且 finite——Ruling）
//   → techReq 同 obj/param/judgmentStandard（verified 优先，sortOrder 升序）
//   → autoVerdict。records 无样品上下文，techReq 查无样品过滤，wire 逐字节不变。
import type { FastifyInstance } from "fastify";
import { and, eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { requireTenant } from "../lib/auth/require-tenant.js";
import { autoVerdict } from "../lib/verdict.js";
import { parseNonNegativeFlag } from "../lib/calc-conditions.js";
import { evaluateFormula } from "../lib/calc-engine/evaluate.js";
import { lookupTechReq, selectCalcMethod, type CalcSample } from "../lib/calc-lookup.js";
import { testRecords } from "../db/schema.js";

interface EvaluateBody {
  parameterCode?: unknown;
  testingStandardCode?: unknown;
  contexts?: unknown;
  sample?: unknown;
}

interface CalcResultWire {
  strengths: (number | null)[];
  mean: number | null;
  errors: unknown[];
}

/** 负值守卫错误（2026-11-24 spec 裁定 3）：路由层 wire 组装，不进引擎
 * CalcErrorCode（内核五文件 byte 等价纪律——引擎错误码面不动）。契约面
 * CalcError.code 枚举加宽随 shared 7046031。 */
const NEGATIVE_RESULT_ERROR = {
  code: "NEGATIVE_RESULT",
  message: "计算结果为负，物理量不可为负，请核对录入",
} as const;

/** ext（jsonb）→ 单组 context：只收 typeof number 且 finite 的键值。 */
function extToContext(ext: unknown): Record<string, number> {
  const ctx: Record<string, number> = {};
  if (ext && typeof ext === "object") {
    for (const [k, v] of Object.entries(ext as Record<string, unknown>)) {
      if (typeof v === "number" && Number.isFinite(v)) ctx[k] = v;
    }
  }
  return ctx;
}

export async function calcRoutes(app: FastifyInstance): Promise<void> {
  app.post("/api/calc/evaluate", async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const body = (req.body ?? {}) as EvaluateBody;
    const parameterCode =
      typeof body.parameterCode === "string" ? body.parameterCode : "";
    const testingStandardCode =
      typeof body.testingStandardCode === "string" ? body.testingStandardCode : "";
    if (!parameterCode || !testingStandardCode || !Array.isArray(body.contexts)) {
      return reply.code(400).send({
        code: "VALIDATION_ERROR",
        message: "parameterCode、testingStandardCode 与 contexts 必填",
      });
    }
    // 查找式选行（spec 裁定 2）：param+std obj 升序首个；无行 / formula 空 → 404
    const method = await selectCalcMethod(parameterCode, testingStandardCode);
    if (!method?.formula) {
      return reply.code(404).send({
        code: "CALC_METHOD_NOT_FOUND",
        message: "CalculationMethod not found",
      });
    }
    const result = evaluateFormula({
      formula: method.formula,
      contexts: body.contexts as Record<string, number>[],
    });
    // 负值物理有效性守卫（spec 裁定 4）：旗标服务端读 method.conditions，
    // 请求不可伪造；true 且 mean<0 ⇒ errors 追加 NEGATIVE_RESULT、verdict 强制
    // ""（守卫先于 autoVerdict）；mean 照实返回不抹零。
    const guarded =
      parseNonNegativeFlag(method.conditions) && result.mean !== null && result.mean < 0;
    // techReq 服务端读（spec 裁定 3）：样品属性过滤 + verified 优先、sortOrder 升序；
    // 过滤后空集 ⇒ techReq undefined ⇒ verdict ""（「未选=不评定」接棒）。
    const techReq = await lookupTechReq(
      method,
      parameterCode,
      testingStandardCode,
      body.sample as CalcSample | undefined,
    );
    const verdict =
      guarded || !techReq ? "" : autoVerdict(result.mean ?? undefined, techReq);
    const wire: CalcResultWire & { verdict: string } = {
      ...result,
      errors: guarded ? [...result.errors, NEGATIVE_RESULT_ERROR] : result.errors,
      verdict,
    };
    return reply.send(wire);
  });

  app.get("/api/calc/records/:recordId", async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const { recordId } = req.params as { recordId: string };
    const recs = await db
      .select()
      .from(testRecords)
      .where(and(eq(testRecords.id, recordId), eq(testRecords.tenantId, auth.tenantId)))
      .limit(1);
    const rec = recs[0];
    if (!rec) {
      return reply.code(404).send({ code: "NOT_FOUND", message: "TestRecord not found" });
    }
    if (!rec.standardCode) {
      return reply.code(404).send({
        code: "CALC_METHOD_NOT_FOUND",
        message: "记录无判定标准，无计算方法可复现",
      });
    }
    const method = await selectCalcMethod(rec.parameterCode, rec.standardCode);
    if (!method?.formula) {
      return reply.code(404).send({
        code: "CALC_METHOD_NOT_FOUND",
        message: "CalculationMethod not found",
      });
    }
    const result = evaluateFormula({
      formula: method.formula,
      contexts: [extToContext(rec.ext)],
    });
    // 负值守卫 records 侧（2026-11-24 spec 裁定 3）：服务直读 method 行
    // conditions 解析旗标，不依赖请求——复现链与录入链同守卫。
    const guarded =
      parseNonNegativeFlag(method.conditions) && result.mean !== null && result.mean < 0;
    // 复现链无样品上下文：techReq 无样品过滤（裁定 3 wire 逐字节不变）
    const techReq = await lookupTechReq(method, rec.parameterCode, rec.standardCode);
    const verdict =
      guarded || !techReq ? "" : autoVerdict(result.mean ?? undefined, techReq);
    const wire: CalcResultWire & { verdict: string } = {
      ...result,
      errors: guarded ? [...result.errors, NEGATIVE_RESULT_ERROR] : result.errors,
      verdict,
    };
    return reply.send(wire);
  });
}
