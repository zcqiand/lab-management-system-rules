import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fnTest } from "../fn.js";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/db/client.js";
import {
  inspectionCalculationMethods,
  inspectionObjects,
  inspectionTechnicalRequirements,
  testRecords,
} from "@/db/schema.js";
import { buildApp } from "@/app.js";
import type { FastifyInstance } from "fastify";

// R2 Task 11（REQ-2026-043 calc 段）：evaluate + records 复现链。
// 锚：M06.F10.I01/I02 已随 shared 8c95025 落树 + rules mirror --apply 镜像（2026-11-23 回填批补挂）。
// 数据面：lab_test 真库；FK 用种子现行行 IP-0005/IP-0009/IP-0010 + GB 13788-2024
// + SAMPLE-FM-0017；OBJ-PG-T-CALC < OBJ-SP01-P1（obj 升序首个判别）。
// calc 方法行只建 IP-0005/IP-0009 组（零现存行，不碰种子）；IP-0010 只有
// 他 obj 他 std 的种子行（r2-calc-rec-2 走「无 method 行」路径）。

const app: FastifyInstance = await buildApp();
const token = await app.labJwt.issue("test-user", "tenant-A");
const authz = { authorization: `Bearer ${token}` };
const tokenB = await app.labJwt.issue("test-user", "tenant-B");
const authzB = { authorization: `Bearer ${tokenB}` };

const OBJ_A = "OBJ-PG-T-CALC"; // 升序在前 → records 链取它
// OBJ_B 专属行（自建+清理）：禁复用种子行 OBJ-SP01-P1——与
// calculation-methods.test.ts R6-1 同三键 (obj,IP-0005,GB 13788-2024)，
// vitest 并行进程互撞 PK / 互删行（2026-11-22 全量 5 红假红实证）。
const OBJ_B = "OBJ-PG-T-CALC-Z";
const PARAM = "IP-0005";
const STD = "GB 13788-2024";
const SAMPLE = "SAMPLE-FM-0017";
const REC_1 = "r2-calc-rec-1";
const REC_2 = "r2-calc-rec-2";
const REC_3 = "r2-calc-rec-3";
const REC_4 = "r2-calc-rec-4";
const REC_5 = "r2-calc-rec-5";
const REC_IDS = [REC_1, REC_2, REC_3, REC_4, REC_5];
// 守卫夹具参数（2026-11-24 负值守卫批）：IP-0002/IP-0003 在 lab_test 种子有真行
// （FK 必真），与 OBJ_A/OBJ_B + GB 13788-2024 组合不撞现行 PK。
const NEG_PARAM = "IP-0002"; // method 行带 resultNonNegative 旗标
const DIRTY_PARAM = "IP-0003"; // method 行 conditions 脏值（非 JSON）
const BASE = "/api/calc";

async function cleanupAll() {
  await db.delete(testRecords).where(inArray(testRecords.id, REC_IDS));
  // OBJ_B 专属行先删方法行再删 obj 本体（FK cascade 兜底，显式删防御半删态）
  await db.delete(inspectionObjects).where(eq(inspectionObjects.code, OBJ_B));
  await db
    .delete(inspectionCalculationMethods)
    .where(
      and(
        inArray(inspectionCalculationMethods.inspectionObjectCode, [OBJ_A, OBJ_B]),
        inArray(inspectionCalculationMethods.inspectionParameterCode, [
          PARAM,
          "IP-0009",
          NEG_PARAM,
          DIRTY_PARAM,
        ]),
      ),
    );
  await db
    .delete(inspectionTechnicalRequirements)
    .where(
      and(
        eq(inspectionTechnicalRequirements.inspectionObjectCode, OBJ_A),
        inArray(inspectionTechnicalRequirements.inspectionParameterCode, [
          PARAM,
          NEG_PARAM,
        ]),
        eq(inspectionTechnicalRequirements.judgmentStandardCode, STD),
      ),
    );
}

