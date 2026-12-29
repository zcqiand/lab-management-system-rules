import { sql, type AnyColumn, type SQL } from "drizzle-orm";

// refdata-i18n keyword 三路匹配（2026-12-29 Task 8，spec §「keyword 三路匹配」）：
// keyword 过滤扩为 code / 基列 name / Accept-Language 解析出的 locale 对应
// name_i18n->>localeKey LIKE——三 routes（inspection/objects/param-interfaces）
// 同一 helper，勿拷贝。缺头/乱值回退三路全扫（i18n 路全扫五语键）。

export const I18N_KEYS = ["en", "zh-TW", "ja", "de", "es"] as const;

export type I18nKey = (typeof I18N_KEYS)[number];

/**
 * Accept-Language 首标签主子标签解析，非五语返回 null。
 * 「zh-TW/zh-Hant」归 zh-TW 键；「en-US」等带地区码取主子标签 en/ja/de/es。
 */
export function resolveLocaleKey(header: string | undefined): I18nKey | null {
  const first = header?.split(",")[0]?.split(";")[0]?.trim().toLowerCase() ?? "";
  if (!first) return null;
  if (first === "zh-tw" || first === "zh-hant" || first === "zh-hant-tw") return "zh-TW";
  if ((I18N_KEYS as readonly string[]).includes(first)) return first as I18nKey;
  const primary = first.split("-")[0];
  return primary === "en" || primary === "ja" || primary === "de" || primary === "es"
    ? primary
    : null;
}

/**
 * keyword 三路匹配条件：code LIKE ∪ name LIKE ∪ name_i18n->>localeKey LIKE
 * （localeKey null → i18n 路全扫五语键）。列缺失（null jsonb）→ strpos(NULL)=NULL，
 * OR 语义下其余两路照常裁决。
 */
export function keywordI18nCond(
  code: AnyColumn,
  name: AnyColumn,
  nameI18n: AnyColumn | undefined,
  keyword: string,
  localeKey: I18nKey | null,
): SQL {
  const base = sql`(strpos(${code}::text, ${keyword}) > 0
      or strpos(${name}::text, ${keyword}) > 0)`;
  if (!nameI18n) return base;
  const keys: readonly string[] = localeKey ? [localeKey] : I18N_KEYS;
  const i18nPaths = keys.map(
    (k) => sql`strpos(${nameI18n}::jsonb->>${k}, ${keyword}) > 0`,
  );
  return sql`(${base} or ${sql.join(i18nPaths, sql` or `)})`;
}
