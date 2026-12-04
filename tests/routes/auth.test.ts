import { describe, expect } from "vitest";
import { fnTest } from "../fn.js";
import { buildApp } from "@/app.js";
import { LabJwtSigner } from "@/lib/auth/jwt.js";
import { putMembershipSnapshot } from "@/lib/auth/snapshot.js";
import type { SaasFetch } from "@/lib/auth/saas-client.js";

// fn: M01.F05.I01（login）+ M00.F01.I01（me）R2 最小面（Task 4）
const okSaas =
  (body: object): SaasFetch =>
  async () =>
    new Response(JSON.stringify(body), { status: 200 });

const aliceSaas = {
  userId: "saas-user-1",
  accessToken: "saas-access-token",
  refreshToken: "saas-rt-alice-1",
  user: { id: "saas-user-1", username: "alice", displayName: "Alice" },
  currentTenantId: "tenant-uuid-1",
  availableTenants: [
    { tenantId: "tenant-uuid-1", roleIds: ["admin"], status: "active" },
    { tenantId: "tenant-uuid-2", roleIds: ["member"], status: "active" },
    { tenantId: "tenant-uuid-3", roleIds: ["member"], status: "removed" },
  ],
};

async function login(
  app: ReturnType<typeof buildApp> extends Promise<infer T> ? T : never,
  body: object,
) {
  return app.inject({ method: "POST", url: "/api/auth/login", payload: body });
}

describe("POST /api/auth/login", () => {
  fnTest(
    ["M01.F05.I01"],
    "saas 200 → 200，token 可 verify 出 tenant_id claim，tenants 过滤 removed",
    async () => {
      const app = await buildApp({ saasFetch: okSaas(aliceSaas) });
      const res = await login(app, { username: "alice", password: "dev123456" });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.user.username).toBe("alice");
      expect(body.user.displayName).toBe("Alice");
      expect(body.tenants).toHaveLength(2);
      expect(body.tenants[0].tenantId).toBe("tenant-uuid-1");
      const claims = await app.labJwt.verify(body.token);
      expect(claims.tenant_id).toBe("tenant-uuid-1");
      expect(claims.sub).toBe("saas-user-1");
      expect(typeof body.refreshToken).toBe("string");
      expect(body.refreshToken.split(".")).toHaveLength(3);
      const rtClaims = await app.labJwt.verify(body.refreshToken, "refresh");
      expect(rtClaims.saas_refresh_token).toBe("saas-rt-alice-1");
      // 2026-12-05 三缺陷批②：RT 嵌已选租户 claim（镜像 nextjs login 同款），
      // refresh 路由按它保留租户，不再静默回摆首租户。
      expect(rtClaims.tenant_id).toBe("tenant-uuid-1");
      await app.close();
    },
  );

  fnTest(
    ["M01.F05.I01"],
    "saas 响应无 refreshToken → 本仓响应省略 refreshToken 键（ADR-0019）",
    async () => {
      const noRt = { ...aliceSaas } as Record<string, unknown>;
      delete noRt.refreshToken;
      const app = await buildApp({ saasFetch: okSaas(noRt) });
      const res = await login(app, { username: "alice", password: "dev123456" });
      expect(res.statusCode).toBe(200);
      expect(res.json().refreshToken).toBeUndefined();
      await app.close();
    },
  );

  fnTest(["M01.F05.I01"], "缺 username/password → 400 BAD_REQUEST", async () => {
    const app = await buildApp({ saasFetch: okSaas(aliceSaas) });
    const res = await login(app, { username: "alice" });
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({
      code: "BAD_REQUEST",
      message: "username and password are required",
    });
    await app.close();
  });

  fnTest(["M01.F05.I01"], "saas 401 → 401 INVALID_CREDENTIALS 逐字面", async () => {
    const app = await buildApp({
      saasFetch: async () => new Response("{}", { status: 401 }),
    });
    const res = await login(app, { username: "alice", password: "wrong" });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual({
      code: "INVALID_CREDENTIALS",
      message: "Invalid username or password",
    });
    await app.close();
  });

  fnTest(["M01.F05.I01"], "saas 网络错 → 502 SAAS_UNAVAILABLE 逐字面", async () => {
    const app = await buildApp({
      saasFetch: async () => {
        throw new Error("ECONNREFUSED");
      },
    });
    const res = await login(app, { username: "alice", password: "x" });
    expect(res.statusCode).toBe(502);
    expect(res.json()).toEqual({
      code: "SAAS_UNAVAILABLE",
      message: "saas IdP unavailable",
    });
    await app.close();
  });
});

