// 批R35（2026-11-30）缺导入修复批护栏：报告缺导入参数补导入面 34 行净导入钉死。
// 面：5101 IP-0293×5（表3 MU30~MU10 镜像先行 IP-0055）+ 11968 IP-0293×5（表4 A 级
// 镜像 IP-0055）+ IP-0586×5（表4 B 级干密度镜像 IP-0189）+ JGJ 63-2006 ×9
// （IP-0205 不溶物/IP-0580 氯离子/IP-0581 硫酸盐 ×3 用水档，表3.1.1）+
// 18046 IP-0566×1（初凝时间比 ≤200 单证归一旗标 remark）+ 25181 IP-0293×7（表6
// M5~M30 镜像 IP-0055）+ IP-0322×2（表5 湿拌普通/机喷抹灰 ≥0.20）。
// 挂账面（不停本批，统一处理）：缺语料 3 部 7 参数 / T1 墙板、T2 瓦标准错配 /
// T6 8076 表1 OCR 列坍缩 / T8 IP-0583 表9+表10 列位歧义 / T9 18242 标准码空格
// 变体三码并存 / T10/T11 密封涂料防水毯标准错配 / R5 JGJ63 pH+可溶物 6 行
// （8 键 PK 无子项维度管线局限）/ junction 缺行族——台账 _work/r35-progress.md。
// 先红后绿：shared 种子 stash 复现真红后 pop 转绿（R10 stash 先例正门消费）。
// facet 表由 _work/r35-guard-build.py 从种子实值直读生成，禁手抄。
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const here = (rel: string) => resolve(HERE, "../..", rel);

const techReqs = JSON.parse(
  readFileSync(
    here("../lab-management-system-shared/seeds/inspection_technical_requirements.json"),
    "utf8",
  ),
) as Array<Record<string, unknown>>;

const TARGETS: Array<[string, string]> = [
  ["GB/T 5101-2017", "IP-0293"],
  ["GB/T 11968-2020", "IP-0293"],
  ["GB/T 11968-2020", "IP-0586"],
  ["JGJ 63-2006", "IP-0205"],
  ["JGJ 63-2006", "IP-0580"],
  ["JGJ 63-2006", "IP-0581"],
  ["GB/T 18046-2017", "IP-0566"],
  ["GB/T 25181-2019", "IP-0293"],
  ["GB/T 25181-2019", "IP-0322"],
];

const OBJ: Record<string, string> = {
  "GB/T 5101-2017": "OBJ-SP01-P4",
  "GB/T 11968-2020": "OBJ-SP01-P4",
  "JGJ 63-2006": "OBJ-SP01-P5",
  "GB/T 18046-2017": "OBJ-SP01-P7",
  "GB/T 25181-2019": "OBJ-SP01-P8",
};

const rows = techReqs.filter((r) =>
  TARGETS.some(
    ([std, param]) =>
      r.judgment_standard_code === std && r.inspection_parameter_code === param,
  ),
);

