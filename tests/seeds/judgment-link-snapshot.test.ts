// REQ-2026-039 T1：判定挂链快照护栏（先红后绿，2026-11-16）。
// 真源：shared/docs/requirements/REQ-2026-039-standard-kind.md
//   §4 清洗清单（17 条假 JUDGMENT 链：16 删 1 翻转）+ §5 补链清单（+2 JUDGMENT）
//   + §8 二轮洗链（T1.5：TESTING 面镜像错挂，30 删 2 翻转）。
// 五断言：
//  ① 不变量：每条判定行 (object, judgmentStandardCode) ∈ JUDGMENT 链集合
//    ∪ 例外集（批AG 起为空——§5 两版本错位例外已升格真链入锚）。
//  ② JUDGMENT 链全集合 == 快照锚 EXPECTED_JUDGMENT_STANDARDS（103 对，写死在测试内；
//    T1 后 104 + §8.2 翻转 2 + 批AG 归一 2；批R19 废止退役 −6 = 102；批R27
//    GB 55030-2022 @ P5 挂链 +1 = 103）。
//  ③ 四个代表方法标准零 JUDGMENT 链（GB/T 1346-2024 / GB/T 17671-2021 /
//    JTG 3420-2020 / GB/T 228.1-2021，跨全量 object 扫）。
//  ④ 全量挂链总行数 == 193（沿革：194 + 批R3 P2×
//    GB 13788-2024 TESTING 补链 1 → 195 + 批M 补链 4 → 199 + 批CE8 补链 1
//    → 200；批R19 废止退役 8 部 → 192；批R27 GB 55030-2022 @ P5 JUDGMENT 挂链
//    +1 → 193；原 GBJ 82-85 @ P5 翻转钉锚随批R19 废止链删除退役）。
//  ⑤ §8.6 不变量：TESTING 链上零 verdict 标准——每条 TESTING 链 standard ∈
//    method 集合（40 条，草案机械生成内联钉锚）∪ 白名单（5 条，§8.3 + 批R2
//    JGJ 107-2016 + 批R3 GB 13788-2024 双链）∪ 版本错位例外（GB/T 50082-2009，
//    §5 同源挂账）。
//    §8.2 两翻转行恰 1 条链且 role=JUDGMENT（原位 UPDATE 非增删）。
// EXPECTED_JUDGMENT_STANDARDS 导出供 T4 探针消费同源集合。
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const here = (rel: string) => resolve(HERE, "../..", rel);

type Row = Record<string, unknown>;

const sharedSeeds = (file: string) =>
  JSON.parse(
    readFileSync(here(`../lab-management-system-shared/seeds/${file}`), "utf8"),
  ) as Row[];

const objectStandards = sharedSeeds("inspection_object_standards.json");
const techReqs = sharedSeeds("inspection_technical_requirements.json");

