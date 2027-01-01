// scripts/gen-shared.ts — shared 仓契约同步（家族两步 codegen，ADR-0025/0026 形状）
//
// API 层：REQ-2026-044 批④（ADR-0062）SSOT 回归 shared——本仓不再持有 tsp，
//         消费 shared 全量 openapi.yaml，经 keep-tags 过滤裁出 M06/M04 面 →
//         src/gen/api-types.gen.ts（openapi-typescript 类型产物，handler 对拍用）。
//         过滤脚本=shared scripts/codegen/filter-openapi.py（家族单一 filter）。
// DB 层：拷贝 shared src/db/schema.ts → 本仓 src/db/schema.ts
//        （DB-First 例外：rules 无 drizzle-kit，schema 直拷=家族 file 通道先例）
import { execSync } from "node:child_process";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

// M06/M04 tag 集（ADR-0061 收敛面；与 shared filter 脚本验证一致）
const M06_TAGS =
  "calc,calculation-methods,inspection-catalog,inspection-dictionary,report-name-interfaces,param-interfaces,report-names,technical-requirements";

const root = resolve(import.meta.dirname, "..");
const sharedDir = resolve(root, "..", "lab-management-system-shared");

console.log("[gen-shared] step 1/3 — shared: emit 全量 OpenAPI.yaml（家族 SSOT）...");
execSync("npm run emit:openapi", { cwd: sharedDir, stdio: "inherit" });

console.log("[gen-shared] step 2/3 — keep 过滤 M06/M04 面 → openapi-typescript → src/gen/api-types.gen.ts");
const filteredYaml = resolve(root, "_work", "gen", "openapi.yaml");
mkdirSync(resolve(root, "_work", "gen"), { recursive: true });
execSync(
  `python "${resolve(sharedDir, "scripts", "codegen", "filter-openapi.py")}" "${resolve(
    sharedDir,
    "generated",
    "openapi",
    "openapi.yaml",
  )}" "${filteredYaml}" --keep-tags ${M06_TAGS}`,
  { stdio: "inherit" },
);
mkdirSync(resolve(root, "src", "gen"), { recursive: true });
execSync(`npx --no -- openapi-typescript "${filteredYaml}" -o src/gen/api-types.gen.ts`, {
  cwd: root,
  stdio: "inherit",
});
// 生成器裸输出与仓内 prettier 规范形状有缩进差——归一保证 regen 零 diff。
// （schema.ts 归一必须在 step 3 拷贝之后：拷贝整文件覆盖，先归一等于白做。
//   2027-01-02 人批顺序修复；9544829 手工补 prettier 即本缺陷实证。）
execSync("npx --no -- prettier --write src/gen/api-types.gen.ts", {
  cwd: root,
  stdio: "inherit",
});

console.log("[gen-shared] step 3/3 — rules: DB schema 拷贝 → src/db/schema.ts");
mkdirSync(resolve(root, "src", "db"), { recursive: true });
copyFileSync(resolve(sharedDir, "src", "db", "schema.ts"), resolve(root, "src", "db", "schema.ts"));
// 拷贝后归一：shared 裸拷 schema.ts 与本仓 prettier 形状有 printWidth 差，
// 不归一则 L1 prettier --check 红、regen 非零 diff。
execSync("npx --no -- prettier --write src/db/schema.ts", {
  cwd: root,
  stdio: "inherit",
});

// ADR-0026 §2: last-gen-shared.json marker（同 sha 零写入，5.77）。
try {
  const sharedSha = execSync("git rev-parse HEAD", { cwd: sharedDir }).toString().trim();
  const markerPath = resolve(root, ".state", "last-gen-shared.json");
  mkdirSync(resolve(root, ".state"), { recursive: true });

  let marker: Record<string, unknown> = {};
  try {
    marker = JSON.parse(readFileSync(markerPath, "utf8"));
  } catch {
    /* 首次写 */
  }

  if (marker["api_synced_sha"] === sharedSha && marker["db_synced_sha"] === sharedSha) {
    console.log(`[gen-shared]    marker sha 未变，零写入: ${markerPath}`);
  } else {
    const now = new Date().toISOString();
    marker["api_synced_sha"] = sharedSha;
    marker["api_synced_at"] = now;
    marker["db_synced_sha"] = sharedSha;
    marker["db_synced_at"] = now;
    marker["api_synced_cmd"] = "gen-shared.ts";
    marker["shared_sha"] = sharedSha;
    marker["consumer_repo"] = "lab-management-system-rules";
    writeFileSync(markerPath, JSON.stringify(marker, null, 2) + "\n");
    console.log(`[gen-shared]    marker 已落盘: ${markerPath} (shared HEAD ${sharedSha.slice(0, 7)})`);
  }
} catch (err) {
  console.log(
    `[gen-shared]    WARN: marker 写失败——跳过（staleness 将报 UNKNOWN）: ${err instanceof Error ? err.message : err}`,
  );
}

console.log("[gen-shared] OK");
