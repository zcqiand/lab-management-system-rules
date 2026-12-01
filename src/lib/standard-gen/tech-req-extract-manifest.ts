// 批2T1（spec 2026-11-27-techreq-extract-tooling-design §3.2）：tech-req 抽取
// 声明式清单 schema+校验。一份清单 = 一个（标准×对象）对；引擎/壳/生成器共同消费。
// 手写守卫校验（不引 zod 等依赖）——坏清单 throw Error，message 带 `manifest: `
// 前缀与具体字段名，抽取端在写清单阶段即红。

/** 行级值规范（单值行） */
export interface RowSpec {
  param: string;
  grade?: string;
  spec?: string;
  sieve?: string;
  /** 白名单 {range, ≤, ≥, eq}；语料表值 `<`/缺符必须先归一 ≤/≥ 并带 normalize 依据 */
  comparison: string;
  min?: number;
  max?: number;
  /** 公式表达式主体（批R52-B，不含 comparison 前缀，如 "6b₁+200"）：
   * 公式档无量值——给 formula 时 min/max 须缺省、valueType 须显式 "formula"、
   * comparison 只配 ≥/≤；发射面 expression=comparison+formula，门侧
   * numeric 限值不变量按 value_type=formula 豁免 */
  formula?: string;
  unit?: string;
  valueType?: string;
  target?: string;
  /** 描述性判定行（批R40）：manual=人工观测项；缺省 automatic */
  judgmentMode?: string;
  clause: string;
  /** 引用 blockAnchors[].label */
  block: string;
  /** 行锚文本（squash 后须在目标块内唯一命中） */
  anchorContains: string;
  /** 表值归一依据（如「表3 原文为 <（严格小于）」），入 remark 尾部 */
  normalize?: string;
  remark?: string;
}

/** 区间行组：一组合行 = grade×sieve 全组合逐格发射 */
export interface RangeRowSpec {
  param: string;
  block: string;
  clause: string;
  unit: string;
  combos: {
    grade: string;
    sieve: string;
    min: number;
    max: number;
    anchorContains: string;
  }[];
  remark?: string;
}

/** 块级锚（引擎块定位依据；审计「块唯一命中」的单位） */
export interface BlockAnchor {
  label: string;
  blockType: "table" | "prose";
  /** table 形必填 */
  titleContains?: string;
  /** prose 形必填 */
  clauseId?: string;
  contains?: string;
  /** 期望条款号/页（审计核对面，缺省不查） */
  expectClause?: string;
  expectPage?: number;
}

/** 定性不导段（人核报告逐条 label+reason 展开） */
export interface ExcludedSpec {
  label: string;
  reason: string;
}

/** 抽取清单（一份 = 一个标准×对象对） */
export interface ExtractManifest {
  batch: string;
  std: string;
  /** 语料 standard_no 期望唯一值（变体单一预检比对面） */
  variant: string;
  /** Like 子串（壳侧拉语料用，走 exactGate 等值过滤） */
  like: string;
  /** 期望语料块数（引擎预检） */
  expectBlocks: number;
  /** 对象码 */
  obj: string;
  /** 本批消费码（junction 在册预检面） */
  paramNames: Record<string, string>;
  /** 新码（params/junction 种子行随批手写；引擎只预检 params 不在册） */
  newCodes?: { code: string; name: string }[];
  /** 预检豁免：这些消费码允许 junction 缺行 */
  junctionAbsentOk?: string[];
  /** 增量批声明：该 std 现网已有 tech-req 行（随批扩面非全新标）——
   * 不声明时「现网零行」预检照旧要求全新标（批R30 首例） */
  existingRowsOk?: boolean;
  blockAnchors: BlockAnchor[];
  rows: RowSpec[];
  rangeRows: RangeRowSpec[];
  excluded: ExcludedSpec[];
  /** 护栏生成豁免面（absent_junction 形等） */
  guardOverrides?: { kind: string; note: string }[];
  /** 人核报告自由文本（人裁摘要/列序实证等，逐键展开） */
  reportMeta: Record<string, string>;
  /** hooks 逃生舱：_work/ 下 TS 模块路径（导出 extraRows(ctx)） */
  hooks?: string;
}

const COMPARISON_WHITELIST = new Set(["range", "≤", "≥", "eq"]);