// 快照锚：REQ-2026-039 §4/§5 一轮 + §8 二轮执行后的预期 JUDGMENT 链集合
// （104 对 + §8.2 翻转 2 = 106 对，按 object 再 standard 排序；批AG 归一 2
// = 108 对；批R19 废止退役 6 部废止码 JUDGMENT 链删除 = 102 对；
// 人批件锚定，改锚须回 REQ 走人批）。
export const EXPECTED_JUDGMENT_STANDARDS: Array<[string, string]> = [
  ["OBJ-SP01-P1", "GB 175-2023"],
  ["OBJ-SP01-P1", "GB/T 200-2025"],
  ["OBJ-SP01-P1", "GB/T 2015-2017"],
  ["OBJ-SP01-P1", "GB/T 21372-2024"],
  ["OBJ-SP01-P1", "GB/T 3183-2025"],
  ["OBJ-SP01-P1", "JC/T 600-2010"],
  ["OBJ-SP01-P1", "TB 10424-2018"],
  ["OBJ-SP01-P1", "TB∕T 3275-2018"],
  ["OBJ-SP01-P10-waterproof-membrane", "GB 12952-2011"], // 批R34 防水族批1（表2 pg5 九行导面）
  ["OBJ-SP01-P10-waterproof-membrane", "GB 18173.1-2012"], // 批R34 防水族批2（表5/表6 六八行导面，片材绑卷材人裁）
  ["OBJ-SP01-P10-waterproof-membrane", "GB 18242-2008"], // 批R34 批8（表2 三三行导面；双码形并存人裁——legacy 无空格 GB18242-2008 壳不动）
  ["OBJ-SP01-P10-waterproof-membrane", "GB 18967-2009"],
  ["OBJ-SP01-P10-waterproof-membrane", "GB 50208-2011"],
  ["OBJ-SP01-P10-waterproof-membrane", "GB 55030-2022"],
  ["OBJ-SP01-P10-waterproof-membrane", "GB/T 18242-2025"],
  ["OBJ-SP01-P10-waterproof-membrane", "GB/T 326-2007"],
  ["OBJ-SP01-P10-waterproof-membrane", "GB18242-2008"],
  ["OBJ-SP01-P10-waterproof-membrane", "GB18243-2008"],
  ["OBJ-SP01-P10-waterproof-coating", "GB 18445-2012"], // 批R34 防水族批3（表1 涂料面 13 行，人裁① C 类绑涂料）
  ["OBJ-SP01-P10-waterproof-coating", "GB 50208-2011"], // 批R45 防水域缺导入批（表A.2.1 浸水168h 两行挂链维护自动补）
  ["OBJ-SP01-P10-sealing-and-other-waterproofing-materials", "GB 18445-2012"], // 批R34 防水族批3（表2 防水剂面 10 行，人裁① A 类「其他」兜底）
  ["OBJ-SP01-P10-sealing-and-other-waterproofing-materials", "GB 50208-2011"], // 批R45 防水域缺导入批（表A.3.2/A.4.3 四行挂链维护自动补）
  ["OBJ-SP01-P10-sealing-and-other-waterproofing-materials", "JC/T 483-2022"], // 批R54 密封胶拉伸粘结性批（表3 应用性能 Q+G 全 6 行，人裁 2026-12-01；standards 行+JUDGMENT junction 随批手写注册）
  ["OBJ-SP01-P4", "JG/T 169-2016"], // 批R55 墙板四参数批（表6 物理力学性能 19 行，15762 挂账补灌到位随批；standards 行+JUDGMENT junction 随批手写注册）
  ["OBJ-SP01-P10-waterproof-coating", "GB/T 19250-2013"], // 批R34 防水族批4（表1-3 涂料面 58 行，人裁① 零树变更）
  ["OBJ-SP01-P10-waterproof-coating", "GB/T 23445-2009"], // 批R34 防水族批5（表1 涂料面 43 行，人裁① 零树变更）
  ["OBJ-SP01-P10-waterproof-membrane", "GB/T 23457-2017"], // 批R34 防水族批6（表2 面双版入库，人裁①③ 零树变更）
  ["OBJ-SP01-P10-waterproof-membrane", "GB/T 23457-2025"], // 批R34 防水族批6（表2 面双版入库，人裁①③ 零树变更）
  ["OBJ-SP01-P10-sealing-and-other-waterproofing-materials", "JC/T 984-2011"], // 批R34 防水族批7（表1 全可判读面 30 行，人裁①「其他」兜底零树变更）
  ["OBJ-SP01-P10-sealing-and-other-waterproofing-materials", "GB 18173.4-2010"],
  ["OBJ-SP01-P10-sealing-and-other-waterproofing-materials", "GB/T 18173.2-2014"],
  ["OBJ-SP01-P10-sealing-and-other-waterproofing-materials", "GB/T 18173.3-2014"],
  ["OBJ-SP01-P10-sealing-and-other-waterproofing-materials", "GB/T 31061-2014"],
  ["OBJ-SP01-P10-waterproof-coating", "JC/T 408-2005"],
  ["OBJ-SP01-P10-waterproof-coating", "JC/T 864-2023"],
  // 批R34人裁1（2026-11-29）：⑦ RN-110-4 判定依据挂 GB/T 18173.2-2014（JUDGMENT），
  // 对象链背书随批（shared report-name-standards-links 护栏要求）
  ["OBJ-SP01-P10-waterproof-coating", "GB/T 18173.2-2014"],
  // 批R34人裁1：⑤ RN-105-3 判定依据改挂 JGJ 63-2006，对象链背书随批
  ["OBJ-SP01-P5", "JGJ 63-2006"],
  // 批R34人裁1：⑦ RN-103-5 判定依据挂 GB/T 17431.1-2010，对象链背书随批
  ["OBJ-SP01-P3-lightweight-aggregate", "GB/T 17431.1-2010"],
  // 批R34人裁1：⑦ RN-104-3 判定依据挂 GB/T 21149-2019，对象链背书随批
  ["OBJ-SP01-P4", "GB/T 21149-2019"],
  ["OBJ-SP01-P13", "GB/T 50081-2019"],
  ["OBJ-SP01-P15", "GB/T 50081-2019"],
  ["OBJ-SP01-P2", "GB 13788-2024"],
  ["OBJ-SP01-P2", "GB 1499.1-2024"],
  ["OBJ-SP01-P2", "GB 1499.2-2024"],
  ["OBJ-SP01-P2", "GB 50204-2015"],
  ["OBJ-SP01-P2", "GB 55008-2021"],
  ["OBJ-SP01-P2", "GB/T 20065-2016"],
  ["OBJ-SP01-P2", "JG/T 163-2013"],
  ["OBJ-SP01-P2", "JGJ 107-2016"],
  ["OBJ-SP01-P2", "JGJ 18-2012"],
  ["OBJ-SP01-P3-coarse-aggregate", "GB 6566-2010"],
  ["OBJ-SP01-P3-coarse-aggregate", "GB/T 14685-2022"],
  ["OBJ-SP01-P3-coarse-aggregate", "JGJ 52-2006"],
  ["OBJ-SP01-P3-coarse-aggregate", "TB 10424-2018"],
  ["OBJ-SP01-P3-coarse-aggregate", "TB∕T 3275-2018"],
  ["OBJ-SP01-P3-fine-aggregate", "GB 55008-2021"],
  ["OBJ-SP01-P3-fine-aggregate", "GB 6566-2010"],
  ["OBJ-SP01-P3-fine-aggregate", "GB/T 14684-2022"],
  ["OBJ-SP01-P3-fine-aggregate", "JG/T 494-2016"],
  ["OBJ-SP01-P3-fine-aggregate", "JGJ 52"], // 批AG 既有缺链随批归一（同上）
  ["OBJ-SP01-P3-fine-aggregate", "JGJ 52-2006"],
  ["OBJ-SP01-P3-fine-aggregate", "TB 10424-2018"],
  ["OBJ-SP01-P3-fine-aggregate", "TB∕T 3275-2018"],
  ["OBJ-SP01-P4", "GB/T 11945-2019"],
  ["OBJ-SP01-P4", "GB/T 11968-2020"],
  ["OBJ-SP01-P4", "GB/T 13544-2011"],
  ["OBJ-SP01-P4", "GB/T 13545 - 2014"],
  ["OBJ-SP01-P4", "GB/T 15762-2020"],
  ["OBJ-SP01-P4", "GB/T 21144-2023"],
  ["OBJ-SP01-P4", "GB/T 24492-2009"],
  ["OBJ-SP01-P4", "JC/T 746-2023"], // 批R39 改绑入库 + 批R51 2026-12-01 作废处置人裁=升级 2007→2023（语料 172 块全标在库）
  ["OBJ-SP01-P4", "GB/T 25779 - 2010"],
  ["OBJ-SP01-P4", "GB/T 26538-2011"],
  ["OBJ-SP01-P4", "GB/T 5101-2017"],
  ["OBJ-SP01-P4", "NY/T 671-2025"],
  ["OBJ-SP01-P5", "GB 50119-2013"],
  ["OBJ-SP01-P5", "GB/T 50081-2019"],
  // 批AG 既有缺链随批归一（管线 JUDGMENT 维护补入；原 §5 例外钉锚升格为真链）
  ["OBJ-SP01-P5", "GB/T 50082-2009"],
  // 批R27：GB 55030-2022 表4.2.3 导面随批挂链（挂账 93 收口，人批 2026-11-27）
  ["OBJ-SP01-P5", "GB 55030-2022"],
  // 批R37 升版批：GB 23439-2009 → GB/T 23439-2017（升版常设令，语料 107 块已灌）
  ["OBJ-SP01-P6", "GB/T 23439-2017"],
  ["OBJ-SP01-P6", "GB 50119-2013"],
  ["OBJ-SP01-P6", "GB 8076-2008"],
  ["OBJ-SP01-P6", "GB/T 50081-2019"],
  ["OBJ-SP01-P7", "GB 6566-2010"],
  ["OBJ-SP01-P7", "GB/T 1596-2017"],
  ["OBJ-SP01-P7", "GB/T 18046-2017"],
  ["OBJ-SP01-P7", "GB/T 50081-2019"],
  ["OBJ-SP01-P7", "GB/T 51003-2014"],
  ["OBJ-SP01-P7", "JTG F40-2004"],
  ["OBJ-SP01-P7", "TB∕T 3275-2018"],
  ["OBJ-SP01-P8", "GB/T 25181-2019"],
  ["OBJ-SP01-P9", "JTG 3430-2020"],
  ["OBJ-SP02-P1", "GB/T 50081-2019"],
  ["OBJ-SP02-P2", "GB 1499.2-2024"],
  ["OBJ-SP02-P4", "GB/T 50081-2019"],
  ["OBJ-SP02-P6", "GB/T 50081-2019"],
  ["OBJ-SP02-P7", "GB/T 50081-2019"],
  ["OBJ-SP05-P1", "GB/T 50081-2019"],
  ["OBJ-SP05-P10", "GB/T 50081-2019"],
  ["OBJ-SP05-P11-thermal-insulation-material", "GB/T 50081-2019"],
  ["OBJ-SP05-P11-radiator", "GB/T 50081-2019"],
  ["OBJ-SP05-P11-fan-coil-unit", "GB/T 50081-2019"],
  ["OBJ-SP05-P12-luminaire", "GB/T 50081-2019"],
  ["OBJ-SP05-P12-lighting-source", "GB/T 50081-2019"],
  ["OBJ-SP05-P12-equipment", "GB/T 50081-2019"],
  ["OBJ-SP05-P13-solar-photovoltaic-power-system", "GB/T 50081-2019"],
  ["OBJ-SP05-P13-solar-photovoltaic-module", "GB/T 50081-2019"],
  ["OBJ-SP05-P13-solar-collecting-system", "GB/T 50081-2019"],
  ["OBJ-SP05-P13-solar-collector", "GB/T 50081-2019"],
  ["OBJ-SP05-P2", "GB/T 50081-2019"],
  ["OBJ-SP05-P3", "GB/T 50081-2019"],
  ["OBJ-SP05-P4", "GB/T 50081-2019"],
  ["OBJ-SP05-P5", "GB/T 50081-2019"],
  ["OBJ-SP05-P6", "GB/T 50081-2019"],
  ["OBJ-SP05-P7", "GB/T 50081-2019"],
  ["OBJ-SP05-P8", "GB/T 50081-2019"],
  ["OBJ-SP05-P9", "GB/T 50081-2019"],
  ["OBJ-SP07-P2", "GB 50208-2011"], // 批R45 防水域缺导入批（表A.4.3 渗透系数 3 行挂链维护自动补）
  ["OBJ-SP07-P11", "GB 1499.2-2024"],
  ["OBJ-SP07-P14", "GB/T 50081-2019"],
  ["OBJ-SP07-P8", "GB/T 50081-2019"],
  ["OBJ-SP07-P9", "GB 175-2023"],
  ["OBJ-SP08-P5", "GB/T 50081-2019"],
];

