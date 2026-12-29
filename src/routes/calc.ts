// M06.F10 calc 段：POST /api/calc/evaluate + GET /api/calc/records/:recordId。
// evaluate = 业务查找式（2026-11-24 spec 裁定 1/2/3/4 改形）：请求只带
//   parameterCode + judgmentStandardCode + testingStandardCode(+contexts+sample)，
//   formula/守卫旗标/techReq 全服务端读——请求键 formula/techReq/resultNonNegative 退役。
//   2026-11-25 人裁批双标准解耦：judgmentStandardCode（判定依据）必填 400 门；
//   testingStandardCode（检测依据）可空——空时方法按参数选行；techReq 一律按
//   判定依据查（方法标准名下通常无限值行，限值挂产品标准）。
// records = 只读复现链（plan R2 裁定：不落库），选择链与 evaluate 共用
//   calc-lookup helper（选行/techReq 单源，2026-11-24 查找式批）：
//   test_record（tenant 收口，无/他租户 → 404 NOT_FOUND）
//   → calc_methods 行（param+rec.standardCode；2026-11-25 人裁批：记录无检测
//     依据（null——采集卡 2026-11-11 删下拉后常态）按参数兜底选行；无行 → 404，
//     manual 行（formula 空）→ 直录分支（A 批））
//   → 判定依据 = 接样单 judgment_basis 首元素（samples→sample_receipts join），
//     接样单无/空 → 退 rec.standardCode → 仍无 = 无判据（verdict ""）
//   → contexts = [ext 数值键值集]（typeof number 且 finite——Ruling）
//   → techReq 按判定依据查（verified 优先，sortOrder 升序）→ autoVerdict。
import type { FastifyInstance } from "fastify";
import { and, eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { requireTenant } from "../lib/auth/require-tenant.js";
import { autoVerdict } from "../lib/verdict.js";
import { parseNonNegativeFlag } from "../lib/calc-conditions.js";
import { evaluateFormula } from "../lib/calc-engine/evaluate.js";
import { lookupTechReq, selectCalcMethod, type CalcSample } from "../lib/calc-lookup.js";
import { sampleReceipts, samples, testRecords } from "../db/schema.js";

interface EvaluateBody {
  parameterCode?: unknown;
  judgmentStandardCode?: unknown;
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

/** ext（jsonb）→ 单组 context：平袋只收 typeof number 且 finite 的键值；
 * table 袋（批R56 totalTable 复现链修复：公式卡表字段存 ext.totalTable=
 * {V44:[11]} 嵌套袋）袋内展开兜底——平袋直键优先（同则=nextjs formula-sources
 * readCell：direct 命中不再看袋内），袋内值取行首元素（数组）/有限数值，
 * 撞键不覆盖平键。 */
function extToContext(ext: unknown): Record<string, number> {
  const ctx: Record<string, number> = {};
  if (!ext || typeof ext !== "object") return ctx;
  const put = (k: string, v: unknown) => {
    if (k in ctx) return;
    if (typeof v === "number" && Number.isFinite(v)) ctx[k] = v;
    else if (Array.isArray(v) && typeof v[0] === "number" && Number.isFinite(v[0])) {
      ctx[k] = v[0];
    }
  };
  const bag = ext as Record<string, unknown>;
  for (const [k, v] of Object.entries(bag)) {
    if (v && typeof v === "object" && !Array.isArray(v)) continue; // 袋后处理
    put(k, v);
  }
  for (const v of Object.values(bag)) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      for (const [ik, iv] of Object.entries(v as Record<string, unknown>)) {
        put(ik, iv);
      }
    }
  }
  return ctx;
}

/** manual 直录分支（2026-11-25 人裁 A 批）：contexts 首个有限数值——直录卡
 * 单值约定（无公式即无键契约，不报 CONTEXT_KEY_MISSING）；无数值 → null
 * （mean null、verdict 随 techReq 缺省 ""）。多行直录表聚合面挂账另批。 */
function directValue(contexts: unknown): number | null {
  if (!Array.isArray(contexts)) return null;
  for (const row of contexts) {
    if (row && typeof row === "object") {
      for (const v of Object.values(row as Record<string, unknown>)) {
        if (typeof v === "number" && Number.isFinite(v)) return v;
      }
    }
  }
  return null;
}

