import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { fnTest } from "../fn.js";
import { eq, like } from "drizzle-orm";
import { db } from "@/db/client.js";
import {
  inspectionCalculationMethods,
  inspectionParameters,
  inspectionStandards,
  inspectionStandardParameters,
} from "@/db/schema.js";
import { buildApp } from "@/app.js";
import type { FastifyInstance } from "fastify";

// fn: M06.F03 检测参数 + M06.F04 检测标准 + M06.F03.I05-I08 标准↔参数 junction link
// 直连面（Task 1）。数据面：lab_test 真库（setup-env → 127.0.0.1:54321/lab_test）。
// 行为真相源 = nextjs 同名路由（删前参照）：dup 400 文案 / 404 文案 / 409 标准占用
// 信封 / links 裸 upsert 204 / 父码不存在裸 500。本文件自造行一律 rules3- 前缀，
// 收尾全清，不碰种子现行行。

const app: FastifyInstance = await buildApp();
const token = await app.labJwt.issue("test-user", "tenant-A");
const authz = { authorization: `Bearer ${token}` };

const P_STD = "/api/inspection/standards";
const P_PRM = "/api/inspection/parameters";
const P_LNK = "/api/inspection/links/standard-parameter";

// 种子现行行（真 FK 父链；409/500 用例引用，不删不改）
const SEED_OBJ = "OBJ-SP01-P1";
const SEED_PRM = "IP-0005";

const TAG = "rules3-";

async function cleanupAll() {
  await db
    .delete(inspectionStandardParameters)
    .where(like(inspectionStandardParameters.inspectionStandardCode, `${TAG}%`));
  await db
    .delete(inspectionCalculationMethods)
    .where(like(inspectionCalculationMethods.testingStandardCode, `${TAG}%`));
  await db.delete(inspectionStandards).where(like(inspectionStandards.code, `${TAG}%`));
  await db.delete(inspectionParameters).where(like(inspectionParameters.code, `${TAG}%`));
}

beforeAll(async () => {
  await cleanupAll();
});

afterAll(async () => {
  await cleanupAll();
  await app.close();
});

