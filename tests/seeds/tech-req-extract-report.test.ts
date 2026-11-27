// 批2T4：tech-req 抽取人核报告渲染（spec §4 报告骨架）。
// renderReport 纯函数：ExtractResult + reportMeta → Markdown 报告（--write 前人看闸面）。
import { describe, expect, it } from "vitest";
import { renderReport } from "../../src/lib/standard-gen/tech-req-extract-report";
import { runExtract } from "../../src/lib/standard-gen/tech-req-extract-pipeline";
import { validateManifest } from "../../src/lib/standard-gen/tech-req-extract-manifest";
import { readFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const corpus = JSON.parse(
  readFileSync(resolve(HERE, "fixtures/tech-req-extract/corpus.json"), "utf-8"),
) as Parameters<typeof runExtract>[1];

const manifest: unknown = {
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
  ],
  rangeRows: [],
  excluded: [
    { label: "老化性能", reason: "本标准不涉，语料无对应条款" },
    { label: "放射性", reason: "通用面随国标，不单独导" },
  ],
  reportMeta: {
    人裁摘要: "表2 力学矩阵逐行双证；列序 Ⅰ|Ⅱ 严值在前互证",
    数据源: "zcbd_std_v1 语料 2 块（表1 + 7.2 prose）",
  },
};

describe("renderReport 报告骨架", () => {
  const r = runExtract(validateManifest(manifest), corpus, {
    params: Object.entries(
      (manifest as { paramNames: Record<string, string> }).paramNames,
    ).map(([code, name]) => ({ code, name })),
    objParams: Object.keys(
      (manifest as { paramNames: Record<string, string> }).paramNames,
    ).map((code) => ({
      inspection_object_code: "OBJ-X",
      inspection_parameter_code: code,
    })),
    objStandards: [
      {
        inspection_object_code: "OBJ-X",
        inspection_standard_code: "GB/T 9999-2026",
        role: "JUDGMENT",
      },
    ],
    techReqs: [],
  });
  const report = renderReport(validateManifest(manifest), r);

  it("八段骨架标题逐段在产出中", () => {
    for (const heading of [
      "数据源",
      "对象",
      "草稿行数",
      "置信分布",
      "入库面摘要",
      "定性不导",
      "行表",
      "锚自审计",
    ]) {
      expect(report, `缺段: ${heading}`).toContain(heading);
    }
    expect(report).toContain("批N");
    expect(report).toContain("GB/T 9999-2026");
  });

  it("草稿行数与行表行数一致", () => {
    expect(report).toContain("草稿行数：1");
    expect(report).toContain("IP-9001");
    expect(report).toContain("7.2");
  });

  it("audit 红项显示 ❌、绿项 ✅", () => {
    const withRed = runExtract(
      validateManifest(manifest),
      [...corpus, { ...corpus[0]!, clause_id: "表9", standard_no: "GB/T 8888-2025" }],
      {
        params: [],
        objParams: [],
        objStandards: [],
        techReqs: [],
      },
    );
    const redReport = renderReport(validateManifest(manifest), withRed);
    expect(redReport).toContain("❌");
    expect(redReport).toContain("变体单一");
    expect(report).toContain("✅");
  });

  it("excluded 两条 label+reason 逐条在", () => {
    expect(report).toContain("老化性能");
    expect(report).toContain("本标准不涉，语料无对应条款");
    expect(report).toContain("放射性");
    expect(report).toContain("通用面随国标，不单独导");
  });

  it("reportMeta 自由键原样出现", () => {
    expect(report).toContain("人裁摘要");
    expect(report).toContain("表2 力学矩阵逐行双证");
    expect(report).toContain("数据源");
  });
});
