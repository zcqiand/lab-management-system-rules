import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { db } from "@/db/client.js";
import {
  inspectionBrands,
  inspectionCalculationMethods,
  inspectionGrades,
  inspectionModels,
  inspectionObjectParameters,
  inspectionObjectReportNames,
  inspectionObjects,
  inspectionObjectStandards,
  inspectionParamInterfaceLinks,
  inspectionParamInterfaces,
  inspectionParameters,
  inspectionReportNameInterfaceLinks,
  inspectionReportNameInterfaces,
  inspectionReportNameParameters,
  inspectionReportNames,
  inspectionReportNameStandards,
  inspectionSpecialties,
  inspectionSpecialtyObjects,
  inspectionSpecs,
  inspectionStandardParameters,
  inspectionStandards,
  inspectionTechnicalRequirements,
} from "@/db/schema.js";
import { buildApp } from "@/app.js";
import type { FastifyInstance } from "fastify";
import { lookupTechReq, selectCalcMethod } from "@/lib/calc-lookup.js";

// 多语言种子（2026-12-28）：检测能力/基础数据按租户语言切片。
// 语言租户（tenantKey acme-<sfx>，lab JWT tenant_id=tenantKey）只看 -<sfx> 副本行；
// 基础租户（tenant-A/acme 等无语言后缀）排除全部本地化副本行——存量行为不变。
// 工程横切测试（不挂业务 fn-ID；fn 锚挂各域常规路由测试）。

const app: FastifyInstance = await buildApp();

type Who = "base" | "en" | "ja";
const TENANTS: Record<Who, string> = {
  base: "tenant-A",
  en: "acme-en",
  ja: "acme-ja",
};
const authz = {
  base: { authorization: `Bearer ${await app.labJwt.issue("test-user", TENANTS.base)}` },
  en: { authorization: `Bearer ${await app.labJwt.issue("test-user", TENANTS.en)}` },
  ja: { authorization: `Bearer ${await app.labJwt.issue("test-user", TENANTS.ja)}` },
} satisfies Record<Who, { authorization: string }>;

function loc(base: string): [string, string, string] {
  return [base, `${base}-en`, `${base}-ja`];
}

const [OBJ_B, OBJ_E, OBJ_J] = loc("RQLOC-OBJ-A");
const [SP_B, SP_E, SP_J] = loc("RQLOC-SP-A");
const [BRAND_B, BRAND_E, BRAND_J] = loc("RQLOC-BRAND-A");
const [MODEL_B, MODEL_E, MODEL_J] = loc("RQLOC-MODEL-A");
const [SPEC_B, SPEC_E, SPEC_J] = loc("RQLOC-SPEC-A");
const [GRADE_B, GRADE_E, GRADE_J] = loc("RQLOC-GRADE-A");
const [STD_B, STD_E, STD_J] = loc("RQLOC-STD-A");
const [PRM_B, PRM_E, PRM_J] = loc("RQLOC-PRM-A");
const [RN_B, RN_E, RN_J] = loc("RQLOC-RN-A");
const [PI_B, PI_E, PI_J] = loc("RQLOC-PI-A");
const [RNI_B, RNI_E, RNI_J] = loc("RQLOC-RNI-A");

const LOCALES = [
  { who: "base" as const, obj: OBJ_B, sp: SP_B, prm: PRM_B, std: STD_B },
  { who: "en" as const, obj: OBJ_E, sp: SP_E, prm: PRM_E, std: STD_E },
  { who: "ja" as const, obj: OBJ_J, sp: SP_J, prm: PRM_J, std: STD_J },
];

