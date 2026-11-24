import { describe, expect } from "vitest";
import { fnTest } from "../fn.js";
import { buildApp } from "@/app.js";
import { LabJwtSigner } from "@/lib/auth/jwt.js";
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
});
