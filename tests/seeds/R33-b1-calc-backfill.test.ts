// 批R33（2026-11-28）calc 回补批·桶A 16 行钉值面：B1 审计（26 标准全量定性）+ 人批四裁
// （①挂判值标 ②IP-0103 无需 ③OCR 破损等 PDF ④全量一批）后可直落组。
// 姿态=F2/F3 手写种子+护栏先例（批R31 Ruling 同款：不走 calc-method:import CLI 门——
// ce/rebar 字典 formulaKey 供货前置不满足，字典 forward 词禁倒挂）。
// 公式原文全部经 _work/b1-audit/dump-*.txt 逐段核读（禁凭摘要转写）；桶B 24 行等
// 原版 PDF 核读（清单在 _work/b1-audit/BUCKETS.md）不入本批。
import { describe, expect, it } from "vitest";
import { loadSharedSeedRaw } from "../helpers/shared-seeds";
import { evaluateFormula } from "@/lib/calc-engine/evaluate";
import { formulaIdents } from "@/lib/calc-engine/parser";

type Row = Record<string, unknown>;

const calcRows = loadSharedSeedRaw("inspection_calculation_methods") as Row[];

const FLAG = '{"resultNonNegative":true}';

const EXPECTED: Array<{
  param: string;
  obj: string;
  std: string;
  formula: string;
  flag: boolean;
  rounding: string | null;
  remarkProbes: string[];
  case_: { ctx: Record<string, number>; expected: number };
}> = [
  {
    param: "IP-0153",
    obj: "OBJ-SP01-P2",
    std: "GB 1499.2-2024",
    formula:
      "(totalMass - sampleLength * theoreticalUnitMass) / (sampleLength * theoreticalUnitMass) * 100",
    flag: false,
    rounding: null,
    remarkProbes: ["GB 1499.2-2024", "GB 1499.2-2024 7.4.2 式(2)", "批R33"],
    case_: {
      ctx: { totalMass: 3300.0, sampleLength: 5000.0, theoreticalUnitMass: 0.6 },
      expected: 10.0,
    },
  },
  {
    param: "IP-0603",
    obj: "OBJ-SP01-P2",
    std: "GB 1499.2-2024",
    formula:
      "carbon + manganese / 6 + (chromium + vanadium + molybdenum) / 5 + (copper + nickel) / 15",
    flag: true,
    rounding: null,
    remarkProbes: ["GB 1499.2-2024", "GB 1499.2-2024 6.2.2 式(1)", "批R33"],
    case_: {
      ctx: {
        carbon: 0.3,
        manganese: 0.9,
        chromium: 0.3,
        vanadium: 0.0,
        molybdenum: 0.0,
        copper: 0.3,
        nickel: 0.0,
      },
      expected: 0.53,
    },
  },
  {
    param: "IP-0605",
    obj: "OBJ-SP01-P2",
    std: "GB 1499.2-2024",
    formula:
      "(PI() * nominalDiameter - ribEndGapSum) * (ribMidHeight + 4 * ribQuarterHeight) / (6 * PI() * nominalDiameter * ribSpacing)",
    flag: true,
    rounding: null,
    remarkProbes: ["GB 1499.2-2024", "GB 1499.2-2024 附录A A.2 近似公式(A.2)", "批R33"],
    case_: {
      ctx: {
        nominalDiameter: 25.0,
        ribEndGapSum: 5.0,
        ribMidHeight: 1.6,
        ribQuarterHeight: 1.0,
        ribSpacing: 15.0,
      },
      expected: 0.058261032527490604,
    },
  },
  {
    param: "IP-0608",
    obj: "OBJ-SP01-P2",
    std: "GB 1499.2-2024",
    formula: "edgeHv - centerHv",
    flag: false,
    rounding: null,
    remarkProbes: ["GB 1499.2-2024", "GB 1499.2-2024 附录B B.2.3", "批R33"],
    case_: {
      ctx: { edgeHv: 340.0, centerHv: 300.0 },
      expected: 40.0,
    },
  },
  {
    param: "IP-0615",
    obj: "OBJ-SP01-P2",
    std: "GB 1499.2-2024",
    formula: "(maxOuterDiameter - innerDiameter) / 2",
    flag: true,
    rounding: "精确到 0.1mm",
    remarkProbes: ["GB 1499.2-2024", "GB 1499.2-2024 7.3.2", "批R33"],
    case_: {
      ctx: { maxOuterDiameter: 25.5, innerDiameter: 23.5 },
      expected: 1.0,
    },
  },
  {
    param: "IP-0618",
    obj: "OBJ-SP01-P2",
    std: "GB 1499.2-2024",
    formula: "ribCenterDistance1To11 / 10",
    flag: true,
    rounding: "精确到 0.1mm",
    remarkProbes: ["GB 1499.2-2024", "GB 1499.2-2024 7.3.3", "批R33"],
    case_: {
      ctx: { ribCenterDistance1To11: 150.0 },
      expected: 15.0,
    },
  },
  {
    param: "IP-0217",
    obj: "OBJ-SP01-P7",
    std: "GB/T 51003-2014",
    formula: "sieveRetainMass / sampleMass * screenCorrectionFactor * 100",
    flag: true,
    rounding: "计算至 0.1%",
    remarkProbes: [
      "GB/T 51003-2014",
      "GB/T 51003-2014 附录A A.4.2 式(A.4.2) × A.5.2 乘积规则",
      "批R33",
    ],
    case_: {
      ctx: { sieveRetainMass: 1.2, sampleMass: 50.0, screenCorrectionFactor: 1.0 },
      expected: 2.4,
    },
  },
  {
    param: "IP-0549",
    obj: "OBJ-SP01-P7",
    std: "GB/T 51003-2014",
    formula: "sieveRetainMass / sampleMass * screenCorrectionFactor * 100",
    flag: true,
    rounding: "计算至 0.1%",
    remarkProbes: [
      "GB/T 51003-2014",
      "GB/T 51003-2014 附录A A.4.2 式(A.4.2) × A.5.2 乘积规则（与 IP-0217 同式链）",
      "批R33",
    ],
    case_: {
      ctx: { sieveRetainMass: 5.0, sampleMass: 50.0, screenCorrectionFactor: 0.95 },
      expected: 9.5,
    },
  },
  {
    param: "IP-0219",
    obj: "OBJ-SP01-P7",
    std: "GB/T 51003-2014",
    formula: "waterDemand * 100 / 225",
    flag: true,
    rounding: "计算结果取整数",
    remarkProbes: ["GB/T 51003-2014", "GB/T 51003-2014 附录B B.4.1 式(B.4.1)", "批R33"],
    case_: {
      ctx: { waterDemand: 236.25 },
      expected: 105.0,
    },
  },
  {
    param: "IP-0442",
    obj: "OBJ-SP01-P7",
    std: "GB/T 51003-2014",
    formula: "mbSolutionVolume / sampleMass * 10",
    flag: true,
    rounding: "精确至 0.01（g/kg）",
    remarkProbes: ["GB/T 51003-2014", "GB/T 51003-2014 附录E E.0.5 式(5)", "批R33"],
    case_: {
      ctx: { mbSolutionVolume: 35.0, sampleMass: 25.0 },
      expected: 14.0,
    },
  },
  {
    param: "IP-0565",
    obj: "OBJ-SP01-P7",
    std: "GB/T 51003-2014",
    formula: "(massBeforeDrying - massAfterDrying) / massBeforeDrying * 100",
    flag: true,
    rounding: "计算至 0.1%",
    remarkProbes: ["GB/T 51003-2014", "GB/T 51003-2014 附录C C.0.7 式(C.0.7)", "批R33"],
    case_: {
      ctx: { massBeforeDrying: 50.0, massAfterDrying: 49.0 },
      expected: 2.0,
    },
  },
  {
    param: "IP-0681",
    obj: "OBJ-SP01-P7",
    std: "GB/T 51003-2014",
    formula: "calciumOxideContent * 1.785",
    flag: true,
    rounding: null,
    remarkProbes: ["GB/T 51003-2014", "GB/T 51003-2014 4.2.7", "批R33"],
    case_: {
      ctx: { calciumOxideContent: 45.0 },
      expected: 80.325,
    },
  },
  {
    param: "IP-0682",
    obj: "OBJ-SP01-P7",
    std: "GB/T 51003-2014",
    formula: "caoContent / (sio2Content + p2o5Content)",
    flag: true,
    rounding: null,
    remarkProbes: ["GB/T 51003-2014", "GB/T 51003-2014 表4.1.5 注+条文说明", "批R33"],
    case_: {
      ctx: { caoContent: 45.0, sio2Content: 15.0, p2o5Content: 3.0 },
      expected: 2.5,
    },
  },
  {
    param: "IP-0685",
    obj: "OBJ-SP01-P7",
    std: "GB/T 51003-2014",
    formula: "naohMolarity * naohVolume * 100 / zeoliteMass",
    flag: true,
    rounding: null,
    remarkProbes: ["GB/T 51003-2014", "GB/T 51003-2014 附录D D.0.3 式(D.0.3)", "批R33"],
    case_: {
      ctx: { naohMolarity: 0.1, naohVolume: 100.0, zeoliteMass: 100.0 },
      expected: 10.0,
    },
  },
  {
    param: "IP-0219",
    obj: "OBJ-SP01-P7",
    std: "GB/T 1596-2017",
    formula: "waterDemand * 100 / 125",
    flag: true,
    rounding: "结果保留至 1%",
    remarkProbes: ["GB/T 1596-2017", "GB/T 1596-2017 附录A A.6.1 式(A.1)", "批R33"],
    case_: {
      ctx: { waterDemand: 131.25 },
      expected: 105.0,
    },
  },
  {
    param: "IP-0646",
    obj: "OBJ-SP01-P10-waterproof-membrane",
    std: "GB/T 18242-2025",
    formula:
      "avg(specimenCoatingThickness1, specimenCoatingThickness2, specimenCoatingThickness3)",
    flag: true,
    rounding: null,
    remarkProbes: ["GB/T 18242-2025", "GB/T 18242-2025 7.18", "批R33"],
    case_: {
      ctx: {
        specimenCoatingThickness1: 0.5,
        specimenCoatingThickness2: 0.6,
        specimenCoatingThickness3: 0.7,
      },
      expected: 0.6,
    },
  },
];