async function cleanup(): Promise<void> {
  await db
    .delete(inspectionTechnicalRequirements)
    .where(
      sql`${inspectionTechnicalRequirements.inspectionObjectCode}::text like 'RQLOC-%'`,
    );
  await db
    .delete(inspectionCalculationMethods)
    .where(
      sql`${inspectionCalculationMethods.inspectionObjectCode}::text like 'RQLOC-%'`,
    );
  await db
    .delete(inspectionReportNames)
    .where(sql`${inspectionReportNames.code}::text like 'RQLOC-%'`);
  await db
    .delete(inspectionReportNameInterfaces)
    .where(sql`${inspectionReportNameInterfaces.code}::text like 'RQLOC-%'`);
  await db
    .delete(inspectionParamInterfaces)
    .where(sql`${inspectionParamInterfaces.code}::text like 'RQLOC-%'`);
  await db
    .delete(inspectionSpecialties)
    .where(sql`${inspectionSpecialties.code}::text like 'RQLOC-%'`);
  await db
    .delete(inspectionObjects)
    .where(sql`${inspectionObjects.code}::text like 'RQLOC-%'`);
  await db
    .delete(inspectionBrands)
    .where(sql`${inspectionBrands.code}::text like 'RQLOC-%'`);
  await db
    .delete(inspectionModels)
    .where(sql`${inspectionModels.code}::text like 'RQLOC-%'`);
  await db
    .delete(inspectionSpecs)
    .where(sql`${inspectionSpecs.code}::text like 'RQLOC-%'`);
  await db
    .delete(inspectionGrades)
    .where(sql`${inspectionGrades.code}::text like 'RQLOC-%'`);
  await db
    .delete(inspectionStandards)
    .where(sql`${inspectionStandards.code}::text like 'RQLOC-%'`);
  await db
    .delete(inspectionParameters)
    .where(sql`${inspectionParameters.code}::text like 'RQLOC-%'`);
}

