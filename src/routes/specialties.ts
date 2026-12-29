// M06.F01 检测专项域：CRUD（REQ-2026-044 批① 承接）。
// 照 report-names.ts 正典形状：list Page 回显不切片 + keyword code/name 子串、
// create code/officialNo/name 必填 400 + dup 400（缺省 isOfficial/enabled=true
// —— springboot fromCreateSpecialty 同款）、PUT PATCH 语义（键集过滤 + updatedAt）、
// DELETE 204 且 missing→404。状态面 = shared 契约正典（create 200，非 201）。
// 无 tenant 过滤：requireTenant 只做身份门槛（catalog.ts:6 注释正典）。
import type { FastifyInstance } from "fastify";
import { and, asc, eq } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { db } from "../db/client.js";
import { requireTenant } from "../lib/auth/require-tenant.js";
import { keywordI18nCond, resolveLocaleKey } from "../lib/i18n-keyword.js";
import { localeScope } from "../lib/locale-scope.js";
import { inspectionSpecialties } from "../db/schema.js";

type Row = Record<string, unknown>;

type FastifyLike = {
  code(status: number): { send(body?: unknown): unknown };
};

function toDto(row: Row): Row {
  const dto = { ...row };
  for (const k of Object.keys(dto)) {
    if (dto[k] === null || dto[k] === undefined) delete dto[k];
  }
  if (dto.id === undefined) dto.id = String(dto.code);
  return dto;
}

function badRequest(reply: FastifyLike, message: string) {
  return reply.code(400).send({ code: "BAD_REQUEST", message });
}

function notFound(reply: FastifyLike, message: string) {
  return reply.code(404).send({ code: "NOT_FOUND", message });
}

export async function specialtyRoutes(app: FastifyInstance): Promise<void> {
  const BASE = "/api/inspection/specialties";
  const now = () => new Date().toISOString();

  app.get(BASE, async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const q = req.query as Record<string, string | undefined>;
    const keyword = q.keyword ?? "";
    const conds: SQL[] = [localeScope(auth.tenantId, inspectionSpecialties.code)];
    if (keyword) {
      conds.push(
        keywordI18nCond(
          inspectionSpecialties.code,
          inspectionSpecialties.name,
          inspectionSpecialties.nameI18n,
          keyword,
          resolveLocaleKey(req.headers["accept-language"]),
        ),
      );
    }
    const where = and(...conds);
    // rules 正典排序（inspection.ts:125 同款）：(sortOrder, code) 双键升序
    const items = (
      await db
        .select()
        .from(inspectionSpecialties)
        .where(where)
        .orderBy(asc(inspectionSpecialties.sortOrder), asc(inspectionSpecialties.code))
    ).map((r) => toDto(r as Row));
    const page = Math.max(1, Number.parseInt(q.page ?? "1", 10) || 1);
    const pageSize = q.pageSize ? Number(q.pageSize) : items.length;
    return reply.send({ items, page, pageSize, total: items.length });
  });

  app.post(BASE, async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const body = (req.body ?? {}) as Row;
    const code = String(body.code ?? "");
    if (!code || !body.officialNo || !body.name) {
      return badRequest(reply, "code, officialNo and name are required");
    }
    const dup = await db
      .select({ code: inspectionSpecialties.code })
      .from(inspectionSpecialties)
      .where(eq(inspectionSpecialties.code, code));
    if (dup.length) return badRequest(reply, "专项编码已存在");
    const ts = now();
    const inserted = await db
      .insert(inspectionSpecialties)
      .values({
        code,
        officialNo: String(body.officialNo),
        name: String(body.name),
        isOfficial: body.isOfficial === undefined ? true : Boolean(body.isOfficial),
        enabled: body.enabled === undefined ? true : Boolean(body.enabled),
        sortOrder: Number(body.sortOrder ?? 0),
        createdAt: ts,
        updatedAt: ts,
      })
      .returning();
    return reply.send(toDto(inserted[0] as Row));
  });

  app.put(`${BASE}/:code`, async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const { code } = req.params as { code: string };
    const body = (req.body ?? {}) as Row;
    // PATCH 语义 = report-names 同款：只覆盖给出字段，code/createdAt 不动
    const allowed = ["officialNo", "name", "isOfficial", "enabled", "sortOrder"] as const;
    const sets: Row = { updatedAt: now() };
    for (const k of allowed) {
      if (k in body) sets[k] = body[k];
    }
    const updated = await db
      .update(inspectionSpecialties)
      .set(sets as never)
      .where(
        and(
          eq(inspectionSpecialties.code, code),
          localeScope(auth.tenantId, inspectionSpecialties.code),
        ),
      )
      .returning();
    if (!updated[0]) return notFound(reply, "Specialty not found");
    return reply.send(toDto(updated[0] as Row));
  });

  app.delete(`${BASE}/:code`, async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const { code } = req.params as { code: string };
    // 204；junction（specialty_objects 等）由 FK onDelete cascade 级联删；missing→404
    const deleted = await db
      .delete(inspectionSpecialties)
      .where(
        and(
          eq(inspectionSpecialties.code, code),
          localeScope(auth.tenantId, inspectionSpecialties.code),
        ),
      )
      .returning();
    if (!deleted[0]) return notFound(reply, "Specialty not found");
    return reply.code(204).send();
  });
}
