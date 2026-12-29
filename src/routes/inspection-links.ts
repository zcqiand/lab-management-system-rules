// M06.F01.I05-I07 + M06.F02.I05-I10 检测能力 junction link 三族（REQ-2026-044 批①）。
// LINK_FAMILIES 工厂照 report-names.ts 正典形状：
// GET 短 Page envelope + 多键过滤；POST 幂等 upsert 204（onConflictDoNothing，
// REQ-2026-001 四方一致）；DELETE @body 契约 + query 双通道（全键匹配删，未命中也 204）。
// qualificationLevel 缺省由 DB 列 default（QUALIFIED）承担——drizzle 对 undefined
// 列省略 INSERT，不插 NULL（Review Focus 钉面）。
import type { FastifyInstance } from "fastify";
import { and, eq, getTableColumns } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import { db } from "../db/client.js";
import { requireTenant } from "../lib/auth/require-tenant.js";
import { localeScope } from "../lib/locale-scope.js";
import {
  inspectionSpecialtyObjects,
  inspectionObjectParameters,
  inspectionObjectStandards,
} from "../db/schema.js";

type Row = Record<string, unknown>;

type FastifyLike = {
  code(status: number): { send(body?: unknown): unknown };
};

function badRequest(reply: FastifyLike, message: string) {
  return reply.code(400).send({ code: "BAD_REQUEST", message });
}

function toDto(row: Row): Row {
  const dto = { ...row };
  for (const k of Object.keys(dto)) {
    if (dto[k] === null || dto[k] === undefined) delete dto[k];
  }
  // junction DTO 无 id 列（springboot ObjectParameterLink 等同款：键列 + 可空字段）
  return dto;
}

const LINK_FAMILIES = {
  "specialty-object": {
    table: inspectionSpecialtyObjects,
    deleteKeys: ["inspectionSpecialtyCode", "inspectionObjectCode"],
    scopeKey: "inspectionObjectCode",
  },
  "object-parameter": {
    table: inspectionObjectParameters,
    deleteKeys: ["inspectionObjectCode", "inspectionParameterCode"],
    scopeKey: "inspectionObjectCode",
  },
  "object-standard": {
    table: inspectionObjectStandards,
    deleteKeys: ["inspectionObjectCode", "inspectionStandardCode", "role"],
    scopeKey: "inspectionObjectCode",
  },
} as const;
type Family = keyof typeof LINK_FAMILIES;

export async function inspectionLinkRoutes(app: FastifyInstance): Promise<void> {
  const BASE = "/api/inspection/links";

  for (const [family, cfg] of Object.entries(LINK_FAMILIES) as [
    Family,
    (typeof LINK_FAMILIES)[Family],
  ][]) {
    const PATH = `${BASE}/${family}`;
    const table = cfg.table;
    const cols = getTableColumns(table) as Record<string, PgColumn>;

    app.get(PATH, async (req, reply) => {
      const auth = await requireTenant(req.headers.authorization, app.labJwt);
      if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
      const q = req.query as Record<string, string | undefined>;
      const conds: SQL[] = [localeScope(auth.tenantId, cols[cfg.scopeKey]!)];
      for (const key of cfg.deleteKeys) {
        const v = q[key];
        if (v) conds.push(eq(cols[key] as PgColumn, v));
      }
      const items = (
        await db
          .select()
          .from(table)
          .where(and(...conds))
      ).map((r) => toDto(r as Row));
      // Page envelope 四字段（report-names links 镜像）：page 默认 1；
      // pageSize 默认 items.length（空集=0，禁 || 1 兜底）；不切片。
      const pageRaw = Number(q.page);
      const pageSizeRaw = Number(q.pageSize);
      return reply.send({
        items,
        total: items.length,
        page: Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1,
        pageSize:
          Number.isFinite(pageSizeRaw) && pageSizeRaw > 0 ? pageSizeRaw : items.length,
      });
    });

    app.post(PATH, async (req, reply) => {
      const auth = await requireTenant(req.headers.authorization, app.labJwt);
      if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
      const body = (req.body ?? {}) as Row;
      // 幂等 upsert 204（report-names links 同款 onConflictDoNothing）
      await db
        .insert(table)
        .values(body as never)
        .onConflictDoNothing();
      return reply.code(204).send();
    });

    app.delete(PATH, async (req, reply) => {
      const auth = await requireTenant(req.headers.authorization, app.labJwt);
      if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
      // 契约 unlink 是 @body；query 兼容过渡期（双通道，全键匹配删）
      const b = (req.body ?? null) as Row | null;
      const hasBody = b && cfg.deleteKeys.every((k) => k in b);
      const source: Record<string, string | undefined> = hasBody
        ? (b as Record<string, string | undefined>)
        : (req.query as Record<string, string | undefined>);
      // 空串键守卫（终审修复批）：键存在但值为空串 → 400，不得静默丢条件
      // 把精确删扩成批量删（契约 delete schema 键无 minLength，空串是合法输入）。
      const emptyKeys = cfg.deleteKeys.filter((k) => {
        const v = source[k];
        return typeof v === "string" && v.trim() === "";
      });
      if (emptyKeys.length) {
        return badRequest(reply, `删除键不可为空：${emptyKeys.join("、")}`);
      }
      const conds: SQL[] = [localeScope(auth.tenantId, cols[cfg.scopeKey]!)];
      for (const key of cfg.deleteKeys) {
        const v = source[key];
        if (v) conds.push(eq(cols[key] as PgColumn, v));
      }
      await db.delete(table).where(and(...conds));
      return reply.code(204).send();
    });
  }
}