beforeAll(async () => {
  await cleanupAll();
  // OBJ_B 专属 obj 行（FK calc_rule_object_fk 必须真行；cleanupAll cascade 兜）
  await db.insert(inspectionObjects).values({
    code: OBJ_B,
    sourceProjectNo: "R2-CALC-TEST",
    sourceProjectName: "R2 calc 段测试自建",
    name: "calc 测试 OBJ_B（升序在后）",
  });
  await db.insert(inspectionCalculationMethods).values([
    {
      inspectionObjectCode: OBJ_A,
      inspectionParameterCode: PARAM,
      testingStandardCode: STD,
      algorithmType: "formula",
      formula: "avg(R1, R2, R3)",
    },
    {
      inspectionObjectCode: OBJ_B,
      inspectionParameterCode: PARAM,
      testingStandardCode: STD,
      algorithmType: "manual",
      formula: "ROUND_HALF_EVEN(R1, 1)",
    },
    {
      inspectionObjectCode: OBJ_A,
      inspectionParameterCode: "IP-0009",
      testingStandardCode: STD,
      algorithmType: "manual",
      formula: null,
    },
    {
      // 负值守卫夹具（2026-11-24）：conditions 携带 resultNonNegative 旗标
      inspectionObjectCode: OBJ_A,
      inspectionParameterCode: NEG_PARAM,
      testingStandardCode: STD,
      algorithmType: "formula",
      formula: "avg(R1, R2, R3)",
      conditions: '{"resultNonNegative":true}',
    },
    {
      // 脏值夹具：conditions 非 JSON——宽读为旗标 off，evaluate 不得 500
      inspectionObjectCode: OBJ_B,
      inspectionParameterCode: DIRTY_PARAM,
      testingStandardCode: STD,
      algorithmType: "formula",
      formula: "avg(R1, R2, R3)",
      conditions: "not-json",
    },
  ]);
  await db.insert(inspectionTechnicalRequirements).values([
    {
      inspectionObjectCode: OBJ_A,
      inspectionParameterCode: PARAM,
      judgmentStandardCode: STD,
      comparison: "≥",
      minValue: "30",
      unit: "MPa",
      valueType: "numeric",
      judgmentMode: "automatic",
      verificationStatus: "verified",
    },
    {
      // NEG_PARAM 参照行：无守卫时负均值会判「不合格」，有守卫强制 verdict ""
      inspectionObjectCode: OBJ_A,
      inspectionParameterCode: NEG_PARAM,
      judgmentStandardCode: STD,
      comparison: "≥",
      minValue: "0.1",
      unit: "%",
      valueType: "numeric",
      judgmentMode: "automatic",
      verificationStatus: "verified",
    },
  ]);
  await db.insert(testRecords).values([
    {
      id: REC_1,
      sampleId: SAMPLE,
      parameterCode: PARAM,
      standardCode: STD,
      ext: { R1: 33, R2: 34, R3: 35, note: "x" },
      requirement: "≥30",
      result: "34",
      tenantId: "tenant-A",
    },
    {
      id: REC_2,
      sampleId: SAMPLE,
      parameterCode: "IP-0010",
      standardCode: STD,
      ext: {},
      requirement: "-",
      result: "-",
      tenantId: "tenant-A",
    },
    {
      id: REC_3,
      sampleId: SAMPLE,
      parameterCode: "IP-0009",
      standardCode: STD,
      ext: { R1: 10 },
      requirement: "-",
      result: "-",
      tenantId: "tenant-A",
    },
    {
      // NEG_PARAM：ext 负值组 → mean -5（守卫应触发）
      id: REC_4,
      sampleId: SAMPLE,
      parameterCode: NEG_PARAM,
      standardCode: STD,
      ext: { R1: -5, R2: -5, R3: -5 },
      requirement: "-",
      result: "-",
      tenantId: "tenant-A",
    },
    {
      // DIRTY_PARAM：ext 负值组 → mean -5（脏值夹具应不触发不 500）
      id: REC_5,
      sampleId: SAMPLE,
      parameterCode: DIRTY_PARAM,
      standardCode: STD,
      ext: { R1: -5, R2: -5, R3: -5 },
      requirement: "-",
      result: "-",
      tenantId: "tenant-A",
    },
  ]);
});

afterAll(async () => {
  await cleanupAll();
  await app.close();
});

