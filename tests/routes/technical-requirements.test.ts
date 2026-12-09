import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fnTest } from "../fn.js";
import { and, eq } from "drizzle-orm";
import { db } from "@/db/client.js";
import { inspectionTechnicalRequirements } from "@/db/schema.js";
import { buildApp } from "@/app.js";
import type { FastifyInstance } from "fastify";

// fn: M06.F06.I01-I05 技术要求域（Task 9）
// 数据面：lab_test 真库；FK 前三键用种子现行行 OBJ-SP01-P1 / IP-0001 / GB18242-2008。
// 3 键路径语义 = '' 哨兵精确命中（Task 9 Ruling，逐字面镜像 nextjs getTechReqDb）：
// 变体列全 '' 才算命中，变体行不入三键寻址；DELETE 只删哨兵行（变体族保留）。
// DELETE 只删哨兵行且 missing→404（nextjs 逐字面，终审 I-1 修正）。

const app: FastifyInstance = await buildApp();
const token = await app.labJwt.issue("test-user", "tenant-A");
const authz = { authorization: `Bearer ${token}` };

const OBJ = "OBJ-SP01-P1";
const PARAM = "IP-0001";
const STD = "GB18242-2008";
const PATH3 = `/api/technical-requirements/${OBJ}/${PARAM}/${STD}`;

function sentinelWhere() {
  return and(
    eq(inspectionTechnicalRequirements.inspectionObjectCode, OBJ),
    eq(inspectionTechnicalRequirements.inspectionParameterCode, PARAM),
    eq(inspectionTechnicalRequirements.judgmentStandardCode, STD),
  );
}

async function cleanupAll() {
  await db.delete(inspectionTechnicalRequirements).where(sentinelWhere());
}

beforeAll(async () => {
  await cleanupAll();
});

afterAll(async () => {
  await cleanupAll();
  await app.close();
});

describe("POST /api/technical-requirements", () => {
  fnTest(
    ["M06.F06.I03"],
    "create→201 + 缺省 numeric/manual/draft/sortOrder 0",
    async () => {
      const res = await app.inject({
        method: "POST",
        url: "/api/technical-requirements",
        headers: authz,
        payload: {
          inspectionObjectCode: OBJ,
          inspectionParameterCode: PARAM,
          judgmentStandardCode: STD,
          comparison: "≥",
          minValue: "1.0",
          maxValue: "10.0",
          unit: "MPa",
        },
      });
      expect(res.statusCode).toBe(201);
      const body = res.json();
      expect(body.valueType).toBe("numeric");
      expect(body.judgmentMode).toBe("manual");
      expect(body.verificationStatus).toBe("draft");
      expect(body.sortOrder).toBe(0);
      expect(body.id).toBe(`tr-${OBJ}-${PARAM}-${STD}`);
      // 缺 comparison → 400 指名（R6-2 fail-fast）
      const noCmp = await app.inject({
        method: "POST",
        url: "/api/technical-requirements",
        headers: authz,
        payload: {
          inspectionObjectCode: OBJ,
          inspectionParameterCode: PARAM,
          judgmentStandardCode: STD,
        },
      });
      expect(noCmp.statusCode).toBe(400);
      expect(noCmp.json().code).toBe("VALIDATION_ERROR");
      // dup 8 键 → 400「已存在」
      const dup = await app.inject({
        method: "POST",
        url: "/api/technical-requirements",
        headers: authz,
        payload: {
          inspectionObjectCode: OBJ,
          inspectionParameterCode: PARAM,
          judgmentStandardCode: STD,
          comparison: "≥",
        },
      });
      expect(dup.statusCode).toBe(400);
      expect(dup.json().message).toContain("技术要求已存在");
    },
  );

  fnTest(["M06.F06.I03"], "body 不带 brand → DB 行 brand=''（'' 哨兵缺省）", async () => {
    try {
      const rows = await db
        .select()
        .from(inspectionTechnicalRequirements)
        .where(sentinelWhere());
      expect(rows).toHaveLength(1);
      expect(rows[0]!.brand).toBe("");
      expect(rows[0]!.model).toBe("");
      expect(rows[0]!.sieve).toBe("");
    } finally {
      await cleanupAll();
    }
  });
});