// §5 版本错位显式例外——批AG 两对已由管线 JUDGMENT 维护升格为真链入锚
//（106→108 对），例外集随之清空；历史语义见上锚注释。
const EXCEPTION_PAIRS: Array<[string, string]> = [];

const judgmentPairs = objectStandards
  .filter((r) => r.role === "JUDGMENT")
  .map(
    (r) =>
      [r.inspection_object_code as string, r.inspection_standard_code as string] as [
        string,
        string,
      ],
  );
const judgmentSet = new Set(judgmentPairs.map(([o, s]) => `${o}|${s}`));
const exceptionSet = new Set(EXCEPTION_PAIRS.map(([o, s]) => `${o}|${s}`));
const expectedSet = new Set(EXPECTED_JUDGMENT_STANDARDS.map(([o, s]) => `${o}|${s}`));

describe("REQ-2026-039 T1: judgment link snapshot guard", () => {
  it("invariant: every judgment row's (object, judgmentStandardCode) has a JUDGMENT link or a pinned exception", () => {
    const violations = techReqs
      .map(
        (r) =>
          [r.inspection_object_code as string, r.judgment_standard_code as string] as [
            string,
            string,
          ],
      )
      .filter(
        ([o, s]) => !judgmentSet.has(`${o}|${s}`) && !exceptionSet.has(`${o}|${s}`),
      );
    expect(
      violations,
      `judgment rows without JUDGMENT link: ${violations.map(([o, s]) => `${o} x ${s}`).join("; ")}`,
    ).toEqual([]);
  });

  it("JUDGMENT link set equals the post-clean snapshot anchor (122 pairs)", () => {
    // 批R34 批2 +1（OBJ-SP01-P10-waterproof-membrane × GB 18173.1-2012 JUDGMENT）→ 104→105
    // 批R34 批4 +1（涂料 × 19250，人裁① 零树变更）→ 107→108
    // 批R34 批5 +1（涂料 × 23445，人裁① 零树变更）→ 108→109
    // 批R34 批6 +2（卷材 × 23457 双版，人裁①③ 零树变更）→ 109→111
    // 批R34 批7 +1（兜底「其他」× JC/T 984-2011，人裁① 零树变更）→ 111→112
    // 批R34 批8 +1（卷材 × GB 18242-2008，人裁① 零树变更；legacy GB18242-2008 链 R14 保留在册不动）→ 112→113
    // 批R34人裁1 +4（⑤ JGJ 63 @ P5、⑦ 17431.1 @ P3-轻集料、21149 @ P4、18173.2 @ 涂料，
    // 判定依据挂链对象链背书随批）→ 113→117
    // 批R45 +3（50208 @ 涂料/密封材料/SP07-P2 土工，GB 50208 表A.2.1/A.3.2/A.4.3 导面
    // 挂链维护自动补）→ 117→120
    // 批R54 +1（JC/T 483-2022 @ 密封材料，表3 Q+G 全 6 行导面随批注册）→ 120→121
    // 批R55 +1（JG/T 169-2016 @ P4 墙板，表6 四参数 19 行导面随批注册）→ 121→122
    expect(EXPECTED_JUDGMENT_STANDARDS.length, "anchor size").toBe(123);
    const extra = judgmentPairs.filter(([o, s]) => !expectedSet.has(`${o}|${s}`));
    const missing = EXPECTED_JUDGMENT_STANDARDS.filter(
      ([o, s]) => !judgmentSet.has(`${o}|${s}`),
    );
    expect(
      extra,
      `fake JUDGMENT links still present: ${extra.map(([o, s]) => `${o} x ${s}`).join("; ")}`,
    ).toEqual([]);
    expect(
      missing,
      `required JUDGMENT links missing: ${missing.map(([o, s]) => `${o} x ${s}`).join("; ")}`,
    ).toEqual([]);
    expect(new Set(judgmentPairs.map(([o, s]) => `${o}|${s}`)).size).toBe(
      judgmentPairs.length,
    );
  });

  it("four representative method standards carry zero JUDGMENT links across all objects", () => {
    for (const std of [
      "GB/T 1346-2024",
      "GB/T 17671-2021",
      "JTG 3420-2020",
      "GB/T 228.1-2021",
    ]) {
      const hits = judgmentPairs.filter(([, s]) => s === std);
      expect(hits, `${std} must have zero JUDGMENT links`).toEqual([]);
    }
  });

  it("total link rows pinned 213 (批R19 废止退役 200−8 + 批R27 挂链 +1 + 批R34批8 +1 + 批R34人裁1 背书 +4 + 批R39 改绑批 JC/T 746 @ P4 +1 + 批R45 防水域 GB 50208 @ 涂料/密封材料/SP07-P2 +3 + 批R54 JC/T 483-2022 @ 密封材料 +1 + 批R55 JG/T 169-2016 @ P4 +1)", () => {
    // 沿革：194 → 批R3 补链 1 → 195 → 批M 补链 4 → 199 → 批CE8 补链 1 → 200
    // → 批R19（2026-11-26 人裁）8 部废止标准挂链行删除 → 192
    // → 批R27（2026-11-27 人批）GB 55030-2022 @ P5 JUDGMENT 挂链 +1 → 193。
    // 原 ④ 钉锚（GBJ 82-85 @ P5 恰 1 链 role=TESTING）随该废止链删除退役。
    // 批R34 批2 +1 → 195
    // 批R34 批4 +1（GB/T 19250-2013 JUDGMENT：涂料，人裁① 零树变更）→ 198
    // 批R34 批5 +1（GB/T 23445-2009 JUDGMENT：涂料，人裁① 零树变更）→ 199
    // 批R34 批6 +2（GB/T 23457-2017/2025 JUDGMENT：卷材，人裁①③ 零树变更）→ 201
    // 批R34 批7 +1（JC/T 984-2011 JUDGMENT：兜底「其他」，人裁① 零树变更）→ 202
    // 批R34 批8 +1（GB 18242-2008 JUDGMENT：卷材，人裁① 零树变更）→ 203
    // 批R34人裁1 +4（⑤⑦ 判定依据挂链对象链背书：JGJ 63 @ P5、17431.1 @ P3-轻集料、
    // 21149 @ P4、18173.2 @ 涂料）→ 207
    // 批R45 +3（GB 50208-2011 @ 涂料/密封材料/SP07-P2，导面挂链维护自动补）→ 211
    // 批R54 +1（JC/T 483-2022 @ 密封材料 JUDGMENT，随批手写注册）→ 212
    // 批R55 +1（JG/T 169-2016 @ P4 墙板 JUDGMENT，随批手写注册）→ 213
    expect(objectStandards.length, "total object-standards rows").toBe(213);
  });

  it("invariant: every TESTING link's standard is a method standard or a whitelist dual-chain standard", () => {
    const allowed = new Set([
      ...METHOD_TESTING_STANDARDS,
      ...WHITELIST_DUAL_CHAIN_STANDARDS,
      // 版本错位挂账例外（§5 同源）：calc 行引用旧版 50082-2009，字典只有
      // 50082-2024——批R2 补链把既有真实关系带入挂链表，版本归一另批（账 21）。
      "GB/T 50082-2009",
    ]);
    const violations = objectStandards
      .filter((r) => r.role === "TESTING")
      .map(
        (r) => [r.inspection_object_code, r.inspection_standard_code] as [string, string],
      )
      .filter(([, s]) => !allowed.has(s));
    expect(
      violations,
      `verdict standards on TESTING links: ${violations.map(([o, s]) => `${o} x ${s}`).join("; ")}`,
    ).toEqual([]);
  });

  it("flipped verdict standards (GB/T 21372-2024 @ P1, GB/T 51003-2014 @ P7): exactly 1 link each, role JUDGMENT (in-place UPDATE)", () => {
    for (const [objectCode, std] of [
      ["OBJ-SP01-P1", "GB/T 21372-2024"],
      ["OBJ-SP01-P7", "GB/T 51003-2014"],
    ] as Array<[string, string]>) {
      const links = objectStandards.filter(
        (r) =>
          r.inspection_object_code === objectCode && r.inspection_standard_code === std,
      );
      expect(links.length, `${std} @ ${objectCode} link count`).toBe(1);
      expect(links[0]!.role, `${std} @ ${objectCode} flipped role`).toBe("JUDGMENT");
    }
  });
});

