// M06.F03 检测参数 / M06.F04 检测标准 / M06.F03.I05-I08 标准↔参数 junction link
// （rules 直连面 Task 1，REQ-2026-044 域直连批）。逐语义镜像 nextjs
// src/app/api/inspection/{parameters,standards}/** + db-queries
// listDictDb/createDictDb/putDictDb/deleteDictDb + inspection links 族：
// - list Page 回显不切片（page/pageSize 仅回显，items 全量）+ ORDER BY
//   (sort_order, code)（家族「lab 不切片」语义，CT 钉死；nextjs 参照件的
//   limit/offset 切片形状废弃，2026-11-23 直连裁定）
// - keyword：code/name 字面子串（strpos 区分大小写，wrapDict 同款）；
//   status/sourceType 直列等值（契约声明参数，树描述「按 code/name 模糊 + 过滤」）
// - 行→DTO：null/undefined 键剔除（契约 JSON 无 null 值）；列表项 id=code 补列；
//   写路径明细不补 id——nextjs dictRowToDto 同款 patchId 语义
// - POST：code/name 必填 → 400「code/name 必填」；dup → 400「标准/参数编码已存在」
//   （BAD_REQUEST 信封）；create 200 裸行（列缺省走 DB default，无服务端兜底）
// - PUT：PATCH 语义（code 不可改、未知键丢弃、updatedAt 重写）；missing→404
//   「Standard not found」/「Parameter not found」（nextjs 逐字面）
// - DELETE：204；missing→404；standards 删被计算规则引用行由 DB 23503 阻断 →
//   409 STANDARD_IN_USE（nextjs V018 同款映射，不裸抛 500）
// - links：GET 双键过滤 + standardCode 别名（msw handler 同款）+ 四键信封
//   （pageSize 缺省=items.length，空集 0——禁 || 1 兜底）；POST upsert 幂等 204
//   （onConflictDoNothing）；父码不存在由 DB 真 FK 23503 裸 500（nextjs live
//   同款行为，CT chains.ts 实证在案，不另造错误码）；DELETE body 优先 query
//   兼容（契约 @body + nextjs 过渡期双通道），幂等 204
import type { FastifyInstance } from "fastify";
import { and, asc, eq, getTableColumns, type SQL } from "drizzle-orm";
import type { PgColumn, PgTable } from "drizzle-orm/pg-core";
import { db } from "../db/client.js";
import { requireTenant } from "../lib/auth/require-tenant.js";
import { keywordI18nCond, resolveLocaleKey } from "../lib/i18n-keyword.js";
import { localeScope } from "../lib/locale-scope.js";
import {
  inspectionParameters,
  inspectionStandards,
  inspectionStandardParameters,
} from "../db/schema.js";

type Row = Record<string, unknown>;

type FastifyLike = {
  code(status: number): { send(body?: unknown): unknown };
};

