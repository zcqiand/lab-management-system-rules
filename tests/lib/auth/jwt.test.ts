import { describe, expect, it } from "vitest";
import { fnTest } from "../../fn.js";
import { LabJwtSigner } from "@/lib/auth/jwt.js";

const SECRET = "rules-test-secret-0123456789abcdef-32bytes!";
const ISSUER = "lab-rules-test";

function unsignedAlgNoneToken(payload: object): string {
  const b64 = (o: object) => Buffer.from(JSON.stringify(o), "utf8").toString("base64url");
  return `${b64({ alg: "none", typ: "JWT" })}.${b64(payload)}.`;
}

describe("LabJwtSigner", () => {
  fnTest(["M01.F05.I06"], "issue→verify 往返 claim 全等（含 tenant_id）", async () => {
    const signer = new LabJwtSigner(SECRET, ISSUER, 3600, 604800);
    const token = await signer.issue("user-1", "tenant-A");
    const claims = await signer.verify(token);
    expect(claims.sub).toBe("user-1");
    expect(claims.tenant_id).toBe("tenant-A");
    expect(claims.iss).toBe(ISSUER);
    expect(claims.typ).toBe("access");
    expect(typeof claims.iat).toBe("number");
    expect(claims.exp).toBeGreaterThan(claims.iat);
  });

  fnTest(["M01.F05.I06"], "tenantId=null 时不带 tenant_id claim", async () => {
    const signer = new LabJwtSigner(SECRET, ISSUER, 3600, 604800);
    const claims = await signer.verify(await signer.issue("user-1", null));
    expect(claims.tenant_id).toBeUndefined();
  });

  fnTest(["M01.F05.I06"], "过期 token verify 抛错", async () => {
    const signer = new LabJwtSigner(SECRET, ISSUER, -1, 604800);
    const token = await signer.issue("user-1", null);
    await expect(signer.verify(token)).rejects.toThrow();
  });

  fnTest(["M01.F05.I06"], "alg=none token 拒绝", async () => {
    const signer = new LabJwtSigner(SECRET, ISSUER, 3600, 604800);
    const token = unsignedAlgNoneToken({
      sub: "user-1",
      iss: ISSUER,
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    await expect(signer.verify(token)).rejects.toThrow();
  });

  fnTest(["M01.F05.I06"], "短密钥构造 throw（≥32 字节 fail-fast）", () => {
    expect(() => new LabJwtSigner("short", ISSUER, 3600, 604800)).toThrow(/32/);
  });
});

// refresh 面（M01.F05.I04，2026-11-24 refresh-token 链批 Task 1）：
// 镜像 nextjs src/lib/auth/jwt.ts issueRefresh 语义（jose 异步版）。
describe("LabJwtSigner refresh 面", () => {
  const signer = new LabJwtSigner(SECRET, ISSUER, 3600, 604800);

  it("issueRefresh→verify(rt,'refresh') 往返：saas_refresh_token claim 内嵌", async () => {
    const rt = await signer.issueRefresh("user-1", "saas-rt-1");
    const claims = await signer.verify(rt, "refresh");
    expect(claims.saas_refresh_token).toBe("saas-rt-1");
    expect(claims.typ).toBe("refresh");
    expect(claims.sub).toBe("user-1");
    expect(claims.exp).toBeGreaterThan(claims.iat);
  });

  it("saasRefreshToken 空 throw（禁空 claim 签发）", async () => {
    await expect(signer.issueRefresh("user-1", "")).rejects.toThrow();
  });

  it("typ 区分：access token 过不了 verify(t,'refresh')", async () => {
    const access = await signer.issue("user-1", null);
    await expect(signer.verify(access, "refresh")).rejects.toThrow(/typ/);
  });

  it("typ 区分：refresh token 过不了 verify(rt,'access')", async () => {
    const rt = await signer.issueRefresh("user-1", "saas-rt-1");
    await expect(signer.verify(rt, "access")).rejects.toThrow(/typ/);
  });

  it("无 expectedTyp 时 verify 行为不变（回归面）", async () => {
    const access = await signer.issue("user-1", "tenant-A");
    const claims = await signer.verify(access);
    expect(claims.typ).toBe("access");
    expect(claims.tenant_id).toBe("tenant-A");
  });

  // 2026-12-05 三缺陷批②：RT 嵌已选租户 claim（第三参 truthy-guarded，
  // 镜像 nextjs issueRefresh 同款签名）。
  it("issueRefresh 第三参嵌 tenant_id claim", async () => {
    const rt = await signer.issueRefresh("user-1", "saas-rt-1", "tenant-A");
    const claims = await signer.verify(rt, "refresh");
    expect(claims.tenant_id).toBe("tenant-A");
    expect(claims.saas_refresh_token).toBe("saas-rt-1");
  });

  it("issueRefresh 无第三参 → 不带 tenant_id claim（回归面）", async () => {
    const rt = await signer.issueRefresh("user-1", "saas-rt-1");
    const claims = await signer.verify(rt, "refresh");
    expect(claims.tenant_id).toBeUndefined();
  });

  it("issueRefresh 第三参 null → 不带 tenant_id claim（truthy 守卫）", async () => {
    const rt = await signer.issueRefresh("user-1", "saas-rt-1", null);
    const claims = await signer.verify(rt, "refresh");
    expect(claims.tenant_id).toBeUndefined();
  });

  // ignoreExpiration（批②）：refresh 路由读 Authorization 头过期 access token
  // 的租户 claim 用——刚 401 的 token 仍要信签名读租户。
  it("过期 token verify(t, undefined, {ignoreExpiration:true}) 通过", async () => {
    const expiredSigner = new LabJwtSigner(SECRET, ISSUER, -1, 604800);
    const token = await expiredSigner.issue("user-1", "tenant-A");
    const claims = await signer.verify(token, undefined, { ignoreExpiration: true });
    expect(claims.tenant_id).toBe("tenant-A");
    expect(claims.typ).toBe("access");
  });
});
