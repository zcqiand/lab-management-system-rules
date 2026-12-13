import { afterAll, beforeAll, describe, expect } from "vitest";
import { fnTest } from "../fn.js";
import { eq, inArray } from "drizzle-orm";
import { db } from "@/db/client.js";
import {
  inspectionSpecialties,
  inspectionObjects,
  inspectionParameters,
  inspectionStandards,
  inspectionSpecialtyObjects,
  inspectionObjectParameters,
  inspectionObjectStandards,
} from "@/db/schema.js";
import { buildApp } from "@/app.js";
import type { FastifyInstance } from "fastify";

// fn: M06.F01.I05-I07 M06.F02.I05-I10 检测能力 junction 域（REQ-2026-044 批①）
// 数据面：lab_test 真库；自建 unique 行 + 收尾清理（先 links 后 parents）。
// link 语义 = 幂等 upsert 204（onConflictDoNothing，REQ-2026-001 四方一致）；
// unlink @body 契约 + query 双通道，未命中也 204（report-names links 正典）。

const app: FastifyInstance = await buildApp();
const token = await app.labJwt.issue("test-user", "tenant-A");
const authz = { authorization: `Bearer ${token}` };

const BASE = "/api/inspection/links";
const SP = "RQ44-SP3-X";
const OB = "RQ44-OB3-X";
const OB2 = "RQ44-OB3-Y";
const PM = "RQ44-PM3-X";
const STD = "RQ44-STD3-X";
const PARAM_CODES = [PM];
const OBJ_CODES = [OB, OB2];

async function cleanup() {
  await db
    .delete(inspectionSpecialtyObjects)
    .where(inArray(inspectionSpecialtyObjects.inspectionObjectCode, OBJ_CODES));
  await db
    .delete(inspectionObjectParameters)
    .where(inArray(inspectionObjectParameters.inspectionObjectCode, OBJ_CODES));
  await db
    .delete(inspectionObjectStandards)
    .where(inArray(inspectionObjectStandards.inspectionObjectCode, OBJ_CODES));
  await db.delete(inspectionObjects).where(inArray(inspectionObjects.code, OBJ_CODES));
  await db
    .delete(inspectionParameters)
    .where(inArray(inspectionParameters.code, PARAM_CODES));
  await db.delete(inspectionStandards).where(inArray(inspectionStandards.code, [STD]));
  await db.delete(inspectionSpecialties).where(inArray(inspectionSpecialties.code, [SP]));
}

beforeAll(async () => {
  await cleanup();
  await db.insert(inspectionSpecialties).values({
    code: SP,
    officialNo: "RQ44-OF3",
    name: "RQ44 links 专项",
  });
  await db.insert(inspectionObjects).values([
    {
      code: OB,
      sourceProjectNo: OB,
      sourceProjectName: "RQ44 项目 X",
      name: "RQ44 检测项目 X",
    },
    {
      code: OB2,
      sourceProjectNo: OB2,
      sourceProjectName: "RQ44 项目 Y",
      name: "RQ44 检测项目 Y",
    },
  ]);
  await db.insert(inspectionParameters).values({ code: PM, name: "RQ44 参数 X" });
  await db.insert(inspectionStandards).values({ code: STD, name: "RQ44 标准 X" });
});

afterAll(async () => {
  await cleanup();
  await app.close();
});

describe("POST /api/inspection/links/specialty-object", () => {
  fnTest(
    ["M06.F02.I05"],
    "link_specialtyObject_fresh204 + dup 幂等二连 204",
    async () => {
      const body = { inspectionSpecialtyCode: SP, inspectionObjectCode: OB };
      const fresh = await app.inject({
        method: "POST",
        url: `${BASE}/specialty-object`,
        headers: authz,
        payload: body,
      });
      expect(fresh.statusCode).toBe(204);
      // 幂等 upsert：同键二连 POST 不 400
      const dup = await app.inject({
        method: "POST",
        url: `${BASE}/specialty-object`,
        headers: authz,
        payload: body,
      });
      expect(dup.statusCode).toBe(204);
    },
  );
});

describe("GET /api/inspection/links/specialty-object", () => {
  fnTest(["M06.F02.I09"], "list_filterByTwoKeys + Page 形状", async () => {
    const res = await app.inject({
      method: "GET",
      url: `${BASE}/specialty-object?inspectionSpecialtyCode=${SP}`,
      headers: authz,
    });
    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body).toHaveProperty("items");
    expect(body).toHaveProperty("total");
    expect(body.page).toBe(1);
    const mine = body.items as Array<{ inspectionObjectCode: string }>;
    expect(mine.some((l) => l.inspectionObjectCode === OB)).toBe(true);
    const other = await app.inject({
      method: "GET",
      url: `${BASE}/specialty-object?inspectionObjectCode=${OB2}`,
      headers: authz,
    });
    expect(other.statusCode).toBe(200);
    const otherItems = other.json().items as Array<{ inspectionObjectCode: string }>;
    expect(otherItems.some((l) => l.inspectionObjectCode === OB)).toBe(false);
  });
});

