// 2026-12-03 种子整理批（用户令）：sample_receipts 判定依据最多 1 个、
// 检测依据最多 2 个——收样单基依据数组是全表面不变量，护栏守护防生成器
// 再堆「该 RN 全部方法标准」进数组（批前实况：RN-101 水泥 13 个、
// RN-110-1 防水卷材 11 个等，70/175 行超限）。
// 裁剪规则（2026-12-03 人裁）：超限行按「参数计算方法命中最多的 2 个标准」
// 保留（并列按现顺序；零命中退现序前 2）——运行时检测依据 =
// 接样单数组 ∩ 参数 calc 标准集，覆盖度优先即运行时损失最小化。
// 约束形状：仅数量上限（判定 ≤1 允许 0 个；检测 ≤2 允许 0/1 个），
// 不钉内容——内容随 shared 唯一源演进，护栏只守数量不变量。
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const here = (rel: string) => resolve(HERE, "../..", rel);
const readSeed = (name: string) =>
  JSON.parse(
    readFileSync(here(`../lab-management-system-shared/seeds/${name}`), "utf8"),
  ) as Array<Record<string, unknown>>;

const basisLen = (row: Record<string, unknown>, key: string): number =>
  Array.isArray(row[key]) ? (row[key] as unknown[]).length : 0;

describe("sample_receipts 判定/检测依据数量约束", () => {
  const rows = readSeed("sample_receipts.json");

  it("判定依据每行最多 1 个", () => {
    const violating = rows
      .filter((r) => basisLen(r, "judgment_basis") > 1)
      .map((r) => `${r.id}(${basisLen(r, "judgment_basis")})`);
    expect(violating).toEqual([]);
  });

  it("检测依据每行最多 2 个", () => {
    const violating = rows
      .filter((r) => basisLen(r, "testing_basis") > 2)
      .map((r) => `${r.id}(${basisLen(r, "testing_basis")})`);
    expect(violating).toEqual([]);
  });
});
