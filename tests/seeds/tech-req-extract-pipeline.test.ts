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
  reportMeta: {},
};

const run = (m: unknown = baseManifest) => runExtract(validateManifest(m), corpus, seeds);

describe("runExtract prose 锚词表", () => {
  // 真实语料（corpus:dump）的叙述块词表是 "clause"（如 GB/T 23445-2009 全 72 块），
  // 引擎 prose 锚必须同时接受 "prose" 与 "clause" 两种 block_type——否则锚块唯一必红。
  const clauseCorpus: CorpusBlock[] = [
    {
      standard_no: "GB/T 9999-2026",
      block_type: "clause",
      clause_id: "6.2",
      page: 4,
      text: "6.2 产品物理力学性能应符合表1的要求。固体含量/% 70 70 70",
    },
  ];
  const clauseManifest: unknown = {
    ...(baseManifest as Record<string, unknown>),
    expectBlocks: 1,
    blockAnchors: [{ label: "c62", blockType: "prose", clauseId: "6.2" }],
    rows: [
      {
        param: "IP-9001",
        comparison: "≥",
        min: 70,
        unit: "%",
        clause: "表1",
        block: "c62",
        anchorContains: "固体含量",
      },
    ],
    rangeRows: [],
  };

  it("prose 锚（clauseId 匹配）定位 block_type=clause 块（真语料词表）", () => {
    const { candidates, audit, failed } = runExtract(
      validateManifest(clauseManifest),
      clauseCorpus,
      seeds,
    );
    expect(failed).toEqual([]);
    expect(audit.find((a) => a.name === "锚块唯一:c62")!.ok).toBe(true);
    expect(candidates).toHaveLength(1);
    expect(candidates[0]!.row.min_value).toBe(70);
    expect(candidates[0]!.row.source_page).toBe(4);
  });
});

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
    const c1 = candidates.find((c) => c.row.inspection_parameter_code === "IP-9001")!;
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

  it("①d 公式行发射：expression=comparison+formula 原文、min/max null、value_type formula（批R52-B：JC/T 746 承载力公式档形状）", () => {
    const m = JSON.parse(JSON.stringify(baseManifest)) as Record<string, unknown>;
    (m as { rows: Record<string, unknown>[] }).rows = [
      {
        param: "IP-9001",
        comparison: "≥",
        formula: "6b₁+200",
        valueType: "formula",
        unit: "N",
        clause: "表1",
        block: "p1",
        anchorContains: "云母",
      },
    ];
    (m as { rangeRows: unknown[] }).rangeRows = [];
    const { candidates: cs } = run(m);
    expect(cs).toHaveLength(1);
    const row = cs[0]!.row;
    expect(row.expression).toBe("≥6b₁+200");
    expect(row.value_type).toBe("formula");
    expect(row.min_value).toBeNull();
    expect(row.max_value).toBeNull();
    expect(row.target_value).toBe("");
    expect(row.unit).toBe("N");
    expect(row.comparison).toBe("≥");
  });

  it("①e 旧形状不回归：≥+min 数值行仍走 min 路径（公式分支不得吃掉常量档）", () => {
    const m = JSON.parse(JSON.stringify(baseManifest)) as Record<string, unknown>;
    (m as { rows: Record<string, unknown>[] }).rows = [
      {
        param: "IP-9001",
        comparison: "≥",
        min: 2500,
        unit: "kN",
        clause: "7.2",
        block: "p1",
        anchorContains: "抗压强度按表1",
      },
    ];
    const { candidates: cs } = run(m);
    expect(cs[0]!.row.expression).toBe("≥2500");
    expect(cs[0]!.row.min_value).toBe(2500);
    expect(cs[0]!.row.value_type).toBe("numeric");
  });

  it("①c judgmentMode 透传（批R40 描述性行：manual 行先例形状=eq+target_value+value_type string；缺省 automatic 不回归）", () => {
    const m = JSON.parse(JSON.stringify(baseManifest)) as Record<string, unknown>;
    (m as { rows: Record<string, unknown>[] }).rows = [
      {
        param: "IP-9001",
        comparison: "eq",
        target: "规定次数急冷急热循环后不出现炸裂、剥落及裂纹延长现象",
        valueType: "string",
        judgmentMode: "manual",
        clause: "表7",
        block: "p1",
        anchorContains: "抗压强度按表1",
      },
    ];
    const { candidates: cs } = run(m);
    expect(cs[0]!.row.judgment_mode).toBe("manual");
    expect(cs[0]!.row.target_value).toContain("不出现炸裂");
    // 缺省回归：不带 judgmentMode 仍 automatic
    const m2 = JSON.parse(JSON.stringify(m)) as { rows: Record<string, unknown>[] };
    delete m2.rows[0]!.judgmentMode;
    const { candidates: cs2 } = run(m2);
    expect(cs2[0]!.row.judgment_mode).toBe("automatic");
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
    (m as { rows: { anchorContains: string }[] }).rows[0]!.anchorContains =
      "语料里没有的锚";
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

// ===== 批2T3：预检与守门（全部落 audit，任一红 → failed 非空）=====
import { assertClean } from "../../src/lib/standard-gen/tech-req-extract-pipeline";

describe("runExtract 预检守门", () => {
  it("⑤全绿 fixture → failed 空 + assertClean 不抛", () => {
    const r = run();
    expect(r.failed).toEqual([]);
    expect(() => assertClean(r)).not.toThrow();
  });

  it("⑥增量批：std 现网已有行 → 现网零行红；声明 existingRowsOk 后全绿且候选照发（R30 首例）", () => {
    const seedsWithRows: SeedsSnapshot = {
      ...seeds,
      techReqs: [
        {
          inspection_object_code: "OBJ-X",
          inspection_parameter_code: "IP-9001",
          judgment_standard_code: "GB/T 9999-2026",
          expression: "≥999",
        },
      ],
    };
    const r0 = runExtract(validateManifest(baseManifest), corpus, seedsWithRows);
    expect(r0.failed).toContain("现网零行");
    const r1 = runExtract(
      validateManifest({
        ...(baseManifest as Record<string, unknown>),
        existingRowsOk: true,
      }),
      corpus,
      seedsWithRows,
    );
    expect(r1.failed).not.toContain("现网零行");
    expect(r1.failed).toEqual([]);
    expect(r1.candidates).toHaveLength(7);
  });

  it("①语料混入第二个 standard_no → 变体单一红（Review Focus 3）", () => {
    const mixed = [
      ...corpus,
      { ...corpus[0]!, standard_no: "GB/T 8888-2025", clause_id: "表9" },
    ];
    const r = runExtract(validateManifest(baseManifest), mixed, seeds);
    expect(r.audit.find((a) => a.name === "变体单一")!.ok).toBe(false);
    expect(r.failed).toContain("变体单一");
    expect(() => assertClean(r)).toThrow(/预检未过/);
  });

  it("②语料块数不符 → 红", () => {
    const fewer = corpus.slice(0, 1);
    const r = runExtract(validateManifest(baseManifest), fewer, seeds);
    expect(r.audit.find((a) => a.name === "语料块数")!.ok).toBe(false);
    expect(r.failed).toContain("语料块数");
  });

  it("③std 现网已有行 → 红（append-only 全新标）", () => {
    const s: SeedsSnapshot = {
      ...seeds,
      techReqs: [
        {
          judgment_standard_code: "GB/T 9999-2026",
          inspection_parameter_code: "IP-0001",
        },
      ],
    };
    const r = runExtract(validateManifest(baseManifest), corpus, s);
    expect(r.audit.find((a) => a.name === "现网零行")!.ok).toBe(false);
    expect(r.failed).toContain("现网零行");
  });

  it("④excluded 锚语料缺失 → 红（语料实证面）", () => {
    const m = JSON.parse(JSON.stringify(baseManifest)) as unknown;
    (m as { excluded: { label: string; reason: string }[] }).excluded = [
      { label: "语料里不存在的段", reason: "本标准不涉" },
    ];
    const r = run(m);
    expect(r.audit.find((a) => a.name === "excluded 锚:语料里不存在的段")!.ok).toBe(
      false,
    );
    expect(r.failed).toContain("excluded 锚:语料里不存在的段");
  });

  it("⑥JUDGMENT 推导=（对象×本标）唯一：多部判定标准并存 → 绿，本标缺挂 → 红", () => {
    const multi: SeedsSnapshot = {
      ...seeds,
      objStandards: [
        ...seeds.objStandards,
        {
          inspection_object_code: "OBJ-X",
          inspection_standard_code: "GB/T 7777-2020",
          role: "JUDGMENT",
        },
      ],
    };
    const r1 = runExtract(validateManifest(baseManifest), corpus, multi);
    expect(r1.audit.find((a) => a.name === "JUDGMENT 唯一")!.ok).toBe(true);
    expect(r1.failed).not.toContain("JUDGMENT 唯一");

    const absent: SeedsSnapshot = {
      ...seeds,
      objStandards: seeds.objStandards.filter(
        (s) => s.inspection_standard_code !== "GB/T 9999-2026",
      ),
    };
    const r2 = runExtract(validateManifest(baseManifest), corpus, absent);
    expect(r2.audit.find((a) => a.name === "JUDGMENT 唯一")!.ok).toBe(false);
    expect(r2.failed).toContain("JUDGMENT 唯一");
  });

  it("⑥b newCodes 码已入册 → 红（新码须 params 不在册）", () => {
    const m = JSON.parse(JSON.stringify(baseManifest)) as unknown;
    (m as { newCodes: { code: string; name: string }[] }).newCodes = [
      { code: "IP-9001", name: "已有码" },
    ];
    const r = run(m);
    expect(r.audit.find((a) => a.name === "新码不在册:IP-9001")!.ok).toBe(false);
    expect(r.failed).toContain("新码不在册:IP-9001");
  });

  it("⑥c 消费码 junction 缺行且未豁免 → 红", () => {
    const m = JSON.parse(JSON.stringify(baseManifest)) as unknown;
    (m as { paramNames: Record<string, string> }).paramNames = {
      "IP-9001": "抗压强度",
      "IP-9999": "无 junction 的码",
    };
    const r = run(m);
    expect(r.audit.find((a) => a.name === "junction 在册:IP-9999")!.ok).toBe(false);
    expect(r.failed).toContain("junction 在册:IP-9999");
  });

  it("⑥d junctionAbsentOk 豁免 → 不红", () => {
    const m = JSON.parse(JSON.stringify(baseManifest)) as unknown;
    (m as { paramNames: Record<string, string> }).paramNames = {
      "IP-9001": "抗压强度",
      "IP-9999": "无 junction 的码",
    };
    (m as { junctionAbsentOk: string[] }).junctionAbsentOk = ["IP-9999"];
    const r = run(m);
    expect(r.failed).toEqual([]);
  });
});

// ===== 批2T5：hooks 逃生舱（ctx）=====
import { createHookCtx } from "../../src/lib/standard-gen/tech-req-extract-pipeline";
import type { TechReqCandidate } from "../../src/lib/standard-gen/tech-req-gate";

describe("createHookCtx hooks 逃生舱", () => {
  const mkCtx = () => {
    const sink: { drafts: TechReqCandidate[]; audit: { name: string; ok: boolean }[] } = {
      drafts: [],
      audit: [],
    };
    const ctx = createHookCtx(validateManifest(baseManifest), corpus, seeds, sink);
    return { ctx, sink };
  };

  it("①addRow 带合法锚证据 → 候选落 sink.drafts 且字段面与声明行同构", () => {
    const { ctx, sink } = mkCtx();
    ctx.addRow({
      param: "IP-9001",
      comparison: "≥",
      min: 2500,
      unit: "kN",
      clause: "7.2",
      block: "p1",
      anchorContains: "抗压强度按表1",
    });
    expect(sink.drafts).toHaveLength(1);
    const row = sink.drafts[0]!.row as unknown as Record<string, unknown>;
    expect(row.inspection_parameter_code).toBe("IP-9001");
    expect(row.expression).toBe("≥2500");
    expect(row.judgment_mode).toBe("automatic");
    expect(row.verification_status).toBe("draft");
    expect(sink.audit.find((a) => a.name === "hooks 锚:IP-9001")!.ok).toBe(true);
  });

  it("②不带 anchorContains → audit 红 + 候选不落（Review Focus 5）", () => {
    const { ctx, sink } = mkCtx();
    ctx.addRow({
      param: "IP-9001",
      comparison: "≥",
      min: 2500,
      clause: "7.2",
      block: "p1",
      anchorContains: "",
    } as never);
    expect(sink.drafts).toHaveLength(0);
    expect(sink.audit.find((a) => a.name === "hooks 锚:IP-9001")!.ok).toBe(false);
  });

  it("③check(name, ok) 记审计；findBlock 按锚取块；checkAnchor 三证复用", () => {
    const { ctx, sink } = mkCtx();
    ctx.check("自定义检查", true);
    ctx.check("自定义坏检查", false);
    const b = ctx.findBlock((x) => x.block_type === "table", "t1");
    expect(b!.clause_id).toBe("表1");
    const ok = ctx.checkAnchor(corpus, b!, "42.5 普通", "IP-9001");
    expect(ok).toBe(true);
    expect(sink.audit.find((a) => a.name === "行串块内唯一:IP-9001")!.ok).toBe(true);
    expect(sink.audit.find((a) => a.name === "自定义坏检查")!.ok).toBe(false);
  });
});