describe("DELETE /api/inspection/links/specialty-object", () => {
  fnTest(["M06.F02.I06"], "unlink_miss_204 + 命中删净两面", async () => {
    // 未命中也 204（幂等 unlink）
    const miss = await app.inject({
      method: "DELETE",
      url: `${BASE}/specialty-object`,
      headers: authz,
      payload: { inspectionSpecialtyCode: SP, inspectionObjectCode: OB2 },
    });
    expect(miss.statusCode).toBe(204);
    const hit = await app.inject({
      method: "DELETE",
      url: `${BASE}/specialty-object`,
      headers: authz,
      payload: { inspectionSpecialtyCode: SP, inspectionObjectCode: OB },
    });
    expect(hit.statusCode).toBe(204);
    const verify = await app.inject({
      method: "GET",
      url: `${BASE}/specialty-object?inspectionSpecialtyCode=${SP}`,
      headers: authz,
    });
    const items = verify.json().items as Array<{ inspectionObjectCode: string }>;
    expect(items.some((l) => l.inspectionObjectCode === OB)).toBe(false);
  });
});

describe("POST /api/inspection/links/object-parameter", () => {
  fnTest(
    ["M06.F02.I07"],
    "link_objectParameter_defaultQualificationLevel：缺省 QUALIFIED",
    async () => {
      const res = await app.inject({
        method: "POST",
        url: `${BASE}/object-parameter`,
        headers: authz,
        payload: { inspectionObjectCode: OB, inspectionParameterCode: PM },
      });
      expect(res.statusCode).toBe(204);
      const read = await app.inject({
        method: "GET",
        url: `${BASE}/object-parameter?inspectionObjectCode=${OB}&inspectionParameterCode=${PM}`,
        headers: authz,
      });
      expect(read.statusCode).toBe(200);
      const items = read.json().items as Array<{ qualificationLevel?: string }>;
      expect(items[0]?.qualificationLevel).toBe("QUALIFIED");
      // 显式传 RESTRICTED 落列
      const res2 = await app.inject({
        method: "POST",
        url: `${BASE}/object-parameter`,
        headers: authz,
        payload: {
          inspectionObjectCode: OB2,
          inspectionParameterCode: PM,
          qualificationLevel: "RESTRICTED",
        },
      });
      expect(res2.statusCode).toBe(204);
      const read2 = await app.inject({
        method: "GET",
        url: `${BASE}/object-parameter?inspectionObjectCode=${OB2}`,
        headers: authz,
      });
      const items2 = read2.json().items as Array<{ qualificationLevel?: string }>;
      expect(items2[0]?.qualificationLevel).toBe("RESTRICTED");
    },
  );
});

describe("DELETE /api/inspection/links/object-parameter", () => {
  fnTest(["M06.F02.I08"], "unlink_object-parameter 双通道 + miss 204", async () => {
    const miss = await app.inject({
      method: "DELETE",
      url: `${BASE}/object-parameter`,
      headers: authz,
      payload: { inspectionObjectCode: OB2, inspectionParameterCode: "RQ44-PM3-NONE" },
    });
    expect(miss.statusCode).toBe(204);
    const hit = await app.inject({
      method: "DELETE",
      url: `${BASE}/object-parameter`,
      headers: authz,
      payload: { inspectionObjectCode: OB, inspectionParameterCode: PM },
    });
    expect(hit.statusCode).toBe(204);
    // query 通道兼容：再建一条走 query 删
    await app.inject({
      method: "POST",
      url: `${BASE}/object-parameter`,
      headers: authz,
      payload: { inspectionObjectCode: OB, inspectionParameterCode: PM },
    });
    const viaQuery = await app.inject({
      method: "DELETE",
      url: `${BASE}/object-parameter?inspectionObjectCode=${OB}&inspectionParameterCode=${PM}`,
      headers: authz,
    });
    expect(viaQuery.statusCode).toBe(204);
  });
});

describe("POST /api/inspection/links/object-standard", () => {
  fnTest(
    ["M06.F01.I05"],
    "link_objectStandard_roleInKey：同 object+standard 异 role 并存",
    async () => {
      const first = await app.inject({
        method: "POST",
        url: `${BASE}/object-standard`,
        headers: authz,
        payload: {
          inspectionObjectCode: OB,
          inspectionStandardCode: STD,
          role: "TESTING",
        },
      });
      expect(first.statusCode).toBe(204);
      const second = await app.inject({
        method: "POST",
        url: `${BASE}/object-standard`,
        headers: authz,
        payload: {
          inspectionObjectCode: OB,
          inspectionStandardCode: STD,
          role: "JUDGMENT",
        },
      });
      expect(second.statusCode).toBe(204);
      const read = await app.inject({
        method: "GET",
        url: `${BASE}/object-standard?inspectionObjectCode=${OB}`,
        headers: authz,
      });
      expect(read.statusCode).toBe(200);
      const items = read.json().items as Array<{ role: string }>;
      const roles = items.filter((l) => l.role === "TESTING" || l.role === "JUDGMENT");
      expect(roles).toHaveLength(2);
    },
  );
});

