import { expect, test } from "vitest";

import { buildApp } from "@/app";

// CORS 浏览器直连前置（2026-11-23 直连批 task8 live 冒烟实证指纹）：
// lab-nextjs http-client 拦截器全局 withCredentials=true（aspnetcore/springboot
// SSO state cookie 依赖，家族现状），跨源到 rules 的请求 credentials mode=include
// ——预检响应必须带 Access-Control-Allow-Credentials: true，否则浏览器整段拦
// （console 指纹：The value of the 'Access-Control-Allow-Credentials' header in
// the response is '' which must be 'true'）。
// 同批实证第二指纹：@fastify/cors 缺省 methods=GET,HEAD,POST，DELETE/PUT 预检
// 同样被浏览器拒——methods 须与 nextjs middleware.ts 家族形状对齐
// （GET,POST,PUT,PATCH,DELETE,OPTIONS）。工程设施测试不挂业务 fn-ID（fn.ts 纪律）。

test("OPTIONS 预检回 access-control-allow-credentials:true（withCredentials 直连前置）", async () => {
  const app = await buildApp();
  const res = await app.inject({
    method: "OPTIONS",
    url: "/api/calculation-methods",
    headers: {
      origin: "http://localhost:5201",
      "access-control-request-method": "GET",
      "access-control-request-headers": "authorization",
    },
  });
  expect(res.statusCode).toBe(204);
  expect(res.headers["access-control-allow-credentials"]).toBe("true");
  await app.close();
});

test("OPTIONS 预检 flutter dev origin 5208 白名单放行（回显 Allow-Origin，表单镜像批 2026-12-13）", async () => {
  // flutter SPA 直连本服务（rules 域字典/技术要求/求值面）——dev origin
  // http://localhost:5208 须入白名单。进程内显式设白名单保证断言确定性
  // （不依赖 shell env / setup-env 缺省值），跑完恢复现场。
  const prev = process.env.LAB_CORS_ALLOWED_ORIGINS;
  process.env.LAB_CORS_ALLOWED_ORIGINS =
    "http://localhost:5201,http://localhost:5208,http://127.0.0.1:5208";
  try {
    const app = await buildApp();
    for (const origin of ["http://localhost:5208", "http://127.0.0.1:5208"]) {
      const res = await app.inject({
        method: "OPTIONS",
        url: "/api/calculation-methods",
        headers: {
          origin,
          "access-control-request-method": "GET",
          "access-control-request-headers": "authorization",
        },
      });
      expect(res.statusCode).toBe(204);
      expect(res.headers["access-control-allow-origin"]).toBe(origin);
      expect(res.headers["access-control-allow-credentials"]).toBe("true");
    }
    await app.close();
  } finally {
    if (prev === undefined) {
      delete process.env.LAB_CORS_ALLOWED_ORIGINS;
    } else {
      process.env.LAB_CORS_ALLOWED_ORIGINS = prev;
    }
  }
});

test("OPTIONS 预检放行 PUT/DELETE/PATCH（家族 methods 形状，CRUD 直连前置）", async () => {
  const app = await buildApp();
  for (const m of ["PUT", "DELETE", "PATCH"]) {
    const res = await app.inject({
      method: "OPTIONS",
      url: "/api/calculation-methods/x/y",
      headers: {
        origin: "http://localhost:5201",
        "access-control-request-method": m,
        "access-control-request-headers": "authorization,content-type",
      },
    });
    expect(res.statusCode).toBe(204);
    const allowed = String(res.headers["access-control-allow-methods"] ?? "");
    expect(allowed).toContain(m);
  }
  await app.close();
});

test("OPTIONS 预检 vue dev origin 5203 白名单放行（回显 Allow-Origin，REQ-2026-044 批②）", async () => {
  // vue SPA 直连本服务（ADR-0061 M06/M04 前端直连批②新增第五前端）——dev origin
  // http://localhost:5203 须入白名单。进程内显式设白名单保证断言确定性
  // （5208 同款形状），跑完恢复现场。
  const prev = process.env.LAB_CORS_ALLOWED_ORIGINS;
  process.env.LAB_CORS_ALLOWED_ORIGINS =
    "http://localhost:5201,http://localhost:5203,http://127.0.0.1:5203";
  try {
    const app = await buildApp();
    for (const origin of ["http://localhost:5203", "http://127.0.0.1:5203"]) {
      const res = await app.inject({
        method: "OPTIONS",
        url: "/api/calculation-methods",
        headers: {
          origin,
          "access-control-request-method": "GET",
          "access-control-request-headers": "authorization",
        },
      });
      expect(res.statusCode).toBe(204);
      expect(res.headers["access-control-allow-origin"]).toBe(origin);
      expect(res.headers["access-control-allow-credentials"]).toBe("true");
    }
    await app.close();
  } finally {
    if (prev === undefined) {
      delete process.env.LAB_CORS_ALLOWED_ORIGINS;
    } else {
      process.env.LAB_CORS_ALLOWED_ORIGINS = prev;
    }
  }
});

test(".env.example CORS 模板含 5203 双形态（vue dev origin 模板钉，REQ-2026-044 批②）", async () => {
  // 模板内容钉：dev 白名单模板须含 vue 双形态（localhost ≠ 127.0.0.1，
  // 2026-12-12 指纹镜像）；缺失 = 新环境自举后 vue 直连被浏览器拦。
  const { readFileSync } = await import("node:fs");
  const template = readFileSync(new URL("../../.env.example", import.meta.url), "utf-8");
  const line = template
    .split("\n")
    .find((l) => l.startsWith("LAB_CORS_ALLOWED_ORIGINS="));
  expect(line, ".env.example 须有 LAB_CORS_ALLOWED_ORIGINS 行").toBeDefined();
  for (const origin of ["http://localhost:5203", "http://127.0.0.1:5203"]) {
    expect(line!.split("=")[1]!.split(","), `模板白名单须含 ${origin}`).toContain(origin);
  }
});
