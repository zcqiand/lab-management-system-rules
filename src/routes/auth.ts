// M01.F05.I01 login（saas 代理）+ M00.F01.I01 me — R2 auth 最小面。
// 语义镜像 nextjs src/app/api/auth/login/route.ts 与 me/route.ts（REQ-2026-023）：
//   login = 账密转发 saas /api/v1/auth/login（clientId=LAB_SAAS_CLIENT_ID）→
//           lab 自签 JWT（不透传 saas token）→ 写 user/membership 快照。
//   me    = bearer 解 payload（不验签，镜像 nextjs bearer.ts）读快照；
//           miss 一律 401 可恢复态，禁 demo 兜底（ADR-0019）。
// R2 裁量：switch-tenant / sso / menus / permissions / native-login / logout
// 共 7 op 挂账 R3+（alignment declared_gap）；refresh 已落地（M01.F05.I04，
// 2026-11-24 refresh-token 链批）。
import type { FastifyInstance, FastifyReply } from "fastify";
import type { SaasFetch } from "../lib/auth/saas-client.js";
import { createSaasClient } from "../lib/auth/saas-client.js";
import {
  getMembershipSnapshot,
  getUserSnapshot,
  putMembershipSnapshot,
  putUserSnapshot,
  type SnapshotTenant,
} from "../lib/auth/snapshot.js";

const json = (reply: FastifyReply, status: number, body: object) =>
  reply.code(status).send(body);

function bearerClaim(
  authz: string | undefined,
  pick: (payload: { sub?: string; tenant_id?: string }) => string | null,
): string | null {
  if (!authz?.startsWith("Bearer ")) return null;
  const parts = authz.slice("Bearer ".length).split(".");
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1]!, "base64url").toString("utf-8")) as {
      sub?: string;
      tenant_id?: string;
    };
    return pick(payload);
  } catch {
    return null;
  }
}

