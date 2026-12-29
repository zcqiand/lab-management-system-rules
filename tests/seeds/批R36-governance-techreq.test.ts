// 批R36（2026-11-30）治理批护栏：净导入 9 行钉死（人批「批准合并批」）。
// 面：T9 GB 18242-2008（spaced active 码）IP-0011 Ⅰ/Ⅱ型 ×2 + IP-0383 PY ×1
// （镜像先行 IP-0044/IP-0019；junction RN-110-1 已改挂 spaced 码，报告完成度可翻面）+
// R5 JGJ 63-2006 子项立码 IP-0753 pH×3 + IP-0754 可溶物×3（表3.1.1；
// 8 键 PK 无子项维度根治，Cl→IP-0580/SO4→IP-0581 同族先例）。
// 配套种子面（junction-params 联测钉）：params +2（IP-0753/0754）/
// junction +11（缺行族 9 + 新码 2）/ RN-110-1 JUDGMENT 改挂（no-space 零残留）。
// 先红后绿：shared TR 种子 stash 复现真红后 pop 转绿（R10/R35 stash 先例正门消费）。
// facet 表由 _work/r36-guard-build.py 从种子实值直读生成，禁手抄。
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
  ["GB 18242-2008", "IP-0011"],
  ["GB 18242-2008", "IP-0383"],
  ["JGJ 63-2006", "IP-0753"],
  ["JGJ 63-2006", "IP-0754"],
];

const OBJ: Record<string, string> = {
  "GB 18242-2008": "OBJ-SP01-P10-waterproof-membrane",
  "JGJ 63-2006": "OBJ-SP01-P5",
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
  [
    "JGJ 63-2006",
    "IP-0753",
    "预应力混凝土",
    "≥",
    5,
    null,
    "pH",
    "表3.1.1",
    6,
    "140f8e4e",
  ],
  [
    "JGJ 63-2006",
    "IP-0753",
    "钢筋混凝土",
    "≥",
    4.5,
    null,
    "pH",
    "表3.1.1",
    6,
    "140f8e4e",
  ],
  ["JGJ 63-2006", "IP-0753", "素混凝土", "≥", 4.5, null, "pH", "表3.1.1", 6, "140f8e4e"],
  [
    "JGJ 63-2006",
    "IP-0754",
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
    "IP-0754",
    "钢筋混凝土",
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
    "IP-0754",
    "素混凝土",
    "≤",
    null,
    10000,
    "mg/L",
    "表3.1.1",
    6,
    "140f8e4e",
  ],
  ["GB 18242-2008", "IP-0011", "Ⅰ型", "≥", 30, null, "%", "表2", 5, "7a174abf"],
  ["GB 18242-2008", "IP-0011", "Ⅱ型", "≥", 40, null, "%", "表2", 5, "7a174abf"],
  ["GB 18242-2008", "IP-0383", "PY", "≥", 1.5, null, "N/mm", "表2", 5, "7a174abf"],
];

describe("批R36 治理批 tech-req 护栏（净导入 9 行钉死）", () => {
  it("恰 9 行 + 分标计数（18242×3 + JGJ63×6）", () => {
    expect(rows.length).toBe(9);
    const c = (std: string) =>
      rows.filter((r) => r.judgment_standard_code === std).length;
    expect(c("GB 18242-2008")).toBe(3);
    expect(c("JGJ 63-2006")).toBe(6);
  });

  it("逐行 facet 钉死（obj/comparison/min/max/unit/clause/source_page/value_type/mode/ver/哨兵）", () => {
    expect(FACETS.length).toBe(9);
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

  it("source_hash 分标同源组数（18242=1 表2 / JGJ63=1 表3.1.1）", () => {
    const groups = (std: string) =>
      new Set(
        rows.filter((r) => r.judgment_standard_code === std).map((r) => r.source_hash),
      ).size;
    expect(groups("GB 18242-2008")).toBe(1);
    expect(groups("JGJ 63-2006")).toBe(1);
  });

  it("remark 旗标钉（镜像行先行码互证 IP-0044/IP-0019；立码行真源 pg6）", () => {
    const mirrors: Array<[string, string, string]> = [
      ["GB 18242-2008", "IP-0011", "IP-0044"],
      ["GB 18242-2008", "IP-0383", "IP-0019"],
    ];
    for (const [std, param, ref] of mirrors) {
      const r = rows.find(
        (x) => x.judgment_standard_code === std && x.inspection_parameter_code === param,
      );
      expect(String(r!.remark), `${std} ${param} mirror cross-ref`).toContain(ref);
    }
    const r5 = rows.filter(
      (x) =>
        x.judgment_standard_code === "JGJ 63-2006" &&
        ["IP-0753", "IP-0754"].includes(x.inspection_parameter_code as string),
    );
    expect(r5.length).toBe(6);
    for (const r of r5) expect(String(r.remark)).toContain("pg6");
  });

  it("junction-params 联测钉（params +2 / junction +11 / RN-110-1 改挂零残留）", () => {
    const params = JSON.parse(
      readFileSync(
        here("../lab-management-system-shared/seeds/inspection_parameters.json"),
        "utf8",
      ),
    ) as Array<Record<string, unknown>>;
    const p753 = params.find((p) => p.code === "IP-0753");
    const p754 = params.find((p) => p.code === "IP-0754");
    expect(p753, "IP-0753 missing").toBeDefined();
    expect(p754, "IP-0754 missing").toBeDefined();

    const objParams = JSON.parse(
      readFileSync(
        here("../lab-management-system-shared/seeds/inspection_object_parameters.json"),
        "utf8",
      ),
    ) as Array<Record<string, unknown>>;
    const objects = JSON.parse(
      readFileSync(
        here("../lab-management-system-shared/seeds/inspection_objects.json"),
        "utf8",
      ),
    ) as Array<Record<string, unknown>>;
    const p10 = objects.find((o) => String(o.code).startsWith("OBJ-SP01-P10-"))!
      .code as string;
    const pairs: Array<[string, string]> = [
      ["OBJ-SP01-P4", "IP-0293"],
      ["OBJ-SP01-P4", "IP-0586"],
      ["OBJ-SP01-P5", "IP-0580"],
      ["OBJ-SP01-P5", "IP-0581"],
      ["OBJ-SP01-P5", "IP-0753"],
      ["OBJ-SP01-P5", "IP-0754"],
      ["OBJ-SP01-P7", "IP-0566"],
      ["OBJ-SP01-P8", "IP-0293"],
      ["OBJ-SP01-P8", "IP-0322"],
      ["OBJ-SP01-P8", "IP-0583"],
      [p10, "IP-0383"],
    ];
    const have = new Set(
      objParams.map((r) => `${r.inspection_object_code}|${r.inspection_parameter_code}`),
    );
    const missing = pairs.filter(([o, p]) => !have.has(`${o}|${p}`));
    expect(missing, "junction rows missing").toEqual([]);

    const rns = JSON.parse(
      readFileSync(
        here(
          "../lab-management-system-shared/seeds/inspection_report_name_standards.json",
        ),
        "utf8",
      ),
    ) as Array<Record<string, unknown>>;
    const j1101 = rns.filter(
      (r) => r.report_name_code === "RN-110-1" && r.role === "JUDGMENT",
    );
    expect(j1101.length).toBe(1);
    expect(j1101[0]!.inspection_standard_code).toBe("GB 18242-2008");
    const noSpace = rns.filter((r) => r.inspection_standard_code === "GB18242-2008");
    expect(noSpace, "no-space superseded junction rows must be gone").toEqual([]);
  });
});
