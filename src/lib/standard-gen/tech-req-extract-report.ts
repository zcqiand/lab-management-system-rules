// 批2T4（spec 2026-11-27-techreq-extract-tooling-design §4）：tech-req 抽取人核报告
// 渲染——纯函数。固定段落骨架；--write 前人看闸面（报告落 _work/）。
import type { ExtractManifest } from "./tech-req-extract-manifest";
import type { ExtractResult } from "./tech-req-extract-pipeline";

/** 人核报告 Markdown 渲染（固定八段骨架） */
export function renderReport(m: ExtractManifest, r: ExtractResult): string {
  const lines: string[] = [];

  // 标题
  lines.push(`# ${m.batch} · ${m.std} 抽取报告`);
  lines.push("");

  // 数据源（like/语料面）
  lines.push(`## 数据源`);
  lines.push(
    `- like=\`${m.like}\`，期望语料块数 ${m.expectBlocks}，实际 ${r.candidates.length > 0 || r.audit.length > 0 ? (r.audit.find((a) => a.name === "语料块数")?.ok ? m.expectBlocks : "不符") : "—"}；清单 variant=\`${m.variant}\``,
  );
  lines.push("");

  // 对象
  lines.push(`## 对象`);
  lines.push(`- obj=\`${m.obj}\``);
  lines.push("");

  // 草稿行数
  lines.push(`## 草稿行数`);
  lines.push(`草稿行数：${r.candidates.length}`);
  lines.push("");

  // 置信分布
  const confDist = new Map<string, number>();
  for (const c of r.candidates) {
    confDist.set(c.confidence, (confDist.get(c.confidence) ?? 0) + 1);
  }
  lines.push(`## 置信分布`);
  lines.push(
    [...confDist.entries()].map(([k, v]) => `- ${k}: ${v}`).join("\n") || "- （无候选）",
  );
  lines.push("");

  // 入库面摘要（按 param 聚合）
  lines.push(`## 入库面摘要`);
  const byParam = new Map<string, number>();
  for (const c of r.candidates) {
    const p = c.row.inspection_parameter_code;
    byParam.set(p, (byParam.get(p) ?? 0) + 1);
  }
  for (const [p, n] of byParam) {
    lines.push(`- ${p}（${m.paramNames[p] ?? "未列名"}）: ${n} 行`);
  }
  if (byParam.size === 0) lines.push("- （无候选）");
  lines.push("");

  // reportMeta 逐键展开（人裁摘要/数据源/列序实证等自由文本）
  lines.push(`## reportMeta`);
  for (const [k, v] of Object.entries(m.reportMeta)) {
    lines.push(`- ${k}：${v}`);
  }
  lines.push("");

  // 定性不导段
  lines.push(`## 定性不导（excluded）`);
  for (const e of m.excluded) {
    lines.push(`- ${e.label}：${e.reason}`);
  }
  if (m.excluded.length === 0) lines.push("- （无）");
  lines.push("");

  // 行表
  lines.push(`## 行表`);
  lines.push(`| # | 参数 | grade | sieve | 判定 | 条款 | 页 |`);
  lines.push(`|---|---|---|---|---|---|---|`);
  r.candidates.forEach((c, i) => {
    const w = c.row;
    lines.push(
      `| ${i + 1} | ${w.inspection_parameter_code} | ${w.grade ?? ""} | ${w.sieve ?? ""} | ${w.expression} | ${w.clause} | ${w.source_page ?? ""} |`,
    );
  });
  lines.push("");

  // 锚自审计段
  lines.push(`## 锚自审计`);
  for (const a of r.audit) {
    lines.push(`- ${a.ok ? "✅" : "❌"} ${a.name}`);
  }
  lines.push("");

  return lines.join("\n");
}
