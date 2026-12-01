// 批2T2（spec 2026-11-27-techreq-extract-tooling-design §3.3/§4）：tech-req 声明式
// 抽取引擎——纯函数，不打 live Weaviate（语料/种子快照由 IO 壳供给）。
// 行发射：块定位（table=block_type+titleContains / prose=clauseId）→ 行锚 squash 后
// 块内唯一 + 全语料唯一双面三证 → TechReqCandidate（字段面与手写脚本逐字段一致）。
// 审计红不产出；failed 非空由 IO 壳 assertClean 转停点。
// T3 补预检守门段；T5 补 hooks 逃生舱。
import { createHash } from "node:crypto";
import type { ExtractManifest, RowSpec } from "./tech-req-extract-manifest";
import type { TechReqCandidate } from "./tech-req-gate";

export interface CorpusBlock {
  standard_no: string;
  block_type: string;
  clause_id: string;
  text: string;
  page: number;
}

export interface SeedsSnapshot {
  params: { code: string; name: string }[];
  objParams: { inspection_object_code: string; inspection_parameter_code: string }[];
  objStandards: {
    inspection_object_code: string;
    inspection_standard_code: string;
    role: string;
  }[];
  techReqs: { judgment_standard_code: string; [k: string]: unknown }[];
}

export interface AuditItem {
  name: string;
  ok: boolean;
}

export interface ExtractResult {
  candidates: TechReqCandidate[];
  audit: AuditItem[];
  failed: string[];
}

/** 仅剥空白（\s+→""），不改任何字符——半角/全角混排锚须与语料逐字符相等（Review Focus 1） */
export function squash(text: string): string {
  return text.replace(/\s+/g, "");
}

function sha16(text: string): string {
  return createHash("sha256").update(text).digest("hex").slice(0, 16);
}

function countOccurrences(haystack: string, needle: string): number {
  let n = 0;
  let i = haystack.indexOf(needle);
  while (i !== -1) {
    n += 1;
    i = haystack.indexOf(needle, i + 1);
  }
  return n;
}

/** 发射面行规范：单值行与区间格统一投影 */
export interface EmitSpec {
  param: string;
  comparison: string;
  min?: number;
  max?: number;
  /** 公式表达式主体（批R52-B，不含 comparison 前缀）——公式档发射
   * expression=comparison+formula、min/max null；与 RowSpec.formula 同名透传 */
  formula?: string;
  unit?: string;
  valueType?: string;
  /** 描述性判定行（批R40）：manual=人工观测项，不进自动判定链（manual 行先例 32 行形状） */
  judgmentMode?: string;
  target?: string;
  grade?: string;
  sieve?: string;
  spec?: string;
  clause: string;
  /** 引用 blockAnchors[].label（hooks addRow 面必需；runExtract 内部行发射自带块） */
  block?: string;
  normalize?: string;
  remark?: string;
  anchorContains: string;
}

/** 块定位：按 BlockAnchor 在语料中唯一命中；命中失败/多命中审计红 */
function locateBlock(
  corpus: CorpusBlock[],
  anchor: {
    label: string;
    blockType: "table" | "prose";
    titleContains?: string;
    clauseId?: string;
  },
): { block: CorpusBlock | null; audit: AuditItem[] } {
  const hits = corpus.filter((b) => {
    if (anchor.blockType === "table") {
      return b.block_type === "table" && b.text.includes(anchor.titleContains ?? "");
    }
    // 真语料（corpus:dump）叙述块词表是 "clause"（如 23445 全 72 块）；fixture 语料用 "prose"——两者都收
    return ["prose", "clause"].includes(b.block_type) && b.clause_id === anchor.clauseId;
  });
  const ok = hits.length === 1;
  return {
    block: ok ? hits[0]! : null,
    audit: [{ name: `锚块唯一:${anchor.label}`, ok }],
  };
}

/** 行锚三证之二：块内唯一 + 全语料唯一（squash 后 count===1 双面） */
function checkRowAnchor(
  corpus: CorpusBlock[],
  target: CorpusBlock,
  anchorContains: string,
  name: string,
): { ok: boolean; audit: AuditItem[]; failed: string[] } {
  const needle = squash(anchorContains);
  const okBlock = countOccurrences(squash(target.text), needle) === 1;
  const corpusTotal = corpus.reduce(
    (n, b) => n + countOccurrences(squash(b.text), needle),
    0,
  );
  const okCorpus = corpusTotal === 1;
  return {
    ok: okBlock && okCorpus,
    audit: [
      { name: `行串块内唯一:${name}`, ok: okBlock },
      { name: `行串全语料唯一:${name}`, ok: okCorpus },
    ],
    failed: [
      ...(okBlock ? [] : [`行串块内唯一:${name}`]),
      ...(okCorpus ? [] : [`行串全语料唯一:${name}`]),
    ],
  };
}

