// 批R31b（2026-11-27 人批两答）：JG/T 494-2016 检测依据面 10 参数卡面补卡批
// （批R31 裁③挂账收口）。10 张 F3 形状 formula 卡（单 table + computed total，
// 采集列=字段键集）+ RN-103-1 作用域 link ×10。
// 【裁④翻案 Ruling】人批裁④「default link 随批摘除防 pool[0] 遮蔽」翻为保留：
// 现行 resolver scoped-priority 三层（std→report→generic，ADR-0056）下专属 link
// 恒优先于 default 兜底（F2 事故的 pool[0] 遮蔽机理已不存在），而摘除的代价=
// 批R22 修的「报告参数面兜底缺口」回归（RN-103-2/3/4/5/108-1 的 10 参数失去
// 兜底卡）。IP-0179 空隙率两输入（堆积/表观密度）本卡直采（人批裁②）。
// IP-0577 已有 particle-gradation 卡（RN-103-1）不在本批面——双 link 不回归
// 断言在册。公式真源=批R31 定稿 12 式（R31-494-ref-expansion 护栏分管数值面，
// 本护栏只守卡/link 形状）。
import { describe, expect, it } from "vitest";
import { loadSharedSeedRaw } from "../helpers/shared-seeds";
import { formulaIdents } from "@/lib/calc-engine/parser";

type Row = Record<string, unknown>;

const calcRows = loadSharedSeedRaw("inspection_calculation_methods") as Row[];
const interfaces = loadSharedSeedRaw("inspection_param_interfaces") as Row[];
const links = loadSharedSeedRaw("inspection_param_interface_links") as Row[];

const STD = "JG/T 494-2016";
const OBJ = "OBJ-SP01-P3-fine-aggregate";

// 10 卡钉值面（卡 code + 参数码 + formula 真源照抄批R31 护栏；inputKeys 序=
// 表列序）。label=语义+单位（渲染端注入单位禁写死进列头，F3 护栏同款纪律）。
const CARDS: Array<{
  code: string;
  param: string;
  formula: string;
  inputKeys: string[];
}> = [
  {
    code: "sand-fines",
    param: "IP-0171",
    formula: "(gBefore - gAfter) / gBefore * 100",
    inputKeys: ["gBefore", "gAfter"],
  },
  {
    code: "sand-clay-lump",
    param: "IP-0172",
    formula: "(sieveRetainMass - gAfter) / sieveRetainMass * 100",
    inputKeys: ["sieveRetainMass", "gAfter"],
  },
  {
    code: "sand-soundness",
    param: "IP-0175",
    formula:
      "max((g1 - g1s) / g1 * 100, (g2 - g2s) / g2 * 100, (g3 - g3s) / g3 * 100, (g4 - g4s) / g4 * 100)",
    inputKeys: ["g1", "g2", "g3", "g4", "g1s", "g2s", "g3s", "g4s"],
  },
  {
    code: "sand-apparent-density",
    param: "IP-0177",
    formula: "m0 / (m0 + m2 - m1) * 1000",
    inputKeys: ["m0", "m1", "m2"],
  },
  {
    code: "sand-bulk-density",
    param: "IP-0178",
    formula: "(totalMass - cylinderMass) / cylinderVolume",
    inputKeys: ["totalMass", "cylinderMass", "cylinderVolume"],
  },
  {
    code: "sand-void-ratio",
    param: "IP-0179",
    formula: "(1 - bulkDensity / apparentDensity) * 100",
    inputKeys: ["bulkDensity", "apparentDensity"],
  },
  {
    code: "sand-sulfate",
    param: "IP-0182",
    formula: "precipMass * 0.343 / powderMass * 100",
    inputKeys: ["precipMass", "powderMass"],
  },
  {
    code: "sand-light-matter",
    param: "IP-0183",
    formula: "(beakerWithLight - beakerTare) / sampleMass * 100",
    inputKeys: ["sampleMass", "beakerWithLight", "beakerTare"],
  },
  {
    code: "sand-shell",
    param: "IP-0185",
    formula: "shellMass / sampleMass * 100",
    inputKeys: ["shellMass", "sampleMass"],
  },
  {
    code: "sand-mica",
    param: "IP-0680",
    formula: "micaMass / sampleMass * 100",
    inputKeys: ["micaMass", "sampleMass"],
  },
];

