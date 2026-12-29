// 批R31（2026-11-27，账 96 引用展开批）：GB/T 14684-2011 废止版全本语料补给后，
// JG/T 494-2016 判定面（P3 细骨料，检测依据）13 参数 calc 零可达 → 引用展开 12 行
// formula 落 testing_standard_code="JG/T 494-2016" 名下（前端传 494 为检测依据 →
// runtime selectCalcMethod 字面匹配命中）。公式真源=14684-2011（注日期引用按引用
// 原文版本冻结，人批裁定）；remark 记「引用展开」+ 式号/条款。
// 公式翻向证据：7.13.1.4.3「用各粒级试样中的最大损失率作为判定结果」→ 坚固性判定
// 值 = max(四粒级损失率)（式(12) 内联×4），式(13) 总质量损失为报告面进 remark。
// 贝壳式(11)/表观密度式(15)/空隙率式(17) 公式体 OCR 缺失，人批「修补落行+remark
// 记依据」（CE8 31 式转录先例）。堆积密度 g/L ≡ kg/m³（2022 现行式(18) 同形直出）。
// calc 全量 12 参数 + IP-0004 海砂氯离子卡面随批；其余卡面留参数界面补卡批，
// live 验收走 API contexts 探针（人批裁③）。本批走 F2/F3 手写种子+护栏先例，
// 不走 calc-method:import CLI 门（Ruling：ce 字典 configField∈现行卡字段键前置
// 不满足——字典 forward 词禁倒挂）。
import { describe, expect, it } from "vitest";
import { loadSharedSeedRaw } from "../helpers/shared-seeds";
import { evaluateFormula } from "@/lib/calc-engine/evaluate";
import { formulaIdents } from "@/lib/calc-engine/parser";

type Row = Record<string, unknown>;

const calcRows = loadSharedSeedRaw("inspection_calculation_methods") as Row[];
const interfaces = loadSharedSeedRaw("inspection_param_interfaces") as Row[];
const links = loadSharedSeedRaw("inspection_param_interface_links") as Row[];

const STD = "JG/T 494-2016";
const OBJ = "OBJ-SP01-P3-fine-aggregate";
const FLAG_JSON = '{"resultNonNegative":true}';

// 12 行钉值面（公式真源=GB/T 14684-2011，注日期引用展开；inputKeys=formula
// idents 全等钉；cases=回归锚（引擎逐位等价，真值手算）。）
const EXPECTED: Record<
  string,
  {
    formula: string;
    roundingRule: string | null;
    remarkProbe: string;
    cases: Array<{ ctx: Record<string, number>; expected: number }>;
  }