// §8.6#2 防复发不变量的钉锚集合：
// method 集合（38 条，批R19 废止退役 GB/T 531.1-2008 / GBJ 82-85 后）——
// 机械真源 _work/standard-kind-draft.md（草案 kind=method 行），
// 由 _work/compute-t1_5-deletions.py 机械生成内联。
export const METHOD_TESTING_STANDARDS: ReadonlySet<string> = new Set([
  "GB/T 10294-2008",
  "GB/T 11969-2020",
  "GB/T 1345-2026",
  "GB/T 1346-2024",
  "GB/T 16777-2008",
  "GB/T 176-2025",
  "GB/T 17671-2021",
  "GB/T 208-2014",
  "GB/T 21839-2019",
  "GB/T 228.1-2021",
  "GB/T 232-2024",
  "GB/T 2419-2005",
  "GB/T 2542-2012",
  "GB/T 2651-2023",
  "GB/T 2653-2026",
  "GB/T 28900",
  "GB/T 28900-2022",
  "GB/T 328.10-2007",
  "GB/T 328.11-2007",
  "GB/T 328.14-2007",
  "GB/T 328.18-2007",
  "GB/T 328.20-2007",
  "GB/T 328.26-2007",
  "GB/T 328.4-2007",
  "GB/T 328.8-2007",
  "GB/T 39693.4-2025",
  "GB/T 4111-2013",
  "GB/T 42901-2023",
  "GB/T 50082-2024",
  "GB/T 50123-2019",
  "GB/T 528-2009",
  "GB/T 8074-2008",
  "JGJ/T 27-2014",
  "JGJ/T 70-2009",
  "JTG 3420-2020",
  "JTG 3432-2024",
  "JTG 3441-2024",
  "SL/T 352-2020",
]);