describe("GET /api/technical-requirements（list 裸数组）", () => {
  fnTest(["M06.F06.I01"], "裸数组非 Page 包 + 三键过滤 + 派生 id", async () => {
    await db.insert(inspectionTechnicalRequirements).values({
      inspectionObjectCode: OBJ,
      inspectionParameterCode: PARAM,
      judgmentStandardCode: STD,
      comparison: "≤",
      brand: "R2-LIST-B",
      sortOrder: 7,
    });
    try {
      const qs =
        "?inspectionObjectCode=" +
        OBJ +
        "&inspectionParameterCode=" +
        PARAM +
        "&judgmentStandardCode=" +
        STD;
      const res = await app.inject({
        method: "GET",
        url: "/api/technical-requirements" + qs,
        headers: authz,
      });
      expect(res.statusCode).toBe(200);
      const items = res.json();
      expect(Array.isArray(items)).toBe(true);
      const mine = items.filter(
        (r: { inspectionObjectCode: string }) => r.inspectionObjectCode === OBJ,
      );
      expect(mine.length).toBeGreaterThanOrEqual(1);
      for (const r of mine) {
        expect(r.id).toBe(
          "tr-" +
            r.inspectionObjectCode +
            "-" +
            r.inspectionParameterCode +
            "-" +
            r.judgmentStandardCode,
        );
      }
    } finally {
      await db
        .delete(inspectionTechnicalRequirements)
        .where(eq(inspectionTechnicalRequirements.brand, "R2-LIST-B"));
    }
  });
});

describe("GET/POST /api/technical-requirements 数值线格式（2026-11-27 报告预览崩溃修复）", () => {
  // numeric 列 drizzle 默认回串（"4.0000"），契约 minValue/maxValue 声明 number——
  // 原样透传把字符串打上线，nextjs 报告预览 mockResult ≥ 分支 `rangeMin + …`
  // 字符串拼接 → value.toFixed 崩（2026-11-27 用户实报）。toDto 归一 Number。
  fnTest(
    ["M06.F06.I01"],
    "list/POST/3键路径响应 minValue/maxValue 线格式=number 非字符串",
    async () => {
      await db.insert(inspectionTechnicalRequirements).values({
        inspectionObjectCode: OBJ,
        inspectionParameterCode: PARAM,
        judgmentStandardCode: STD,
        comparison: "≥",
        minValue: "1.5",
        maxValue: "20.25",
        brand: "R2-NUMSHAPE",
        sortOrder: 7,
      });
      try {
        // list：过滤 + 变体行数形状
        const qs =
          "?inspectionObjectCode=" +
          OBJ +
          "&inspectionParameterCode=" +
          PARAM +
          "&judgmentStandardCode=" +
          STD;
        const list = await app.inject({
          method: "GET",
          url: "/api/technical-requirements" + qs,
          headers: authz,
        });
        expect(list.statusCode).toBe(200);
        const row = (list.json() as Array<Record<string, unknown>>).find(
          (r) => r.brand === "R2-NUMSHAPE",
        );
        expect(row, "R2-NUMSHAPE 行应在 list").toBeTruthy();
        expect(typeof row!.minValue).toBe("number");
        expect(row!.minValue).toBeCloseTo(1.5);
        expect(typeof row!.maxValue).toBe("number");
        expect(row!.maxValue).toBeCloseTo(20.25);
        // POST 201 响应同形（returning 行同走 toDto）
        const created = await app.inject({
          method: "POST",
          url: "/api/technical-requirements",
          headers: authz,
          payload: {
            inspectionObjectCode: OBJ,
            inspectionParameterCode: PARAM,
            judgmentStandardCode: STD,
            comparison: "≤",
            minValue: "0.003",
            maxValue: "44",
          },
        });
        expect(created.statusCode).toBe(201);
        expect(typeof created.json().minValue).toBe("number");
        expect(created.json().minValue).toBeCloseTo(0.003);
        // 3 键路径（哨兵行）响应同形
        const detail = await app.inject({ method: "GET", url: PATH3, headers: authz });
        expect(detail.statusCode).toBe(200);
        expect(typeof detail.json().minValue).toBe("number");
        expect(detail.json().minValue).toBeCloseTo(0.003);
        expect(detail.json().maxValue).toBeCloseTo(44);
      } finally {
        await cleanupAll();
      }
    },
  );
});

