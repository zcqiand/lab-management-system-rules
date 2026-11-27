// 批2T7：护栏生成器纯函数 genGuardTest——fixture manifest+accepted → 生成的护栏
// 测试文本。golden 全等断言读 fixtures/tech-req-extract/golden-guard.test.ts（期望
// 产物，受 L1 prettier / L3 tsc 面覆盖；vitest 收集面对 fixtures .test.ts 关闭，
// 见 vitest.config exclude——golden 不是活测试，跑了必红：fixture 标准不在真种子）。
// 缺席行 throw / accepted 缺行: <limitKey>/（Review Focus 2 钉）。
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { genGuardTest } from "../../src/lib/standard-gen/techreq-guard-gen";
import { runExtract } from "../../src/lib/standard-gen/tech-req-extract-pipeline";
import { validateManifest } from "../../src/lib/standard-gen/tech-req-extract-manifest";
import type { TechReqSeedRow } from "../../src/lib/standard-gen/tech-req-gate";
import type { CorpusBlock } from "../../src/lib/standard-gen/tech-req-extract-pipeline";

const HERE = dirname(fileURLToPath(import.meta.url));
const corpus = JSON.parse(
  readFileSync(resolve(HERE, "fixtures/tech-req-extract/corpus.json"), "utf-8"),
) as CorpusBlock[];

// fixture seeds 与 pipeline 测试同款（IP-9001~9004 / OBJ-X / GB/T 9999-2026）
const seeds = {
  params: [
    { code: "IP-9001", name: "抗压强度" },
    { code: "IP-9002", name: "强度区间" },
    { code: "IP-9003", name: "细度" },
    { code: "IP-9004", name: "细度指标" },
  ],
  objParams: [
    { inspection_object_code: "OBJ-X", inspection_parameter_code: "IP-9001" },
    { inspection_object_code: "OBJ-X", inspection_parameter_code: "IP-9002" },
    { inspection_object_code: "OBJ-X", inspection_parameter_code: "IP-9003" },
    { inspection_object_code: "OBJ-X", inspection_parameter_code: "IP-9004" },
  ],
  objStandards: [
    {
      inspection_object_code: "OBJ-X",
      inspection_standard_code: "GB/T 9999-2026",
      role: "JUDGMENT",
    },
  ],
  techReqs: [],
};

const baseManifest: unknown = {
  batch: "批N",
  std: "GB/T 9999-2026",
  variant: "GB/T 9999-2026",
  like: "9999",
  expectBlocks: 2,
  obj: "OBJ-X",
  paramNames: {
    "IP-9001": "抗压强度",
    "IP-9002": "强度区间",
    "IP-9003": "细度",
    "IP-9004": "细度指标",
  },
  blockAnchors: [
    { label: "t1", blockType: "table", titleContains: "强度要求" },
    { label: "p1", blockType: "prose", clauseId: "7.2" },
  ],
  rows: [
    {
      param: "IP-9001",
      comparison: "≥",
      min: 2500,
      unit: "kN",
      clause: "7.2",
      block: "p1",
      anchorContains: "抗压强度按表1",
    },
    {
      param: "IP-9003",
      comparison: "≤",
      max: 1,
      unit: "MPa",
      clause: "7.3",
      block: "p1",
      anchorContains: "按附录A",
    },
    {
      param: "IP-9004",
      comparison: "<",
      normalize: "表值原文为 <（严格小于）",
      max: 5,
      unit: "MPa",
      clause: "表1",
      block: "t1",
      anchorContains: "细度指标",
    },
  ],
  rangeRows: [
    {
      param: "IP-9002",
      block: "t1",
      clause: "表1",
      unit: "MPa",
      combos: [
        { grade: "42.5", sieve: "", min: 10, max: 20, anchorContains: "42.5 普通" },
        { grade: "42.5", sieve: "P.O", min: 12, max: 22, anchorContains: "42.5 特殊" },
        { grade: "52.5", sieve: "", min: 15, max: 25, anchorContains: "52.5 普通" },
        { grade: "52.5", sieve: "P.O", min: 18, max: 28, anchorContains: "52.5 特殊" },
      ],
    },
  ],
  excluded: [],
  reportMeta: {
    summary: "表1 力学矩阵 + 7.2/7.3 条款单值行；表值 < 已按原文归一",
  },
  newCodes: [{ code: "IP-9050", name: "新参数" }],
  guardOverrides: [{ kind: "absent_junction", note: "IP-9050 无 junction（预留面）" }],
};