beforeAll(async () => {
  await cleanup();
  await db.insert(inspectionObjects).values(
    LOCALES.map((l) => ({
      code: l.obj,
      sourceProjectNo: "RQLOC",
      sourceProjectName: `RQLOC 项目 ${l.who}`,
      name: `RQLOC 检测项目 ${l.who}`,
    })),
  );
  await db.insert(inspectionSpecialties).values(
    LOCALES.map((l) => ({
      code: l.sp,
      officialNo: `RQLOC-SP-${l.who}`,
      name: `RQLOC 专项 ${l.who}`,
    })),
  );
  await db.insert(inspectionSpecialtyObjects).values(
    LOCALES.map((l) => ({
      inspectionSpecialtyCode: l.sp,
      inspectionObjectCode: l.obj,
    })),
  );
  await db.insert(inspectionBrands).values(
    LOCALES.map((l) => ({
      code: { base: BRAND_B, en: BRAND_E, ja: BRAND_J }[l.who],
      name: `RQLOC 品牌 ${l.who}`,
    })),
  );
  await db.insert(inspectionModels).values(
    LOCALES.map((l) => ({
      code: { base: MODEL_B, en: MODEL_E, ja: MODEL_J }[l.who],
      name: `RQLOC 型号 ${l.who}`,
    })),
  );
  await db.insert(inspectionSpecs).values(
    LOCALES.map((l) => ({
      code: { base: SPEC_B, en: SPEC_E, ja: SPEC_J }[l.who],
      name: `RQLOC 规格 ${l.who}`,
    })),
  );
  await db.insert(inspectionGrades).values(
    LOCALES.map((l) => ({
      code: { base: GRADE_B, en: GRADE_E, ja: GRADE_J }[l.who],
      name: `RQLOC 等级 ${l.who}`,
    })),
  );
  await db
    .insert(inspectionStandards)
    .values(LOCALES.map((l) => ({ code: l.std, name: `RQLOC 标准 ${l.who}` })));
  await db
    .insert(inspectionParameters)
    .values(LOCALES.map((l) => ({ code: l.prm, name: `RQLOC 参数 ${l.who}` })));
  await db.insert(inspectionStandardParameters).values(
    LOCALES.map((l) => ({
      inspectionStandardCode: l.std,
      inspectionParameterCode: l.prm,
    })),
  );
  await db.insert(inspectionObjectParameters).values(
    LOCALES.map((l) => ({
      inspectionObjectCode: l.obj,
      inspectionParameterCode: l.prm,
    })),
  );
  await db.insert(inspectionObjectStandards).values(
    LOCALES.map((l) => ({
      inspectionObjectCode: l.obj,
      inspectionStandardCode: l.std,
      role: "TESTING",
    })),
  );
  await db.insert(inspectionReportNames).values(
    LOCALES.map((l) => ({
      code: { base: RN_B, en: RN_E, ja: RN_J }[l.who],
      name: `RQLOC 报告名称 ${l.who}`,
    })),
  );
  await db.insert(inspectionObjectReportNames).values(
    LOCALES.map((l) => ({
      inspectionObjectCode: l.obj,
      reportNameCode: { base: RN_B, en: RN_E, ja: RN_J }[l.who],
    })),
  );
  await db.insert(inspectionReportNameStandards).values(
    LOCALES.map((l) => ({
      reportNameCode: { base: RN_B, en: RN_E, ja: RN_J }[l.who],
      inspectionStandardCode: l.std,
      role: "TESTING",
    })),
  );
  await db.insert(inspectionReportNameParameters).values(
    LOCALES.map((l) => ({
      reportNameCode: { base: RN_B, en: RN_E, ja: RN_J }[l.who],
      inspectionParameterCode: l.prm,
    })),
  );
  await db.insert(inspectionParamInterfaces).values(
    LOCALES.map((l) => ({
      code: { base: PI_B, en: PI_E, ja: PI_J }[l.who],
      name: `RQLOC 参数界面 ${l.who}`,
    })),
  );
  await db.insert(inspectionParamInterfaceLinks).values(
    LOCALES.map((l) => ({
      inspectionParameterCode: l.prm,
      paramInterfaceCode: { base: PI_B, en: PI_E, ja: PI_J }[l.who],
    })),
  );
  await db.insert(inspectionReportNameInterfaces).values(
    LOCALES.map((l) => ({
      code: { base: RNI_B, en: RNI_E, ja: RNI_J }[l.who],
      name: `RQLOC 报告名称界面 ${l.who}`,
    })),
  );
  await db.insert(inspectionReportNameInterfaceLinks).values(
    LOCALES.map((l) => ({
      reportNameCode: { base: RN_B, en: RN_E, ja: RN_J }[l.who],
      reportNameInterfaceCode: { base: RNI_B, en: RNI_E, ja: RNI_J }[l.who],
    })),
  );
  await db.insert(inspectionCalculationMethods).values(
    LOCALES.map((l) => ({
      inspectionObjectCode: l.obj,
      inspectionParameterCode: l.prm,
      testingStandardCode: l.std,
      algorithmType: "formula",
      formula: "R1",
    })),
  );
  await db.insert(inspectionTechnicalRequirements).values(
    LOCALES.map((l, i) => ({
      inspectionObjectCode: l.obj,
      inspectionParameterCode: l.prm,
      judgmentStandardCode: l.std,
      comparison: "≥",
      minValue: String(10 + i * 10),
      unit: "MPa",
    })),
  );
});

afterAll(async () => {
  await cleanup();
  await app.close();
});

async function listItems(url: string, who: Who): Promise<Array<Record<string, unknown>>> {
  const res = await app.inject({ method: "GET", url, headers: authz[who] });
  expect(res.statusCode).toBe(200);
  const body = res.json() as unknown;
  if (Array.isArray(body)) return body as Array<Record<string, unknown>>;
  return (body as { items: Array<Record<string, unknown>> }).items;
}

function expectOnlyOwn(
  items: Array<Record<string, unknown>>,
  field: string,
  codes: { base: string; en: string; ja: string },
  who: Who,
): void {
  const values = items.map((r) => String(r[field]));
  expect(values).toContain(codes[who]);
  for (const other of ["base", "en", "ja"] as const) {
    if (other !== who) expect(values).not.toContain(codes[other]);
  }
}