/** 单值/区间格共用发射段：行规范 → 候选（缺省空串/占位三键与手写脚本逐字段一致） */
function emitRow(m: ExtractManifest, spec: EmitSpec, src: CorpusBlock): TechReqCandidate {
  // 表值 '<' 归一发射 ≤（依据文本进 remark 尾部；校验器已强制 normalize 非空）
  const comparison = spec.comparison === "<" ? "≤" : spec.comparison;
  let expression: string;
  let minValue: number | null = null;
  let maxValue: number | null = null;
  if (spec.formula !== undefined) {
    // 公式档（批R52-B）：expression=comparison+公式原文，min/max 保持 null——
    // value_type=formula 在机械门豁免 numeric 限值不变量；runtime autoVerdict
    // 对 min/max null 行落 ""（人工判定面，不崩溃）
    expression = `${comparison}${spec.formula}`;
  } else if (spec.comparison === "range") {
    minValue = spec.min ?? null;
    maxValue = spec.max ?? null;
    expression = `${String(spec.min)}~${String(spec.max)}`;
  } else if (spec.comparison === "eq") {
    expression = spec.target ?? "";
  } else if (spec.comparison === "≥") {
    minValue = spec.min ?? null;
    expression = `${comparison}${String(spec.min)}`;
  } else {
    maxValue = spec.max ?? null;
    expression = `${comparison}${String(spec.max)}`;
  }
  const remarkParts: string[] = [];
  if (spec.remark) remarkParts.push(spec.remark);
  if (spec.comparison === "<" && spec.normalize) remarkParts.push(spec.normalize);
  return {
    row: {
      inspection_object_code: m.obj,
      inspection_parameter_code: spec.param,
      judgment_standard_code: m.std,
      conditions: "",
      value_type: spec.valueType ?? "numeric",
      min_value: minValue,
      max_value: maxValue,
      target_value: spec.comparison === "eq" ? (spec.target ?? "") : "",
      expression,
      unit: spec.unit ?? "",
      comparison,
      judgment_mode: spec.judgmentMode ?? "automatic",
      verification_status: "draft",
      clause: spec.clause,
      source_page: src.page,
      source_hash: sha16(src.text),
      brand: "",
      model: "",
      grade: spec.grade ?? "",
      spec: spec.spec ?? "",
      sieve: spec.sieve ?? "",
      remark: remarkParts.join("；"),
      // 占位三键：管线写入时分配（sort_order=max+10 / now / now）
      sort_order: 0,
      created_at: "",
      updated_at: "",
    },
    confidence: "HIGH",
    evidence: `block=${src.clause_id} page=${src.page} anchor=${spec.anchorContains}`,
  };
}

/** 抽取引擎主入口：清单+语料+种子快照 → 候选+自审计+失败清单 */
export function runExtract(
  m: ExtractManifest,
  corpus: CorpusBlock[],
  seeds: SeedsSnapshot,
): ExtractResult {
  const audit: AuditItem[] = [];
  const failed: string[] = [];
  const candidates: TechReqCandidate[] = [];

  // ===== 预检段（T3）：全部落 audit，任一红 → failed 非空 =====
  const check = (name: string, ok: boolean): void => {
    audit.push({ name, ok });
    if (!ok) failed.push(name);
  };

  // （对象×本标）JUDGMENT junction 唯一在册（对象挂多部判定标准是常态——
  // 首航批R26 修正：原实现漏按 std 收窄，对象级唯一误红）
  const judgments = seeds.objStandards.filter(
    (s) =>
      s.inspection_object_code === m.obj &&
      s.role === "JUDGMENT" &&
      s.inspection_standard_code === m.std,
  );
  check("JUDGMENT 唯一", judgments.length === 1);

  // standard_no 变体单一（语料混部防护，Review Focus 3）
  const variants = new Set(corpus.map((b) => b.standard_no));
  check("变体单一", variants.size === 1 && variants.has(m.variant));

  // 语料块数=expectBlocks
  check("语料块数", corpus.length === m.expectBlocks);

  // 该 std 现网 tech-req 零行（append-only 全新标）；
  // 增量批（已入库标准随批扩面）显式声明 existingRowsOk 放行（批R30 首例）
  const existing = seeds.techReqs.filter((t) => t.judgment_standard_code === m.std);
  if (m.existingRowsOk) {
    check("现网零行(增量批 existingRowsOk 声明)", true);
  } else {
    check("现网零行", existing.length === 0);
  }

  // newCodes 码 params 不在册（新码随批手写种子行；引擎只预检）
  for (const nc of m.newCodes ?? []) {
    check(`新码不在册:${nc.code}`, !seeds.params.some((p) => p.code === nc.code));
  }

  // 消费码 junction 在册（newCodes/junctionAbsentOk 豁免面外）
  const newCodeSet = new Set((m.newCodes ?? []).map((c) => c.code));
  const absentOk = new Set(m.junctionAbsentOk ?? []);
  for (const code of Object.keys(m.paramNames)) {
    if (newCodeSet.has(code) || absentOk.has(code)) continue;
    check(
      `junction 在册:${code}`,
      seeds.objParams.some(
        (op) =>
          op.inspection_object_code === m.obj && op.inspection_parameter_code === code,
      ),
    );
  }

  // excluded 锚必命中（定性不导段的语料实证面）
  for (const e of m.excluded) {
    const needle = squash(e.label);
    check(
      `excluded 锚:${e.label}`,
      corpus.some((b) => squash(b.text).includes(needle)),
    );
  }

  // ===== 行发射段（T2）=====

  // 块定位（每锚一次）
  const blocks = new Map<string, CorpusBlock | null>();
  for (const anchor of m.blockAnchors) {
    const { block, audit: items } = locateBlock(corpus, anchor);
    for (const it of items) {
      audit.push(it);
      if (!it.ok) failed.push(it.name);
    }
    blocks.set(anchor.label, block);
  }

  const emitAnchored = (
    anchorContains: string,
    param: string,
    blockLabel: string,
    spec: EmitSpec,
  ): void => {
    const src = blocks.get(blockLabel) ?? null;
    if (!src) return; // 块红已在 audit，行不再产
    const anchor = checkRowAnchor(corpus, src, anchorContains, param);
    for (const it of anchor.audit) {
      audit.push(it);
      if (!it.ok) failed.push(it.name);
    }
    if (!anchor.ok) return; // 审计红不产出（Review Focus 1/3）
    candidates.push(emitRow(m, spec, src));
  };

  for (const row of m.rows as RowSpec[]) {
    emitAnchored(row.anchorContains, row.param, row.block, { ...row });
  }

  for (const group of m.rangeRows) {
    for (const combo of group.combos) {
      const spec: EmitSpec = {
        param: group.param,
        comparison: "range",
        min: combo.min,
        max: combo.max,
        unit: group.unit,
        clause: group.clause,
        remark: group.remark,
        grade: combo.grade,
        sieve: combo.sieve,
        anchorContains: combo.anchorContains,
      };
      emitAnchored(combo.anchorContains, group.param, group.block, spec);
    }
  }

  return { candidates, audit, failed };
}