type Facet = [
  string,
  string,
  string,
  string,
  number | null,
  number | null,
  string,
  string,
  number,
  string,
];
const FACETS: Facet[] = [
  ["GB/T 5101-2017", "IP-0293", "MU30", "≥", 30, null, "MPa", "表3", 6, "e2db3700"],
  ["GB/T 5101-2017", "IP-0293", "MU25", "≥", 25, null, "MPa", "表3", 6, "e2db3700"],
  ["GB/T 5101-2017", "IP-0293", "MU20", "≥", 20, null, "MPa", "表3", 6, "e2db3700"],
  ["GB/T 5101-2017", "IP-0293", "MU15", "≥", 15, null, "MPa", "表3", 6, "e2db3700"],
  ["GB/T 5101-2017", "IP-0293", "MU10", "≥", 10, null, "MPa", "表3", 6, "e2db3700"],
  ["GB/T 11968-2020", "IP-0293", "A1.5", "≥", 1.5, null, "MPa", "表4", 6, "151af2b2"],
  ["GB/T 11968-2020", "IP-0293", "A2.0", "≥", 2, null, "MPa", "表4", 6, "151af2b2"],
  ["GB/T 11968-2020", "IP-0293", "A2.5", "≥", 2.5, null, "MPa", "表4", 6, "151af2b2"],
  ["GB/T 11968-2020", "IP-0293", "A3.5", "≥", 3.5, null, "MPa", "表4", 6, "151af2b2"],
  ["GB/T 11968-2020", "IP-0293", "A5.0", "≥", 5, null, "MPa", "表4", 7, "31aa4055"],
  ["GB/T 11968-2020", "IP-0586", "B03", "≤", null, 350, "kg/m³", "表4", 6, "151af2b2"],
  ["GB/T 11968-2020", "IP-0586", "B04", "≤", null, 450, "kg/m³", "表4", 6, "151af2b2"],
  ["GB/T 11968-2020", "IP-0586", "B05", "≤", null, 550, "kg/m³", "表4", 6, "151af2b2"],
  ["GB/T 11968-2020", "IP-0586", "B06", "≤", null, 650, "kg/m³", "表4", 7, "31aa4055"],
  ["GB/T 11968-2020", "IP-0586", "B07", "≤", null, 750, "kg/m³", "表4", 7, "31aa4055"],
  [
    "JGJ 63-2006",
    "IP-0205",
    "预应力混凝土",
    "≤",
    null,
    2000,
    "mg/L",
    "表3.1.1",
    6,
    "140f8e4e",
  ],
  [
    "JGJ 63-2006",
    "IP-0205",
    "钢筋混凝土",
    "≤",
    null,
    2000,
    "mg/L",
    "表3.1.1",
    6,
    "140f8e4e",
  ],
  [
    "JGJ 63-2006",
    "IP-0205",
    "素混凝土",
    "≤",
    null,
    5000,
    "mg/L",
    "表3.1.1",
    6,
    "140f8e4e",
  ],
  [
    "JGJ 63-2006",
    "IP-0580",
    "预应力混凝土",
    "≤",
    null,
    500,
    "mg/L",
    "表3.1.1",
    6,
    "140f8e4e",
  ],
  [
    "JGJ 63-2006",
    "IP-0580",
    "钢筋混凝土",
    "≤",
    null,
    1000,
    "mg/L",
    "表3.1.1",
    6,
    "140f8e4e",
  ],
  [
    "JGJ 63-2006",
    "IP-0580",
    "素混凝土",
    "≤",
    null,
    3500,
    "mg/L",
    "表3.1.1",
    6,
    "140f8e4e",
  ],
  [
    "JGJ 63-2006",
    "IP-0581",
    "预应力混凝土",
    "≤",
    null,
    600,
    "mg/L",
    "表3.1.1",
    6,
    "140f8e4e",
  ],
  [
    "JGJ 63-2006",
    "IP-0581",
    "钢筋混凝土",
    "≤",
    null,
    2000,
    "mg/L",
    "表3.1.1",
    6,
    "140f8e4e",
  ],
  [
    "JGJ 63-2006",
    "IP-0581",
    "素混凝土",
    "≤",
    null,
    2700,
    "mg/L",
    "表3.1.1",
    6,
    "140f8e4e",
  ],
  ["GB/T 18046-2017", "IP-0566", "", "≤", null, 200, "%", "表1", 4, "37b07b1c"],
  ["GB/T 25181-2019", "IP-0293", "M5", "≥", 5, null, "MPa", "表6", 10, "c8848371"],
  ["GB/T 25181-2019", "IP-0293", "M7.5", "≥", 7.5, null, "MPa", "表6", 10, "c8848371"],
  ["GB/T 25181-2019", "IP-0293", "M10", "≥", 10, null, "MPa", "表6", 10, "c8848371"],
  ["GB/T 25181-2019", "IP-0293", "M15", "≥", 15, null, "MPa", "表6", 10, "c8848371"],
  ["GB/T 25181-2019", "IP-0293", "M20", "≥", 20, null, "MPa", "表6", 10, "c8848371"],
  ["GB/T 25181-2019", "IP-0293", "M25", "≥", 25, null, "MPa", "表6", 10, "c8848371"],
  ["GB/T 25181-2019", "IP-0293", "M30", "≥", 30, null, "MPa", "表6", 10, "c8848371"],
  [
    "GB/T 25181-2019",
    "IP-0322",
    "湿拌普通抹灰砂浆",
    "≥",
    0.2,
    null,
    "MPa",
    "表5",
    10,
    "125e7f5a",
  ],
  [
    "GB/T 25181-2019",
    "IP-0322",
    "湿拌机喷抹灰砂浆",
    "≥",
    0.2,
    null,
    "MPa",
    "表5",
    10,
    "125e7f5a",
  ],
];