> = {
  // 494 6.10.4.1 式(1)：w=N(A−B)×0.0355×10/G₀×100（精确至 0.0001%）
  "IP-0004": {
    formula: "n * (aVolume - bVolume) * 0.0355 * volumeRatio / g0 * 100",
    roundingRule: "精确至 0.0001%（修约值比较）",
    remarkProbe: "JG/T 494-2016",
    cases: [
      {
        ctx: { n: 0.01, aVolume: 5.0, bVolume: 0.2, volumeRatio: 10, g0: 50.0 },
        expected: 0.03408,
      },
    ],
  },
  // 14684-2011 7.4.3.1 式(3)：Qa=(G0−G1)/G0×100（精确至 0.1%）
  "IP-0171": {
    formula: "(gBefore - gAfter) / gBefore * 100",
    roundingRule: "精确至 0.1%（修约值比较）",
    remarkProbe: "14684-2011 7.4.3.1 式(3)",
    cases: [{ ctx: { gBefore: 500.0, gAfter: 487.5 }, expected: 2.5 }],
  },
  // 14684-2011 7.6.3.1 式(6)：Qb=(G1−G2)/G1×100（G1=1.18mm 筛筛余试样质量）
  "IP-0172": {
    formula: "(sieveRetainMass - gAfter) / sieveRetainMass * 100",
    roundingRule: "精确至 0.1%（修约值比较）",
    remarkProbe: "14684-2011 7.6.3.1 式(6)",
    cases: [{ ctx: { sieveRetainMass: 300.0, gAfter: 294.0 }, expected: 2.0 }],
  },
  // 14684-2011 7.13.1.4.1 式(12)×4 内联 max；7.13.1.4.3 判定=各粒级最大损失率
  "IP-0175": {
    formula:
      "max((g1 - g1s) / g1 * 100, (g2 - g2s) / g2 * 100, (g3 - g3s) / g3 * 100, (g4 - g4s) / g4 * 100)",
    roundingRule: "精确至 0.1%（修约值比较）",
    remarkProbe: "7.13.1.4.3",
    cases: [
      {
        ctx: {
          g1: 100.0,
          g1s: 92.0,
          g2: 100.0,
          g2s: 94.1,
          g3: 100.0,
          g3s: 96.0,
          g4: 100.0,
          g4s: 97.3,
        },
        expected: 8.0,
      },
    ],
  },
  // 14684-2011 7.14.3.1 式(15)（公式体 OCR 缺失修补，2022 现行式(17) 同形证实）：
  // ρ=m0/(m0+m2−m1)×ρw，ρw=1000 kg/m³（αt 水温修正 15~25℃ 记 remark）
  "IP-0177": {
    formula: "m0 / (m0 + m2 - m1) * 1000",
    roundingRule: "精确至 10 kg/m³（修约值比较）",
    remarkProbe: "式(15)",
    cases: [{ ctx: { m0: 530.0, m1: 1030.0, m2: 700.0 }, expected: 2650 }],
  },
  // 14684-2011 7.15.3.1 式(16)：G 以 g 计、V 以 L 计——g/L ≡ kg/m³ 数值直等
  // （2022 现行式(18) kg/m³ 直出同形；×1000 印刷形仅当 G 以 kg 计成立）
  "IP-0178": {
    formula: "(totalMass - cylinderMass) / cylinderVolume",
    roundingRule: "精确至 10 kg/m³（修约值比较）",
    remarkProbe: "式(16)",
    cases: [
      {
        ctx: { totalMass: 1650.0, cylinderMass: 150.0, cylinderVolume: 1.0 },
        expected: 1500,
      },
    ],
  },
  // 14684-2011 7.15.3.2 式(17)（公式体 OCR 缺失修补）：Pv=(1−ρL/ρ)×100（精确至 1%）
  "IP-0179": {
    formula: "(1 - bulkDensity / apparentDensity) * 100",
    roundingRule: "精确至 1%（修约值比较）",
    remarkProbe: "式(17)",
    cases: [{ ctx: { bulkDensity: 1500.0, apparentDensity: 2500.0 }, expected: 40 }],
  },
  // 14684-2011 7.10.4.1 式(9)：Q=G2×0.343/G1×100（0.343=BaSO4→SO3 换算系数）
  "IP-0182": {
    formula: "precipMass * 0.343 / powderMass * 100",
    roundingRule: "精确至 0.1%（修约值比较）",
    remarkProbe: "0.343",
    cases: [{ ctx: { precipMass: 0.1, powderMass: 1.0 }, expected: 3.43 }],
  },
  // 14684-2011 7.8.4.1 式(8)：Qd=(G2−G3)/G1×100（G2=轻物质+烧杯总质量，G3=烧杯）
  "IP-0183": {
    formula: "(beakerWithLight - beakerTare) / sampleMass * 100",
    roundingRule: "精确至 0.1%（修约值比较）",
    remarkProbe: "式(8)",
    cases: [
      {
        ctx: { beakerWithLight: 82.5, beakerTare: 80.0, sampleMass: 100.0 },
        expected: 2.5,
      },
    ],
  },
  // 14684-2011 7.12.4.1 式(11)（公式体 OCR 缺失修补）：贝壳含量=贝壳质量/试样质量
  "IP-0185": {
    formula: "shellMass / sampleMass * 100",
    roundingRule: "精确至 0.1%（修约值比较）",
    remarkProbe: "式(11)",
    cases: [{ ctx: { shellMass: 0.9, sampleMass: 180.0 }, expected: 0.5 }],
  },
  // 14684-2011 7.3.3.3 式(2)：Mx=((A2+A3+A4+A5+A6)−5A1)/(100−A1)（精确至 0.01）
  "IP-0577": {
    formula: "((a2 + a3 + a4 + a5 + a6) - 5 * a1) / (100 - a1)",
    roundingRule: "精确至 0.01（单次）；两次平均精确至 0.1（7.3.3.4）",
    remarkProbe: "式(2)",
    cases: [
      {
        ctx: { a1: 0, a2: 10, a3: 20, a4: 40, a5: 60, a6: 80 },
        expected: 2.1,
      },
    ],
  },
  // 14684-2011 7.7.3.1 式(7)：Q=G2/G1×100（G2=云母质量，G1=300μm~4.75mm 颗粒质量）
  "IP-0680": {
    formula: "micaMass / sampleMass * 100",
    roundingRule: "精确至 0.1%（修约值比较）",
    remarkProbe: "式(7)",
    cases: [{ ctx: { micaMass: 0.3, sampleMass: 15.0 }, expected: 2.0 }],
  },
  // 14684 7.15 饱和面干法式形：W=(m1−m2)/m2×100（精确至 0.1%）——2026-11-30
  // 缺专属卡修复批补行（obj-asc 选行面：P3 行须先于 P4 砌块 null 式行，砂石
  // 四报告共用吸水率卡）
  "IP-0059": {
    formula: "(saturatedMass - dryMass) / dryMass * 100",
    roundingRule: "精确至 0.1%",
    remarkProbe: "饱和面干法",
    cases: [{ ctx: { saturatedMass: 520.0, dryMass: 500.0 }, expected: 4.0 }],
  },
};