describe("GET /api/inspection/links/object-standard", () => {
  fnTest(["M06.F01.I07"], "list object-standard 按 objectCode+role 过滤", async () => {
    const res = await app.inject({
      method: "GET",
      url: `${BASE}/object-standard?inspectionObjectCode=${OB}&role=TESTING`,
      headers: authz,
    });
    expect(res.statusCode).toBe(200);
    const items = res.json().items as Array<{ role: string }>;
    expect(items.every((l) => l.role === "TESTING")).toBe(true);
    expect(items.length).toBeGreaterThanOrEqual(1);
  });
});

describe("DELETE /api/inspection/links/object-standard", () => {
  fnTest(["M06.F01.I06"], "unlink_object-standard miss 204 + role 进键", async () => {
    const miss = await app.inject({
      method: "DELETE",
      url: `${BASE}/object-standard`,
      headers: authz,
      payload: {
        inspectionObjectCode: OB2,
        inspectionStandardCode: STD,
        role: "TESTING",
      },
    });
    expect(miss.statusCode).toBe(204);
    const hit = await app.inject({
      method: "DELETE",
      url: `${BASE}/object-standard`,
      headers: authz,
      payload: { inspectionObjectCode: OB, inspectionStandardCode: STD, role: "TESTING" },
    });
    expect(hit.statusCode).toBe(204);
    const verify = await app.inject({
      method: "GET",
      url: `${BASE}/object-standard?inspectionObjectCode=${OB}`,
      headers: authz,
    });
    const items = verify.json().items as Array<{ role: string }>;
    expect(items.some((l) => l.role === "TESTING")).toBe(false);
    // 收尾：清 JUDGMENT 行（cleanup 也会兜底）
    await app.inject({
      method: "DELETE",
      url: `${BASE}/object-standard`,
      headers: authz,
      payload: {
        inspectionObjectCode: OB,
        inspectionStandardCode: STD,
        role: "JUDGMENT",
      },
    });
  });
});

describe("DELETE /api/inspection/links 空串键防扩宽（终审修复批）", () => {
  // 终审 Important #1：键存在但值为空串 → 旧行为条件被丢（`if (v)` 跳过），
  // 精确删变批量删（契约 delete schema 键无 minLength，空串是合法输入）。
  fnTest(
    ["M06.F01.I06"],
    "unlink body/query 键存在但空串 → 400 且不删行（object-standard 三键面）",
    async () => {
      await db
        .delete(inspectionObjectStandards)
        .where(eq(inspectionObjectStandards.inspectionObjectCode, OB));
      const post = await app.inject({
        method: "POST",
        url: `${BASE}/object-standard`,
        headers: authz,
        payload: {
          inspectionObjectCode: OB,
          inspectionStandardCode: STD,
          role: "JUDGMENT",
        },
      });
      expect(post.statusCode).toBe(204);

      // body 通道：键全在但 inspectionStandardCode 为空串 → 400，行完好
      const badBody = await app.inject({
        method: "DELETE",
        url: `${BASE}/object-standard`,
        headers: authz,
        payload: {
          inspectionObjectCode: OB,
          inspectionStandardCode: "",
          role: "JUDGMENT",
        },
      });
      expect(badBody.statusCode).toBe(400);
      expect(badBody.json()).toMatchObject({ code: "BAD_REQUEST" });
      const read1 = await app.inject({
        method: "GET",
        url: `${BASE}/object-standard?inspectionObjectCode=${OB}&role=JUDGMENT`,
        headers: authz,
      });
      expect((read1.json().items as unknown[]).length).toBe(1);

      // query 通道：参数存在但空串 → 同守卫 400
      const viaQuery = await app.inject({
        method: "DELETE",
        url: `${BASE}/object-standard?inspectionObjectCode=${OB}&inspectionStandardCode=&role=JUDGMENT`,
        headers: authz,
      });
      expect(viaQuery.statusCode).toBe(400);
      expect(viaQuery.json()).toMatchObject({ code: "BAD_REQUEST" });
      const read2 = await app.inject({
        method: "GET",
        url: `${BASE}/object-standard?inspectionObjectCode=${OB}&role=JUDGMENT`,
        headers: authz,
      });
      expect((read2.json().items as unknown[]).length).toBe(1);

      // 收尾
      await app.inject({
        method: "DELETE",
        url: `${BASE}/object-standard`,
        headers: authz,
        payload: {
          inspectionObjectCode: OB,
          inspectionStandardCode: STD,
          role: "JUDGMENT",
        },
      });
    },
  );
});
