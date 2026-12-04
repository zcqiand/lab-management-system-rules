import { describe, expect, it } from "vitest";
import { LabJwtSigner } from "@/lib/auth/jwt.js";
import { requireTenant } from "@/lib/auth/require-tenant.js";

// 工程设施测试不挂业务 fn-ID（fn.ts 纪律）
const SECRET = "rules-test-secret-0123456789abcdef-32bytes!";
const signer = new LabJwtSigner(SECRET, "lab-rules-test", 3600, 604800);

// 2026-12-05 三缺陷批③：语义镜像 nextjs R16（require-tenant canonical）——
// 验签失败/缺头 = 401 "missing or invalid bearer token"；有效 token 缺 claim =
// 403 FORBIDDEN "tenant_id claim is required (ADR-0019)"（print AuthConfig 同族）。
// 此前「验签失败」与「缺 claim」统一成同一 401 消息，排障有误导性。
const UNAUTHORIZED_401 = {
  code: "UNAUTHORIZED",
  message: "missing or invalid bearer token",
};
const FORBIDDEN_403 = {
  code: "FORBIDDEN",
  message: "tenant_id claim is required (ADR-0019)",
};

describe("requireTenant", () => {
  it("无 Authorization → 401 信封逐字面", async () => {
    const r = await requireTenant(undefined, signer);
    expect(r).toMatchObject({ statusCode: 401, body: UNAUTHORIZED_401 });
  });

  it("garbage token（验签失败）→ 401 同信封", async () => {
    const r = await requireTenant("Bearer garbage.token.value", signer);
    expect(r).toMatchObject({ statusCode: 401, body: UNAUTHORIZED_401 });
  });

  it("Bearer 无 tenant_id claim → 403 FORBIDDEN 逐字面", async () => {
    const token = await signer.issue("user-1", null);
    const r = await requireTenant(`Bearer ${token}`, signer);
    expect(r).toMatchObject({ statusCode: 403, body: FORBIDDEN_403 });
  });

  it("Bearer 带 tenant_id claim → 放行 { tenantId }", async () => {
    const token = await signer.issue("user-1", "tenant-A");
    const r = await requireTenant(`Bearer ${token}`, signer);
    expect(r).toEqual({ tenantId: "tenant-A" });
  });
});
