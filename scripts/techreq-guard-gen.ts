#!/usr/bin/env node
// techreq:guard CLI（批2T8，spec 2026-11-27-techreq-extract-tooling-design §4）——
// 护栏生成 IO 壳：读 manifest + accepted（tech-req:import --write 的验收产物，
// 缺省 _work/tech-req-import-accepted.json）→ genGuardTest → 写
// tests/seeds/<batch>-<stdslug>-techreq.test.ts。文件已存在 → 报阻 exit 1
// （禁覆盖手补段——重生成须人先删旧文件）。纯函数在 src/lib/.../techreq-guard-gen.ts。
// 用法：npm run techreq:guard -- --manifest <路径> [--accepted <路径>] [--out <路径>]

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { safeDumpName } from "../src/lib/standard-gen/corpus-dump-gate";
import { validateManifest } from "../src/lib/standard-gen/tech-req-extract-manifest";
import { genGuardTest } from "../src/lib/standard-gen/techreq-guard-gen";
import { REPO_ROOT } from "./seed-paths";

type Block = Record<string, unknown>;

/** std 首个数字组（含紧随小数子号）：JG/T 494-2016→494 / GB/T 1499.2-2024→1499.2 */
export function firstNumberGroup(std: string): string {
  const m = std.match(/\d+(?:\.\d+)?/);
  return m?.[0] ?? "";
}

export type GuardArgs =
  | { ok: true; manifestPath: string; acceptedPath: string; outPath?: string }
  | { ok: false; message: string };

export function parseGuardArgs(argv: string[]): GuardArgs {
  const idx = argv.indexOf("--manifest");
  if (idx < 0 || typeof argv[idx + 1] !== "string" || argv[idx + 1]!.trim() === "") {
    return {
      ok: false,
      message: "用法: npm run techreq:guard -- --manifest <清单路径> [--accepted <路径>] [--out <路径>]",
    };
  }
  const manifestPath = argv[idx + 1]!;
  const accIdx = argv.indexOf("--accepted");
  const acceptedPath =
    accIdx >= 0 && typeof argv[accIdx + 1] === "string" && argv[accIdx + 1]!.trim() !== ""
      ? argv[accIdx + 1]!
      : "_work/tech-req-import-accepted.json";
  const outIdx = argv.indexOf("--out");
  const outPath =
    outIdx >= 0 && typeof argv[outIdx + 1] === "string" && argv[outIdx + 1]!.trim() !== ""
      ? argv[outIdx + 1]!
      : undefined;
  return { ok: true, manifestPath, acceptedPath, outPath };
}

function fail(message: string): never {
  console.error(`techreq:guard: ${message}`);
  process.exit(1);
}

function main(): void {
  const args = parseGuardArgs(process.argv.slice(2));
  if (!args.ok) fail(args.message);
  const m = validateManifest(
    JSON.parse(readFileSync(resolve(process.cwd(), args.manifestPath), "utf-8")),
  );
  const acceptedRows = readFileSync(resolve(process.cwd(), args.acceptedPath), "utf-8");
  const accepted = (JSON.parse(acceptedRows) as Block[]).map((r) => r as never);
  const outPath =
    args.outPath ??
    `tests/seeds/${safeDumpName(m.batch)}-${firstNumberGroup(m.std)}-techreq.test.ts`;

  if (existsSync(resolve(REPO_ROOT, outPath))) {
    fail(
      `产物已存在: ${outPath}（禁覆盖手补段——重生成须人先删旧文件，或 --out 显式换名）`,
    );
  }
  const text = genGuardTest(m, accepted);
  writeFileSync(resolve(REPO_ROOT, outPath), text, "utf-8");
  console.log(`written: ${outPath}`);
}

// 仅 CLI 直跑时执行 main——测试 import 本模块不触 IO（corpus-dump.ts 同款守卫）。
const isMain = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isMain) main();