/** 守门：failed 非空即 throw（IO 壳捕获转 exit 2 停点） */
export function assertClean(result: ExtractResult): void {
  if (result.failed.length > 0) {
    throw new Error(
      `预检未过（${result.failed.length} 项）：${result.failed.join("；")}`,
    );
  }
}

/**
 * hooks 逃生舱（T5）：清单写不下的特殊行（跨表聚合/形状怪行）由 _work/ hooks
 * 模块经 ctx.addRow 走与声明行完全相同的 emit 路径（同缺省/同审计）。
 * 强制锚证据：anchorContains 缺失/不命中 → 审计红 + 候选不落（Review Focus 5）。
 */
export interface HookSink {
  drafts: TechReqCandidate[];
  audit: AuditItem[];
}

export function createHookCtx(
  m: ExtractManifest,
  corpus: CorpusBlock[],
  seeds: SeedsSnapshot,
  sink: HookSink,
): {
  check(name: string, ok: boolean): void;
  findBlock(pred: (b: CorpusBlock) => boolean, label: string): CorpusBlock | null;
  checkAnchor(
    corpus: CorpusBlock[],
    target: CorpusBlock,
    anchorContains: string,
    name: string,
  ): boolean;
  addRow(spec: EmitSpec): void;
} {
  void m;
  void seeds;
  const blocks = new Map<string, CorpusBlock>();
  return {
    check(name: string, ok: boolean): void {
      sink.audit.push({ name, ok });
    },
    findBlock(pred: (b: CorpusBlock) => boolean, label: string): CorpusBlock | null {
      const hits = corpus.filter(pred);
      if (hits.length === 1) {
        blocks.set(label, hits[0]!);
        return hits[0]!;
      }
      return null;
    },
    checkAnchor(
      corpusArg: CorpusBlock[],
      target: CorpusBlock,
      anchorContains: string,
      name: string,
    ): boolean {
      const anchor = checkRowAnchor(corpusArg, target, anchorContains, name);
      sink.audit.push(...anchor.audit);
      return anchor.ok;
    },
    addRow(spec: EmitSpec): void {
      // 锚证据强制：缺 anchorContains 直接审计红（禁无锚行进 candidates）
      if (!spec.anchorContains || spec.anchorContains.trim() === "") {
        sink.audit.push({ name: `hooks 锚:${spec.param}`, ok: false });
        return;
      }
      // 块定位：优先 findBlock 已登记，否则按清单锚解析（spec.block 引用 label）
      let target: CorpusBlock | null = null;
      if (spec.block) {
        target = blocks.get(spec.block) ?? null;
        if (!target) {
          const anchor = m.blockAnchors.find((a) => a.label === spec.block);
          if (anchor) {
            const located = locateBlock(corpus, anchor);
            sink.audit.push(...located.audit);
            target = located.block;
            if (target) blocks.set(spec.block, target);
          }
        }
      }
      if (!target) {
        sink.audit.push({ name: `hooks 锚:${spec.param}`, ok: false });
        return;
      }
      const anchor = checkRowAnchor(corpus, target, spec.anchorContains, spec.param);
      sink.audit.push(...anchor.audit);
      sink.audit.push({ name: `hooks 锚:${spec.param}`, ok: anchor.ok });
      if (!anchor.ok) return; // 审计红不产出
      sink.drafts.push(emitRow(m, spec, target));
    },
  };
}
