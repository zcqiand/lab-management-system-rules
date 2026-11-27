#!/usr/bin/env node
// tech-req:extract CLI（批2T6，spec 2026-11-27-techreq-extract-tooling-design §3.3/§4）——
// 声明式清单驱动抽取 IO 壳：读 manifest → Weaviate Like 拉语料（exactGate 等值过滤，
// 零 exact → exit 1 混部防护）→ 四种子快照 → runExtract → assertClean（红=打印审计
// exit 2 停点）→ 绿写 _work/<batch-slug>-candidates.json + 人核报告。
// 纯函数全在 src/lib/standard-gen/tech-req-extract-{manifest,pipeline,report}.ts；
// 本壳只做 IO（env/fetch/文件读写），isMain 守卫保证测试 import 不触 env/网络。
// hooks 逃生舱：manifest.hooks 指 _work/ hooks 模块（export extraRows(ctx)），
// 动态 import + createHookCtx——审计与声明行同路。
// 用法：npm run tech-req:extract -- --manifest <路径>

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { exactGate, safeDumpName } from "../src/lib/standard-gen/corpus-dump-gate";
import {
  validateManifest,
  type ExtractManifest,
} from "../src/lib/standard-gen/tech-req-extract-manifest";
import {
  runExtract,
  assertClean,
  createHookCtx,
  type CorpusBlock,
  type SeedsSnapshot,
} from "../src/lib/standard-gen/tech-req-extract-pipeline";
import { renderReport } from "../src/lib/standard-gen/tech-req-extract-report";
import {
  REPO_ROOT,
  TECH_REQ_SEED_PATH,
  PARAMS_SEED_PATH,
  OBJECT_PARAMS_SEED_PATH,
  OBJECT_STANDARDS_LINK_SEED_PATH,
} from "./seed-paths";

type Block = Record<string, unknown>;

/** 壳侧可测面：纯参解（网络/env 段不在 vitest 测——live 面归首航批） */
export function parseExtractArgs(
  argv: string[],
): { ok: true; manifestPath: string } | { ok: false; message: string } {
  const idx = argv.indexOf("--manifest");
  if (idx < 0) {
    return {
      ok: false,
      message: "用法: npm run tech-req:extract -- --manifest <清单路径>",
    };
  }
  const value = argv[idx + 1];
  if (typeof value !== "string" || value.trim() === "") {
    return { ok: false, message: "--manifest 需要非空路径" };
  }
  return { ok: true, manifestPath: value };
}

function fail(message: string): never {
  console.error(`tech-req:extract: ${message}`);
  process.exit(1);
}

function readSeedRows(path: string): Record<string, unknown>[] {
  const parsed = JSON.parse(readFileSync(path, "utf-8")) as unknown;
  const rows = Array.isArray(parsed) ? parsed : (parsed as { rows?: unknown }).rows;
  if (!Array.isArray(rows)) fail(`种子文件形状非行数组: ${path}`);
  return rows as Record<string, unknown>[];
}

async function fetchCorpus(m: ExtractManifest): Promise<CorpusBlock[]> {
  const URL = process.env.WEAVIATE_URL;
  const KEY = process.env.WEAVIATE_API_KEY;
  const COLL = process.env.WEAVIATE_COLLECTION;
  if (!URL || !KEY || !COLL) {
    fail(
      "WEAVIATE_URL/WEAVIATE_API_KEY/WEAVIATE_COLLECTION required（--env-file-if-exists=.env 供入；禁默认兜底）",
    );
  }
  const query = `{ Get { ${COLL} (where: {path:["standard_no"] operator:Like valueText:"*${m.like}*"} limit: 2000) { text context standard_no std_id block_type clause_id chapter page cites source_pdf corpus } } }`;
  const res = await fetch(URL!.replace(/\/$/, "") + "/v1/graphql", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + KEY },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) fail(`graphql http ${res.status}: ${(await res.text()).slice(0, 300)}`);
  const json = (await res.json()) as {
    errors?: unknown;
    data?: { Get?: Record<string, Block[] | null> };
  };
  if (json.errors) fail(`graphql error: ${JSON.stringify(json.errors).slice(0, 300)}`);
  const got = (json?.data?.Get?.[COLL!] ?? []) as Block[];
  if (got.length === 0) fail(`0 blocks for like=${m.like}（禁静默产出空报告）`);

  // exactGate 等值门（Like 子串抓回的变体混部防护，Review Focus 3）
  const variants: Record<string, number> = {};
  for (const o of got) {
    const k = String(o.standard_no || "?");
    variants[k] = (variants[k] ?? 0) + 1;
  }
  const gate = exactGate(variants, m.std);
  if (gate.exact.length === 0) {
    fail(
      `等值门零命中 std=${m.std}——Like 子串抓回 ${got.length} 块全是其他码变体：\n` +
        Object.keys(variants)
          .sort()
          .map((k) => `  - ${k} ×${variants[k]}`)
          .join("\n"),
    );
  }
  const exactSet = new Set(gate.exact);
  console.log("standard_no variants:", variants, `→ exact ${gate.exact.join("/")}`);
  return got
    .filter((o) => exactSet.has(String(o.standard_no || "?")))
    .map((o) => ({
      standard_no: String(o.standard_no ?? ""),
      block_type: String(o.block_type ?? ""),
      clause_id: String(o.clause_id ?? ""),
      text: String(o.text ?? ""),
      page: Number(o.page ?? 0),
    }));
}