describe("GET/PUT/DELETE /api/technical-requirements/{obj}/{param}/{std}", () => {
  fnTest(
    ["M06.F06.I02"],
    "同 3 键哨兵+变体行 → 路径返回 '' 哨兵行（Ruling：非 sortOrder 首个）",
    async () => {
      // 哨兵行 sortOrder=2，brand 变体行 sortOrder=1——若实现取 sortOrder 首个
      // 会返回 brand 行，此断言即红；'' 哨兵语义下恒返回哨兵行。
      await db.insert(inspectionTechnicalRequirements).values([
        {
          inspectionObjectCode: OBJ,
          inspectionParameterCode: PARAM,
          judgmentStandardCode: STD,
          comparison: "≥",
          sortOrder: 2,
        },
        {
          inspectionObjectCode: OBJ,
          inspectionParameterCode: PARAM,
          judgmentStandardCode: STD,
          comparison: "≥",
          brand: "R2-BRAND-LOW",
          sortOrder: 1,
        },
      ]);
      try {
        const res = await app.inject({ method: "GET", url: PATH3, headers: authz });
        expect(res.statusCode).toBe(200);
        expect(res.json().brand).toBe("");
        expect(res.json().id).toBe(`tr-${OBJ}-${PARAM}-${STD}`);
        const miss = await app.inject({
          method: "GET",
          url: `/api/technical-requirements/${OBJ}/${PARAM}/R2-STD-MISSING`,
          headers: authz,
        });
        expect(miss.statusCode).toBe(404);
        expect(miss.json().code).toBe("NOT_FOUND");
        expect(miss.json().message).toBe("TechnicalRequirement not found");
      } finally {
        await cleanupAll();
      }
    },
  );

  fnTest(
    ["M06.F06.I04"],
    "PUT PATCH 语义：改 unit 保哨兵身份；PK 键不可 patch",
    async () => {
      await db.insert(inspectionTechnicalRequirements).values({
        inspectionObjectCode: OBJ,
        inspectionParameterCode: PARAM,
        judgmentStandardCode: STD,
        comparison: "≥",
        unit: "MPa",
      });
      try {
        const res = await app.inject({
          method: "PUT",
          url: PATH3,
          headers: authz,
          payload: { unit: "kN", brand: "SHOULD-NOT-CHANGE" },
        });
        expect(res.statusCode).toBe(200);
        expect(res.json().unit).toBe("kN");
        const rows = await db
          .select()
          .from(inspectionTechnicalRequirements)
          .where(sentinelWhere());
        expect(rows).toHaveLength(1);
        expect(rows[0]!.brand).toBe("");
      } finally {
        await cleanupAll();
      }
    },
  );

  fnTest(
    ["M06.F06.I05"],
    "DELETE 204→missing 404（终审 I-1 修正）；变体族保留（只删哨兵行）",
    async () => {
      await db.insert(inspectionTechnicalRequirements).values([
        {
          inspectionObjectCode: OBJ,
          inspectionParameterCode: PARAM,
          judgmentStandardCode: STD,
          comparison: "≥",
        },
        {
          inspectionObjectCode: OBJ,
          inspectionParameterCode: PARAM,
          judgmentStandardCode: STD,
          comparison: "≥",
          brand: "R2-BRAND-KEEP",
        },
      ]);
      try {
        const res = await app.inject({ method: "DELETE", url: PATH3, headers: authz });
        expect(res.statusCode).toBe(204);
        const again = await app.inject({ method: "DELETE", url: PATH3, headers: authz });
        expect(again.statusCode).toBe(404);
        expect(again.json()).toEqual({
          code: "NOT_FOUND",
          message: "TechnicalRequirement not found",
        });
        const rows = await db
          .select()
          .from(inspectionTechnicalRequirements)
          .where(sentinelWhere());
        expect(rows).toHaveLength(1);
        expect(rows[0]!.brand).toBe("R2-BRAND-KEEP");
      } finally {
        await cleanupAll();
      }
    },
  );
});

describe("401 全域", () => {
  // 工程设施测试不挂业务 fn-ID（fn.ts 纪律）
  it("无 token → UNAUTHORIZED 信封逐字面", async () => {
    const res = await app.inject({ method: "GET", url: "/api/technical-requirements" });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual({
      code: "UNAUTHORIZED",
      message: "missing or invalid bearer token",
    });
  });
});

