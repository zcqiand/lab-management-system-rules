// M01.F05.I06 — LabJwtSigner（jose HS256 版）。
//
// 语义镜像 nextjs src/lib/auth/jwt.ts（node:crypto 同步实现）：
// - claim { sub, iat, exp, typ, iss, tenant_id? }
// - alg 固定 HS256（alg=none / 改 alg 一律拒绝——jose 按给定 key 校验 alg）
// - verify 同步恒等 + iss + exp 校验
//
// 差异（jose 无同步验签面）：verify 为 async。
// jose 5.x 无 jsonwebtoken 式 ignoreExpiration 选项（传了会被静默忽略——
// 2026-12-05 批②实测），等价物 = decodeJwt 读自身 exp + currentDate 拨钟。
import { SignJWT, jwtVerify, decodeJwt } from "jose";

const ALG = "HS256";
const TYP_ACCESS = "access";
const TYP_REFRESH = "refresh";
const MIN_SECRET_BYTES = 32;

export interface JwtClaims {
  sub: string;
  iat: number;
  exp: number;
  typ: string;
  iss: string;
  tenant_id?: string;
  [claim: string]: unknown;
}

export class LabJwtSigner {
  private readonly secret: Uint8Array;
  private readonly issuer: string;
  private readonly accessTtlSeconds: number;
  private readonly refreshTtlSeconds: number;

  constructor(
    secret: string,
    issuer: string,
    accessTtlSeconds: number,
    refreshTtlSeconds: number,
  ) {
    if (!secret) {
      throw new Error("LAB_JWT_SECRET required (>=32 bytes). Set via env var or config.");
    }
    if (Buffer.byteLength(secret, "utf8") < MIN_SECRET_BYTES) {
      throw new Error(
        `LAB_JWT_SECRET must be >=${MIN_SECRET_BYTES} bytes (got ${Buffer.byteLength(secret, "utf8")}). Use openssl rand -base64 48.`,
      );
    }
    if (!issuer) {
      throw new Error("lab.jwt.issuer required");
    }
    this.secret = new TextEncoder().encode(secret);
    this.issuer = issuer;
    this.accessTtlSeconds = accessTtlSeconds;
    this.refreshTtlSeconds = refreshTtlSeconds;
  }

  /** Access token。tenantId 可空。 */
  issue(userId: string, tenantId: string | null): Promise<string> {
    const now = Math.floor(Date.now() / 1000);
    const claims: Record<string, unknown> = { typ: TYP_ACCESS };
    if (tenantId) claims.tenant_id = tenantId;
    return new SignJWT(claims)
      .setProtectedHeader({ alg: ALG, typ: "JWT" })
      .setSubject(userId)
      .setIssuedAt(now)
      .setExpirationTime(now + this.accessTtlSeconds)
      .setIssuer(this.issuer)
      .sign(this.secret);
  }

  /** Refresh token。载荷嵌 saas_refresh_token（M01.F05.I04），lab 侧无 DB 持久化。
   *  镜像 nextjs issueRefresh：saas token 空 throw，禁空 claim 签发。
   *  tenantId 可选（2026-12-05 三缺陷批②）：truthy 时嵌 tenant_id claim，
   *  refresh 路由按 RT claim 保留已选租户（守卫与 issue L59 同款）。 */
  async issueRefresh(
    userId: string,
    saasRefreshToken: string,
    tenantId?: string | null,
  ): Promise<string> {
    if (!saasRefreshToken) {
      throw new Error("saasRefreshToken required for refresh token");
    }
    const now = Math.floor(Date.now() / 1000);
    const claims: Record<string, unknown> = {
      saas_refresh_token: saasRefreshToken,
      typ: TYP_REFRESH,
    };
    if (tenantId) claims.tenant_id = tenantId;
    return new SignJWT(claims)
      .setProtectedHeader({ alg: ALG, typ: "JWT" })
      .setSubject(userId)
      .setIssuedAt(now)
      .setExpirationTime(now + this.refreshTtlSeconds)
      .setIssuer(this.issuer)
      .sign(this.secret);
  }

  /** 验签 + iss + exp 校验（jose jwtVerify 一并做 alg/签名/exp；iss 显式对拍）。失败抛错。
   *  expectedTyp 给定时校验 typ claim（R3：access/refresh 不串道）。
   *  opts.ignoreExpiration（2026-12-05 三缺陷批②）：跳过 exp 校验——refresh
   *  路由读 Authorization 头 access token 的 tenant claim 用（刚 401 的过期
   *  token 仍要信签名读租户）。实现 = decodeJwt 读自身 exp 后把验证时钟拨到
   *  exp 前（jose 5.x 无 ignoreExpiration 选项，见文件头注记）。 */
  async verify(
    token: string,
    expectedTyp?: "access" | "refresh",
    opts?: { ignoreExpiration?: boolean },
  ): Promise<JwtClaims> {
    const verifyOpts: Parameters<typeof jwtVerify>[2] = {
      issuer: this.issuer,
      algorithms: [ALG],
    };
    if (opts?.ignoreExpiration) {
      const { exp } = decodeJwt(token);
      const nowSec = Math.floor(Date.now() / 1000);
      verifyOpts.currentDate = new Date(
        ((typeof exp === "number" ? exp : nowSec) - 1) * 1000,
      );
    }
    const { payload } = await jwtVerify(token, this.secret, verifyOpts);
    const claims = payload as JwtClaims;
    if (expectedTyp && claims.typ !== expectedTyp) {
      throw new Error(`typ mismatch: expected ${expectedTyp}, got ${claims.typ}`);
    }
    return claims;
  }
}