async function loadHooks(
  hooksPath: string,
): Promise<(ctx: ReturnType<typeof createHookCtx>) => void> {
  const abs = resolve(REPO_ROOT, hooksPath);
  const mod = (await import(pathToFileURL(abs).href)) as { extraRows?: unknown };
  if (typeof mod.extraRows !== "function")
    fail(`hooks 模块缺 export extraRows(ctx): ${hooksPath}`);
  return mod.extraRows as (ctx: ReturnType<typeof createHookCtx>) => void;
}

async function main(): Promise<void> {
  const args = parseExtractArgs(process.argv.slice(2));
  if (!args.ok) fail(args.message);
  const manifestPath = resolve(process.cwd(), args.manifestPath);
  const m = validateManifest(JSON.parse(readFileSync(manifestPath, "utf-8")));

  const corpus = await fetchCorpus(m);
  const seeds: SeedsSnapshot = {
    params: readSeedRows(PARAMS_SEED_PATH) as unknown as SeedsSnapshot["params"],
    objParams: readSeedRows(
      OBJECT_PARAMS_SEED_PATH,
    ) as unknown as SeedsSnapshot["objParams"],
    objStandards: readSeedRows(
      OBJECT_STANDARDS_LINK_SEED_PATH,
    ) as unknown as SeedsSnapshot["objStandards"],
    techReqs: readSeedRows(TECH_REQ_SEED_PATH) as unknown as SeedsSnapshot["techReqs"],
  };

  const result = runExtract(m, corpus, seeds);

  // hooks 逃生舱：声明行先走，hooks 行随后同路（审计汇入同一份）
  if (m.hooks) {
    const extraRows = await loadHooks(m.hooks);
    const sink = { drafts: result.candidates, audit: result.audit };
    const ctx = createHookCtx(m, corpus, seeds, sink);
    extraRows(ctx);
    // hooks 审计红也进 failed（sink.audit 与 result.audit 同引用，补扫一遍）
    for (const a of sink.audit) {
      if (!a.ok && !result.failed.includes(a.name)) result.failed.push(a.name);
    }
  }

  try {
    assertClean(result);
  } catch (e) {
    console.error(`tech-req:extract: ${(e as Error).message}`);
    console.error("审计清单：");
    for (const a of result.audit) console.error(`  ${a.ok ? "✅" : "❌"} ${a.name}`);
    process.exit(2);
  }

  const slug = safeDumpName(m.batch);
  const outDir = resolve(REPO_ROOT, "_work");
  mkdirSync(outDir, { recursive: true });
  const candidatesPath = resolve(outDir, `${slug}-candidates.json`);
  const reportPath = resolve(outDir, `${slug}-tech-req-extract-report.md`);
  writeFileSync(
    candidatesPath,
    JSON.stringify(result.candidates, null, 2) + "\n",
    "utf-8",
  );
  writeFileSync(reportPath, renderReport(m, result), "utf-8");
  const high = result.candidates.filter((c) => c.confidence === "HIGH").length;
  console.log(`candidates=${result.candidates.length} high=${high}`);
  console.log(`written: ${candidatesPath}`);
  console.log(`written: ${reportPath}`);
}

// 仅 CLI 直跑时执行 main——测试 import 本模块时不触 env/网络（corpus-dump.ts 同款守卫）。
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) main().catch((e) => fail(String(e)));
