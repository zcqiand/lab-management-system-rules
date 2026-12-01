// 批2T1：tech-req 抽取清单 schema+校验（spec 2026-11-27-techreq-extract-tooling-design §3.2）。
// 纯函数校验器——坏清单 throw Error（message 带 `manifest: ` 前缀与具体字段名）。
import { describe, expect, it } from "vitest";
import { validateManifest } from "../../src/lib/standard-gen/tech-req-extract-manifest";

const baseManifest = {
  batch: "批N",
  std: "GB/T 9999-2026",
  variant: "GB/T 9999-2026",
  like: "9999",
  expectBlocks: 2,
  obj: "OBJ-X",
  paramNames: { "IP-9001": "抗压强度" },
  blockAnchors: [
    { label: "t1", blockType: "table", titleContains: "强度" },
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
      anchorContains: "抗压强度",
    },
  ],
  rangeRows: [],
  excluded: [{ label: "老化", reason: "本标准不涉" }],
  reportMeta: {},
};

describe("validateManifest 合法面", () => {
  it("①合法最小清单（table 锚+prose 锚+单值行+excluded）通过且回读字段", () => {
    const m = validateManifest(baseManifest);
    expect(m.batch).toBe("批N");
    expect(m.std).toBe("GB/T 9999-2026");
    expect(m.blockAnchors).toHaveLength(2);
    expect(m.rows).toHaveLength(1);
    expect(m.excluded[0]!.label).toBe("老化");
  });

  it("①b 合法区间行组（combo min<max+锚）通过", () => {
    const m = validateManifest({
      ...baseManifest,
      rangeRows: [
        {
          param: "IP-9001",
          block: "t1",
          clause: "表1",
          unit: "MPa",
          combos: [{ grade: "42.5", sieve: "", min: 1, max: 5, anchorContains: "42.5" }],
        },
      ],
    });
    expect(m.rangeRows[0]!.combos).toHaveLength(1);
  });

  it("①c 合法公式行（formula+valueType=formula，min/max 缺省）通过且回读 formula（批R52-B）", () => {
    const m = validateManifest({
      ...baseManifest,
      rows: [
        {
          param: "IP-9001",
          comparison: "≥",
          formula: "6b₁+200",
          valueType: "formula",
          unit: "N",
          clause: "表1",
          block: "t1",
          anchorContains: "x",
        },
      ],
    });
    expect(m.rows[0]!.formula).toBe("6b₁+200");
    expect(m.rows[0]!.valueType).toBe("formula");
    expect(m.rows[0]!.min).toBeUndefined();
    expect(m.rows[0]!.max).toBeUndefined();
  });
});

