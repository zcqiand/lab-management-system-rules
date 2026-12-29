import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { inArray } from "drizzle-orm";
import { db } from "@/db/client.js";
import {
  inspectionCalculationMethods,
  inspectionObjects,
  inspectionTechnicalRequirements,
} from "@/db/schema.js";
import { lookupTechReq, selectCalcMethod } from "@/lib/calc-lookup.js";

// calc-lookup helper 单测（2026-11-24 evaluate 查找式批，spec 裁定 2/3）。
// 工程面单测（不挂业务 fn-ID；fn 锚挂 routes/calc.test.ts 路由面）。
// 夹具全自建（OBJ-L 前缀专属键，禁复用种子行——vitest 并行互撞纪律）。

const OBJ_1 = "OBJ-PG-T-LOOKUP-A"; // 升序在前
const OBJ_2 = "OBJ-PG-T-LOOKUP-B"; // 升序在后
const PARAM = "IP-0387"; // 种子真行（junction SP07-P17 在，FK 必真）且种子/他测试零方法行——独占 (param,std) 维度防 vitest 并行互撞（原夹具 IP-0012 批R49 重复条目退役换码；IP-0009 与 routes/calc.test.ts 夹具同维度已被终审 Important-1 实锤 6/8 假红）
const PARAM_B = "IP-0002"; // 空集面第二参数（种子真行）
const STD = "GB 13788-2024";
const STD_CROSS = "JC/T 600-2010"; // 真标准码（FK）；IP-0387 种子零判定行——补查面独占
const BRAND_X = "BRAND-X";
const BRAND_Y = "BRAND-Y";

async function cleanupAll() {
  await db
    .delete(inspectionCalculationMethods)
    .where(inArray(inspectionCalculationMethods.inspectionObjectCode, [OBJ_1, OBJ_2]));
  await db
    .delete(inspectionTechnicalRequirements)
    .where(inArray(inspectionTechnicalRequirements.inspectionObjectCode, [OBJ_1, OBJ_2]));
  await db
    .delete(inspectionObjects)
    .where(inArray(inspectionObjects.code, [OBJ_1, OBJ_2]));
}

beforeAll(async () => {
  await cleanupAll();
  await db
    .insert(inspectionObjects)
    .values([
      {
        code: OBJ_1,
        sourceProjectNo: "R2-LOOKUP-TEST",
        sourceProjectName: "calc-lookup 单测自建",
        name: "lookup 单测 OBJ_1（升序在前）",
      },
      {
        code: OBJ_2,
        sourceProjectNo: "R2-LOOKUP-TEST",
        sourceProjectName: "calc-lookup 单测自建",
        name: "lookup 单测 OBJ_2（升序在后）",
      },
    ])
    .onConflictDoNothing();
  await db.insert(inspectionCalculationMethods).values([
    {
      inspectionObjectCode: OBJ_1,
      inspectionParameterCode: PARAM,
      testingStandardCode: STD,
      algorithmType: "formula",
      formula: "R1",
    },
    {
      // 同 param+std 双行：obj 升序取首判别
      inspectionObjectCode: OBJ_2,
      inspectionParameterCode: PARAM,
      testingStandardCode: STD,
      algorithmType: "formula",
      formula: "R2",
    },
  ]);
  await db.insert(inspectionTechnicalRequirements).values([
    {
      // PARAM 主面：通配 verified sort 0 + 精确 brand verified sort 1
      inspectionObjectCode: OBJ_1,
      inspectionParameterCode: PARAM,
      judgmentStandardCode: STD,
      comparison: "≥",
      minValue: "20",
      unit: "MPa",
      valueType: "numeric",
      judgmentMode: "automatic",
      verificationStatus: "verified",
      sortOrder: 0,
    },
    {
      inspectionObjectCode: OBJ_1,
      inspectionParameterCode: PARAM,
      judgmentStandardCode: STD,
      comparison: "≥",
      minValue: "40",
      unit: "MPa",
      valueType: "numeric",
      judgmentMode: "automatic",
      verificationStatus: "verified",
      brand: BRAND_X,
      sortOrder: 1,
    },
    {
      // reviewed 行（非 verified）：sort -1——若实现漏 verified 优先它会以 10 胜出；
      // model=M-U 区分 PK 变体元组（8 列 PK 与通配行互吞）
      inspectionObjectCode: OBJ_1,
      inspectionParameterCode: PARAM,
      judgmentStandardCode: STD,
      comparison: "≥",
      minValue: "10",
      unit: "MPa",
      valueType: "numeric",
      judgmentMode: "automatic",
      verificationStatus: "reviewed",
      model: "M-U",
      sortOrder: -1,
    },
    {
      // PARAM_B 空集面：全行 brand 非空（BRAND_X/BRAND_Y）
      inspectionObjectCode: OBJ_1,
      inspectionParameterCode: PARAM_B,
      judgmentStandardCode: STD,
      comparison: "≥",
      minValue: "1",
      unit: "%",
      valueType: "numeric",
      judgmentMode: "automatic",
      verificationStatus: "verified",
      brand: BRAND_X,
      sortOrder: 0,
    },
    {
      inspectionObjectCode: OBJ_1,
      inspectionParameterCode: PARAM_B,
      judgmentStandardCode: STD,
      comparison: "≥",
      minValue: "2",
      unit: "%",
      valueType: "numeric",
      judgmentMode: "automatic",
      verificationStatus: "verified",
      brand: BRAND_Y,
      sortOrder: 1,
    },
    {
      // 跨对象补查面（2026-12-01 氧化镁实测事故）：IP-0006 方法行只挂 OBJ-SP01-P1，
      // GB/T 23439-2017 判定行只挂 OBJ-SP01-P6——method.obj 名下零行须按
      // param+判定依据跨对象补查，否则 verdict 恒空（结果照算、评定「——」）
      inspectionObjectCode: OBJ_2,
      inspectionParameterCode: PARAM,
      judgmentStandardCode: STD_CROSS,
      comparison: "≤",
      maxValue: "5",
      unit: "%",
      valueType: "numeric",
      judgmentMode: "automatic",
      verificationStatus: "verified",
      model: "M-CROSS",
      sortOrder: 2,
    },
  ]);
});