const CODE_LIST_CASES = [
  {
    name: "objects",
    url: "/api/inspection/objects",
    codes: { base: OBJ_B, en: OBJ_E, ja: OBJ_J },
  },
  {
    name: "specialties",
    url: "/api/inspection/specialties",
    codes: { base: SP_B, en: SP_E, ja: SP_J },
  },
  {
    name: "brands",
    url: "/api/catalog/brands",
    codes: { base: BRAND_B, en: BRAND_E, ja: BRAND_J },
  },
  {
    name: "models",
    url: "/api/catalog/models",
    codes: { base: MODEL_B, en: MODEL_E, ja: MODEL_J },
  },
  {
    name: "specs",
    url: "/api/catalog/specs",
    codes: { base: SPEC_B, en: SPEC_E, ja: SPEC_J },
  },
  {
    name: "grades",
    url: "/api/catalog/grades",
    codes: { base: GRADE_B, en: GRADE_E, ja: GRADE_J },
  },
  {
    name: "standards",
    url: "/api/inspection/standards",
    codes: { base: STD_B, en: STD_E, ja: STD_J },
  },
  {
    name: "parameters",
    url: "/api/inspection/parameters",
    codes: { base: PRM_B, en: PRM_E, ja: PRM_J },
  },
  {
    name: "report-names",
    url: "/api/report-names",
    codes: { base: RN_B, en: RN_E, ja: RN_J },
  },
  {
    name: "param-interfaces",
    url: "/api/param-interfaces",
    codes: { base: PI_B, en: PI_E, ja: PI_J },
  },
  {
    name: "report-name-interfaces",
    url: "/api/report-name-interfaces",
    codes: { base: RNI_B, en: RNI_E, ja: RNI_J },
  },
];

describe("list 端点按租户语言切片（code 后缀）", () => {
  for (const c of CODE_LIST_CASES) {
    it(`GET ${c.url} base/en/ja 各见己方切片`, async () => {
      for (const who of ["base", "en", "ja"] as const) {
        const items = await listItems(c.url, who);
        expectOnlyOwn(items, "code", c.codes, who);
      }
    });
  }
});

const LINK_CASES = [
  {
    url: "/api/inspection/links/specialty-object",
    field: "inspectionSpecialtyCode",
    codes: { base: SP_B, en: SP_E, ja: SP_J },
  },
  {
    url: "/api/inspection/links/object-parameter",
    field: "inspectionObjectCode",
    codes: { base: OBJ_B, en: OBJ_E, ja: OBJ_J },
  },
  {
    url: "/api/inspection/links/object-standard",
    field: "inspectionObjectCode",
    codes: { base: OBJ_B, en: OBJ_E, ja: OBJ_J },
  },
  {
    url: "/api/inspection/links/standard-parameter",
    field: "inspectionStandardCode",
    codes: { base: STD_B, en: STD_E, ja: STD_J },
  },
  {
    url: "/api/report-names/links/object",
    field: "reportNameCode",
    codes: { base: RN_B, en: RN_E, ja: RN_J },
  },
  {
    url: "/api/report-names/links/standard",
    field: "reportNameCode",
    codes: { base: RN_B, en: RN_E, ja: RN_J },
  },
  {
    url: "/api/report-names/links/parameter",
    field: "reportNameCode",
    codes: { base: RN_B, en: RN_E, ja: RN_J },
  },
  {
    url: "/api/param-interfaces/links",
    field: "inspectionParameterCode",
    codes: { base: PRM_B, en: PRM_E, ja: PRM_J },
  },
  {
    url: "/api/report-name-interfaces/links",
    field: "reportNameCode",
    codes: { base: RN_B, en: RN_E, ja: RN_J },
  },
];

describe("junction 链接端点按租户语言切片", () => {
  for (const c of LINK_CASES) {
    it(`GET ${c.url} base/en/ja 各见己方切片`, async () => {
      for (const who of ["base", "en", "ja"] as const) {
        const items = await listItems(c.url, who);
        expectOnlyOwn(items, c.field, c.codes, who);
      }
    });
  }
});

const BY_CODE_CASES = [
  { name: "report-names", base: "/api/report-names", b: RN_B, e: RN_E },
  { name: "param-interfaces", base: "/api/param-interfaces", b: PI_B, e: PI_E },
  {
    name: "report-name-interfaces",
    base: "/api/report-name-interfaces",
    b: RNI_B,
    e: RNI_E,
  },
];

