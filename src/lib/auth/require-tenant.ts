// requireTenant — rules 服务统一租户身份入口。
//
// 语义镜像 nextjs src/lib/auth/require-tenant.ts（R16 canonical）：租户身份只
// 来自 Authorization Bearer JWT 的 tenant_id claim，禁 demo 字面量兜底
// （ADR-0019）。2026-12-05 三缺陷批③：401/403 分档——
//   缺头/格式坏/验签失败 → 401 UNAUTHORIZED「missing or invalid bearer token」
//   有效签名但缺 tenant_id claim → 403 FORBIDDEN「tenant_id claim is required (ADR-0019)」
// （此前验签失败与缺 claim 统一 401 同消息，排障误导；print AuthConfig 同族）。
import type { LabJwtSigner } from "./jwt.js";

export type TenantAuth =
  | { tenantId: string }
  | { statusCode: 401; body: { code: string; message: string } }
  | { statusCode: 403; body: { code: string; message: string } };

const UNAUTHORIZED_401 = (): Extract<TenantAuth, { statusCode: 401 }> => ({
  statusCode: 401,
  body: { code: "UNAUTHORIZED", message: "missing or invalid bearer token" },
});

const FORBIDDEN_403 = (): Extract<TenantAuth, { statusCode: 403 }> => ({
  statusCode: 403,
  body: { code: "FORBIDDEN", message: "tenant_id claim is required (ADR-0019)" },
});

export function bearerToken(authorization: string | undefined): string | null {
  if (!authorization?.startsWith("Bearer ")) return null;
  const token = authorization.slice("Bearer ".length).trim();
  return token || null;
}

/** 解 Bearer JWT 的 tenant_id claim → { tenantId }；缺头/验签失败 401、
 *  有效 token 缺 claim 403（调用方 `if ("statusCode" in auth)` 短路透传）。 */
export async function requireTenant(
  authorization: string | undefined,
  signer: LabJwtSigner,
): Promise<TenantAuth> {
  const token = bearerToken(authorization);
  if (!token) return UNAUTHORIZED_401();
  let claims: Awaited<ReturnType<LabJwtSigner["verify"]>>;
  try {
    claims = await signer.verify(token);
  } catch {
    return UNAUTHORIZED_401();
  }
  if (!claims.tenant_id) return FORBIDDEN_403();
  return { tenantId: claims.tenant_id };
}
