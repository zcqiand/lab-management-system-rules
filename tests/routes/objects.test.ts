import { afterAll, beforeAll, describe, expect } from "vitest";
import { fnTest } from "../fn.js";
import { inArray } from "drizzle-orm";
import { db } from "@/db/client.js";
import {
  inspectionObjects,
  inspectionSpecialtyObjects,
  inspectionSpecialties,
} from "@/db/schema.js";
import { buildApp } from "@/app.js";
import type { FastifyInstance } from "fastify";

// fn: M06.F02.I01-I04 检测项目域（REQ-2026-044 批①；I09 junction 列表锚在 inspection-links.test.ts）
// 数据面：lab_test 真库；自建 unique 行 + 收尾清理（禁复用种子行）。
// 专项过滤语义 = junction EXISTS（springboot InspectionObjectRepository.filter 正典），
// 非对象表直列过滤（列已摘）；DTO 的 inspectionSpecialtyCode 由 junction 装配
// （springboot toDto(e, specialtyOf) 同款），create 校验必填但不落 junction。

const app: FastifyInstance = await buildApp();
const token = await app.labJwt.issue("test-user", "tenant-A");
const authz = { authorization: `Bearer ${token}` };

const BASE = "/api/inspection/objects";
const CODES = ["RQ44-OB-A", "RQ44-OB-B"];
const SP_A = "RQ44-SP2-A";
const SP_B = "RQ44-SP2-B";
const NEW = "RQ44-OB-NEW";
const TMP = "RQ44-OB-TMP";
const TINY = "RQ44-OB-TINY";
const CLEANUP_CODES = [...CODES, NEW, TMP, TINY];

async function cleanup() {
  await db
    .delete(inspectionSpecialtyObjects)
    .where(inArray(inspectionSpecialtyObjects.inspectionObjectCode, CLEANUP_CODES));
  await db
    .delete(inspectionObjects)
    .where(inArray(inspectionObjects.code, CLEANUP_CODES));
  await db
    .delete(inspectionSpecialties)
    .where(inArray(inspectionSpecialties.code, [SP_A, SP_B]));
}

beforeAll(async () => {
  await cleanup();
  await db.insert(inspectionSpecialties).values([
    { code: SP_A, officialNo: "RQ44-OF2-A", name: "RQ44 项目域专项 A" },
    { code: SP_B, officialNo: "RQ44-OF2-B", name: "RQ44 项目域专项 B" },
  ]);
  await db.insert(inspectionObjects).values([
    {
      code: "RQ44-OB-A",
      sourceProjectNo: "RQ44-OB-A",
      sourceProjectName: "RQ44 项目 A",
      name: "RQ44 检测项目 A",
      nameI18n: { en: "RQ44 Object Alpha EN" },
      sortOrder: 9201,
    },
    {
      code: "RQ44-OB-B",
      sourceProjectNo: "RQ44-OB-B",
      sourceProjectName: "RQ44 项目 B",
      name: "RQ44 检测项目 B",
      sortOrder: 9202,
    },
    // 终审 #3：最小 sortOrder 行最后插入——排序正确则它排第一（INSERT 序≠排序序）
    {
      code: TINY,
      sourceProjectNo: TINY,
      sourceProjectName: "RQ44 项目 TINY",
      name: "RQ44 检测项目 TINY",
      sortOrder: -1,
    },
  ]);
  await db
    .insert(inspectionSpecialtyObjects)
    .values([{ inspectionSpecialtyCode: SP_A, inspectionObjectCode: "RQ44-OB-A" }]);
});

afterAll(async () => {
  await cleanup();
  await app.close();
});