// §8.3 白名单：双链混合型（方法名实锤 + 判定/计算行真实，机械推定误分类）。
// 批R2 增补 JGJ 107-2016：接头验收判定面（表3.0.5/3.0.7，JUDGMENT 链已在锚内）
// 与试验方法面（附录A，批R2 calc 三行 TESTING）真双链——限值矩阵挂账 RA-J1/J2。
// 批R3 增补 GB 13788-2024：冷轧带肋钢筋产品标准——判定链（JUDGMENT 链已在锚内）
// 与试验方法面（表4 重量偏差→7.5 本标准，批R3 calc 一行 TESTING）真双链——
// 表2 力学性能矩阵 OCR 塌缩挂账 RA-13788-1。
export const WHITELIST_DUAL_CHAIN_STANDARDS: ReadonlySet<string> = new Set([
  "GB/T 50081-2019",
  "JTG 3430-2020",
  "JGJ 52-2006",
  "JGJ 107-2016",
  "GB 13788-2024",
  // 2026-11-19 批CE8：判定（CE7 tech-req）+试验（IP-0568 总量合成 calc 行，
  // 7.3 锚「按 GB/T 176 进行」）真双链
  "GB/T 1596-2017",
  // 2026-11-27 批R31：判定链（快照锚 OBJ-SP01-P3-fine-aggregate @ 494）+试验方法面
  // （检测依据 494 → 14684-2011 引用展开 calc 12 行，testing_standard_code=494
  // 字面匹配）真双链——公式真源 14684-2011 注日期冻结（R31 护栏在册）
  "JG/T 494-2016",
  // 2026-11-28 批R33：calc 回补批桶A——判值标=公式真源同标（产品标判定面+
  // 本标试验方法/附录公式章，13788 同形产品标双链）；钉值/回归锚 R33-b1-calc-backfill
  // 护栏在册（人批四裁：挂判值标+全量一批）
  "GB 1499.2-2024", // P2 钢筋：表4/6.2.2/附录A/B/7.3 calc 六行
  "GB/T 51003-2014", // P7 掺合料：附录A/B/C/D/E calc 八行
  "GB/T 18242-2025", // P10 防水卷材：7.18 calc 一行
]);