/** wrapDict num() 同款：Number(v) 有限且 > 0 才认，否则回落缺省。 */
function posNum(v: string | undefined, fallback: number): number {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

/** 行→DTO：null/undefined 键剔除；patchId 时补 id=code（列表项专用）。 */
function toDto(row: Row, patchId: boolean): Row {
  const dto = { ...row };
  for (const k of Object.keys(dto)) {
    if (dto[k] === null || dto[k] === undefined) delete dto[k];
  }
  if (patchId) dto.id = String(dto.code);
  return dto;
}

function badRequest(reply: FastifyLike, message: string) {
  return reply.code(400).send({ code: "BAD_REQUEST", message });
}

function notFound(reply: FastifyLike, message: string) {
  return reply.code(404).send({ code: "NOT_FOUND", message });
}

interface DictCfg {
  base: string;
  table: PgTable;
  code: PgColumn;
  name: PgColumn;
  /** refdata-i18n ①孪生列（keyword 三路匹配第三路；Task 8） */
  nameI18n: PgColumn;
  sortCol: PgColumn;
  /** 契约声明的直列等值过滤参数（standards=status / parameters=sourceType） */
  filterCol?: PgColumn;
  filterParam?: string;
  dupMessage: string;
  missingMessage: string;
}

const STD_CFG: DictCfg = {
  base: "/api/inspection/standards",
  table: inspectionStandards,
  code: inspectionStandards.code,
  name: inspectionStandards.name,
  nameI18n: inspectionStandards.nameI18n,
  sortCol: inspectionStandards.sortOrder,
  filterCol: inspectionStandards.status,
  filterParam: "status",
  dupMessage: "标准编码已存在",
  missingMessage: "Standard not found",
};

const PRM_CFG: DictCfg = {
  base: "/api/inspection/parameters",
  table: inspectionParameters,
  code: inspectionParameters.code,
  name: inspectionParameters.name,
  nameI18n: inspectionParameters.nameI18n,
  sortCol: inspectionParameters.sortOrder,
  filterCol: inspectionParameters.sourceType,
  filterParam: "sourceType",
  dupMessage: "参数编码已存在",
  missingMessage: "Parameter not found",
};

async function registerDict(app: FastifyInstance, cfg: DictCfg): Promise<void> {
  const cols = getTableColumns(cfg.table);
  const base = cfg.base;

  app.get(base, async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const q = req.query as Record<string, string | undefined>;
    const conds: SQL[] = [localeScope(auth.tenantId, cfg.code)];
    const keyword = q.keyword;
    if (keyword)
      conds.push(
        keywordI18nCond(
          cfg.code,
          cfg.name,
          cfg.nameI18n,
          keyword,
          resolveLocaleKey(req.headers["accept-language"]),
        ),
      );
    if (cfg.filterCol && cfg.filterParam && q[cfg.filterParam])
      conds.push(eq(cfg.filterCol, q[cfg.filterParam] as string));
    const where = conds.length ? and(...conds) : undefined;
    // 回显不切片：page/pageSize 仅回显，items 全量（家族「lab 不切片」语义）
    const items = (
      await db
        .select()
        .from(cfg.table)
        .where(where)
        .orderBy(asc(cfg.sortCol), asc(cfg.code))
    ).map((r) => toDto(r as Row, true));
    return reply.send({
      items,
      page: posNum(q.page, 1),
      pageSize: posNum(q.pageSize, items.length),
      total: items.length,
    });
  });

  app.post(base, async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const body = (req.body ?? {}) as Row;
    const code = String(body.code ?? "");
    if (!code || !body.name) return badRequest(reply, "code/name 必填");
    const dup = await db
      .select({ code: cfg.code })
      .from(cfg.table)
      .where(eq(cfg.code, code));
    if (dup.length) return badRequest(reply, cfg.dupMessage);
    // 列过滤到表列（未知键静默丢弃）；审计列先置 now，body 同名列可覆盖（镜像 nextjs
    // row = { createdAt, updatedAt, ...body } 的展开序）
    const now = new Date().toISOString();
    const values: Row = { createdAt: now, updatedAt: now };
    for (const [k, v] of Object.entries(body)) {
      if (k in cols) values[k] = v;
    }
    values.code = code;
    const inserted = await db
      .insert(cfg.table)
      .values(values as never)
      .returning();
    return reply.send(toDto(inserted[0] as Row, false));
  });

  app.put(`${base}/:code`, async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const { code } = req.params as { code: string };
    const body = (req.body ?? {}) as Row;
    const existing = await db
      .select({ code: cfg.code })
      .from(cfg.table)
      .where(and(eq(cfg.code, code), localeScope(auth.tenantId, cfg.code)));
    if (!existing.length) return notFound(reply, cfg.missingMessage);
    // PATCH 语义：code（与无此列的 tenantId）不可改、未知键丢弃、updatedAt 重写
    const patch: Row = { updatedAt: new Date().toISOString() };
    for (const [k, v] of Object.entries(body)) {
      if (k === "code" || k === "tenantId") continue;
      if (!(k in cols)) continue;
      patch[k] = v;
    }
    const updated = await db
      .update(cfg.table)
      .set(patch as never)
      .where(and(eq(cfg.code, code), localeScope(auth.tenantId, cfg.code)))
      .returning();
    return reply.send(toDto(updated[0] as Row, false));
  });

  app.delete(`${base}/:code`, async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const { code } = req.params as { code: string };
    try {
      const deleted = await db
        .delete(cfg.table)
        .where(and(eq(cfg.code, code), localeScope(auth.tenantId, cfg.code)))
        .returning({ code: cfg.code });
      if (!deleted.length) return notFound(reply, cfg.missingMessage);
      return reply.code(204).send();
    } catch (e) {
      // V018：calc_rule_standard_fk no action——标准仍被计算规则引用时 DB 阻断，
      // 映射 409 契约面（nextjs 同款），不裸抛 500
      if ((e as { code?: string }).code === "23503") {
        return reply.code(409).send({
          code: "STANDARD_IN_USE",
          message: "标准仍被计算规则引用，先解除引用再删除",
        });
      }
      throw e;
    }
  });
}