afterAll(async () => {
  await cleanupAll();
});

describe("selectCalcMethod（spec 裁定 2）", () => {
  it("param+std 多行 → obj 升序首个", async () => {
    const row = await selectCalcMethod(PARAM, STD);
    expect(row?.inspectionObjectCode).toBe(OBJ_1);
    expect(row?.formula).toBe("R1");
  });

  it("无行 → undefined（路由层转 404 CALC_METHOD_NOT_FOUND）", async () => {
    const row = await selectCalcMethod("IP-NONE", STD);
    expect(row).toBeUndefined();
  });
});

describe("lookupTechReq（spec 裁定 3）", () => {
  it("sample 缺省 → 零过滤 → verified 优先、sortOrder 升序 → 通配行（≥20）", async () => {
    const method = await selectCalcMethod(PARAM, STD);
    const req = await lookupTechReq(method!, PARAM, STD);
    expect(req?.minValue).toBe(20); // verified 压 reviewed(sort -1)；verified 内 sort 0 通配胜
  });

  it("sample.brand=BRAND-X → 通配行不被排除，sort 0 仍胜 sort 1 精确行", async () => {
    const method = await selectCalcMethod(PARAM, STD);
    const req = await lookupTechReq(method!, PARAM, STD, undefined, { brand: BRAND_X });
    expect(req?.minValue).toBe(20);
  });

  it("行属性空=通配：sample 值与所有非空行不等仍命中通配行", async () => {
    const method = await selectCalcMethod(PARAM, STD);
    const req = await lookupTechReq(method!, PARAM, STD, undefined, {
      brand: "NO-SUCH-BRAND",
    });
    expect(req?.minValue).toBe(20);
  });

  it("sample 键空串=严格比对（2026-11-25 人裁 B，镜像前端 reqOptions）", async () => {
    // 主面 PARAM 有通配行兜底（brand 空），严格语义下结果同旧——翻转钉死在
    // PARAM_B（全行 brand 非空）：旧「空串=零过滤」命中 sort 0 行，严格后空集。
    const method = await selectCalcMethod(PARAM, STD);
    const req = await lookupTechReq(method!, PARAM, STD, undefined, { brand: "" });
    expect(req?.minValue).toBe(20); // 通配行（brand 空）不受严格化影响
  });

  it("sample 键空串/缺键=严格比对：全行该维度非空 ⇒ 空集 undefined（三氧化硫品种门控事故收口）", async () => {
    // 前端 compactSample 把空键剔除 ⇒ 服务端缺键与空串同形，都必须严格比对
    // （行非空且 ≠ 空 ⇒ 排除）；旧行为「空串=零过滤」会命中 sort 0 行。
    const method = await selectCalcMethod(PARAM, STD);
    const req = await lookupTechReq(method!, PARAM_B, STD, undefined, { brand: "" });
    expect(req).toBeUndefined();
  });

  it("全行非空 brand 且均不匹配 → 过滤后空集 → undefined（路由层 verdict ''）", async () => {
    const method = await selectCalcMethod(PARAM, STD);
    const req = await lookupTechReq(method!, PARAM_B, STD, undefined, {
      brand: "OTHER",
    });
    expect(req).toBeUndefined();
  });

  it("空集面精确匹配 → 命中对应 brand 行（sort 0）", async () => {
    const method = await selectCalcMethod(PARAM, STD);
    const req = await lookupTechReq(method!, PARAM_B, STD, undefined, { brand: BRAND_X });
    expect(req?.minValue).toBe(1);
  });

  it("method.obj 名下判定依据零行 → 跨对象补查命中他 obj 的判定行（2026-12-01 氧化镁事故收口）", async () => {
    // 方法行在 OBJ_1（obj 升序首个），STD_CROSS 判定行只挂 OBJ_2——
    // 旧实现 obj 硬绑 method.inspectionObjectCode ⇒ 零行 ⇒ verdict '' 恒空
    const method = await selectCalcMethod(PARAM, STD);
    const req = await lookupTechReq(method!, PARAM, STD_CROSS);
    expect(req?.maxValue).toBe(5);
    expect(req?.comparison).toBe("≤");
  });

  it("跨对象补查同样过样品过滤：他 obj 行非空维度不匹配 ⇒ 仍 undefined", async () => {
    const method = await selectCalcMethod(PARAM, STD);
    const req = await lookupTechReq(method!, PARAM, STD_CROSS, undefined, {
      model: "NO-SUCH",
    });
    expect(req).toBeUndefined();
  });
});