const byCode = (code: string) =>
  interfaces.find((r) => r.code === code) as Row | undefined;

// RN-103-3（普通混凝土用砂，JGJ 52）复用七卡的面（0182/0183/0680 不在其引用面）
// 由 report-name-interface-coverage REUSE 表钉；本护栏只钉行数映射。

// 石子面（RN-103-2/4 碎（卵）石）挂 gravel-* 域新卡——缺专属卡修复批
const GRAVEL_CARDS: Record<string, string> = {
  "IP-0171": "gravel-clay",
  "IP-0172": "gravel-clay-lump",
  "IP-0175": "gravel-soundness",
  "IP-0177": "gravel-apparent-density",
  "IP-0178": "gravel-bulk-density",
  "IP-0179": "gravel-void-ratio",
};

describe("批R31b：JG/T 494-2016 检测依据面 10 参数卡面补卡（人批两答：10 张全补 + IP-0179 本卡直采）", () => {
  it("用例1：10 卡在册且 v1——单 table（rows=1，showLabel=false）+ req 列 + computed total 列", () => {
    const bad: string[] = [];
    for (const c of CARDS) {
      const card = byCode(c.code);
      if (!card) {
        bad.push(`${c.code} 卡缺`);
        continue;
      }
      if (card.version !== 1) bad.push(`${c.code} version=${String(card.version)}`);
      const config = card.config as {
        fields: Array<{
          type?: string;
          rows?: number;
          showLabel?: boolean;
          columns?: Array<Row>;
        }>;
        computed: Array<Row>;
      };
      const table = config.fields?.[0];
      if (!table || table.type !== "table" || table.rows !== 1)
        bad.push(`${c.code} 表形状`);
      if (!table?.columns?.some((col) => col.field === "req"))
        bad.push(`${c.code} 缺 req 列`);
      const hasComputed = table?.columns?.some(
        (col) =>
          col.field === "total" && col.mode === "computed" && col.algorithm === "formula",
      );
      if (!hasComputed) bad.push(`${c.code} 缺 computed total 列`);
      const comp = config.computed?.[0];
      if (!comp || comp.algorithm !== "formula" || comp.field !== "total")
        bad.push(`${c.code} 顶层 computed 形状`);
    }
    expect(bad, "10 卡形状面").toEqual([]);
  });

  it("用例2：每卡 input 采集列 field 集 = formula idents 集；列序=人因语义序由钉值面分管（不比公式出现序）", () => {
    const bad: string[] = [];
    for (const c of CARDS) {
      const card = byCode(c.code);
      if (!card) {
        bad.push(`${c.code} 卡缺`);
        continue;
      }
      const config = card.config as {
        fields: Array<{ columns?: Array<Row> }>;
      };
      const columns = config.fields?.[0]?.columns ?? [];
      const inputFields = columns
        .filter((col) => col.mode === "input")
        .map((col) => String(col.field));
      const want = [...new Set(formulaIdents(c.formula))].sort();
      if ([...inputFields].sort().join() !== want.join())
        bad.push(
          `${c.code} input 列 ${JSON.stringify(inputFields)} ≠ idents ${JSON.stringify(want)}`,
        );
      // 钉值面自检：CARDS.inputKeys 与 formula idents 集合一致（护栏自身钉值防漂）
      if ([...c.inputKeys].sort().join() !== want.join())
        bad.push(`${c.code} 钉值 inputKeys 与 formula idents 集合不等`);
    }
    expect(bad, "采集列键面").toEqual([]);
  });

  it("用例3：link 面——10 参数各恰一条 RN-103-1 专属 link；8 参数 default 兜底保留（裁④翻案：scoped-priority 三层，摘除=批R22 缺口回归）；0182/0680 原零 link 闭合", () => {
    const bad: string[] = [];
    for (const c of CARDS) {
      const ls = links.filter((l) => l.inspection_parameter_code === c.param);
      const rn = ls.filter((l) => l.param_interface_code === c.code);
      // RN-103-1 本域行恰一（复用面另有 RN-103-3 行，见 wantTotal 分支）
      const rnLocal = rn.filter((l) => l.report_name_code === "RN-103-1");
      if (rnLocal.length !== 1)
        bad.push(
          `${c.param} 缺 ${c.code}@RN-103-1 link（got ${JSON.stringify(ls.map((l) => [l.param_interface_code, l.report_name_code]))}）`,
        );
      const wantTotal = GRAVEL_CARDS[c.param]
        ? c.param === "IP-0175"
          ? 5 // 石子面两行（0175 坚固性不在轻集料引用面，批R39 不铺）
          : 6 // 修复批：+RN-103-3 复用 +石子面两行；批R39 +RN-103-5 轻集料镜像复用
        : c.param === "IP-0185"
          ? 3 // 贝壳：+RN-103-3 复用（无石子面）
          : c.param === "IP-0183"
            ? 2 // 轻物质：仅 RN-103-1 专属 + default（无复用/石子面）
            : c.param === "IP-0182" || c.param === "IP-0680"
              ? 1
              : 2;
      if (ls.length !== wantTotal)
        bad.push(`${c.param} link 行数=${ls.length}（应恰 ${wantTotal}）`);
    }
    // IP-0004 双 link 不回归（批R31 面：全局 cement-chem-chloride + 海砂 sea-sand-chloride）
    const ip0004 = links.filter((l) => l.inspection_parameter_code === "IP-0004");
    expect(ip0004.length, "IP-0004 双 link 不回归").toBe(2);
    expect(bad, "10 参数 link 面").toEqual([]);
  });

  it("用例4：IP-0577 五 link（particle-gradation@RN-103-1 + @RN-103-3 复用 + gravel-particle-gradation@RN-103-2/4 + default 保留）", () => {
    const ls = links.filter((l) => l.inspection_parameter_code === "IP-0577");
    // 2026-11-30 缺专属卡修复批（扩 PK）：+RN-103-3 复用行 + 石子专用级配卡
    // 两行（RN-103-2/4，挂账③收口）；default 兜底保留。
    expect(ls.length).toBe(5);
    expect(
      ls.some(
        (l) =>
          l.param_interface_code === "particle-gradation" &&
          l.report_name_code === "RN-103-1",
      ),
    ).toBe(true);
    expect(
      ls.some(
        (l) =>
          l.param_interface_code === "particle-gradation" &&
          l.report_name_code === "RN-103-3",
      ),
      "RN-103-3 复用 particle-gradation",
    ).toBe(true);
    for (const rn of ["RN-103-2", "RN-103-4"]) {
      expect(
        ls.some(
          (l) =>
            l.param_interface_code === "gravel-particle-gradation" &&
            l.report_name_code === rn,
        ),
        `${rn} 石子专用级配卡`,
      ).toBe(true);
    }
    expect(
      ls.some((l) => l.param_interface_code === "default" && !l.report_name_code),
      "default 兜底保留",
    ).toBe(true);
  });

  it("用例5：10 参数 calc formula 行在册（本批卡面的公式真源存在性）", () => {
    const bad: string[] = [];
    for (const c of CARDS) {
      const row = calcRows.find(
        (r) =>
          r.inspection_parameter_code === c.param &&
          r.testing_standard_code === STD &&
          r.inspection_object_code === OBJ,
      );
      if (!row) bad.push(`${c.param} calc 行缺`);
      else if (row.formula !== c.formula) bad.push(`${c.param} formula 与批R31 定稿漂移`);
    }
    expect(bad, "calc 真源面").toEqual([]);
  });
});
