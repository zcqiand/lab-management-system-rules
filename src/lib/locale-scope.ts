import { sql, type AnyColumn, type SQL } from "drizzle-orm";

// 多语言数据（2026-12-28）：检测能力/基础数据按租户语言切片。
// 语言租户 tenantKey 形如 acme-<sfx>（lab JWT tenant_id=tenantKey），只看 -<sfx> 副本行；
// 基础租户（acme / tenant-A 等无语言后缀）排除全部本地化副本行，存量行为保持不变。
const LOCALE_SUFFIX_RE = /^(?:.*)-(tw|en|ja|de|es)$/;

export function localeSuffixOfTenant(tenantId: string): string | null {
  const match = LOCALE_SUFFIX_RE.exec(tenantId);
  return (match?.[1] ?? null) as string | null;
}

export function localeScope(tenantId: string, column: AnyColumn): SQL {
  const suffix = localeSuffixOfTenant(tenantId);
  if (suffix) {
    return sql`${column}::text like ${`%-${suffix}`}`;
  }
  return sql`${column}::text !~ '-(tw|en|ja|de|es)$'`;
}
