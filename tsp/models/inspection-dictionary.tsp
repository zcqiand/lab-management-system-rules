using TypeSpec.Http;

// M06 检测能力字典：专项 / 项目 / 参数 / 标准 + 4 junction。
namespace Lab.Management.Shared;

/** 检测标准状态 */
enum InspectionStandardStatus {
  /** 现行 */
  active,
  /** 已被替代 */
  superseded,
  /** 草稿 */
  draft,
}

/** 检测参数来源类型 */
enum InspectionParameterSourceType {
  /** 官方（来自标准原文） */
  official,
  /** 自建（实验室自增） */
  custom,
}

/** 资质能力等级（项目-参数关联上标注） */
enum QualificationLevel {
  /** 资质内 */
  QUALIFIED,
  /** 限制项 */
  RESTRICTED,
}

/** 检测标准角色（检测依据 / 判定依据） */
enum InspectionStandardRole {
  /** 检测依据（试验方法标准） */
  TESTING,
  /** 判定依据（限值/评定标准） */
  JUDGMENT,
}

// === M06.F01 检测专项 ===
/** 检测专项（能力字典顶层分类） */
model InspectionSpecialty {
  /** 专项 code（主键） */
  code: string;
  /** 官方编号（资质认定证书附表编号等） */
  officialNo: string;
  /** 专项名称 */
  name: string;
  /** 是否官方专项 */
  isOfficial: boolean;
  /** 是否启用 */
  enabled: boolean;
  /** 排序号 */
  sortOrder: int32;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** 创建检测专项请求（字段语义同 InspectionSpecialty 实体） */
model CreateInspectionSpecialtyRequest {
  code: string;
  officialNo: string;
  name: string;
  isOfficial?: boolean;
  enabled?: boolean;
  sortOrder?: int32;
}

/** 更新检测专项请求（仅传字段更新；code 主键不可改） */
model UpdateInspectionSpecialtyRequest {
  officialNo?: string;
  name?: string;
  isOfficial?: boolean;
  enabled?: boolean;
  sortOrder?: int32;
}

// === M06.F02 检测项目 ===
/** 检测项目（挂在专项下，来源标准原文的项目条目） */
model InspectionObject {
  /** 项目 code（主键） */
  code: string;
  /** 所属检测专项 code（逻辑 FK → inspection_specialties） */
  inspectionSpecialtyCode: string;
  /** 来源项目编号（标准原文条目号） */
  sourceProjectNo: string;
  /** 来源项目名称（标准原文条目名） */
  sourceProjectName: string;
  /** 项目名称 */
  name: string;
  /** 是否资质可选项目 */
  isOptionalForQualification: boolean;
  /** 是否官方项目 */
  isOfficial: boolean;
  /** 是否启用 */
  enabled: boolean;
  /** 排序号 */
  sortOrder: int32;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** 创建检测项目请求（字段语义同 InspectionObject 实体） */
model CreateInspectionObjectRequest {
  code: string;
  inspectionSpecialtyCode: string;
  sourceProjectNo: string;
  sourceProjectName: string;
  name: string;
  isOptionalForQualification?: boolean;
  isOfficial?: boolean;
  enabled?: boolean;
  sortOrder?: int32;
}

/** 更新检测项目请求（仅传字段更新；code 主键不可改） */
model UpdateInspectionObjectRequest {
  inspectionSpecialtyCode?: string;
  sourceProjectNo?: string;
  sourceProjectName?: string;
  name?: string;
  isOptionalForQualification?: boolean;
  isOfficial?: boolean;
  enabled?: boolean;
  sortOrder?: int32;
}

// === M06.F03 检测参数 ===
/** 检测参数（最小检测粒度，计算方法/技术要求/检测记录的挂靠点） */
model InspectionParameter {
  /** 参数 code（主键） */
  code: string;
  /** 参数名称 */
  name: string;
  /** 计量单位 */
  unit?: string;
  /** 来源类型（官方/自建） */
  sourceType: InspectionParameterSourceType;
  /** 排序号 */
  sortOrder: int32;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** 创建检测参数请求（字段语义同 InspectionParameter 实体） */
model CreateInspectionParameterRequest {
  code: string;
  name: string;
  unit?: string;
  sourceType?: InspectionParameterSourceType;
  sortOrder?: int32;
}

/** 更新检测参数请求（仅传字段更新；code 主键不可改） */
model UpdateInspectionParameterRequest {
  name?: string;
  unit?: string;
  sourceType?: InspectionParameterSourceType;
  sortOrder?: int32;
}

// === M06.F04 检测标准 ===
/** 检测标准（试验方法/判定依据的标准条目，语料导入与手工维护双入口） */
model InspectionStandard {
  /** 标准 code（主键） */
  code: string;
  /** 标准名称（含编号，如 GB/T 50081-2019） */
  name: string;
  /** 版本号 */
  version?: string;
  /** 标准状态 */
  status: InspectionStandardStatus;
  /** 来源语料文档 ID（语料导入溯源；手工建为空） */
  sourceDocumentId?: string;
  /** 来源语料哈希（导入版本比对） */
  sourceHash?: string;
  /** 排序号 */
  sortOrder: int32;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** 创建检测标准请求（字段语义同 InspectionStandard 实体） */
model CreateInspectionStandardRequest {
  code: string;
  name: string;
  version?: string;
  status?: InspectionStandardStatus;
  sourceDocumentId?: string;
  sourceHash?: string;
  sortOrder?: int32;
}

/** 更新检测标准请求（仅传字段更新；code 主键不可改） */
model UpdateInspectionStandardRequest {
  name?: string;
  version?: string;
  status?: InspectionStandardStatus;
  sourceDocumentId?: string;
  sourceHash?: string;
  sortOrder?: int32;
}

// === junction rows（专项-项目 / 项目-参数 / 项目-标准 / 标准-参数）===
/** 专项↔项目关联行 */
model SpecialtyObjectLink {
  /** 检测专项 code */
  inspectionSpecialtyCode: string;
  /** 检测项目 code */
  inspectionObjectCode: string;
  /** 备注 */
  remark?: string;
}

/** 项目↔参数关联行（携带资质等级与出处页码） */
model ObjectParameterLink {
  /** 检测项目 code */
  inspectionObjectCode: string;
  /** 检测参数 code */
  inspectionParameterCode: string;
  /** 资质能力等级 */
  qualificationLevel: QualificationLevel;
  /** 标准原文出处页码 */
  sourcePage?: int32;
  /** 备注 */
  remark?: string;
}

/** 项目↔标准关联行（role 区分检测/判定依据） */
model ObjectStandardLink {
  /** 检测项目 code */
  inspectionObjectCode: string;
  /** 检测标准 code */
  inspectionStandardCode: string;
  /** 标准角色 */
  role: InspectionStandardRole;
  /** 备注 */
  remark?: string;
}

/** 标准↔参数关联行（该标准下定义的参数） */
model StandardParameterLink {
  /** 检测标准 code */
  inspectionStandardCode: string;
  /** 检测参数 code */
  inspectionParameterCode: string;
}