describe("GET /api/inspection/standards 列表（回显不切片 + 排序）", () => {
  fnTest(
    ["M06.F04.I01"],
    "信封四键 + page/pageSize 回显 + items 全量 + sortOrder 升序",
    async () => {
      const codes = [`${TAG}std-ord-a`, `${TAG}std-ord-b`];
      await db.insert(inspectionStandards).values([
        { code: codes[0]!, name: "排序甲", sortOrder: 10 },
        { code: codes[1]!, name: "排序乙", sortOrder: 20 },
      ]);
      try {
        const res = await app.inject({
          method: "GET",
          url: `${P_STD}?page=3&pageSize=7`,
          headers: authz,
        });
        expect(res.statusCode).toBe(200);
        const body = res.json();
        expect(body.page).toBe(3);
        expect(body.pageSize).toBe(7);
        expect(typeof body.total).toBe("number");
        expect(body.total).toBeGreaterThanOrEqual(2);
        const mine = body.items.filter(
          (r: { code: string }) => r.code === codes[0] || r.code === codes[1],
        );
        // 回显不切片：pageSize=7 也返回全量，两行都在
        expect(mine).toHaveLength(2);
        // ORDER BY (sort_order, code)
        expect(mine[0]!.code).toBe(codes[0]);
        expect(mine[1]!.code).toBe(codes[1]);
      } finally {
        await cleanupAll();
      }
    },
  );

  fnTest(["M06.F04.I01"], "keyword 子串过滤 + id=code 补列 + null 键剔除", async () => {
    const code = `${TAG}std-kw`;
    await db.insert(inspectionStandards).values({ code, name: "关键甲" });
    try {
      const hit = await app.inject({
        method: "GET",
        url: `${P_STD}?keyword=${TAG}std-kw`,
        headers: authz,
      });
      expect(hit.statusCode).toBe(200);
      const item = hit.json().items.find((r: { code: string }) => r.code === code);
      expect(item).toBeTruthy();
      expect(item.id).toBe(code);
      // version 列未写 → DB null → 响应键缺位（契约无 null 值）
      expect("version" in item).toBe(false);

      const miss = await app.inject({
        method: "GET",
        url: `${P_STD}?keyword=no-such-std-keyword`,
        headers: authz,
      });
      expect(miss.statusCode).toBe(200);
      expect(
        miss.json().items.filter((r: { code: string }) => r.code === code),
      ).toHaveLength(0);
    } finally {
      await cleanupAll();
    }
  });

  // refdata-i18n（Task 8）：keyword 三路匹配接线钉（standards 侧 DictCfg）——
  // en 头 + en 关键词命中 name_i18n->>'en'；缺头回退全扫同命中。
  fnTest(["M06.F04.I01"], "keyword 三路匹配：en 头命中译文，缺头全扫同命中", async () => {
    const code = `${TAG}std-kw-i18n`;
    await db.insert(inspectionStandards).values({
      code,
      name: "关键甲 I18N",
      nameI18n: { en: "Rules3 Standard Alpha EN" },
    });
    try {
      const enUrl = `${P_STD}?keyword=${encodeURIComponent("Rules3 Standard Alpha EN")}`;
      const enHit = await app.inject({
        method: "GET",
        url: enUrl,
        headers: { ...authz, "accept-language": "en" },
      });
      expect(enHit.statusCode).toBe(200);
      expect(
        (enHit.json().items as Array<{ code: string }>).some((r) => r.code === code),
      ).toBe(true);

      const noHeader = await app.inject({ method: "GET", url: enUrl, headers: authz });
      expect(
        (noHeader.json().items as Array<{ code: string }>).some((r) => r.code === code),
      ).toBe(true);
    } finally {
      await cleanupAll();
    }
  });
});

describe("POST /api/inspection/standards", () => {
  fnTest(
    ["M06.F04.I02"],
    "create→200；dup→400「标准编码已存在」；缺 code/name→400「code/name 必填」",
    async () => {
      const code = `${TAG}std-new`;
      try {
        const res = await app.inject({
          method: "POST",
          url: P_STD,
          headers: authz,
          payload: { code, name: "新建标准", version: "2026" },
        });
        expect(res.statusCode).toBe(200);
        expect(res.json().code).toBe(code);
        expect(res.json().status).toBe("active");
        expect(res.json().sortOrder).toBe(0);

        const dup = await app.inject({
          method: "POST",
          url: P_STD,
          headers: authz,
          payload: { code, name: "重复标准" },
        });
        expect(dup.statusCode).toBe(400);
        expect(dup.json().code).toBe("BAD_REQUEST");
        expect(dup.json().message).toBe("标准编码已存在");

        const noName = await app.inject({
          method: "POST",
          url: P_STD,
          headers: authz,
          payload: { code: `${TAG}std-noname` },
        });
        expect(noName.statusCode).toBe(400);
        expect(noName.json().message).toBe("code/name 必填");
      } finally {
        await cleanupAll();
      }
    },
  );
});

