// 四码表随批自动注册（2026-12-02 用户指令「四码表要接入导入链中，这个涉及到
// 技术要求」）：tech-req 导入链对本批新落 TR 行的 brand/model/grade/spec 四维
// 非空值做码表缺行注册计划——缺行即随批生成码表行。
//
// 名称原则（2026-12-02 用户裁定「硅酸盐水泥 P·I 友好名」）：注册行 name = TR
// 导入端维度值逐字全等；友好名「品种全名+代号」形由 extract 端负责填充，导入端
// 不猜不改——值若为裸代号属抽取端缺陷，随批 remark 可溯源补改。
//
// 幂等键 = (inspection_object_code, name)：同对象同名已在册即跳过（跨对象同名
// 不互吞）；码 deterministic = <前缀>-<对象码>-auto-<sha256(对象|值) 前 8 hex>，
// 同输入同码，重跑零新增。sort_order = 各码表现行 max +1 递增。
//
// 纯函数，无 IO 无 env（tech-req-gate/pipeline 分层同款；IO 在 CLI 薄包装）。
import { createHash } from "node:crypto";
import type { TechReqSeedRow } from "@/lib/standard-gen/tech-req-gate";

export interface CatalogDictRow {
  code: string;
  inspection_object_code: string;
  name: string;
  remark: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export type CatalogDimension = "brand" | "model" | "grade" | "spec";
export type CatalogDictFile = "models" | "grades" | "specs" | "brands";

/** 维度 → 码表文件（四码表=型号/等级/规格/牌号；sieve 不在四码表内不注册） */
const DIM_FILE: Record<CatalogDimension, CatalogDictFile> = {
  model: "models",
  grade: "grades",
  spec: "specs",
  brand: "brands",
};

/** 码表文件 → 行码前缀（种子实证：MO-/GR-/SP-/BR-） */
const FILE_PREFIX: Record<CatalogDictFile, string> = {
  models: "MO",
  grades: "GR",
  specs: "SP",
  brands: "BR",
};

export interface CatalogRegistration {
  dimension: CatalogDimension;
  inspectionObjectCode: string;
  name: string;
}

export interface CatalogRegistrationPlan {
  models: CatalogDictRow[];
  grades: CatalogDictRow[];
  specs: CatalogDictRow[];
  brands: CatalogDictRow[];
  /** 注册清单（dry-run 报告/人看闸消费；顺序=model→grade→spec→brand 逐行） */
  registered: CatalogRegistration[];
}

export interface CatalogDicts {
  models: CatalogDictRow[];
  grades: CatalogDictRow[];
  specs: CatalogDictRow[];
  brands: CatalogDictRow[];
}

function autoCode(file: CatalogDictFile, obj: string, value: string): string {
  const h = createHash("sha256").update(`${obj}|${value}`, "utf-8").digest("hex");
  return `${FILE_PREFIX[file]}-${obj}-auto-${h.slice(0, 8)}`;
}

/**
 * 注册计划：appendedRows（本批新落 TR 行）四维非空值 ∖ 现码表 (对象,同名) →
 * 新码表行集。批内同键去重（多行同值一行）；已在册/空值跳过。
 */
export function planCatalogAutoRegistrations(
  appendedRows: TechReqSeedRow[],
  dicts: CatalogDicts,
  now: string,
): CatalogRegistrationPlan {
  const plan: CatalogRegistrationPlan = {
    models: [],
    grades: [],
    specs: [],
    brands: [],
    registered: [],
  };
  // 各码表下一 sort_order 游标（现行 max +1 起步，批内逐行 +1）
  const nextSort: Record<CatalogDictFile, number> = {
    models: Math.max(0, ...dicts.models.map((r) => r.sort_order)) + 1,
    grades: Math.max(0, ...dicts.grades.map((r) => r.sort_order)) + 1,
    specs: Math.max(0, ...dicts.specs.map((r) => r.sort_order)) + 1,
    brands: Math.max(0, ...dicts.brands.map((r) => r.sort_order)) + 1,
  };
  // 幂等闸：现有 (file|obj|name) 全集 + 批内已计划
  const present = new Set<string>();
  for (const file of ["models", "grades", "specs", "brands"] as const) {
    for (const r of dicts[file]) {
      present.add(`${file}|${r.inspection_object_code}|${r.name}`);
    }
  }

  const seen = new Set<string>();
  for (const row of appendedRows) {
    for (const dim of ["model", "grade", "spec", "brand"] as const) {
      const value = row[dim] ?? "";
      if (value === "") continue;
      const file = DIM_FILE[dim];
      const dedupKey = `${file}|${row.inspection_object_code}|${value}`;
      if (present.has(dedupKey) || seen.has(dedupKey)) continue;
      seen.add(dedupKey);
      const reg: CatalogDictRow = {
        code: autoCode(file, row.inspection_object_code, value),
        inspection_object_code: row.inspection_object_code,
        name: value,
        remark: `随批自动注册（导入链四码表对齐：${row.judgment_standard_code} ${row.clause}；名称=TR 导入端 ${dim} 值逐字，友好名「品种全名+代号」形由 extract 端负责）`,
        sort_order: nextSort[file],
        created_at: now,
        updated_at: now,
      };
      plan[file].push(reg);
      nextSort[file] += 1;
      plan.registered.push({
        dimension: dim,
        inspectionObjectCode: row.inspection_object_code,
        name: value,
      });
    }
  }
  return plan;
}
