// 批2T6：抽取 IO 壳可测面——parseExtractArgs 纯参解（网络/env 段不在 vitest 测，
// live 面归首航批）。isMain 守卫保证 import 本壳不触 env/网络。
import { describe, expect, it } from "vitest";
import { parseExtractArgs } from "../../scripts/tech-req-extract";

describe("parseExtractArgs", () => {
  it("①缺 --manifest → fail 消息含用法行", () => {
    const r = parseExtractArgs([]);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain("用法");
  });

  it("②--manifest 空值 → fail", () => {
    const r = parseExtractArgs(["--manifest", ""]);
    expect(r.ok).toBe(false);
  });

  it("--manifest 合法 → ok + 路径回读", () => {
    const r = parseExtractArgs(["--manifest", "_work/x.json"]);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.manifestPath).toBe("_work/x.json");
  });
});
