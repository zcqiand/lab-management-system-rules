import { afterAll, beforeAll, describe, expect } from "vitest";
import { fnTest } from "../fn.js";
import { eq } from "drizzle-orm";
import { db } from "@/db/client.js";
import { inspectionSpecialties } from "@/db/schema.js";
import { buildApp } from "@/app.js";
import type { FastifyInstance } from "fastify";

// fn: M06.F01.I01-I04 检测专项域（REQ-2026-044 批①）
// 数据面：lab_test 真库；自建 unique 行 + 收尾清理（禁复用种子行）。
// 状态面：list/get/create/update=200，delete=204 且 missing→404（shared 契约正典）；
// create 缺省 isOfficial/enabled=true（springboot fromCreateSpecialty 同款，plan 误记 false 已翻案）。

const app: FastifyInstance = await buildApp();
const token = await app.labJwt.issue("test-user", "tenant-A");
const authz = { authorization: `Bearer ${token}` };

const BASE = "/api/inspection/specialties";
const CODES = ["RQ44-SP-A", "RQ44-SP-B"];
const CLEANUP_CODES = [...CODES, "RQ44-SP-NEW", "RQ44-SP-TMP", "RQ44-SP-TINY"];

async function cleanup() {
  for (const code of CLEANUP_CODES) {
    await db.delete(inspectionSpecialties).where(eq(inspectionSpecialties.code, code));
  }
}

beforeAll(async () => {
  await cleanup();
  await db.insert(inspectionSpecialties).values([
    { code: "RQ44-SP-A", officialNo: "RQ44-OF-A", name: "RQ44 专项 A", sortOrder: 9101 },
    { code: "RQ44-SP-B", officialNo: "RQ44-OF-B", name: "RQ44 专项 B", sortOrder: 9102 },
    // 终审 #3：最小 sortOrder 行最后插入——排序正确则它排第一（INSERT 序≠排序序）
    {
      code: "RQ44-SP-TINY",
      officialNo: "RQ44-OF-TINY",
      name: "RQ44 专项 TINY",
      sortOrder: -1,
    },
  ]);
});

afterAll(async () => {
  await cleanup();
  await app.close();
});

describe("GET /api/inspection/specialties", () => {
  fnTest(
    ["M06.F01.I01"],
    "list 回显不切片 + keyword code/name 双匹配 + Page 形状",
    async () => {
      const res = await app.inject({
        method: "GET",
        url: `${BASE}?page=1&pageSize=1&keyword=RQ44-SP`,
        headers: authz,
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body).toHaveProperty("items");
      expect(body).toHaveProperty("total");
      const mine = body.items.filter((r: { code: string }) => CODES.includes(r.code));
      expect(mine).toHaveLength(2);
      expect(body.page).toBe(1);
      expect(body.pageSize).toBe(1);
      for (const item of mine) {
        expect(item.id).toBe(item.code);
        expect(item.officialNo).toBeTruthy();
      }
      const byName = await app.inject({
        method: "GET",
        url: `${BASE}?keyword=${encodeURIComponent("RQ44 专项 B")}`,
        headers: authz,
      });
      expect(byName.statusCode).toBe(200);
      const named = byName.json().items as Array<{ code: string; name: string }>;
      expect(named.some((r) => r.code === "RQ44-SP-B")).toBe(true);
      expect(named.some((r) => r.code === "RQ44-SP-A")).toBe(false);
    },
  );

  // 终审 #3（re-graded）：rules 正典 inspection.ts:125 同款 (sortOrder, code) 双键升序
  fnTest(
    ["M06.F01.I01"],
    "list 排序 (sortOrder, code) 双键升序：最小 sortOrder 行最后插入仍排第一",
    async () => {
      const res = await app.inject({ method: "GET", url: BASE, headers: authz });
      expect(res.statusCode).toBe(200);
      const items = res.json().items as Array<{ code: string; sortOrder: number }>;
      expect(items[0]?.code).toBe("RQ44-SP-TINY");
      let prev: { code: string; sortOrder: number } | undefined;
      for (const cur of items) {
        if (prev) {
          expect(
            cur.sortOrder > prev.sortOrder ||
              (cur.sortOrder === prev.sortOrder && cur.code > prev.code),
          ).toBe(true);
        }
        prev = cur;
      }
    },
  );
});

describe("POST /api/inspection/specialties", () => {
  fnTest(
    ["M06.F01.I02"],
    "create 200 + 缺省 isOfficial/enabled=true + dup 400 + 必填校验",
    async () => {
      const res = await app.inject({
        method: "POST",
        url: BASE,
        headers: authz,
        payload: {
          code: "RQ44-SP-NEW",
          officialNo: "RQ44-OF-NEW",
          name: "RQ44 专项 NEW",
        },
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe("RQ44-SP-NEW");
      expect(body.isOfficial).toBe(true);
      expect(body.enabled).toBe(true);
      expect(body.sortOrder).toBe(0);
      expect(body.id).toBe("RQ44-SP-NEW");
      expect(body.createdAt).toBeTruthy();
      expect(body.updatedAt).toBeTruthy();

      const dup = await app.inject({
        method: "POST",
        url: BASE,
        headers: authz,
        payload: {
          code: "RQ44-SP-NEW",
          officialNo: "RQ44-OF-NEW",
          name: "RQ44 专项 NEW",
        },
      });
      expect(dup.statusCode).toBe(400);
      expect(dup.json()).toMatchObject({
        code: "BAD_REQUEST",
        message: "专项编码已存在",
      });

      const missing = await app.inject({
        method: "POST",
        url: BASE,
        headers: authz,
        payload: { code: "RQ44-SP-X" },
      });
      expect(missing.statusCode).toBe(400);
      expect(missing.json()).toMatchObject({ code: "BAD_REQUEST" });
    },
  );
});

describe("PUT /api/inspection/specialties/:code", () => {
  fnTest(["M06.F01.I03"], "update PATCH 语义：只覆盖给出字段，未传字段保留", async () => {
    const res = await app.inject({
      method: "PUT",
      url: `${BASE}/RQ44-SP-A`,
      headers: authz,
      payload: { enabled: false },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.enabled).toBe(false);
    expect(body.name).toBe("RQ44 专项 A");
    expect(body.officialNo).toBe("RQ44-OF-A");
    expect(body.sortOrder).toBe(9101);
    expect(body.updatedAt).toBeTruthy();
  });
});

describe("DELETE /api/inspection/specialties/:code", () => {
  fnTest(["M06.F01.I04"], "delete 204 → 再删 404", async () => {
    await db.insert(inspectionSpecialties).values({
      code: "RQ44-SP-TMP",
      officialNo: "RQ44-OF-TMP",
      name: "RQ44 专项 TMP",
    });
    const res = await app.inject({
      method: "DELETE",
      url: `${BASE}/RQ44-SP-TMP`,
      headers: authz,
    });
    expect(res.statusCode).toBe(204);
    const again = await app.inject({
      method: "DELETE",
      url: `${BASE}/RQ44-SP-TMP`,
      headers: authz,
    });
    expect(again.statusCode).toBe(404);
    expect(again.json()).toMatchObject({ code: "NOT_FOUND" });
  });
});
