// 负值物理有效性守卫种子护栏（2026-11-24 人批「② +① 执行」，spec
// xr-code-suite/docs/superpowers/specs/2026-11-24-calc-negative-guard-design.md
// 裁定 2）：formula 行求值结果物理非负（组分质量分数/百分率族），conditions
// 必须携带 `{"resultNonNegative":true}` 旗标——rules evaluate/records 双路径
// 据此阻断判定（NEGATIVE_RESULT + verdict ""）。旗标只在 formula 行出现。
// 2026-11-28 批R33 人批豁免：差值类 formula 行（预见条款命中）——GB 1499.2-2024
// IP-0153 重量偏差（表4 限值本为 ±，负偏差合法）与 IP-0608 维氏硬度差
// （HV−HV₀ 可负）不带旗标，例外清单显式钉死（NEGATIVE_FLAG_EXEMPT），继续禁顺手扩面。
import { describe, expect, it } from "vitest";
import { loadSharedSeedRaw } from "../helpers/shared-seeds";

type Row = Record<string, unknown>;

const calcRows = loadSharedSeedRaw("inspection_calculation_methods") as Row[];

const FLAG_JSON = '{"resultNonNegative":true}';

// 批R33 人批豁免清单（2026-11-28）：差值类 formula 行，公式数学上必须可负。
// (std, param) 二元组钉死；扩面须人批。
const NEGATIVE_FLAG_EXEMPT: ReadonlySet<string> = new Set([
  "GB 1499.2-2024|IP-0153", // 重量偏差：表4 限值本为 ±（负偏差合法）
  "GB 1499.2-2024|IP-0608", // 维氏硬度差：HV−HV₀ 可负，判定面在 TR 限值行
]);

describe("calc_methods 种子：resultNonNegative 旗标面（formula 行不变式）", () => {
  it("algorithm_type=formula 行必须带 resultNonNegative 旗标（人批豁免清单除外）", () => {
    const formulas = calcRows.filter((r) => r.algorithm_type === "formula");
    expect(formulas.length).toBeGreaterThan(0);
    const missing = formulas.filter(
      (r) =>
        r.conditions !== FLAG_JSON &&
        !NEGATIVE_FLAG_EXEMPT.has(
          `${String(r.testing_standard_code)}|${String(r.inspection_parameter_code)}`,
        ),
    );
    expect(missing).toEqual([]);
  });

  it("旗标只在 formula 行出现（非 formula 行禁带——范围钉死防顺手扩）", () => {
    const offenders = calcRows.filter(
      (r) => r.algorithm_type !== "formula" && r.conditions === FLAG_JSON,
    );
    expect(offenders).toEqual([]);
  });
});