describe("批R35 缺导入修复批 tech-req 护栏（净导入 34 行钉死）", () => {
  it("恰 34 行 + 分标计数（5101×5 + 11968×10 + JGJ63×9 + 18046×1 + 25181×9）", () => {
    expect(rows.length).toBe(34);
    const c = (std: string) =>
      rows.filter((r) => r.judgment_standard_code === std).length;
    expect(c("GB/T 5101-2017")).toBe(5);
    expect(c("GB/T 11968-2020")).toBe(10);
    expect(c("JGJ 63-2006")).toBe(9);
    expect(c("GB/T 18046-2017")).toBe(1);
    expect(c("GB/T 25181-2019")).toBe(9);
  });

  it("逐行 facet 钉死（obj/comparison/min/max/unit/clause/source_page/value_type/mode/ver/哨兵）", () => {
    expect(FACETS.length).toBe(34);
    for (const [std, param, grade, comp, min, max, unit, clause, page, hash8] of FACETS) {
      const r = rows.find(
        (x) =>
          x.judgment_standard_code === std &&
          x.inspection_parameter_code === param &&
          x.grade === grade,
      );
      const label = `${std} ${param} ${grade}`;
      expect(r, `${label} row missing`).toBeDefined();
      expect(r!.inspection_object_code, `${label} obj`).toBe(OBJ[std]);
      expect(r!.comparison, `${label} comparison`).toBe(comp);
      expect(r!.min_value, `${label} min`).toBe(min);
      expect(r!.max_value, `${label} max`).toBe(max);
      expect(r!.unit, `${label} unit`).toBe(unit);
      expect(r!.clause, `${label} clause`).toBe(clause);
      expect(r!.source_page, `${label} page`).toBe(page);
      expect(r!.value_type, `${label} value_type`).toBe("numeric");
      expect(r!.judgment_mode, `${label} mode`).toBe("automatic");
      expect(r!.verification_status, `${label} ver`).toBe("verified");
      expect(String(r!.source_hash).startsWith(hash8), `${label} hash8`).toBe(true);
      for (const k of ["brand", "model", "spec", "sieve"]) {
        expect(r![k], `${label} ${k} sentinel`).toBe("");
      }
    }
  });

  it("9 键唯一：批内无撞 + 与全库零撞", () => {
    const key = (r: Record<string, unknown>) =>
      [
        r.inspection_object_code,
        r.inspection_parameter_code,
        r.judgment_standard_code,
        r.brand,
        r.model,
        r.spec,
        r.grade,
        r.sieve,
        r.conditions,
      ].join("|");
    const batchKeys = rows.map(key);
    expect(new Set(batchKeys).size).toBe(batchKeys.length);
    const allKeys = new Set(techReqs.map(key));
    expect(allKeys.size).toBe(techReqs.length);
  });

  it("source_hash 分标同源组数（5101=1 / 11968=2 表4主块+续块 / JGJ63=1 / 18046=1 / 25181=2 表6+表5）", () => {
    const groups = (std: string) =>
      new Set(
        rows.filter((r) => r.judgment_standard_code === std).map((r) => r.source_hash),
      ).size;
    expect(groups("GB/T 5101-2017")).toBe(1);
    expect(groups("GB/T 11968-2020")).toBe(2);
    expect(groups("JGJ 63-2006")).toBe(1);
    expect(groups("GB/T 18046-2017")).toBe(1);
    expect(groups("GB/T 25181-2019")).toBe(2);
  });

  it("remark 旗标钉（IP-0566 单证归一挂账旗标；镜像行先行码互证）", () => {
    const r0566 = rows.find(
      (x) =>
        x.judgment_standard_code === "GB/T 18046-2017" &&
        x.inspection_parameter_code === "IP-0566",
    );
    expect(String(r0566!.remark)).toContain("单证归一");
    const mirrors: Array<[string, string, string]> = [
      ["GB/T 5101-2017", "IP-0293", "IP-0055"],
      ["GB/T 11968-2020", "IP-0293", "IP-0055"],
      ["GB/T 11968-2020", "IP-0586", "IP-0189"],
      ["GB/T 25181-2019", "IP-0293", "IP-0055"],
    ];
    for (const [std, param, 先行] of mirrors) {
      const r = rows.find(
        (x) => x.judgment_standard_code === std && x.inspection_parameter_code === param,
      );
      expect(String(r!.remark), `${std} ${param} mirror cross-ref`).toContain(先行);
    }
    const jgj = rows.find(
      (x) =>
        x.judgment_standard_code === "JGJ 63-2006" &&
        x.inspection_parameter_code === "IP-0205",
    );
    expect(String(jgj!.remark)).toContain("表3.1.1");
  });
});