export async function inspectionRoutes(app: FastifyInstance): Promise<void> {
  await registerDict(app, STD_CFG);
  await registerDict(app, PRM_CFG);

  // ── 标准↔参数 junction link（M06.F03.I05/I06/I08）──────────────────
  app.get("/api/inspection/links/standard-parameter", async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const q = req.query as Record<string, string | undefined>;
    const conds: SQL[] = [
      localeScope(auth.tenantId, inspectionStandardParameters.inspectionStandardCode),
    ];
    // msw handler 同款别名：standardCode → inspectionStandardCode 列
    const stdParam = q.inspectionStandardCode ?? q.standardCode;
    if (stdParam)
      conds.push(eq(inspectionStandardParameters.inspectionStandardCode, stdParam));
    if (q.inspectionParameterCode)
      conds.push(
        eq(
          inspectionStandardParameters.inspectionParameterCode,
          q.inspectionParameterCode,
        ),
      );
    const items = (
      await db
        .select()
        .from(inspectionStandardParameters)
        .where(conds.length ? and(...conds) : undefined)
        .orderBy(
          asc(inspectionStandardParameters.inspectionStandardCode),
          asc(inspectionStandardParameters.inspectionParameterCode),
        )
    ).map((r) => toDto(r as Row, false));
    return reply.send({
      items,
      page: posNum(q.page, 1),
      pageSize: posNum(q.pageSize, items.length),
      total: items.length,
    });
  });

  app.post("/api/inspection/links/standard-parameter", async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    const body = (req.body ?? null) as Row | null;
    if (body && (body.inspectionStandardCode || body.inspectionParameterCode)) {
      // upsert 幂等（PK 冲突静默）；父码不存在由 DB 真 FK 23503 裸 500（nextjs 同款）
      await db
        .insert(inspectionStandardParameters)
        .values({
          inspectionStandardCode: String(body.inspectionStandardCode ?? ""),
          inspectionParameterCode: String(body.inspectionParameterCode ?? ""),
        })
        .onConflictDoNothing();
    }
    return reply.code(204).send();
  });

  app.delete("/api/inspection/links/standard-parameter", async (req, reply) => {
    const auth = await requireTenant(req.headers.authorization, app.labJwt);
    if ("statusCode" in auth) return reply.code(auth.statusCode).send(auth.body);
    // 契约 unlink 是 @body；query 兼容过渡期（nextjs 参照件双通道，param-interfaces 同款）
    let std = "";
    let prm = "";
    const b = (req.body ?? null) as Row | null;
    if (b && (b.inspectionStandardCode || b.inspectionParameterCode)) {
      std = String(b.inspectionStandardCode ?? "");
      prm = String(b.inspectionParameterCode ?? "");
    } else {
      const q = req.query as Record<string, string | undefined>;
      std = q.inspectionStandardCode ?? q.standardCode ?? "";
      prm = q.inspectionParameterCode ?? "";
    }
    const provided = Boolean(std || prm);
    const conds: SQL[] = [
      localeScope(auth.tenantId, inspectionStandardParameters.inspectionStandardCode),
    ];
    if (std) conds.push(eq(inspectionStandardParameters.inspectionStandardCode, std));
    if (prm) conds.push(eq(inspectionStandardParameters.inspectionParameterCode, prm));
    if (provided) {
      await db.delete(inspectionStandardParameters).where(and(...conds));
    }
    return reply.code(204).send();
  });
}
