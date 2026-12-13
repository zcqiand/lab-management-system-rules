using TypeSpec.Http;

// TechnicalRequirement — 技术要求维护（M04.F05）。
// 复合主键 (inspectionObjectCode, inspectionParameterCode, judgmentStandardCode)。
// brand/model/grade/spec 为 FK 引用 M04 四码表。
namespace Lab.Management.Shared;

/** 技术要求值类型 */
enum RequirementValueType {
  /** 数值限值（min/max） */
  numeric,
  /** 字符串目标值 */
  string,
  /** 区间（min/max 组合） */
  range,
  /** 公式（expression 求值） */
  formula,
  /** 人工判定 */
  manual,
}

/** 判定比较符 */
enum RequirementComparison {
  /** 大于等于 */
  "≥",
  /** 小于等于 */
  "≤",
  /** 等于 */
  "=",
  /** 区间 */
  range,
  /** 等于（别名形态） */
  eq,
}

/** 技术要求核验状态 */
enum RequirementVerificationStatus {
  /** 草稿 */
  draft,
  /** 已复核 */
  reviewed,
  /** 已核验 */
  verified,
  /** 已驳回 */
  rejected,
}

/** 判定模式 */
enum RequirementJudgmentMode {
  /** 自动判定（引擎按 comparison/limit 求值） */
  automatic,
  /** 人工判定 */
  manual,
}

/** 技术要求（检测对象×参数×判定标准三元组的限值定义，复合主键） */
model TechnicalRequirement {
  // tenantId 已摘（2026-11-18 人裁 账 49：tech_req 归全局共享、DB 无 tenant_id 列，
  // 契约面同步删字段——对照 2026-11-09 人裁 shared schema.ts:44-47）。
  /** 检测对象 code（复合主键之一） */
  inspectionObjectCode: string;
  /** 检测参数 code（复合主键之一） */
  inspectionParameterCode: string;
  /** 判定依据标准 code（复合主键之一） */
  judgmentStandardCode: string;

  /** 适用条件（条件表达式，命中才适用本要求） */
  conditions?: string;
  /** 值类型 */
  valueType: RequirementValueType;
  /** 限值下界（numeric/range 用；小数精度见 DB 列定义） */
  minValue?: decimal;
  /** 限值上界（numeric/range 用） */
  maxValue?: decimal;
  /** 目标值（string 型要求的目标文案） */
  targetValue?: string;
  /** 求值表达式（formula 型） */
  expression?: string;
  /** 计量单位 */
  unit?: string;
  /** 判定比较符 */
  comparison: RequirementComparison;
  /** 判定模式 */
  judgmentMode: RequirementJudgmentMode;
  /** 核验状态 */
  verificationStatus: RequirementVerificationStatus;

  /** 标准原文条款号（溯源） */
  clause?: string;
  /** 标准原文出处页码（溯源） */
  sourcePage?: int32;
  /** 来源语料哈希（导入版本比对） */
  sourceHash?: string;

  // FK 引用 inspection_brands/models/grades/specs（不强制，code 可空引用）
  /** 适用品牌（逻辑引用 M04 品牌码表；空=不限） */
  "brand"?: string;
  /** 适用型号（逻辑引用 M04 型号码表；空=不限） */
  "model"?: string;
  /** 适用等级（逻辑引用 M04 等级码表；空=不限） */
  "grade"?: string;
  /** 适用规格（逻辑引用 M04 规格码表；空=不限） */
  "spec"?: string;

  /** 筛孔/筛径等附加维度（如砂筛析） */
  sieve?: string;
  /** 备注 */
  remark?: string;
  /** 排序号 */
  sortOrder: int32;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** 创建技术要求请求（复合主键三键必填；字段语义同实体） */
model CreateTechnicalRequirementRequest {
  inspectionObjectCode: string;
  inspectionParameterCode: string;
  judgmentStandardCode: string;
  conditions?: string;
  valueType?: RequirementValueType;
  minValue?: decimal;
  maxValue?: decimal;
  targetValue?: string;
  expression?: string;
  unit?: string;
  comparison?: RequirementComparison;
  judgmentMode?: RequirementJudgmentMode;
  verificationStatus?: RequirementVerificationStatus;
  clause?: string;
  sourcePage?: int32;
  sourceHash?: string;
  "brand"?: string;
  "model"?: string;
  "grade"?: string;
  "spec"?: string;
  sieve?: string;
  remark?: string;
  sortOrder?: int32;
}

/** 更新技术要求请求（复合主键三键定位、不可改；仅传字段更新） */
model UpdateTechnicalRequirementRequest {
  conditions?: string;
  valueType?: RequirementValueType;
  minValue?: decimal;
  maxValue?: decimal;
  targetValue?: string;
  expression?: string;
  unit?: string;
  comparison?: RequirementComparison;
  judgmentMode?: RequirementJudgmentMode;
  verificationStatus?: RequirementVerificationStatus;
  clause?: string;
  sourcePage?: int32;
  sourceHash?: string;
  "brand"?: string;
  "model"?: string;
  "grade"?: string;
  "spec"?: string;
  sieve?: string;
  remark?: string;
  sortOrder?: int32;
}
