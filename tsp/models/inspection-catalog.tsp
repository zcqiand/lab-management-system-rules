using TypeSpec.Http;

// M04 基础数据四码表 — brand / model / spec / grade（结构完全一致）。
// code 主键；inspection_object_code 逻辑 FK 到 inspection_objects（M06，不强制）。
// tenantId 已摘（2026-12-13 人裁：四码表归平台级全局共享、DB 无 tenant_id 列，rules 响应剥键；
// 对照 2026-11-09 人裁 shared schema.ts 字典表全局共享无 tenant_id + 2026-11-18 人裁 账 49
// tech_req 同类全局参照数据摘键先例——契约面 stale 残留同步清）。
namespace Lab.Management.Shared;

/** 品牌码表（M04 四码表之一） */
model InspectionBrand {
  /** 品牌 code（主键） */
  code: string;
  /** 归属检测对象 code（逻辑 FK → inspection_objects，不强制） */
  inspectionObjectCode?: string;
  /** 品牌名称 */
  name: string;
  /** 备注 */
  remark?: string;
  /** 排序号 */
  sortOrder: int32;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** 型号码表（M04 四码表之一） */
model InspectionModel {
  /** 型号 code（主键） */
  code: string;
  /** 归属检测对象 code（逻辑 FK → inspection_objects，不强制） */
  inspectionObjectCode?: string;
  /** 型号名称 */
  name: string;
  /** 备注 */
  remark?: string;
  /** 排序号 */
  sortOrder: int32;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** 规格码表（M04 四码表之一） */
model InspectionSpec {
  /** 规格 code（主键） */
  code: string;
  /** 归属检测对象 code（逻辑 FK → inspection_objects，不强制） */
  inspectionObjectCode?: string;
  /** 规格名称 */
  name: string;
  /** 备注 */
  remark?: string;
  /** 排序号 */
  sortOrder: int32;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

/** 等级码表（M04 四码表之一） */
model InspectionGrade {
  /** 等级 code（主键） */
  code: string;
  /** 归属检测对象 code（逻辑 FK → inspection_objects，不强制） */
  inspectionObjectCode?: string;
  /** 等级名称 */
  name: string;
  /** 备注 */
  remark?: string;
  /** 排序号 */
  sortOrder: int32;
  /** 创建时间 */
  createdAt: string;
  /** 更新时间 */
  updatedAt: string;
}

// 四码表共用 CRUD request（字段同构，复用一份）
/** 四码表通用创建请求（brand/model/spec/grade 四表同构复用） */
model CreateCatalogEntryRequest {
  code: string;
  inspectionObjectCode?: string;
  name: string;
  remark?: string;
  sortOrder?: int32;
}

/** 四码表通用更新请求（仅传字段更新；code 主键不可改） */
model UpdateCatalogEntryRequest {
  inspectionObjectCode?: string;
  name?: string;
  remark?: string;
  sortOrder?: int32;
}
