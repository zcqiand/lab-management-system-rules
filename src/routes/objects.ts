// M06.F02 检测项目域：CRUD（REQ-2026-044 批① 承接）。
// 专项过滤 = junction EXISTS 子查询（springboot InspectionObjectRepository.filter
// 正典，非对象表直列过滤——列已摘）；DTO 的 inspectionSpecialtyCode 由 junction
// 装配（springboot toDto(e, specialtyOf) 同款）；create 校验必填但不落 junction。
// 其余照 report-names.ts 正典形状：Page 回显不切片、create 200 + dup 400、
// PUT PATCH 语义、DELETE 204/404。
import type { FastifyInstance } from "fastify";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import { db } from "../db/client.js";
import { requireTenant } from "../lib/auth/require-tenant.js";
import { keywordI18nCond, resolveLocaleKey } from "../lib/i18n-keyword.js";
import { localeScope } from "../lib/locale-scope.js";
import { inspectionObjects, inspectionSpecialtyObjects } from "../db/schema.js";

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

/** 批量装配 inspectionSpecialtyCode（junction 首条），无链不装配。 */
async function assembleSpecialties(rows: Row[]): Promise<Row[]> {
  const codes = rows.map((r) => String(r.code)).filter((c): c is string => Boolean(c));
  if (!codes.length) return rows;
  const links = await db
    .select({
      objectCode: inspectionSpecialtyObjects.inspectionObjectCode,
      specialtyCode: inspectionSpecialtyObjects.inspectionSpecialtyCode,
    })
    .from(inspectionSpecialtyObjects)
    .where(inArray(inspectionSpecialtyObjects.inspectionObjectCode, codes));
  const byObject = new Map<string, string>();
  for (const l of links) {
    if (!byObject.has(l.objectCode)) byObject.set(l.objectCode, l.specialtyCode);
  }
  return rows.map((r) => {
    const sp = byObject.get(String(r.code));
    return sp === undefined ? r : { ...r, inspectionSpecialtyCode: sp };
  });
}

export async function objectRoutes(app: FastifyInstance): Promise<void> {
  const BASE = "/api/inspection/objects";
  const now = () => new Date().toISOString();

  app.get(BASE, async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const q = req.query as Record<string, string | undefined>;
    const keyword = q.keyword ?? "";
    const conds: SQL[] = [localeScope(auth.tenantId, inspectionObjects.code)];
    if (keyword) {
      conds.push(
        keywordI18nCond(
          inspectionObjects.code,
          inspectionObjects.name,
          inspectionObjects.nameI18n,
          keyword,
          resolveLocaleKey(req.headers["accept-language"]),
        ),
      );
    }
    const spCode = q.inspectionSpecialtyCode ?? "";
    if (spCode) {
      conds.push(
        sql`exists (select 1 from inspection_specialty_objects so
            where so.inspection_object_code = ${inspectionObjects.code}
            and so.inspection_specialty_code = ${spCode})`,
      );
    }
    const items = await assembleSpecialties(
      (
        await db
          .select()
          .from(inspectionObjects)
          .where(and(...conds))
          .orderBy(asc(inspectionObjects.sortOrder), asc(inspectionObjects.code))
      ).map((r) => toDto(r as Row)),
    );
    const page = Math.max(1, Number.parseInt(q.page ?? "1", 10) || 1);
    const pageSize = q.pageSize ? Number(q.pageSize) : items.length;
    return reply.send({ items, page, pageSize, total: items.length });
  });

  app.post(BASE, async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const body = (req.body ?? {}) as Row;
    const code = String(body.code ?? "");
    // SSOT CreateInspectionObjectRequest 必填：code/inspectionSpecialtyCode/
    // sourceProjectNo/sourceProjectName/name——校验必填但不落 junction
    // （springboot createObject 同款，挂链走 links API）
    if (
      !code ||
      !body.inspectionSpecialtyCode ||
      !body.sourceProjectNo ||
      !body.sourceProjectName ||
      !body.name
    ) {
      return badRequest(
        reply,
        "code, inspectionSpecialtyCode, sourceProjectNo, sourceProjectName and name are required",
      );
    }
    const dup = await db
      .select({ code: inspectionObjects.code })
      .from(inspectionObjects)
      .where(eq(inspectionObjects.code, code));
    if (dup.length) return badRequest(reply, "项目编码已存在");
    const ts = now();
    const inserted = await db
      .insert(inspectionObjects)
      .values({
        code,
        sourceProjectNo: String(body.sourceProjectNo),
        sourceProjectName: String(body.sourceProjectName),
        name: String(body.name),
        isOptionalForQualification:
          body.isOptionalForQualification === undefined
            ? false
            : Boolean(body.isOptionalForQualification),
        isOfficial: body.isOfficial === undefined ? true : Boolean(body.isOfficial),
        enabled: body.enabled === undefined ? true : Boolean(body.enabled),
        sortOrder: Number(body.sortOrder ?? 0),
        createdAt: ts,
        updatedAt: ts,
      })
      .returning();
    const [dto] = await assembleSpecialties([toDto(inserted[0] as Row)]);
    return reply.send(dto);
  });

  app.put(`${BASE}/:code`, async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const { code } = req.params as { code: string };
    const body = (req.body ?? {}) as Row;
    // PATCH 语义 = report-names 同款：只覆盖给出字段，code/createdAt 不动
    const allowed = [
      "sourceProjectNo",
      "sourceProjectName",
      "name",
      "isOptionalForQualification",
      "isOfficial",
      "enabled",
      "sortOrder",
    ] as const;
    const sets: Row = { updatedAt: now() };
    for (const k of allowed) {
      if (k in body) sets[k] = body[k];
    }
    const updated = await db
      .update(inspectionObjects)
      .set(sets as never)
      .where(
        and(
          eq(inspectionObjects.code, code),
          localeScope(auth.tenantId, inspectionObjects.code),
        ),
      )
      .returning();
    if (!updated[0]) return notFound(reply, "Object not found");
    const [dto] = await assembleSpecialties([toDto(updated[0] as Row)]);
    return reply.send(dto);
  });

  app.delete(`${BASE}/:code`, async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const { code } = req.params as { code: string };
    // 204；junction（specialty_objects 等）由 FK onDelete cascade 级联删；missing→404
    const deleted = await db
      .delete(inspectionObjects)
      .where(
        and(
          eq(inspectionObjects.code, code),
          localeScope(auth.tenantId, inspectionObjects.code),
        ),
      )
      .returning();
    if (!deleted[0]) return notFound(reply, "Object not found");
    return reply.code(204).send();
  });
}