describe("validateManifest 非法面", () => {
  it("②行 block 引用悬空 label → throw 含 block 字段名", () => {
    expect(() =>
      validateManifest({
        ...baseManifest,
        rows: [
          {
            param: "IP-9001",
            comparison: "≥",
            min: 1,
            clause: "7.2",
            block: "不存在的锚",
            anchorContains: "x",
          },
        ],
      }),
    ).toThrow(/manifest: .*block/);
  });

  it("②b 区间行 block 悬空同面", () => {
    expect(() =>
      validateManifest({
        ...baseManifest,
        rangeRows: [
          {
            param: "IP-9001",
            block: "幽灵",
            clause: "表1",
            unit: "MPa",
            combos: [{ grade: "A", sieve: "", min: 1, max: 5, anchorContains: "A" }],
          },
        ],
      }),
    ).toThrow(/manifest: .*block/);
  });

  it("③comparison '<' 无 normalize → throw 含 normalize", () => {
    expect(() =>
      validateManifest({
        ...baseManifest,
        rows: [
          {
            param: "IP-9001",
            comparison: "<",
            min: 5,
            clause: "7.2",
            block: "p1",
            anchorContains: "x",
          },
        ],
      }),
    ).toThrow(/manifest: .*normalize/);
  });

  it("③b comparison '<' 带 normalize 依据 → 通过且回读（引擎发射时归一 ≤+remark，T2 钉）", () => {
    const m = validateManifest({
      ...baseManifest,
      rows: [
        {
          param: "IP-9001",
          comparison: "<",
          normalize: "表3 原文为 <（严格小于）",
          min: 5,
          clause: "7.2",
          block: "p1",
          anchorContains: "x",
        },
      ],
    });
    expect(m.rows[0]!.comparison).toBe("<");
    expect(m.rows[0]!.normalize).toContain("严格小于");
  });

  it("④区间行 combo min > max → throw 含 min > max", () => {
    expect(() =>
      validateManifest({
        ...baseManifest,
        rangeRows: [
          {
            param: "IP-9001",
            block: "t1",
            clause: "表1",
            unit: "MPa",
            combos: [{ grade: "A", sieve: "", min: 9, max: 3, anchorContains: "A" }],
          },
        ],
      }),
    ).toThrow(/manifest: .*min > max/);
  });

  it("⑤table 形锚缺 titleContains → throw；prose 形锚缺 clauseId → throw", () => {
    expect(() =>
      validateManifest({
        ...baseManifest,
        blockAnchors: [{ label: "t1", blockType: "table" }],
      }),
    ).toThrow(/manifest: .*titleContains/);
    expect(() =>
      validateManifest({
        ...baseManifest,
        blockAnchors: [{ label: "p1", blockType: "prose" }],
      }),
    ).toThrow(/manifest: .*clauseId/);
  });

  it("⑥rows/rangeRows/excluded/blockAnchors/reportMeta 缺失 → throw", () => {
    for (const key of ["blockAnchors", "rows", "rangeRows", "excluded", "reportMeta"]) {
      const m: Record<string, unknown> = { ...baseManifest };
      delete m[key];
      expect(() => validateManifest(m), `缺 ${key}`).toThrow(/manifest: /);
    }
  });

  it("⑦非对象输入 → throw", () => {
    expect(() => validateManifest(null)).toThrow(/manifest: /);
    expect(() => validateManifest("nope")).toThrow(/manifest: /);
  });

  it("⑧公式行与 min 同给 → throw（公式档无量值，批R52-B）", () => {
    expect(() =>
      validateManifest({
        ...baseManifest,
        rows: [
          {
            param: "IP-9001",
            comparison: "≥",
            formula: "6b₁+200",
            valueType: "formula",
            min: 200,
            unit: "N",
            clause: "表1",
            block: "t1",
            anchorContains: "x",
          },
        ],
      }),
    ).toThrow(/manifest: .*formula/);
    expect(() =>
      validateManifest({
        ...baseManifest,
        rows: [
          {
            param: "IP-9001",
            comparison: "≤",
            formula: "4b₁",
            valueType: "formula",
            max: 5,
            unit: "N",
            clause: "表1",
            block: "t1",
            anchorContains: "x",
          },
        ],
      }),
    ).toThrow(/manifest: .*formula/);
  });

  it("⑧b 公式行缺 valueType=formula 声明（缺省或 numeric）→ throw（公式档显式声明，禁静默 numeric——否则门 numeric 不变量拒收或误放）", () => {
    for (const valueType of [undefined, "numeric"]) {
      const row: Record<string, unknown> = {
        param: "IP-9001",
        comparison: "≥",
        formula: "6b₁+200",
        unit: "N",
        clause: "表1",
        block: "t1",
        anchorContains: "x",
      };
      if (valueType !== undefined) row.valueType = valueType;
      expect(() => validateManifest({ ...baseManifest, rows: [row] })).toThrow(
        /manifest: .*formula/,
      );
    }
  });

  it("⑧c 公式行 comparison eq/range → throw（公式档只配 ≥/≤）", () => {
    for (const comparison of ["eq", "range"]) {
      expect(() =>
        validateManifest({
          ...baseManifest,
          rows: [
            {
              param: "IP-9001",
              comparison,
              formula: "6b₁+200",
              valueType: "formula",
              unit: "N",
              clause: "表1",
              block: "t1",
              anchorContains: "x",
            },
          ],
        }),
      ).toThrow(/manifest: .*formula/);
    }
  });
});