export async function calcRoutes(app: FastifyInstance): Promise<void> {
  app.post("/api/calc/evaluate", async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const body = (req.body ?? {}) as EvaluateBody;
    const parameterCode =
      typeof body.parameterCode === "string" ? body.parameterCode : "";
    const judgmentStandardCode =
      typeof body.judgmentStandardCode === "string" ? body.judgmentStandardCode : "";
    const testingStandardCode =
      typeof body.testingStandardCode === "string" ? body.testingStandardCode : "";
    // 判定依据必填（2026-11-25 人裁）；检测依据可空（空 → 方法按参数选行）
    if (!parameterCode || !judgmentStandardCode || !Array.isArray(body.contexts)) {
      return reply.code(400).send({
        code: "VALIDATION_ERROR",
        message: "parameterCode、judgmentStandardCode 与 contexts 必填",
      });
    }
    // 查找式选行（spec 裁定 2 + 2026-11-25 人裁）：param+testingStd obj 升序首个，
    // testingStd 空 → 仅按参数；无行 → 404；manual 行（formula 空）→ 直录分支
    const method = await selectCalcMethod(
      parameterCode,
      testingStandardCode,
      auth.tenantId,
    );
    if (!method) {
      return reply.code(404).send({
        code: "CALC_METHOD_NOT_FOUND",
        message: "CalculationMethod not found",
      });
    }
    // manual 直录分支（2026-11-25 人裁 A 批）：formula=null 方法行跳过公式引擎，
    // contexts 首个有限数值作 mean——直录参数（初凝/终凝/比表面积等）判定链接通
    const result = method.formula
      ? evaluateFormula({
          formula: method.formula,
          contexts: body.contexts as Record<string, number>[],
        })
      : {
          strengths: [directValue(body.contexts)] as (number | null)[],
          mean: directValue(body.contexts),
          errors: [] as unknown[],
        };
    // 负值物理有效性守卫（spec 裁定 4）：旗标服务端读 method.conditions，
    // 请求不可伪造；true 且 mean<0 ⇒ errors 追加 NEGATIVE_RESULT、verdict 强制
    // ""（守卫先于 autoVerdict）；mean 照实返回不抹零。
    const guarded =
      parseNonNegativeFlag(method.conditions) && result.mean !== null && result.mean < 0;
    // techReq 服务端读（spec 裁定 3 + 2026-11-25 人裁）：按**判定依据**查 +
    // 样品属性过滤 + verified 优先、sortOrder 升序；过滤后空集 ⇒ techReq
    // undefined ⇒ verdict ""（「未选=不评定」接棒）。
    const techReq = await lookupTechReq(
      method,
      parameterCode,
      judgmentStandardCode,
      auth.tenantId,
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
    // 2026-11-25 人裁批：记录无检测依据（null——采集卡 2026-11-11 删下拉后常态）
    // 不再 404，方法按参数兜底选行（「就算没有检测依据也应该通过检测参数找到
    // 计算方法和技术要求」）；manual 行（formula 空）→ 直录分支（A 批）
    const method = await selectCalcMethod(
      rec.parameterCode,
      rec.standardCode ?? undefined,
      auth.tenantId,
    );
    if (!method) {
      return reply.code(404).send({
        code: "CALC_METHOD_NOT_FOUND",
        message: "CalculationMethod not found",
      });
    }
    // 判定依据 = 接样单 judgment_basis 首元素（samples→sample_receipts join）；
    // 接样单无/空 → 退 rec.standardCode（旧记录两职键）→ 仍无 = 无判据（verdict ""）
    const joined = await db
      .select({ judgmentBasis: sampleReceipts.judgmentBasis })
      .from(samples)
      .innerJoin(sampleReceipts, eq(samples.receiptId, sampleReceipts.id))
      .where(eq(samples.id, rec.sampleId))
      .limit(1);
    const basisArr = joined[0]?.judgmentBasis;
    const judgmentStandardCode = Array.isArray(basisArr)
      ? (basisArr.find((c) => typeof c === "string" && c !== "") ?? "")
      : "";
    const effectiveJudgment = judgmentStandardCode || rec.standardCode || "";
    const replayContexts = [extToContext(rec.ext)];
    const result = method.formula
      ? evaluateFormula({ formula: method.formula, contexts: replayContexts })
      : {
          strengths: [directValue(replayContexts)] as (number | null)[],
          mean: directValue(replayContexts),
          errors: [] as unknown[],
        };
    // 负值守卫 records 侧（2026-11-24 spec 裁定 3）：服务直读 method 行
    // conditions 解析旗标，不依赖请求——复现链与录入链同守卫。
    const guarded =
      parseNonNegativeFlag(method.conditions) && result.mean !== null && result.mean < 0;
    // 复现链无样品上下文：techReq 无样品过滤（裁定 3 wire 逐字节不变）；
    // 2026-11-25 人裁批：按判定依据（接样单 judgment_basis 首 → rec.standardCode 兜底）查
    const techReq = await lookupTechReq(
      method,
      rec.parameterCode,
      effectiveJudgment,
      auth.tenantId,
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
}