describe("PUT /api/inspection/standards/{code}", () => {
  fnTest(["M06.F04.I03"], "改 name→200；missing→404「Standard not found」", async () => {
    const code = `${TAG}std-put`;
    await db.insert(inspectionStandards).values({ code, name: "改前" });
    try {
      const res = await app.inject({
        method: "PUT",
        url: `${P_STD}/${encodeURIComponent(code)}`,
        headers: authz,
        payload: { name: "改后", code: "rules3-hack" },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json().name).toBe("改后");
      // 主键不可 patch
      expect(res.json().code).toBe(code);

      const miss = await app.inject({
        method: "PUT",
        url: `${P_STD}/${TAG}std-put-nope`,
        headers: authz,
        payload: { name: "空改" },
      });
      expect(miss.statusCode).toBe(404);
      expect(miss.json()).toEqual({
        code: "NOT_FOUND",
        message: "Standard not found",
      });
    } finally {
      await cleanupAll();
    }
  });
});

describe("DELETE /api/inspection/standards/{code}", () => {
  fnTest(
    ["M06.F04.I04"],
    "删→204；重删→404；被计算规则引用→409 标准占用信封",
    async () => {
      const code = `${TAG}std-del`;
      await db.insert(inspectionStandards).values({ code, name: "待删" });
      const res = await app.inject({
        method: "DELETE",
        url: `${P_STD}/${encodeURIComponent(code)}`,
        headers: authz,
      });
      expect(res.statusCode).toBe(204);

      const again = await app.inject({
        method: "DELETE",
        url: `${P_STD}/${encodeURIComponent(code)}`,
        headers: authz,
      });
      expect(again.statusCode).toBe(404);
      expect(again.json()).toEqual({
        code: "NOT_FOUND",
        message: "Standard not found",
      });

      // 23503→409（nextjs V018 同款）：标准被计算规则引用时 DB 阻断，映射 409
      const inUse = `${TAG}std-inuse`;
      await db.insert(inspectionStandards).values({ code: inUse, name: "占用中" });
      await db.insert(inspectionCalculationMethods).values({
        inspectionObjectCode: SEED_OBJ,
        inspectionParameterCode: SEED_PRM,
        testingStandardCode: inUse,
      });
      const blocked = await app.inject({
        method: "DELETE",
        url: `${P_STD}/${encodeURIComponent(inUse)}`,
        headers: authz,
      });
      expect(blocked.statusCode).toBe(409);
      expect(blocked.json().code).toBe("STANDARD_IN_USE");
    },
  );
});

describe("GET /api/inspection/parameters 列表（回显不切片 + sourceType 过滤）", () => {
  fnTest(
    ["M06.F03.I01"],
    "keyword 子串 + sourceType 直列过滤 + id=code 补列",
    async () => {
      const customCode = `${TAG}prm-kw`;
      const officialCode = `${TAG}prm-off`;
      await db.insert(inspectionParameters).values([
        {
          code: customCode,
          name: "参数甲",
          sourceType: "custom",
        },
        {
          code: officialCode,
          name: "参数乙",
        },
      ]);
      try {
        const res = await app.inject({
          method: "GET",
          url: `${P_PRM}?keyword=${TAG}prm&sourceType=custom`,
          headers: authz,
        });
        expect(res.statusCode).toBe(200);
        const body = res.json();
        expect(body.page).toBe(1);
        expect(body.pageSize).toBe(body.items.length);
        const codes = body.items.map((r: { code: string }) => r.code);
        expect(codes).toContain(customCode);
        expect(codes).not.toContain(officialCode);
        const item = body.items.find((r: { code: string }) => r.code === customCode);
        expect(item.id).toBe(customCode);
        expect(typeof item.createdAt).toBe("string");
      } finally {
        await cleanupAll();
      }
    },
  );
});

describe("POST /api/inspection/parameters", () => {
  fnTest(["M06.F03.I02"], "create→200；dup→400「参数编码已存在」", async () => {
    const code = `${TAG}prm-new`;
    try {
      const res = await app.inject({
        method: "POST",
        url: P_PRM,
        headers: authz,
        payload: {
          code,
          name: "新建参数",
        },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json().code).toBe(code);
      expect(res.json().sourceType).toBe("official");

      const dup = await app.inject({
        method: "POST",
        url: P_PRM,
        headers: authz,
        payload: {
          code,
          name: "重复参数",
        },
      });
      expect(dup.statusCode).toBe(400);
      expect(dup.json().code).toBe("BAD_REQUEST");
      expect(dup.json().message).toBe("参数编码已存在");
    } finally {
      await cleanupAll();
    }
  });
});

describe("PUT /api/inspection/parameters/{code}", () => {
  fnTest(["M06.F03.I03"], "改 name→200；missing→404「Parameter not found」", async () => {
    const code = `${TAG}prm-put`;
    await db.insert(inspectionParameters).values({ code, name: "改前" });
    try {
      const res = await app.inject({
        method: "PUT",
        url: `${P_PRM}/${encodeURIComponent(code)}`,
        headers: authz,
        payload: { name: "改后" },
      });
      expect(res.statusCode).toBe(200);
      expect(res.json().name).toBe("改后");
      expect(res.json().code).toBe(code);

      const miss = await app.inject({
        method: "PUT",
        url: `${P_PRM}/${TAG}prm-put-nope`,
        headers: authz,
        payload: { name: "空改" },
      });
      expect(miss.statusCode).toBe(404);
      expect(miss.json()).toEqual({
        code: "NOT_FOUND",
        message: "Parameter not found",
      });
    } finally {
      await cleanupAll();
    }
  });
});

describe("DELETE /api/inspection/parameters/{code}", () => {
  fnTest(["M06.F03.I04"], "删→204；重删→404", async () => {
    const code = `${TAG}prm-del`;
    await db.insert(inspectionParameters).values({ code, name: "待删" });
    const res = await app.inject({
      method: "DELETE",
      url: `${P_PRM}/${encodeURIComponent(code)}`,
      headers: authz,
    });
    expect(res.statusCode).toBe(204);
    const again = await app.inject({
      method: "DELETE",
      url: `${P_PRM}/${encodeURIComponent(code)}`,
      headers: authz,
    });
    expect(again.statusCode).toBe(404);
    expect(again.json()).toEqual({
      code: "NOT_FOUND",
      message: "Parameter not found",
    });
  });
});

describe("GET /api/inspection/links/standard-parameter 列表", () => {
  fnTest(["M06.F03.I08"], "双键过滤 + standardCode 别名 + 信封回显", async () => {
    const std = `${TAG}std-lnk`;
    const prm = `${TAG}prm-lnk`;
    await db.insert(inspectionStandards).values({ code: std, name: "链标" });
    await db.insert(inspectionParameters).values({ code: prm, name: "链参" });
    await db.insert(inspectionStandardParameters).values({
      inspectionStandardCode: std,
      inspectionParameterCode: prm,
    });
    try {
      const res = await app.inject({
        method: "GET",
        url: `${P_LNK}?inspectionStandardCode=${encodeURIComponent(std)}`,
        headers: authz,
      });
      expect(res.statusCode).toBe(200);
      const body = res.json();
      expect(body.items).toHaveLength(1);
      expect(body.total).toBe(1);
      expect(body.page).toBe(1);
      expect(body.pageSize).toBe(1);
      expect(body.items[0]!.inspectionStandardCode).toBe(std);
      expect(body.items[0]!.inspectionParameterCode).toBe(prm);

      const alias = await app.inject({
        method: "GET",
        url: `${P_LNK}?standardCode=${encodeURIComponent(std)}`,
        headers: authz,
      });
      expect(alias.statusCode).toBe(200);
      expect(alias.json().items).toHaveLength(1);

      const byParam = await app.inject({
        method: "GET",
        url: `${P_LNK}?inspectionParameterCode=${encodeURIComponent(prm)}`,
        headers: authz,
      });
      expect(byParam.json().items).toHaveLength(1);

      const both = await app.inject({
        method: "GET",
        url: `${P_LNK}?inspectionStandardCode=${encodeURIComponent(std)}&inspectionParameterCode=no-such`,
        headers: authz,
      });
      expect(both.json().items).toHaveLength(0);
    } finally {
      await cleanupAll();
    }
  });
});

describe("POST /api/inspection/links/standard-parameter", () => {
  fnTest(["M06.F03.I05"], "link→204 幂等；父码不存在→裸 500（nextjs 同款）", async () => {
    const std = `${TAG}std-link`;
    const prm = `${TAG}prm-link`;
    await db.insert(inspectionStandards).values({ code: std, name: "挂标" });
    await db.insert(inspectionParameters).values({ code: prm, name: "挂参" });
    try {
      const payload = { inspectionStandardCode: std, inspectionParameterCode: prm };
      const res = await app.inject({
        method: "POST",
        url: P_LNK,
        headers: authz,
        payload,
      });
      expect(res.statusCode).toBe(204);
      // 幂等：重复 link 仍 204（upsert onConflictDoNothing）
      const res2 = await app.inject({
        method: "POST",
        url: P_LNK,
        headers: authz,
        payload,
      });
      expect(res2.statusCode).toBe(204);
      const rows = await db
        .select()
        .from(inspectionStandardParameters)
        .where(eq(inspectionStandardParameters.inspectionStandardCode, std));
      expect(rows).toHaveLength(1);

      // FK 不存在 → DB 真约束 23503 裸 500（nextjs live 实证同款，CT chains.ts 在案）
      const ghost = await app.inject({
        method: "POST",
        url: P_LNK,
        headers: authz,
        payload: {
          inspectionStandardCode: `${TAG}std-ghost`,
          inspectionParameterCode: prm,
        },
      });
      expect(ghost.statusCode).toBe(500);
      const ghostRows = await db
        .select()
        .from(inspectionStandardParameters)
        .where(
          eq(inspectionStandardParameters.inspectionStandardCode, `${TAG}std-ghost`),
        );
      expect(ghostRows).toHaveLength(0);
    } finally {
      await cleanupAll();
    }
  });
});

describe("DELETE /api/inspection/links/standard-parameter", () => {
  fnTest(
    ["M06.F03.I06"],
    "unlink→204 幂等（body 通道 + query 通道）；删后列表不含该行",
    async () => {
      const std = `${TAG}std-unlink`;
      const prm = `${TAG}prm-unlink`;
      await db.insert(inspectionStandards).values({ code: std, name: "摘标" });
      await db.insert(inspectionParameters).values({ code: prm, name: "摘参" });
      const payload = { inspectionStandardCode: std, inspectionParameterCode: prm };
      await app.inject({ method: "POST", url: P_LNK, headers: authz, payload });
      try {
        const res = await app.inject({
          method: "DELETE",
          url: P_LNK,
          headers: authz,
          payload,
        });
        expect(res.statusCode).toBe(204);
        const gone = await app.inject({
          method: "GET",
          url: `${P_LNK}?inspectionStandardCode=${encodeURIComponent(std)}`,
          headers: authz,
        });
        expect(gone.json().items).toHaveLength(0);
        // 幂等：未命中 unlink 仍 204（契约 unlink = void）
        const again = await app.inject({
          method: "DELETE",
          url: P_LNK,
          headers: authz,
          payload,
        });
        expect(again.statusCode).toBe(204);

        // query 兼容通道（nextjs 参照件同款双通道）
        await app.inject({ method: "POST", url: P_LNK, headers: authz, payload });
        const viaQuery = await app.inject({
          method: "DELETE",
          url: `${P_LNK}?inspectionStandardCode=${encodeURIComponent(std)}&inspectionParameterCode=${encodeURIComponent(prm)}`,
          headers: authz,
        });
        expect(viaQuery.statusCode).toBe(204);
        const gone2 = await app.inject({
          method: "GET",
          url: `${P_LNK}?inspectionStandardCode=${encodeURIComponent(std)}`,
          headers: authz,
        });
        expect(gone2.json().items).toHaveLength(0);
      } finally {
        await cleanupAll();
      }
    },
  );
});

describe("401 全域", () => {
  // 工程设施测试不挂业务 fn-ID（fn.ts 纪律）
  it("无 token → 401 信封逐字面", async () => {
    const res = await app.inject({ method: "GET", url: P_STD });
    expect(res.statusCode).toBe(401);
    expect(res.json()).toEqual({
      code: "UNAUTHORIZED",
      message: "missing or invalid bearer token",
    });
  });
});