function fail(msg: string): never {
  throw new Error(`manifest: ${msg}`);
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function reqStr(o: Record<string, unknown>, key: string, ctx: string): string {
  const v = o[key];
  if (typeof v !== "string" || v === "") fail(`${ctx} 缺 ${key}（非空字符串）`);
  return v;
}

function optStr(o: Record<string, unknown>, key: string): string | undefined {
  const v = o[key];
  if (v === undefined) return undefined;
  if (typeof v !== "string" || v === "") fail(`${key} 若给须非空字符串`);
  return v;
}

/** 校验并定型清单；坏清单 throw Error（`manifest: ` 前缀） */
export function validateManifest(input: unknown): ExtractManifest {
  if (!isObj(input)) fail("清单须为对象");
  const o = input;

  const m = {} as ExtractManifest;
  m.batch = reqStr(o, "batch", "根");
  m.std = reqStr(o, "std", "根");
  m.variant = reqStr(o, "variant", "根");
  m.like = reqStr(o, "like", "根");
  if (typeof o.expectBlocks !== "number" || o.expectBlocks <= 0)
    fail("根 缺 expectBlocks（正数）");
  m.expectBlocks = o.expectBlocks;
  m.obj = reqStr(o, "obj", "根");
  if (!isObj(o.paramNames)) fail("根 缺 paramNames（码→名映射）");
  m.paramNames = o.paramNames as Record<string, string>;
  if (!isObj(o.reportMeta)) fail("根 缺 reportMeta（可空对象）");
  m.reportMeta = o.reportMeta as Record<string, string>;
  m.blockAnchors = [];
  m.rows = [];
  m.rangeRows = [];
  m.excluded = [];
  if (o.guardOverrides !== undefined) {
    if (!Array.isArray(o.guardOverrides)) fail("guardOverrides 须为数组");
    m.guardOverrides = o.guardOverrides as ExtractManifest["guardOverrides"];
  }

  if (o.newCodes !== undefined) {
    if (!Array.isArray(o.newCodes)) fail("newCodes 须为数组");
    m.newCodes = o.newCodes.map((c, i) => {
      if (!isObj(c)) fail(`newCodes[${i}] 须为对象`);
      return {
        code: reqStr(c, "code", `newCodes[${i}]`),
        name: reqStr(c, "name", `newCodes[${i}]`),
      };
    });
  }
  if (o.junctionAbsentOk !== undefined) {
    if (
      !Array.isArray(o.junctionAbsentOk) ||
      o.junctionAbsentOk.some((x) => typeof x !== "string")
    )
      fail("junctionAbsentOk 须为字符串数组");
    m.junctionAbsentOk = o.junctionAbsentOk as string[];
  }
  if (o.existingRowsOk !== undefined) {
    if (typeof o.existingRowsOk !== "boolean") fail("existingRowsOk 若给须为布尔");
    m.existingRowsOk = o.existingRowsOk;
  }
  if (o.hooks !== undefined) {
    if (typeof o.hooks !== "string" || o.hooks === "") fail("hooks 若给须非空字符串");
    m.hooks = o.hooks;
  }

  // blockAnchors：table 形必 titleContains；prose 形必 clauseId
  if (!Array.isArray(o.blockAnchors)) fail("根 缺 blockAnchors（数组）");
  const labels = new Set<string>();
  m.blockAnchors = o.blockAnchors.map((a, i) => {
    if (!isObj(a)) fail(`blockAnchors[${i}] 须为对象`);
    const label = reqStr(a, "label", `blockAnchors[${i}]`);
    if (labels.has(label)) fail(`blockAnchors[${i}] label 重复: ${label}`);
    labels.add(label);
    const blockType = a.blockType;
    if (blockType !== "table" && blockType !== "prose")
      fail(`blockAnchors[${i}] 缺 blockType（table|prose）`);
    if (blockType === "table" && typeof a.titleContains !== "string")
      fail(`blockAnchors[${i}].${label} table 形缺 titleContains`);
    if (blockType === "prose" && typeof a.clauseId !== "string")
      fail(`blockAnchors[${i}].${label} prose 形缺 clauseId`);
    const anchor: BlockAnchor = { label, blockType };
    if (a.titleContains !== undefined) anchor.titleContains = a.titleContains as string;
    if (a.clauseId !== undefined) anchor.clauseId = a.clauseId as string;
    if (a.contains !== undefined) anchor.contains = optStr(a, "contains");
    if (a.expectClause !== undefined) anchor.expectClause = optStr(a, "expectClause");
    if (a.expectPage !== undefined) {
      if (typeof a.expectPage !== "number")
        fail(`blockAnchors[${i}] expectPage 须为数字`);
      anchor.expectPage = a.expectPage;
    }
    return anchor;
  });
  if (m.blockAnchors.length === 0) fail("blockAnchors 不可为空（行锚须有落块）");

  // 行面校验：comparison 白名单（语料表值 '<' 须带 normalize 依据文本）、block 引用
  const checkComparison = (c: unknown, ctx: string, normalize?: unknown): string => {
    if (typeof c !== "string" || c === "") fail(`${ctx} 缺 comparison`);
    if (c === "<") {
      // Global Constraint：清单写 '<'/缺符必须带 normalize 依据，否则校验红；
      // 引擎发射时按依据归一 ≤ 并把依据文本记入 remark 尾部。
      if (typeof normalize !== "string" || normalize === "")
        fail(`${ctx} comparison 为 < 须带 normalize 依据文本（表值归一纪律）`);
      return c;
    }
    if (!COMPARISON_WHITELIST.has(c))
      fail(`${ctx} 缺 comparison（白名单 range|≤|≥|eq；严格小于先归一并带 normalize）`);
    return c;
  };

  if (!Array.isArray(o.rows)) fail("根 缺 rows（数组，可空）");
  m.rows = o.rows.map((r, i) => {
    if (!isObj(r)) fail(`rows[${i}] 须为对象`);
    const ctx = `rows[${i}]`;
    const param = reqStr(r, "param", ctx);
    const comparison = checkComparison(r.comparison, ctx, r.normalize);
    const block = reqStr(r, "block", ctx);
    if (!labels.has(block)) fail(`${ctx} 缺 block——引用悬空 label: ${block}`);
    const anchorContains = reqStr(r, "anchorContains", ctx);
    const clause = reqStr(r, "clause", ctx);
    const row: RowSpec = { param, comparison, block, anchorContains, clause };
    for (const k of ["grade", "spec", "sieve", "unit", "valueType", "target"] as const) {
      const v = optStr(r, k);
      if (v !== undefined) row[k] = v;
    }
    const judgmentMode = optStr(r, "judgmentMode");
    if (judgmentMode !== undefined) {
      if (judgmentMode !== "manual" && judgmentMode !== "automatic")
        fail(`${ctx} judgmentMode 白名单外: "${judgmentMode}"（manual|automatic）`);
      row.judgmentMode = judgmentMode;
    }
    for (const k of ["min", "max"] as const) {
      const v = r[k];
      if (v === undefined) continue;
      if (typeof v !== "number") fail(`${ctx} ${k} 须为数字`);
      row[k] = v;
    }
    const formula = optStr(r, "formula");
    if (formula !== undefined) {
      // 批R52-B 三处同步之校验处：公式档形状约束（互斥/显式声明/比较符白名单）
      if (row.min !== undefined || row.max !== undefined)
        fail(`${ctx} formula 与 min/max 互斥（公式档无量值，限值语义在表达式内）`);
      if (row.valueType !== "formula")
        fail(
          `${ctx} formula 行须显式 valueType="formula"（禁静默 numeric——机械门 numeric 限值不变量按 value_type 分流）`,
        );
      if (comparison !== "≥" && comparison !== "≤")
        fail(`${ctx} formula 只配 ≥/≤（comparison="${comparison}"）`);
      row.formula = formula;
    }
    const normalize = optStr(r, "normalize");
    if (normalize !== undefined) row.normalize = normalize;
    const remark = optStr(r, "remark");
    if (remark !== undefined) row.remark = remark;
    return row;
  });

  if (!Array.isArray(o.rangeRows)) fail("根 缺 rangeRows（数组，可空）");
  m.rangeRows = o.rangeRows.map((g, i) => {
    if (!isObj(g)) fail(`rangeRows[${i}] 须为对象`);
    const ctx = `rangeRows[${i}]`;
    const param = reqStr(g, "param", ctx);
    const block = reqStr(g, "block", ctx);
    if (!labels.has(block)) fail(`${ctx} 缺 block——引用悬空 label: ${block}`);
    const clause = reqStr(g, "clause", ctx);
    const unit = reqStr(g, "unit", ctx);
    if (!Array.isArray(g.combos) || g.combos.length === 0)
      fail(`${ctx} 缺 combos（非空数组）`);
    const combos = g.combos.map((c, j) => {
      if (!isObj(c)) fail(`${ctx}.combos[${j}] 须为对象`);
      const grade = reqStr(c, "grade", `${ctx}.combos[${j}]`);
      const sieve = c.sieve === undefined ? "" : String(c.sieve);
      if (typeof c.min !== "number" || typeof c.max !== "number")
        fail(`${ctx}.combos[${j}] 缺 min/max（数字）`);
      if ((c.min as number) > (c.max as number))
        fail(
          `${ctx}.combos[${j}] min > max（区间倒序未翻正——语料 max~min 记法须人工翻正）`,
        );
      const anchorContains = reqStr(c, "anchorContains", `${ctx}.combos[${j}]`);
      return { grade, sieve, min: c.min as number, max: c.max as number, anchorContains };
    });
    const remark = optStr(g, "remark");
    const row: RangeRowSpec = { param, block, clause, unit, combos };
    if (remark !== undefined) row.remark = remark;
    return row;
  });

  if (!Array.isArray(o.excluded)) fail("根 缺 excluded（数组，可空）");
  m.excluded = o.excluded.map((e, i) => {
    if (!isObj(e)) fail(`excluded[${i}] 须为对象`);
    return {
      label: reqStr(e, "label", `excluded[${i}]`),
      reason: reqStr(e, "reason", `excluded[${i}]`),
    };
  });

  return m;
}