describe("POST /api/calc/evaluate", () => {
  fnTest(
    ["M06.F10.I01"],
    "纯公式三组 contexts → strengths/mean 逐位（mean 只取有效组全精度）",
    async () => {
      const res = await app.inject({
        method: "POST",
        url: `${BASE}/evaluate`,
        headers: authz,
        payload: {
          formula: "avg(R1, R2, R3)",
          contexts: [
            { R1: 33, R2: 34, R3: 35 },
            { R1: 30, R2: 31, R3: 32 },
            { R1: 35, R2: 36, R3: 37 },
          ],
        },
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.strengths).toEqual([34, 31, 36]);
      expect(body.mean).toBeCloseTo(101 / 3, 6);
      expect(body.errors).toEqual([]);
      expect(body.verdict).toBe(""); // 无 techReq → 不产 verdict
    },
  );

  it("公式语法错 → 200 且 errors 含 FORMULA_PARSE_ERROR（错误进 errors 非 5xx）", async () => {
    const res = await app.inject({
      method: "POST",
      url: `${BASE}/evaluate`,
      headers: authz,
      payload: { formula: "1+", contexts: [{ R1: 1 }, { R1: 2 }] },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.strengths).toEqual([null, null]);
    expect(body.errors).toHaveLength(1);
    expect(body.errors[0].code).toBe("FORMULA_PARSE_ERROR");
    expect(body.mean).toBeNull();
  });

  it("带 techReq → verdict 服务侧判定（≥+minValue 双向）", async () => {
    const ok = await app.inject({
      method: "POST",
      url: `${BASE}/evaluate`,
      headers: authz,
      payload: {
        formula: "avg(R1, R2, R3)",
        contexts: [{ R1: 33, R2: 34, R3: 35 }],
        techReq: { comparison: "≥", minValue: 30 },
      },
    });
    expect(ok.json().verdict).toBe("合格");
    const bad = await app.inject({
      method: "POST",
      url: `${BASE}/evaluate`,
      headers: authz,
      payload: {
        formula: "avg(R1, R2, R3)",
        contexts: [{ R1: 33, R2: 34, R3: 35 }],
        techReq: { comparison: "≥", minValue: 40 },
      },
    });
    expect(bad.json().verdict).toBe("不合格");
  });

  // ── 负值物理有效性守卫（2026-11-24 spec 裁定 3/4/5）─────────────────

  fnTest(
    ["M06.F10.I01"],
    "旗标 true + mean<0 → errors 追加 NEGATIVE_RESULT + verdict 强制空（守卫先于 autoVerdict）",
    async () => {
      const res = await app.inject({
        method: "POST",
        url: `${BASE}/evaluate`,
        headers: authz,
        payload: {
          formula: "avg(R1, R2, R3)",
          contexts: [{ R1: -5, R2: -5, R3: -5 }],
          techReq: { comparison: "≤", maxValue: 2 }, // 无守卫时 −5 ≤ 2 会判「合格」
          resultNonNegative: true,
        },
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.mean).toBe(-5); // 照实返回，不抹零
      expect(body.errors).toHaveLength(1);
      expect(body.errors[0].code).toBe("NEGATIVE_RESULT");
      expect(body.verdict).toBe("");
    },
  );

  it("旗标 true + mean≥0 → 不触发（verdict 照常判定）", async () => {
    const res = await app.inject({
      method: "POST",
      url: `${BASE}/evaluate`,
      headers: authz,
      payload: {
        formula: "avg(R1, R2, R3)",
        contexts: [{ R1: 33, R2: 34, R3: 35 }],
        techReq: { comparison: "≥", minValue: 30 },
        resultNonNegative: true,
      },
    });
    const body = res.json();
    expect(body.errors).toEqual([]);
    expect(body.verdict).toBe("合格");
  });

  it("mean=0 与全无效组（CONTEXT_KEY_MISSING）均不触发守卫", async () => {
    const zero = await app.inject({
      method: "POST",
      url: `${BASE}/evaluate`,
      headers: authz,
      payload: {
        formula: "avg(R1, R2, R3)",
        contexts: [{ R1: 0, R2: 0, R3: 0 }],
        resultNonNegative: true,
      },
    });
    expect(zero.json().errors).toEqual([]); // 0 不触发（< 0 严格）

    const missing = await app.inject({
      method: "POST",
      url: `${BASE}/evaluate`,
      headers: authz,
      payload: {
        formula: "avg(R1, R2)",
        contexts: [{ R1: 1 }],
        resultNonNegative: true,
      },
    });
    const mbody = missing.json();
    expect(mbody.mean).toBeNull();
    // 原引擎错误保留，守卫不追加（mean null 非负值）
    expect(mbody.errors).toHaveLength(1);
    expect(mbody.errors[0].code).toBe("CONTEXT_KEY_MISSING");
  });

  it("旗标缺省 + mean<0 → 零行为变化（缺省不守卫，禁兜底只认 === true）", async () => {
    const res = await app.inject({
      method: "POST",
      url: `${BASE}/evaluate`,
      headers: authz,
      payload: {
        formula: "avg(R1, R2, R3)",
        contexts: [{ R1: -5, R2: -5, R3: -5 }],
        techReq: { comparison: "≤", maxValue: 2 },
      },
    });
    const body = res.json();
    expect(body.errors).toEqual([]); // 不新增 NEGATIVE_RESULT
    expect(body.verdict).toBe("合格"); // 旧行为原样（live 事故形状，旗标面圈定后不可达）
  });
});

describe("GET /api/calc/records/:recordId", () => {
  it("无 token → 401（ADR-0019 禁兜底）", async () => {
    const res = await app.inject({
      method: "GET",
      url: `${BASE}/records/${REC_1}`,
    });
    expect(res.statusCode).toBe(401);
    expect(res.json().code).toBe("UNAUTHORIZED");
  });

  it("他租户 id → 404（tenant 收口，非 403）", async () => {
    const res = await app.inject({
      method: "GET",
      url: `${BASE}/records/${REC_1}`,
      headers: authzB,
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().code).toBe("NOT_FOUND"); // 业务 404 非 Fastify 路由缺失 404
  });

  fnTest(
    ["M06.F10.I02"],
    "全链 → 200：method 行 obj 升序首个 + ext 数值键单组复算 + techReq verdict",
    async () => {
      const res = await app.inject({
        method: "GET",
        url: `${BASE}/records/${REC_1}`,
        headers: authz,
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      // OBJ_A 行 formula=avg(R1,R2,R3)：ext 数值键 {33,34,35}（note 字符串被剔除）→ mean 34
      expect(body.strengths).toEqual([34]);
      expect(body.mean).toBe(34);
      expect(body.errors).toEqual([]);
      // techReq（OBJ_A+IP-0005+STD verified ≥30）→ 服务侧判定
      expect(body.verdict).toBe("合格");
    },
  );

  it("无 method 行 → 404 CALC_METHOD_NOT_FOUND", async () => {
    const res = await app.inject({
      method: "GET",
      url: `${BASE}/records/${REC_2}`,
      headers: authz,
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().code).toBe("CALC_METHOD_NOT_FOUND");
  });

  it("method 行 formula 空 → 404 CALC_METHOD_NOT_FOUND", async () => {
    const res = await app.inject({
      method: "GET",
      url: `${BASE}/records/${REC_3}`,
      headers: authz,
    });
    expect(res.statusCode).toBe(404);
    expect(res.json().code).toBe("CALC_METHOD_NOT_FOUND");
  });

  // ── records 路径守卫（服务侧自读 method.conditions，不依赖请求）─────

  fnTest(
    ["M06.F10.I02"],
    "method conditions 旗标 + 负值复现 → NEGATIVE_RESULT + verdict 强制空（无守卫时 ≥0.1 会判不合格）",
    async () => {
      const res = await app.inject({
        method: "GET",
        url: `${BASE}/records/${REC_4}`,
        headers: authz,
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.mean).toBe(-5);
      expect(body.errors).toHaveLength(1);
      expect(body.errors[0].code).toBe("NEGATIVE_RESULT");
      expect(body.verdict).toBe("");
    },
  );

  it("method conditions 脏值（非 JSON）→ 不触发、不 500、行为同无旗标", async () => {
    const res = await app.inject({
      method: "GET",
      url: `${BASE}/records/${REC_5}`,
      headers: authz,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.mean).toBe(-5);
    expect(body.errors).toEqual([]);
  });
});
