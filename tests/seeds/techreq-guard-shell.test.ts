// 批2T8：护栏 IO 壳可测面——parseGuardArgs 纯参解 + stdSlug 落点推导
// （网络/env 段不在 vitest 测；首航=队列下一标准）。isMain 守卫保证 import 不触 IO。
import { describe, expect, it } from "vitest";
import { parseGuardArgs, firstNumberGroup } from "../../scripts/techreq-guard-gen";

describe("parseGuardArgs", () => {
  it("①缺 --manifest → fail", () => {
    const r = parseGuardArgs([]);
    expect(r.ok).toBe(false);
  });

  it("②--accepted 覆盖路径生效", () => {
    const r = parseGuardArgs([
      "--manifest",
      "_work/x.json",
      "--accepted",
      "_work/custom-accepted.json",
    ]);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.acceptedPath).toBe("_work/custom-accepted.json");
  });

  it("--manifest 合法缺省 accepted 路径", () => {
    const r = parseGuardArgs(["--manifest", "_work/x.json"]);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.acceptedPath).toBe("_work/tech-req-import-accepted.json");
  });
});

describe("firstNumberGroup", () => {
  it("JG/T 494-2016 → 494", () => {
    expect(firstNumberGroup("JG/T 494-2016")).toBe("494");
  });

  it("GB/T 1499.2-2024 → 1499.2", () => {
    expect(firstNumberGroup("GB/T 1499.2-2024")).toBe("1499.2");
  });
});
