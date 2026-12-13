using TypeSpec.Http;

// M06.F07 报告名称 + 3 junction。
// 2026-11-10 人裁：extFields（含 ExtFieldDef 族）退役——样品信息扩展属性的采集
// 结构移交 ReportNameInterface（schema 驱动，参考 ParamInterface 同构）。
namespace Lab.Management.Shared;

/** 报告名称（检测报告模板的字典条目，接样单 categoryCode 引用） */
model InspectionReportName {
  /** 报告名称 code（主键） */
  code: string;
  /** 报告名称简称 */
  name: string;
  /** 报告全称 */
  fullName?: string;
  /** 报告模板路径 */
  templatePath?: string;
  /** 汇总表用名称 */
  summaryName?: string;
  /** 描述 */
  description?: string;
  /** 排序号 */
  sortOrder: int32;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** 创建报告名称请求（字段语义同 InspectionReportName 实体） */
model CreateInspectionReportNameRequest {
  code: string;
  name: string;
  fullName?: string;
  templatePath?: string;
  summaryName?: string;
  description?: string;
  sortOrder?: int32;
}

/** 更新报告名称请求（仅传字段更新；code 主键不可改） */
model UpdateInspectionReportNameRequest {
  name?: string;
  fullName?: string;
  templatePath?: string;
  summaryName?: string;
  description?: string;
  sortOrder?: int32;
}

// junction：项目↔报告名称 / 报告名称↔标准(role) / 报告名称↔参数
/** 项目↔报告名称关联行 */
model ObjectReportNameLink {
  /** 检测项目 code */
  inspectionObjectCode: string;
  /** 报告名称 code */
  reportNameCode: string;
  /** 备注 */
  remark?: string;
}

/** 报告名称↔标准关联行（role 区分检测/判定依据） */
model ReportNameStandardLink {
  /** 报告名称 code */
  reportNameCode: string;
  /** 检测标准 code */
  inspectionStandardCode: string;
  /** 标准角色 */
  role: InspectionStandardRole;
  /** 备注 */
  remark?: string;
}

/** 报告名称↔参数关联行 */
model ReportNameParameterLink {
  /** 报告名称 code */
  reportNameCode: string;
  /** 检测参数 code */
  inspectionParameterCode: string;
  /** 备注 */
  remark?: string;
}

// 报告名称级样品扩展属性界面（2026-11-10 人裁）：config 形状与 ParamInterface
// 同款（{ title?, fields[], computed?, params? }），数据面落在 samples.ext。
/** 报告名称级样品扩展属性界面（schema 驱动动态表单，采集数据落 samples.ext） */
model ReportNameInterface {
  /** 界面 code（主键） */
  code: string;
  /** 界面名称 */
  name?: string;
  /** 描述 */
  description?: string;
  @doc("表单结构版本，结构迭代升级用，服务端管理，缺省 1。")
  version: int32;
  @doc("表单结构定义（Schema）：{ title?, fields[], computed?, params? }。")
  config?: Record<unknown>;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** 创建报告名称界面请求（字段语义同 ReportNameInterface 实体） */
model CreateReportNameInterfaceRequest {
  code: string;
  name?: string;
  description?: string;
  version?: int32;
  config?: Record<unknown>;
}

/** 更新报告名称界面请求（仅传字段更新；code 主键不可改） */
model UpdateReportNameInterfaceRequest {
  name?: string;
  description?: string;
  version?: int32;
  config?: Record<unknown>;
}

/** 报告名称↔界面关联行 */
model ReportNameInterfaceLink {
  /** 报告名称 code */
  reportNameCode: string;
  /** 报告名称界面 code */
  reportNameInterfaceCode: string;
}