// ── 0016 conditions 第 4 键（V020-9 列 PK 追补镜像，2026-12-10）──────────────
// shared drizzle 0016_spec_axis_conditions_pk：conditions NULL→'' 回填 + SET
// NOT NULL + PK 8→9 列（conditions 升第 4 键）。rails 正典 VARIANTS 六列
// （brand/model/spec/grade/sieve/conditions）——conditions 自此并入变体族：
// '' 哨兵寻址含 conditions=''、dup 键含 conditions、PK 键不可 patch。
describe("0016 conditions 第 4 键镜像", () => {
  fnTest(
    ["M06.F06.I03"],
    "dup 键含 conditions：同 8 键不同 conditions=不同行（双 201），同 9 键才 400",
    async () => {
      const base = {
        inspectionObjectCode: OBJ,
        inspectionParameterCode: PARAM,
        judgmentStandardCode: STD,
        comparison: "≥",
      };
      try {
        const x = await app.inject({
          method: "POST",
          url: "/api/technical-requirements",
          headers: authz,
          payload: { ...base, conditions: "R2-COND-X" },
        });
        expect(x.statusCode).toBe(201);
        // 同 8 键不同 conditions = 9 键不同行——dup 预查漏 conditions 时误判
        // 「已存在」400（红）；9 键预查下 201。
        const y = await app.inject({
          method: "POST",
          url: "/api/technical-requirements",
          headers: authz,
          payload: { ...base, conditions: "R2-COND-Y" },
        });
        expect(y.statusCode).toBe(201);
        expect(y.json().conditions).toBe("R2-COND-Y");
        // 同 9 键 = 真重复 → 400「已存在」
        const dup = await app.inject({
          method: "POST",
          url: "/api/technical-requirements",
          headers: authz,
          payload: { ...base, conditions: "R2-COND-Y" },
        });
        expect(dup.statusCode).toBe(400);
        expect(dup.json().message).toContain("技术要求已存在");
        // 显式 null conditions → '' 归一（NOT NULL DEFAULT ''，null 落库即 23502→500）
        const nulled = await app.inject({
          method: "POST",
          url: "/api/technical-requirements",
          headers: authz,
          payload: { ...base, conditions: null, brand: "R2-COND-NULL" },
        });
        expect(nulled.statusCode).toBe(201);
        expect(nulled.json().conditions).toBe("");
      } finally {
        await cleanupAll();
      }
    },
  );

  fnTest(
    ["M06.F06.I02"],
    "'' 哨兵寻址含 conditions：GET/PUT/DELETE 三键路径只碰 conditions='' 行",
    async () => {
      // 先插 conditions 变体行（旧实现 sentinelWhere 无 conditions 过滤时
      // limit(1) 撞上它），再插哨兵行。
      await db.insert(inspectionTechnicalRequirements).values({
        inspectionObjectCode: OBJ,
        inspectionParameterCode: PARAM,
        judgmentStandardCode: STD,
        comparison: "≥",
        conditions: "R2-COND-KEEP",
        unit: "MPa",
        sortOrder: 1,
      });
      await db.insert(inspectionTechnicalRequirements).values({
        inspectionObjectCode: OBJ,
        inspectionParameterCode: PARAM,
        judgmentStandardCode: STD,
        comparison: "≥",
        unit: "MPa",
        sortOrder: 2,
      });
      try {
        // GET：返回哨兵行（conditions=''），不撞 conditions 变体行
        const get = await app.inject({ method: "GET", url: PATH3, headers: authz });
        expect(get.statusCode).toBe(200);
        expect(get.json().conditions).toBe("");
        // PUT：只改哨兵行——conditions 变体行的 unit 不得被波及
        const put = await app.inject({
          method: "PUT",
          url: PATH3,
          headers: authz,
          payload: { unit: "kN" },
        });
        expect(put.statusCode).toBe(200);
        // PATCH 语义：conditions 已升 PK 键，不可被 patch 改写
        const hack = await app.inject({
          method: "PUT",
          url: PATH3,
          headers: authz,
          payload: { conditions: "SHOULD-NOT-CHANGE" },
        });
        expect(hack.statusCode).toBe(200);
        expect(hack.json().conditions).toBe("");
        // DELETE：只删哨兵行，conditions 变体行保留
        const del = await app.inject({ method: "DELETE", url: PATH3, headers: authz });
        expect(del.statusCode).toBe(204);
        const left = await db
          .select()
          .from(inspectionTechnicalRequirements)
          .where(sentinelWhere());
        expect(left).toHaveLength(1);
        expect(left[0]!.conditions).toBe("R2-COND-KEEP");
        expect(left[0]!.unit).toBe("MPa");
      } finally {
        await cleanupAll();
      }
    },
  );
});