describe("批R33 calc 回补批：桶A 16 行钉值面", () => {
  it("用例1：16 行在册（obj/std/algorithm_type），无 (obj,param,std) 键撞", () => {
    expect(EXPECTED).toHaveLength(16);
    const missing: string[] = [];
    for (const e of EXPECTED) {
      const row = calcRows.find(
        (r) =>
          r.testing_standard_code === e.std &&
          r.inspection_parameter_code === e.param &&
          r.inspection_object_code === e.obj,
      );
      if (!row) missing.push(`${e.std}|${e.param}`);
      else if (row.algorithm_type !== "formula")
        missing.push(`${e.std}|${e.param} algorithm_type=${String(row.algorithm_type)}`);
    }
    expect(missing, "桶A 16 行全在册").toEqual([]);
  });

  it("用例2：formula 串逐字钉值 + idents 与回归锚 ctx 键集全等", () => {
    const bad: string[] = [];
    for (const e of EXPECTED) {
      const row = calcRows.find(
        (r) =>
          r.testing_standard_code === e.std && r.inspection_parameter_code === e.param,
      );
      if (!row) {
        bad.push(`${e.std}|${e.param} calc 行缺`);
        continue;
      }
      if (row.formula !== e.formula)
        bad.push(`${e.std}|${e.param} formula=${JSON.stringify(row.formula)}`);
      const idents = formulaIdents(String(row.formula));
      const ctxKeys = e.case_.ctx;
      for (const ident of idents) {
        if (!(ident in ctxKeys)) bad.push(`${e.std}|${e.param} ident ${ident} 不在 ctx`);
      }
      for (const key of Object.keys(ctxKeys)) {
        if (!idents.includes(key))
          bad.push(`${e.std}|${e.param} ctx 键 ${key} 不在 idents`);
      }
    }
    expect(bad, "formula 钉值/键集面").toEqual([]);
  });

  it("用例3：回归锚——引擎逐位等价（python 独立计算真值，ε=1e-9 兜尾噪）", () => {
    const bad: string[] = [];
    for (const e of EXPECTED) {
      const row = calcRows.find(
        (r) =>
          r.testing_standard_code === e.std && r.inspection_parameter_code === e.param,
      );
      if (!row) {
        bad.push(`${e.std}|${e.param} calc 行缺`);
        continue;
      }
      const out = evaluateFormula({
        formula: String(row.formula),
        contexts: [e.case_.ctx],
      });
      const got = out.strengths[0]!;
      if (Math.abs((got as number) - e.case_.expected) > 1e-9)
        bad.push(
          `${e.std}|${e.param} got=${String(got)} want=${String(e.case_.expected)} err=${JSON.stringify(out.errors)}`,
        );
    }
    expect(bad, "回归锚逐位等价").toEqual([]);
  });

  it("用例4：conditions 旗标面——比值/含量类带 resultNonNegative，可负行不带", () => {
    const bad: string[] = [];
    for (const e of EXPECTED) {
      const row = calcRows.find(
        (r) =>
          r.testing_standard_code === e.std && r.inspection_parameter_code === e.param,
      );
      if (!row) continue;
      const want = e.flag ? FLAG : null;
      if (row.conditions !== want)
        bad.push(
          `${e.std}|${e.param} conditions=${String(row.conditions)} want=${String(want)}`,
        );
    }
    expect(bad, "旗标面").toEqual([]);
  });

  it("用例5：remark 溯源面——标准码+clause 探锚+批R33 批记", () => {
    const bad: string[] = [];
    for (const e of EXPECTED) {
      const row = calcRows.find(
        (r) =>
          r.testing_standard_code === e.std && r.inspection_parameter_code === e.param,
      );
      const remark = String(row?.remark ?? "");
      for (const probe of e.remarkProbes) {
        if (!remark.includes(probe)) bad.push(`${e.std}|${e.param} remark 缺锚 ${probe}`);
      }
    }
    expect(bad, "remark 溯源面").toEqual([]);
  });

  it("用例6：rounding_rule 面逐行钉值（null 行实 null）", () => {
    const bad: string[] = [];
    for (const e of EXPECTED) {
      const row = calcRows.find(
        (r) =>
          r.testing_standard_code === e.std && r.inspection_parameter_code === e.param,
      );
      if (!row) continue;
      if ((row.rounding_rule ?? null) !== e.rounding)
        bad.push(
          `${e.std}|${e.param} rounding=${String(row.rounding_rule)} want=${String(e.rounding)}`,
        );
    }
    expect(bad, "rounding 面").toEqual([]);
  });
});