export async function authRoutes(
  app: FastifyInstance,
  opts: { saasFetch?: SaasFetch } = {},
): Promise<void> {
  const saas = createSaasClient(opts.saasFetch ?? fetch);
  const signer = app.labJwt;

  app.post("/api/auth/login", async (req, reply) => {
    const body = (req.body ?? {}) as { username?: string; password?: string };
    const username = String(body.username ?? "").trim();
    const password = String(body.password ?? "");
    if (!username || !password) {
      return json(reply, 400, {
        code: "BAD_REQUEST",
        message: "username and password are required",
      });
    }

    const proxy = await saas.proxyLogin(username, password);
    if (proxy.kind === "invalid") {
      return json(reply, 401, {
        code: "INVALID_CREDENTIALS",
        message: "Invalid username or password",
      });
    }
    if (proxy.kind === "unavailable") {
      return json(reply, 502, {
        code: "SAAS_UNAVAILABLE",
        message: "saas IdP unavailable",
      });
    }
    const saasLogin = proxy.body;

    // R2 最小面：无 admin/tenants 富化（tenant_key 解析挂账 R3+）——
    // name/code 降级 tenantId 原值（nextjs best-effort 失败分支同形状）。
    const tenants: SnapshotTenant[] = (saasLogin.availableTenants ?? [])
      .filter(
        (t): t is { tenantId: string; roleIds?: string[]; status?: string } =>
          !!t.tenantId && t.status !== "removed",
      )
      .map((t) => ({
        tenantId: t.tenantId,
        code: t.tenantId,
        name: t.tenantId,
        roleIds: t.roleIds ?? [],
      }));

    // 回退链用 ||（saas user 无 displayName 且空串 falsy，?? 拦不住——记忆陷阱）
    const saasUser = saasLogin.user ?? {};
    const user = {
      id: saasUser.id || saasLogin.userId || "unknown",
      username: saasUser.username || saasUser.email || "unknown",
      displayName:
        saasUser.displayName || saasUser.username || saasUser.email || "未知用户",
      roleCode: tenants[0]?.roleIds?.[0] || "member",
    };

    const currentTenantId = saasLogin.currentTenantId ?? tenants[0]?.tenantId ?? null;

    putUserSnapshot(user.id, user);
    putMembershipSnapshot(user.id, tenants);

    // refreshToken：saas 下发的 RT 内嵌进 lab 自签 refresh JWT（M01.F05.I04）；
    // saas 未发（缺键/空）时省略键——禁空 claim 签发、禁 demo 兜底（ADR-0019）。
    // 第三参嵌已选租户 claim（2026-12-05 三缺陷批②，镜像 nextjs login 同款）。
    const refreshToken = saasLogin.refreshToken
      ? await signer.issueRefresh(user.id, saasLogin.refreshToken, currentTenantId)
      : undefined;

    return json(reply, 200, {
      token: await signer.issue(user.id, currentTenantId),
      ...(refreshToken ? { refreshToken } : {}),
      user,
      tenants,
    });
  });

  app.post("/api/auth/refresh", async (req, reply) => {
    const body = (req.body ?? {}) as { refreshToken?: string };
    const rt = String(body.refreshToken ?? "");
    if (!rt) {
      return json(reply, 401, { code: "UNAUTHORIZED", message: "Invalid refresh token" });
    }

    // 双验签闸：签名 + typ=refresh（access token 冒充 RT 在此拒绝）。
    let sub: string;
    let saasRt: string;
    let rtTenantId: string | null = null;
    try {
      const claims = await signer.verify(rt, "refresh");
      const embedded = (claims as { saas_refresh_token?: string }).saas_refresh_token;
      if (!embedded) throw new Error("missing saas_refresh_token claim");
      sub = claims.sub;
      saasRt = embedded;
      rtTenantId = claims.tenant_id ?? null;
    } catch {
      return json(reply, 401, { code: "UNAUTHORIZED", message: "Invalid refresh token" });
    }

    // saas grant 轮换：invalid_grant（未知/已用 RT）归一 401、不可达归一 502（R4）；
    // ok 但缺新 RT = saas 轮换契约违约 → 502（非客户端错）。
    const grant = await saas.proxyRefresh(saasRt);
    if (grant.kind === "invalid_grant") {
      return json(reply, 401, { code: "UNAUTHORIZED", message: "Invalid refresh token" });
    }
    if (grant.kind === "unavailable") {
      return json(reply, 502, {
        code: "SAAS_UNAVAILABLE",
        message: "saas IdP unavailable",
      });
    }
    const newSaasRt = grant.body.refreshToken ?? "";
    if (!newSaasRt) {
      return json(reply, 502, {
        code: "SAAS_UNAVAILABLE",
        message: "saas refresh grant missing rotated refreshToken",
      });
    }

    // 快照回读（miss = 会话态丢失，客户端重登恢复——镜像 me 语义）。
    const user = getUserSnapshot(sub);
    if (!user) {
      return json(reply, 401, {
        code: "USER_UNAVAILABLE",
        message: `user snapshot unavailable for user ${sub}; re-login to recover`,
      });
    }
    const tenants = getMembershipSnapshot(sub);
    if (!tenants) {
      return json(reply, 401, {
        code: "MEMBERSHIP_UNAVAILABLE",
        message: `membership snapshot unavailable for user ${sub}; refresh to recover`,
      });
    }

    // 租户保留链（2026-12-05 三缺陷批②，镜像 nextjs refresh 同款）：
    // Authorization 头 access token claim（ignoreExpiration——刚 401 的过期
    // token 仍要信签名读租户，前端 axios 拦截器对 refresh 请求也注 Bearer）→
    // RT claim → 成员校验守卫 → 快照首租户。switch 后已选租户不再静默回摆。
    let tenantId: string | null = null;
    const authz = req.headers.authorization;
    if (authz?.startsWith("Bearer ")) {
      try {
        const c = await signer.verify(authz.slice("Bearer ".length), undefined, {
          ignoreExpiration: true,
        });
        if (c.tenant_id) tenantId = c.tenant_id;
      } catch {
        /* 陈旧/异签/伪造 token：忽略，落到链下一环 */
      }
    }
    tenantId = tenantId ?? rtTenantId;
    if (tenantId && tenants.length > 0 && !tenants.some((t) => t.tenantId === tenantId)) {
      tenantId = null;
    }
    tenantId = tenantId ?? tenants[0]?.tenantId ?? null;

    return json(reply, 200, {
      token: await signer.issue(sub, tenantId),
      refreshToken: await signer.issueRefresh(sub, newSaasRt, tenantId),
      user,
      tenants,
    });
  });

  app.get("/api/auth/me", async (req, reply) => {
    const authz = req.headers.authorization;
    const sub = bearerClaim(authz, (p) => p.sub ?? null);
    if (sub === null) {
      return json(reply, 401, {
        code: "UNAUTHORIZED",
        message: "Bearer token required (ADR-0019)",
      });
    }
    const user = getUserSnapshot(sub);
    if (!user) {
      return json(reply, 401, {
        code: "USER_UNAVAILABLE",
        message: `user snapshot unavailable for user ${sub}; re-login to recover`,
      });
    }
    const tenants = getMembershipSnapshot(sub);
    if (!tenants) {
      return json(reply, 401, {
        code: "MEMBERSHIP_UNAVAILABLE",
        message: `membership snapshot unavailable for user ${sub}; refresh to recover`,
      });
    }
    return json(reply, 200, {
      user,
      tenants,
      currentTenantId:
        bearerClaim(authz, (p) => p.tenant_id ?? null) ?? tenants[0]?.tenantId ?? "",
    });
  });
}
