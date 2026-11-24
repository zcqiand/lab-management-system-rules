// 2026-11-24 负值物理有效性守卫（spec docs/superpowers/specs/2026-11-24-calc-negative-guard-design.md
// 裁定 4）：conditions 唯一写者是 shared 种子管线，编码 JSON 串 '{"resultNonNegative":true}'。
// 解析纪律：只认对象成员 `resultNonNegative === true`（禁兜底——缺省/false/数组/
// 原始值一律 off）；非 JSON 脏值宽读为 off 不抛错（咨询性配置的容错读，evaluate
// 不得因配置脏值 500——records 路径红线）。nextjs 侧 resultNonNegativeOf 逐字面镜像。

export function parseNonNegativeFlag(conditions: string | null | undefined): boolean {
  if (!conditions) return false;
  try {
    const parsed: unknown = JSON.parse(conditions);
    return (
      typeof parsed === "object" &&
      parsed !== null &&
      (parsed as Record<string, unknown>).resultNonNegative === true
    );
  } catch {
    return false;
  }
}
