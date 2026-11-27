// 批2T2：tech-req 抽取引擎——行发射与三证锚（spec §3.3/§4）。
// 引擎纯函数不打 live Weaviate：语料走合成 fixture（tests/seeds/fixtures/tech-req-extract/）。
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  squash,
  runExtract,
  type CorpusBlock,
  type SeedsSnapshot,
} from "../../src/lib/standard-gen/tech-req-extract-pipeline";
import { validateManifest } from "../../src/lib/standard-gen/tech-req-extract-manifest";

const HERE = dirname(fileURLToPath(import.meta.url));
const corpus = JSON.parse(
  readFileSync(resolve(HERE, "fixtures/tech-req-extract/corpus.json"), "utf-8"),
) as CorpusBlock[];

const seeds: SeedsSnapshot = {
  params: [
    { code: "IP-9001", name: "抗压强度" },
    { code: "IP-9002", name: "强度区间" },
    { code: "IP-9003", name: "细度" },
    { code: "IP-9004", name: "细度指标" },
  ],
  objParams: [{ inspection_object_code: "OBJ-X", inspection_parameter_code: "IP-9001" }],
  objStandards: [
    { inspection_object_code: "OBJ-X", inspection_standard_code: "GB/T 9999-2026", role: "JUDGMENT" },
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
  reportMeta: {},
};

const run = (m: unknown = baseManifest) => runExtract(validateManifest(m), corpus, seeds);

describe("squash", () => {
  it("⑤剥空白不改半全角字符（半角右括号保持）", () => {
    expect(squash("云母（按质量计)/%")).toBe("云母（按质量计)/%");
    expect(squash("a b\tc\nd")).toBe("abcd");
  });
});

describe("runExtract 行发射", () => {
  const { candidates } = run();

  it("①发射总数=3 单值+4 区间组合", () => {
    expect(candidates).toHaveLength(7);
  });

  it("①单值行候选字段逐项（obj/std/expression/哈希/模式/缺省空串）", () => {
    const p1 = corpus.find((b) => b.clause_id === "7.2")!;
    const expectedHash = createHash("sha256").update(p1.text).digest("hex").slice(0, 16);
    const c1 = candidates.find(
      (c) => c.row.inspection_parameter_code === "IP-9001",
    )!;
    expect(c1.row.inspection_object_code).toBe("OBJ-X");
    expect(c1.row.judgment_standard_code).toBe("GB/T 9999-2026");
    expect(c1.row.expression).toBe("≥2500");
    expect(c1.row.comparison).toBe("≥");
    expect(c1.row.min_value).toBe(2500);
    expect(c1.row.max_value).toBeNull();
    expect(c1.row.judgment_mode).toBe("automatic");
    expect(c1.row.verification_status).toBe("draft");
    expect(c1.row.source_hash).toBe(expectedHash);
    expect(c1.row.source_page).toBe(4);
    expect(c1.row.clause).toBe("7.2");
    expect(c1.row.unit).toBe("kN");
    expect(c1.row.brand).toBe("");
    expect(c1.row.model).toBe("");
    expect(c1.row.spec).toBe("");
    expect(c1.row.sieve).toBe("");
    expect(c1.row.grade).toBe("");
    expect(c1.row.conditions).toBe("");
    expect(c1.row.sort_order).toBe(0);
    expect(c1.row.created_at).toBe("");
    expect(c1.row.updated_at).toBe("");
    expect(c1.confidence).toBe("HIGH");
    // 占位三键=管线写入时分配（sort_order=0/created_at=updated_at="" 现行约定）

    const c2 = candidates.find((c) => c.row.inspection_parameter_code === "IP-9003")!;
    expect(c2.row.expression).toBe("≤1");
    expect(c2.row.max_value).toBe(1);
    expect(c2.row.min_value).toBeNull();
  });

  it("①b eq 形 expression=target_value", () => {
    const m = JSON.parse(JSON.stringify(baseManifest)) as Record<string, unknown>;
    (m as { rows: Record<string, unknown>[] }).rows = [
      {
        param: "IP-9001",
        comparison: "eq",
        target: "合格",
        valueType: "string",
        clause: "7.2",
        block: "p1",
        anchorContains: "抗压强度按表1",
      },
    ];
    const { candidates: cs } = run(m);
    expect(cs[0]!.row.expression).toBe("合格");
    expect(cs[0]!.row.value_type).toBe("string");
  });

  it("②区间行组 2×2 全发射、cmp=range、min≤max、grade/sieve 逐格", () => {
    const ranges = candidates.filter((c) => c.row.comparison === "range");
    expect(ranges).toHaveLength(4);
    for (const c of ranges) {
      expect(c.row.min_value!).toBeLessThanOrEqual(c.row.max_value!);
      expect(c.row.expression).toBe(`${c.row.min_value}~${c.row.max_value}`);
      expect(c.row.unit).toBe("MPa");
      expect(c.row.clause).toBe("表1");
    }
    const cell = ranges.find((c) => c.row.grade === "42.5" && c.row.sieve === "P.O")!;
    expect(cell.row.min_value).toBe(12);
    expect(cell.row.max_value).toBe(22);
    expect(cell.row.source_page).toBe(3);
  });

  it("③三证锚审计项在 audit 且 ok（块唯一/块内唯一/全语料唯一）", () => {
    const { audit } = run();
    const names = audit.map((a) => a.name);
    expect(audit.find((a) => a.name === "锚块唯一:t1")!.ok).toBe(true);
    expect(audit.find((a) => a.name === "锚块唯一:p1")!.ok).toBe(true);
    expect(audit.find((a) => a.name === "行串块内唯一:IP-9001")!.ok).toBe(true);
    expect(audit.find((a) => a.name === "行串全语料唯一:IP-9001")!.ok).toBe(true);
    expect(names.length).toBeGreaterThan(0);
  });

  it("③b 锚命中失败 → audit 红 + 候选不产出（审计红不产出）", () => {
    const m = JSON.parse(JSON.stringify(baseManifest)) as unknown;
    ((m as { rows: { anchorContains: string }[] }).rows)[0]!.anchorContains = "语料里没有的锚";
    const { candidates: cs, audit, failed } = run(m);
    expect(cs.find((c) => c.row.inspection_parameter_code === "IP-9001")).toBeUndefined();
    expect(audit.find((a) => a.name === "行串块内唯一:IP-9001")!.ok).toBe(false);
    expect(failed).toContain("行串块内唯一:IP-9001");
  });

  it("④normalize 依据文本进行 remark 尾部且发射面归一 ≤", () => {
    const c = candidates.find((c) => c.row.inspection_parameter_code === "IP-9004")!;
    expect(c.row.comparison).toBe("≤");
    expect(c.row.expression).toBe("≤5");
    expect(c.row.remark.endsWith("表值原文为 <（严格小于）")).toBe(true);
  });
});