const m = validateManifest(baseManifest);

// fixture accepted = 引擎对 fixture 语料的产出（同款行造，plan T7 Interfaces）
const accepted: TechReqSeedRow[] = runExtract(m, corpus, seeds).candidates.map(
  (c) => c.row,
);

const goldenPath = resolve(HERE, "fixtures/tech-req-extract/golden-guard.test.ts");

describe("genGuardTest", () => {
  it("①生成物与 golden 文件全等", () => {
    const golden = readFileSync(goldenPath, "utf-8");
    expect(genGuardTest(m, accepted)).toBe(golden);
  });

  it("②accepted 缺 manifest 行 → throw 含 limitKey（Review Focus 2）", () => {
    const less = accepted.filter(
      (r) =>
        !(
          r.inspection_parameter_code === "IP-9002" &&
          r.grade === "42.5" &&
          r.sieve === "P.O"
        ),
    );
    expect(() => genGuardTest(m, less)).toThrow(/accepted 缺行:/);
  });

  it("③头注释段：batch/std/人裁摘要/纪律注记", () => {
    const out = genGuardTest(m, accepted);
    expect(out).toContain("批N · GB/T 9999-2026 技术要求护栏");
    expect(out).toContain("表1 力学矩阵");
    expect(out).toContain("HANDWRITTEN(SLOT)");
  });

  it("③total+全 OBJ 段", () => {
    const out = genGuardTest(m, accepted);
    expect(out).toContain("toHaveLength(7)");
    expect(out).toContain('"inspection_object_code"]).toBe(OBJ)');
  });

  it("③b增量批（existingRowsOk）：total 改批下限、全 OBJ 限批行子面（批R30 首例）", () => {
    const mi = validateManifest({
      ...(baseManifest as Record<string, unknown>),
      existingRowsOk: true,
    });
    const out = genGuardTest(mi, accepted);
    expect(out).toContain("toBeGreaterThanOrEqual(7)");
    expect(out).not.toContain("toHaveLength(7)");
    expect(out).toContain("const batchPicks = [");
    // 全 OBJ 不再整标循环（既有行可能是别的 obj）
    expect(out).not.toContain("for (const r of techReqs)");
  });

  it("③standards 在册段（JUDGMENT）", () => {
    const out = genGuardTest(m, accepted);
    expect(out).toContain('role"] === "JUDGMENT"');
  });

  it("③区间行 grade×sieve 逐格段", () => {
    const out = genGuardTest(m, accepted);
    expect(out).toContain('pick("IP-9002", "42.5", "", "P.O", "表1")');
    expect(out).toContain('min_value"]).toBe(12)');
    expect(out).toContain('expression"]).toBe("12~22")');
  });

  it("③单值行逐行段", () => {
    const out = genGuardTest(m, accepted);
    expect(out).toContain('pick("IP-9001", "", "", "", "7.2")');
    expect(out).toContain('expression"]).toBe("≥2500")');
    expect(out).toContain('comparison"]).toBe("≤")');
    expect(out).toContain('value_type"]).toBe("numeric")');
  });

  it("③newCodes params+junction 在册段", () => {
    const out = genGuardTest(m, accepted);
    expect(out).toContain('"IP-9050"');
    expect(out).toContain('"新参数"');
  });

  it("③guardOverrides 段（absent_junction note 面在产物）", () => {
    const out = genGuardTest(m, accepted);
    expect(out).toContain("IP-9050 无 junction（预留面）");
  });

  it("③pick 含 spec 键（spec 维度区分行不撞键——批R26 首航修正）", () => {
    const out = genGuardTest(m, accepted);
    expect(out).toContain('r["spec"] === spec &&');
    expect(out).toContain('pick("IP-9001", "", "", "", "7.2")');
  });
});
