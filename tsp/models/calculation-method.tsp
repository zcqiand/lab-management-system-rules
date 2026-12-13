using TypeSpec.Http;

// M06.F05 计算方法（复合主键 object + parameter）。
namespace Lab.Management.Shared;

/** 计算算法类型 */
enum CalculationAlgorithmType {
  /** 简单算术平均 */
  simple_avg,
  /** 抗压强度（含修约与判定参照） */
  compressive_strength,
  /** 抗折强度 */
  flexural_strength,
  /** 钢筋拉伸（屈服/抗拉/伸长率） */
  steel_tensile,
  /** 公式求值（formula 字段表达式） */
  formula,
  /** 人工录入（无自动计算） */
  manual,
  /** 自动计算占比 */
  auto_calc_ratio,
}

/** 检测对象 × 检测参数的计算方法（复合主键 inspectionObjectCode + inspectionParameterCode） */
model CalculationMethod {
  /** 检测对象 code（复合主键之一） */
  inspectionObjectCode: string;
  /** 检测参数 code（复合主键之一） */
  inspectionParameterCode: string;
  /** 检测依据标准 code（选行键之一，可空） */
  testingStandardCode?: string;
  /** 算法类型 */
  algorithmType: CalculationAlgorithmType;
  /** 公式表达式（algorithmType=formula 时使用） */
  formula?: string;
  /** 适用条件（判定该计算方法是否命中的守卫表达式） */
  conditions?: string;
  /** 修约规则（展示/判定前的数值修约口径） */
  roundingRule?: string;
  /** 备注 */
  remark?: string;
  /** 排序号 */
  sortOrder: int32;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** 创建计算方法请求（复合主键两键必填；algorithmType 缺省由服务端定） */
model CreateCalculationMethodRequest {
  inspectionObjectCode: string;
  inspectionParameterCode: string;
  testingStandardCode?: string;
  algorithmType?: CalculationAlgorithmType;
  formula?: string;
  conditions?: string;
  roundingRule?: string;
  remark?: string;
  sortOrder?: int32;
}

/** 更新计算方法请求（主键两键不可改；仅传字段更新） */
model UpdateCalculationMethodRequest {
  testingStandardCode?: string;
  algorithmType?: CalculationAlgorithmType;
  formula?: string;
  conditions?: string;
  roundingRule?: string;
  remark?: string;
  sortOrder?: int32;
}