describe("GET /api/inspection/objects", () => {
  fnTest(
    ["M06.F02.I01"],
    "list 回显不切片 + keyword code/name 双匹配 + Page 形状",
    async () => {
      const res = await app.inject({
        method: "GET",
        url: `${BASE}?page=1&pageSize=1&keyword=RQ44-OB`,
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
      const byName = await app.inject({
        method: "GET",
        url: `${BASE}?keyword=${encodeURIComponent("RQ44 检测项目 B")}`,
        headers: authz,
      });
      expect(byName.statusCode).toBe(200);
      const named = byName.json().items as Array<{ code: string; name: string }>;
      expect(named.some((r) => r.code === "RQ44-OB-B")).toBe(true);
      expect(named.some((r) => r.code === "RQ44-OB-A")).toBe(false);
    },
  );

  // 终审 #3（re-graded）：rules 正典 inspection.ts:125 同款 (sortOrder, code) 双键升序
  fnTest(
    ["M06.F02.I01"],
    "list 排序 (sortOrder, code) 双键升序：最小 sortOrder 行最后插入仍排第一",
    async () => {
      const res = await app.inject({ method: "GET", url: BASE, headers: authz });
      expect(res.statusCode).toBe(200);
      const items = res.json().items as Array<{ code: string; sortOrder: number }>;
      expect(items[0]?.code).toBe(TINY);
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

  // 终审 #4（re-graded）：专项过滤语义 = M06.F02.I01（I09 是 junction 列表端点，锚在
  // inspection-links.test.ts——原锚 I09 为 trace 假覆盖）
  fnTest(
    ["M06.F02.I01"],
    "list_filterBySpecialtyViaJunction：EXISTS 子查询两面",
    async () => {
      const hit = await app.inject({
        method: "GET",
        url: `${BASE}?inspectionSpecialtyCode=${SP_A}`,
        headers: authz,
      });
      expect(hit.statusCode).toBe(200);
      const hitCodes = (hit.json().items as Array<{ code: string }>).map((r) => r.code);
      expect(hitCodes).toContain("RQ44-OB-A");
      expect(hitCodes).not.toContain("RQ44-OB-B");

      const miss = await app.inject({
        method: "GET",
        url: `${BASE}?inspectionSpecialtyCode=${SP_B}`,
        headers: authz,
      });
      expect(miss.statusCode).toBe(200);
      const missCodes = (miss.json().items as Array<{ code: string }>).map((r) => r.code);
      expect(missCodes).not.toContain("RQ44-OB-A");
      expect(missCodes).not.toContain("RQ44-OB-B");
    },
  );

  // refdata-i18n（Task 7 实付）：list 行零 null——*_i18n 孪生列可空，optional 语义
  // =未灌译文键缺席（toDto 剔 null，specialties/tech-req/calc 正典同款）。
  // objects list 此前漏包 toDto，null 直出违约（CT 存在形状断言红先证）。
  fnTest(
    ["M06.F02.I01"],
    "list 行零 null（i18n 孪生可空列键缺席=optional 语义）",
    async () => {
      const res = await app.inject({ method: "GET", url: BASE, headers: authz });
      expect(res.statusCode).toBe(200);
      const items = res.json().items as Array<Record<string, unknown>>;
      expect(items.length).toBeGreaterThan(0);
      for (const row of items) {
        for (const [k, v] of Object.entries(row)) {
          expect(v, `行 ${row.code} 键 ${k} 为 null（应剔键）`).not.toBeNull();
        }
      }
    },
  );
  // refdata-i18n（Task 8）：keyword 三路匹配——code / 基列 name /
  // Accept-Language 解析 locale 对应 name_i18n->>localeKey LIKE；
  // 缺头/乱值回退三路全扫（i18n 路全扫五语键，spec §keyword 三路匹配）。
  fnTest(
    ["M06.F02.I01"],
    "keyword 三路匹配：en 头命中译文 / zh 命中基列 / code 命中 / 缺头·乱值头全扫回退",
    async () => {
      const hitCodes = (res: { json(): { items: Array<{ code: string }> } }) =>
        (res.json().items as Array<{ code: string }>)
          .filter((r) => r.code === "RQ44-OB-A" || r.code === "RQ44-OB-B")
          .map((r) => r.code);

      // ① en 头 + en 关键词 → 命中 name_i18n->>'en'
      const enHit = await app.inject({
        method: "GET",
        url: `${BASE}?keyword=${encodeURIComponent("RQ44 Object Alpha EN")}`,
        headers: { ...authz, "accept-language": "en" },
      });
      expect(enHit.statusCode).toBe(200);
      expect(hitCodes(enHit)).toEqual(["RQ44-OB-A"]);

      // ② zh 关键词 → 命中基列 name（与头无关也命中）
      const zhHit = await app.inject({
        method: "GET",
        url: `${BASE}?keyword=${encodeURIComponent("检测项目 B")}`,
        headers: { ...authz, "accept-language": "en" },
      });
      expect(hitCodes(zhHit)).toEqual(["RQ44-OB-B"]);

      // ③ code 关键词 → 命中两行
      const codeHit = await app.inject({
        method: "GET",
        url: `${BASE}?keyword=RQ44-OB-`,
        headers: { ...authz, "accept-language": "ja" },
      });
      expect(hitCodes(codeHit).sort()).toEqual(["RQ44-OB-A", "RQ44-OB-B"]);

      // ④ 缺 Accept-Language 头 → 回退三路全扫：en 关键词也命中
      const noHeader = await app.inject({
        method: "GET",
        url: `${BASE}?keyword=${encodeURIComponent("RQ44 Object Alpha EN")}`,
        headers: authz,
      });
      expect(hitCodes(noHeader)).toEqual(["RQ44-OB-A"]);

      // ⑤ 乱值头（非五语）→ 同全扫回退
      const junkHeader = await app.inject({
        method: "GET",
        url: `${BASE}?keyword=${encodeURIComponent("RQ44 Object Alpha EN")}`,
        headers: { ...authz, "accept-language": "xx-YY" },
      });
      expect(hitCodes(junkHeader)).toEqual(["RQ44-OB-A"]);
    },
  );
});

describe("POST /api/inspection/objects", () => {
  fnTest(
    ["M06.F02.I02"],
    "create 200 + 缺省面 + 必填校验（specialtyCode 校验不落 junction）",
    async () => {
      const res = await app.inject({
        method: "POST",
        url: BASE,
        headers: authz,
        payload: {
          code: NEW,
          name: "RQ44 检测项目 NEW",
          inspectionSpecialtyCode: SP_A,
          sourceProjectNo: NEW,
          sourceProjectName: "RQ44 项目 NEW",
        },
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.code).toBe(NEW);
      expect(body.isOptionalForQualification).toBe(false);
      expect(body.isOfficial).toBe(true);
      expect(body.enabled).toBe(true);
      expect(body.sortOrder).toBe(0);
      expect(body.id).toBe(NEW);
      expect(body.createdAt).toBeTruthy();
      expect(body.updatedAt).toBeTruthy();
      // create 不落 junction（springboot createObject 同款）：过滤查不到
      const after = await app.inject({
        method: "GET",
        url: `${BASE}?inspectionSpecialtyCode=${SP_A}`,
        headers: authz,
      });
      expect(
        (after.json().items as Array<{ code: string }>).map((r) => r.code),
      ).not.toContain(NEW);

      const missing = await app.inject({
        method: "POST",
        url: BASE,
        headers: authz,
        payload: { code: "RQ44-OB-X", name: "x" },
      });
      expect(missing.statusCode).toBe(400);
      expect(missing.json()).toMatchObject({ code: "BAD_REQUEST" });
    },
  );
});

describe("PUT /api/inspection/objects/:code", () => {
  fnTest(["M06.F02.I03"], "update PATCH 语义：只覆盖给出字段，未传字段保留", async () => {
    const res = await app.inject({
      method: "PUT",
      url: `${BASE}/RQ44-OB-A`,
      headers: authz,
      payload: { enabled: false },
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.enabled).toBe(false);
    expect(body.name).toBe("RQ44 检测项目 A");
    expect(body.sourceProjectNo).toBe("RQ44-OB-A");
    expect(body.isOfficial).toBe(true);
    expect(body.sortOrder).toBe(9201);
    expect(body.updatedAt).toBeTruthy();
  });
});

describe("DELETE /api/inspection/objects/:code", () => {
  fnTest(["M06.F02.I04"], "delete 204 → 再删 404", async () => {
    await db.insert(inspectionObjects).values({
      code: TMP,
      sourceProjectNo: TMP,
      sourceProjectName: "RQ44 项目 TMP",
      name: "RQ44 检测项目 TMP",
    });
    const res = await app.inject({
      method: "DELETE",
      url: `${BASE}/${TMP}`,
      headers: authz,
    });
    expect(res.statusCode).toBe(204);
    const again = await app.inject({
      method: "DELETE",
      url: `${BASE}/${TMP}`,
      headers: authz,
    });
    expect(again.statusCode).toBe(404);
    expect(again.json()).toMatchObject({ code: "NOT_FOUND" });
  });
});