describe("单资源 GET/PUT 按租户语言切片", () => {
  for (const c of BY_CODE_CASES) {
    it(`${c.name} GET :code 跨语言 404`, async () => {
      const baseOwn = await app.inject({
        method: "GET",
        url: `${c.base}/${c.b}`,
        headers: authz.base,
      });
      expect(baseOwn.statusCode).toBe(200);
      const enOwn = await app.inject({
        method: "GET",
        url: `${c.base}/${c.e}`,
        headers: authz.en,
      });
      expect(enOwn.statusCode).toBe(200);
      const baseOnEn = await app.inject({
        method: "GET",
        url: `${c.base}/${c.e}`,
        headers: authz.base,
      });
      expect(baseOnEn.statusCode).toBe(404);
      const enOnBase = await app.inject({
        method: "GET",
        url: `${c.base}/${c.b}`,
        headers: authz.en,
      });
      expect(enOnBase.statusCode).toBe(404);
    });
  }
});

const PUT_CASES = [
  { name: "brands", base: "/api/catalog/brands", b: BRAND_B, e: BRAND_E },
  { name: "objects", base: "/api/inspection/objects", b: OBJ_B, e: OBJ_E },
  { name: "specialties", base: "/api/inspection/specialties", b: SP_B, e: SP_E },
  { name: "standards", base: "/api/inspection/standards", b: STD_B, e: STD_E },
  { name: "parameters", base: "/api/inspection/parameters", b: PRM_B, e: PRM_E },
  { name: "report-names", base: "/api/report-names", b: RN_B, e: RN_E },
  { name: "param-interfaces", base: "/api/param-interfaces", b: PI_B, e: PI_E },
  {
    name: "report-name-interfaces",
    base: "/api/report-name-interfaces",
    b: RNI_B,
    e: RNI_E,
  },
];

describe("PUT :code 跨语言 404（己方 200）", () => {
  for (const c of PUT_CASES) {
    it(`${c.name} PUT 只能命中己方切片`, async () => {
      const baseOwn = await app.inject({
        method: "PUT",
        url: `${c.base}/${c.b}`,
        headers: authz.base,
        payload: {},
      });
      expect(baseOwn.statusCode).toBe(200);
      const enOwn = await app.inject({
        method: "PUT",
        url: `${c.base}/${c.e}`,
        headers: authz.en,
        payload: {},
      });
      expect(enOwn.statusCode).toBe(200);
      const baseOnEn = await app.inject({
        method: "PUT",
        url: `${c.base}/${c.e}`,
        headers: authz.base,
        payload: { name: "RQLOC 跨语言篡改" },
      });
      expect(baseOnEn.statusCode).toBe(404);
      const enOnBase = await app.inject({
        method: "PUT",
        url: `${c.base}/${c.b}`,
        headers: authz.en,
        payload: { name: "RQLOC 跨语言篡改" },
      });
      expect(enOnBase.statusCode).toBe(404);
    });
  }
});

describe("DELETE :code 跨语言 404 且不误删", () => {
  for (const c of PUT_CASES) {
    it(`${c.name} DELETE 错切片 404 行保留`, async () => {
      const baseOnEn = await app.inject({
        method: "DELETE",
        url: `${c.base}/${c.e}`,
        headers: authz.base,
      });
      expect(baseOnEn.statusCode).toBe(404);
      const enOnBase = await app.inject({
        method: "DELETE",
        url: `${c.base}/${c.b}`,
        headers: authz.en,
      });
      expect(enOnBase.statusCode).toBe(404);
      const baseList = await listItems(c.base, "base");
      expect(baseList.map((r) => String(r.code))).toContain(c.b);
      const enList = await listItems(c.base, "en");
      expect(enList.map((r) => String(r.code))).toContain(c.e);
    });
  }
});