const EXPECTED_PARAMS = Object.keys(EXPECTED).sort();

const r31Rows = () =>
  calcRows.filter(
    (r) =>
      r.inspection_object_code === OBJ &&
      r.testing_standard_code === STD &&
      r.algorithm_type === "formula",
  );

describe("批R31 引用展开：JG/T 494-2016 calc 12+1 行钉值面（2026-11-30 缺专属卡修复批 +IP-0059）", () => {
  it("用例1：13 行在册（obj/std/algorithm_type/conditions 旗标），IP-0004 双行并存", () => {
    const rows = r31Rows();
    expect(rows.map((r) => r.inspection_parameter_code).sort()).toEqual(EXPECTED_PARAMS);
    const bad: string[] = [];
    for (const r of rows) {
      if (r.conditions !== FLAG_JSON)
        bad.push(`${r.inspection_parameter_code} conditions=${String(r.conditions)}`);
    }
    expect(bad, "formula 行须带 resultNonNegative 旗标").toEqual([]);
    // IP-0004 双行并存：水泥 176（P1）+ 海砂 494（P3 细骨料）
    const ip0004 = calcRows.filter((r) => r.inspection_parameter_code === "IP-0004");
    const stds = ip0004
      .map(
        (r) => `${String(r.inspection_object_code)}|${String(r.testing_standard_code)}`,
      )
      .sort();
    expect(stds).toContain("OBJ-SP01-P1|GB/T 176-2025");
    expect(stds).toContain(`${OBJ}|${STD}`);
  });

  it("用例2：formula 串逐字钉值 + inputKeys 与 formula idents 全等", () => {
    const bad: string[] = [];
    for (const [param, exp] of Object.entries(EXPECTED)) {
      const row = r31Rows().find((r) => r.inspection_parameter_code === param);
      if (!row) {
        bad.push(`${param} calc 行缺`);
        continue;
      }
      if (row.formula !== exp.formula)
        bad.push(`${param} formula=${JSON.stringify(row.formula)}`);
      const idents = formulaIdents(String(row.formula));
      const ctxKeys = exp.cases[0]!.ctx;
      for (const ident of idents) {
        if (!(ident in ctxKeys)) bad.push(`${param} ident ${ident} 不在回归锚 ctx`);
      }
      for (const key of Object.keys(ctxKeys)) {
        if (!idents.includes(key)) bad.push(`${param} ctx 键 ${key} 不在 formula idents`);
      }
    }
    expect(bad, "formula 钉值/键集面").toEqual([]);
  });

  it("用例3：回归锚——引擎逐位等价（真值手算）", () => {
    const bad: string[] = [];
    for (const [param, exp] of Object.entries(EXPECTED)) {
      const row = r31Rows().find((r) => r.inspection_parameter_code === param);
      if (!row) {
        bad.push(`${param} calc 行缺`);
        continue;
      }
      for (const [i, c] of exp.cases.entries()) {
        const out = evaluateFormula({ formula: String(row.formula), contexts: [c.ctx] });
        // ε=1e-9 兜手算锚的浮点尾噪（如 0.1×0.343/1×100=3.4300000000000006）；
        // 门级 valuesEqual 严格 === 不受影响——本护栏是手算真值语义锚
        const got = out.strengths[0]!;
        if (Math.abs((got as number) - c.expected) > 1e-9)
          bad.push(
            `${param} case${i} got=${String(out.strengths[0])} want=${String(c.expected)} err=${JSON.stringify(out.errors)}`,
          );
      }
    }
    expect(bad, "回归锚逐位等价").toEqual([]);
  });

  it("用例4：remark 溯源面——引用展开真源（14684-2011 注日期冻结）+ 批R31 批记；IP-0059 走缺专属卡修复批批记", () => {
    const bad: string[] = [];
    for (const [param, exp] of Object.entries(EXPECTED)) {
      const row = r31Rows().find((r) => r.inspection_parameter_code === param);
      const remark = String(row?.remark ?? "");
      if (param === "IP-0059") {
        // 2026-11-30 缺专属卡修复批补行（非 R31 引用展开面）——批记与式形锚独立
        if (!remark.includes("缺专属卡修复批")) bad.push(`${param} remark 缺修复批批记`);
        if (!remark.includes("14684")) bad.push(`${param} remark 缺 14684 式形锚`);
        continue;
      }
      if (!remark.includes("14684-2011")) bad.push(`${param} remark 缺 14684-2011 真源`);
      if (!remark.includes(exp.remarkProbe))
        bad.push(`${param} remark 缺锚 ${exp.remarkProbe}`);
      if (!remark.includes("批R31")) bad.push(`${param} remark 缺批R31 批记`);
    }
    expect(bad, "remark 溯源面").toEqual([]);
  });

  it("用例5：IP-0004 海砂氯离子卡随批（sea-sand-chloride + RN-103-1 link，字段键=formula idents）", () => {
    const card = interfaces.find((r) => r.code === "sea-sand-chloride");
    expect(card, "sea-sand-chloride 卡在册").toBeDefined();
    const link = links.find(
      (l) =>
        l.inspection_parameter_code === "IP-0004" &&
        l.param_interface_code === "sea-sand-chloride",
    );
    expect(link, "IP-0004→sea-sand-chloride link 在册").toBeDefined();
    expect(link!.report_name_code, "link 作用域=RN-103-1").toBe("RN-103-1");
    // 卡字段键与 formula idents 全等（req/total 非采集键除外）
    const config = card!.config as {
      fields: Array<{ columns?: Array<{ field?: string }> }>;
    };
    const table = config.fields.find((f) => Array.isArray(f.columns))!;
    const dataKeys = (table.columns ?? [])
      .map((c) => c.field)
      .filter((k): k is string => !!k && k !== "req" && k !== "total");
    const idents = formulaIdents(EXPECTED["IP-0004"]!.formula);
    expect([...dataKeys].sort()).toEqual([...idents].sort());
  });
});