describe("GET /api/auth/me", () => {
  fnTest(["M00.F01.I01"], "无 token → 401 Bearer 信封逐字面（ADR-0019）", async () => {
    const app = await buildApp({ saasFetch: okSaas(aliceSaas) });
    const res = await app.inject({ method: "GET", url: "/api/auth/me" });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual({
      code: "UNAUTHORIZED",
      message: "Bearer token required (ADR-0019)",
    });
    await app.close();
  });

  fnTest(
    ["M00.F01.I01"],
    "login 后 me → CurrentUserSession 形状（user/tenants/currentTenantId）",
    async () => {
      const app = await buildApp({ saasFetch: okSaas(aliceSaas) });
      const loginRes = await login(app, { username: "alice", password: "dev123456" });
      const token = loginRes.json().token;
      const res = await app.inject({
        method: "GET",
        url: "/api/auth/me",
        headers: { authorization: `Bearer ${token}` },
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.user.username).toBe("alice");
      expect(body.tenants).toHaveLength(2);
      expect(body.tenants[0].code).toBe("tenant-uuid-1");
      expect(body.currentTenantId).toBe("tenant-uuid-1");
      await app.close();
    },
  );
});

// M01.F05.I04 refresh 真路径（2026-11-24 refresh-token 链批 Task 3）。
// stub 纪律（spec R10）：URL 路由式，按 url 分发 /oauth/token 与 /auth/login；
// URL 无关 stub 无法区分路由打的 saas 端点=假绿温床，禁用。
describe("POST /api/auth/refresh", () => {
  const stubByRoute =
    (oauthStatus: number, oauthBody: object): SaasFetch =>
    async (url) => {
      if (url.includes("/oauth/token")) {
        return new Response(JSON.stringify(oauthBody), { status: oauthStatus });
      }
      return new Response(JSON.stringify({ ...aliceSaas }), { status: 200 });
    };

  const rtEnvelope = { code: "UNAUTHORIZED", message: "Invalid refresh token" };
  const expectedTenants = [
    {
      tenantId: "tenant-uuid-1",
      code: "tenant-uuid-1",
      name: "tenant-uuid-1",
      roleIds: ["admin"],
    },
    {
      tenantId: "tenant-uuid-2",
      code: "tenant-uuid-2",
      name: "tenant-uuid-2",
      roleIds: ["member"],
    },
  ];

  fnTest(["M01.F05.I04"], "login→refresh(返回的 RT) → 200 双新 token 轮换", async () => {
    const app = await buildApp({
      saasFetch: stubByRoute(200, {
        accessToken: "saas-at-rotated",
        refreshToken: "saas-rt-rotated-1",
      }),
    });
    const loginRes = await login(app, { username: "alice", password: "dev123456" });
    const loginBody = loginRes.json();
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/refresh",
      payload: { refreshToken: loginBody.refreshToken },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    const claims = await app.labJwt.verify(body.token, "access");
    expect(claims.sub).toBe("saas-user-1");
    const rtClaims = await app.labJwt.verify(body.refreshToken, "refresh");
    expect(rtClaims.saas_refresh_token).toBe("saas-rt-rotated-1");
    expect(body.user.roleCode).toBe("admin");
    expect(body.tenants).toEqual(expectedTenants);
    await app.close();
  });

  fnTest(["M01.F05.I04"], "缺 refreshToken → 401（ADR-0019）", async () => {
    const app = await buildApp({ saasFetch: stubByRoute(200, {}) });
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/refresh",
      payload: {},
    });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual(rtEnvelope);
    await app.close();
  });

  fnTest(["M01.F05.I04"], "garbage 字符串 → 401", async () => {
    const app = await buildApp({ saasFetch: stubByRoute(200, {}) });
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/refresh",
      payload: { refreshToken: "garbage.token.value" },
    });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual(rtEnvelope);
    await app.close();
  });

  fnTest(["M01.F05.I04"], "access token 当 RT（typ=access）→ 401", async () => {
    const app = await buildApp({ saasFetch: stubByRoute(200, {}) });
    const loginRes = await login(app, { username: "alice", password: "dev123456" });
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/refresh",
      payload: { refreshToken: loginRes.json().token },
    });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual(rtEnvelope);
    await app.close();
  });

  fnTest(["M01.F05.I04"], "saas oauth/token 400 → 归一 401（不透传 400）", async () => {
    const app = await buildApp({ saasFetch: stubByRoute(400, {}) });
    const loginRes = await login(app, { username: "alice", password: "dev123456" });
    const res = await app.inject({
      method: "POST",
      url: "/api/auth/refresh",
      payload: { refreshToken: loginRes.json().refreshToken },
    });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual(rtEnvelope);
    await app.close();
  });

  fnTest(
    ["M01.F05.I04"],
    "saas oauth/token 网络错 → 502 SAAS_UNAVAILABLE 逐字面",
    async () => {
      const app = await buildApp({
        saasFetch: async (url) => {
          if (url.includes("/oauth/token")) throw new Error("ECONNREFUSED");
          return new Response(JSON.stringify({ ...aliceSaas }), { status: 200 });
        },
      });
      const loginRes = await login(app, { username: "alice", password: "dev123456" });
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/refresh",
        payload: { refreshToken: loginRes.json().refreshToken },
      });
      expect(res.statusCode).toBe(502);
      expect(res.json()).toEqual({
        code: "SAAS_UNAVAILABLE",
        message: "saas IdP unavailable",
      });
      await app.close();
    },
  );

  fnTest(
    ["M01.F05.I04"],
    "快照 miss（未 login 的 ghost RT）→ 401 USER_UNAVAILABLE",
    async () => {
      const app = await buildApp({
        saasFetch: stubByRoute(200, { refreshToken: "saas-rt-ghost-rotated" }),
      });
      const ghost = new LabJwtSigner(
        process.env.LAB_JWT_SECRET!,
        process.env.LAB_JWT_ISSUER!,
        3600,
        604800,
      );
      const rt = await ghost.issueRefresh("ghost-user", "saas-rt-x");
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/refresh",
        payload: { refreshToken: rt },
      });
      expect(res.statusCode).toBe(401);
      expect(res.json()).toEqual({
        code: "USER_UNAVAILABLE",
        message: "user snapshot unavailable for user ghost-user; re-login to recover",
      });
      await app.close();
    },
  );

  // === 2026-12-05 三缺陷批②：refresh 租户保留链（镜像 nextjs 同款四用例） ===
  // 链序：Authorization 头 access token claim（ignoreExpiration 验签）→ RT claim
  // → 成员校验守卫 → 快照首租户。switch 后已选租户不再静默回摆。
  fnTest(
    ["M01.F05.I04"],
    "refresh 保留 Authorization 头 access token 的已选租户（switch 后不回摆）",
    async () => {
      const app = await buildApp({
        saasFetch: stubByRoute(200, {
          accessToken: "saas-at-rotated",
          refreshToken: "saas-rt-rotated-1",
        }),
      });
      const loginRes = await login(app, { username: "alice", password: "dev123456" });
      const loginBody = loginRes.json();
      // 模拟 switch 到 tenant-uuid-2 后 access token 已过期（负 TTL 签发）
      const expiredSigner = new LabJwtSigner(
        process.env.LAB_JWT_SECRET!,
        process.env.LAB_JWT_ISSUER!,
        -1,
        604800,
      );
      const switched = await expiredSigner.issue("saas-user-1", "tenant-uuid-2");
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/refresh",
        payload: { refreshToken: loginBody.refreshToken },
        headers: { authorization: `Bearer ${switched}` },
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      const claims = await app.labJwt.verify(body.token, "access");
      expect(claims.tenant_id).toBe("tenant-uuid-2");
      // 轮换 RT 同步嵌保下来的租户
      const rtClaims = await app.labJwt.verify(body.refreshToken, "refresh");
      expect(rtClaims.tenant_id).toBe("tenant-uuid-2");
      await app.close();
    },
  );

  fnTest(
    ["M01.F05.I04"],
    "租户链成员校验：Authorization claim 租户 ∉ 快照 → 落快照首租户",
    async () => {
      const app = await buildApp({
        saasFetch: stubByRoute(200, {
          accessToken: "saas-at-rotated",
          refreshToken: "saas-rt-rotated-1",
        }),
      });
      const loginRes = await login(app, { username: "alice", password: "dev123456" });
      const forged = new LabJwtSigner(
        process.env.LAB_JWT_SECRET!,
        process.env.LAB_JWT_ISSUER!,
        3600,
        604800,
      );
      const ghostToken = await forged.issue("saas-user-1", "ghost-tenant");
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/refresh",
        payload: { refreshToken: loginRes.json().refreshToken },
        headers: { authorization: `Bearer ${ghostToken}` },
      });
      expect(res.statusCode).toBe(200);
      const claims = await app.labJwt.verify(res.json().token, "access");
      expect(claims.tenant_id).toBe("tenant-uuid-1");
      await app.close();
    },
  );

  fnTest(
    ["M01.F05.I04"],
    "membership 快照空数组 + RT 带 claim → 仍保 RT 租户",
    async () => {
      const app = await buildApp({
        saasFetch: stubByRoute(200, {
          accessToken: "saas-at-rotated",
          refreshToken: "saas-rt-rotated-1",
        }),
      });
      const loginRes = await login(app, { username: "alice", password: "dev123456" });
      // login 已写快照；覆写成空数组模拟快照租户集清空
      putMembershipSnapshot("saas-user-1", []);
      const res = await app.inject({
        method: "POST",
        url: "/api/auth/refresh",
        payload: { refreshToken: loginRes.json().refreshToken },
      });
      expect(res.statusCode).toBe(200);
      const claims = await app.labJwt.verify(res.json().token, "access");
      expect(claims.tenant_id).toBe("tenant-uuid-1");
      await app.close();
    },
  );
});