describe("复合键表按租户语言切片", () => {
  it("GET /api/calculation-methods 列表 base/en/ja 各见己方切片", async () => {
    for (const who of ["base", "en", "ja"] as const) {
      const items = await listItems("/api/calculation-methods", who);
      expectOnlyOwn(
        items,
        "inspectionObjectCode",
        { base: OBJ_B, en: OBJ_E, ja: OBJ_J },
        who,
      );
    }
  });

  it("GET /api/calculation-methods/:obj/:param 跨语言 404", async () => {
    const own = await app.inject({
      method: "GET",
      url: `/api/calculation-methods/${OBJ_B}/${PRM_B}`,
      headers: authz.base,
    });
    expect(own.statusCode).toBe(200);
    expect(own.json().inspectionObjectCode).toBe(OBJ_B);
    const enOwn = await app.inject({
      method: "GET",
      url: `/api/calculation-methods/${OBJ_E}/${PRM_E}`,
      headers: authz.en,
    });
    expect(enOwn.statusCode).toBe(200);
    expect(enOwn.json().inspectionObjectCode).toBe(OBJ_E);
    const crossBase = await app.inject({
      method: "GET",
      url: `/api/calculation-methods/${OBJ_E}/${PRM_E}`,
      headers: authz.base,
    });
    expect(crossBase.statusCode).toBe(404);
    const crossEn = await app.inject({
      method: "GET",
      url: `/api/calculation-methods/${OBJ_B}/${PRM_B}`,
      headers: authz.en,
    });
    expect(crossEn.statusCode).toBe(404);
  });

  it("GET /api/technical-requirements 列表 base/en/ja 各见己方切片", async () => {
    for (const who of ["base", "en", "ja"] as const) {
      const items = await listItems("/api/technical-requirements", who);
      expectOnlyOwn(
        items,
        "inspectionObjectCode",
        { base: OBJ_B, en: OBJ_E, ja: OBJ_J },
        who,
      );
    }
  });

  it("GET /api/technical-requirements/:obj/:param/:std 跨语言 404", async () => {
    const own = await app.inject({
      method: "GET",
      url: `/api/technical-requirements/${OBJ_B}/${PRM_B}/${STD_B}`,
      headers: authz.base,
    });
    expect(own.statusCode).toBe(200);
    const enOwn = await app.inject({
      method: "GET",
      url: `/api/technical-requirements/${OBJ_E}/${PRM_E}/${STD_E}`,
      headers: authz.en,
    });
    expect(enOwn.statusCode).toBe(200);
    const crossBase = await app.inject({
      method: "GET",
      url: `/api/technical-requirements/${OBJ_E}/${PRM_E}/${STD_E}`,
      headers: authz.base,
    });
    expect(crossBase.statusCode).toBe(404);
    const crossEn = await app.inject({
      method: "GET",
      url: `/api/technical-requirements/${OBJ_B}/${PRM_B}/${STD_B}`,
      headers: authz.en,
    });
    expect(crossEn.statusCode).toBe(404);
  });
});

describe("calc 查找 helper 按租户语言切片", () => {
  it("selectCalcMethod 跨语言不可见", async () => {
    const baseMethod = await selectCalcMethod(PRM_B, undefined, TENANTS.base);
    expect(baseMethod?.inspectionObjectCode).toBe(OBJ_B);
    const enMethod = await selectCalcMethod(PRM_E, undefined, TENANTS.en);
    expect(enMethod?.inspectionObjectCode).toBe(OBJ_E);
    expect(await selectCalcMethod(PRM_E, undefined, TENANTS.base)).toBeUndefined();
    expect(await selectCalcMethod(PRM_B, undefined, TENANTS.en)).toBeUndefined();
  });

  it("lookupTechReq 跨语言不可见", async () => {
    const baseMethod = await selectCalcMethod(PRM_B, undefined, TENANTS.base);
    const enMethod = await selectCalcMethod(PRM_E, undefined, TENANTS.en);
    const baseReq = await lookupTechReq(baseMethod!, PRM_B, STD_B, TENANTS.base);
    expect(baseReq?.minValue).toBe(10);
    const enReq = await lookupTechReq(enMethod!, PRM_E, STD_E, TENANTS.en);
    expect(enReq?.minValue).toBe(20);
    expect(await lookupTechReq(baseMethod!, PRM_B, STD_B, TENANTS.en)).toBeUndefined();
    expect(await lookupTechReq(enMethod!, PRM_E, STD_E, TENANTS.base)).toBeUndefined();
  });
});
