// src/db/schema.ts — lab-management-system DB SSOT（ADR-0025 schema-first / ADR-0033 阶段一）
//
// 手写 Drizzle schema 是 DB 持久层唯一真相源；`npm run db:generate` 物化成
// drizzle/0000_*.sql baseline 入 git；消费仓（springboot/aspnetcore/nextjs/msw）
// 从真库反向工程，本文件不再直接给任何仓拷贝。
//
// =====================================================================
// TS model ↔ DB table mapping（自 sql/migrations V001-V017 终态收敛，
// 2026-09-13 introspect lab_dev @ 100.79.128.25。旧手写 SQL 目录 sql/ 已删除，
// DDL 历史看 git log -- sql/）
// =====================================================================
//
//  pgTable export                    DB table
//  ─────────────────────────────────────────────────────────────────
//  contracts                         public.contracts            (M02)
//  sampleReceipts                    public.sample_receipts      (M03)
//  samples                           public.samples              (M03)
//  testRecords                       public.test_records         (M03)
//  inspectionSpecialties             public.inspection_specialties         (M04)
//  inspectionObjects                 public.inspection_objects             (M04)
//  inspectionSpecialtyObjects        public.inspection_specialty_objects   (M04)
//  inspectionParameters              public.inspection_parameters          (M04)
//  inspectionStandards               public.inspection_standards           (M04)
//  inspectionStandardParameters      public.inspection_standard_parameters (M04)
//  inspectionObjectParameters        public.inspection_object_parameters   (M04)
//  inspectionObjectStandards         public.inspection_object_standards    (M04)
//  inspectionReportNames             public.inspection_report_names        (M05)
//  inspectionObjectReportNames       public.inspection_object_report_names (M05)
//  inspectionReportNameStandards     public.inspection_report_name_standards (M05)
//  inspectionReportNameParameters    public.inspection_report_name_parameters (M05)
//  inspectionBrands                  public.inspection_brands     (M04 字典)
//  inspectionModels                  public.inspection_models     (M04 字典)
//  inspectionSpecs                   public.inspection_specs      (M04 字典)
//  inspectionGrades                  public.inspection_grades     (M04 字典)
//  inspectionCalculationMethods      public.inspection_calculation_methods (M06, V017 由 rules 重命名)
//  inspectionParamInterfaces         public.inspection_param_interfaces     (M10)
//  inspectionParamInterfaceLinks     public.inspection_param_interface_links (M10)
//
// 约定（2026-11-09 六裁定修订，2026-11-09 人批）：
// - 时间列 created_at/updated_at 全库 timestamptz notNull default now()
//   （原 TEXT default '' 历史设计退役；应用层维护 updated_at 语义保留，DB 兜底 now()；
//    消费端 ISO UTC 字符串写入经 mode:"string" 直通）。业务时间字段
//   （commission_date 等）仍 TEXT（表单数据，非元数据）。
// - 租户语义：业务表（contracts/sample_receipts/samples/test_records）tenant_id
//   隔离；目录/字典类（inspection_* 全部 catalog 表含四小字典与技术要求）全局
//   共享、无 tenant_id（2026-11-09 人裁：原 brands/models/specs/grades 的
//   tenant 唯一索引自相矛盾、tech_req PK 缺 tenant 跨租户必撞，一并归全局）。
// - enum 值域：业务 enum 列全部 TEXT + DB CHECK 约束兜底（ck_* 命名，值域与
//   TypeSpec enum 一字不差，含 RequirementComparison 的 ≥/≤/= 符号；值域变更
//   = shared 改 tsp enum + schema check 同 commit）；audit_action PG enum 已随
//   audit_events 表清理删除（2026-09-20，5.65）。
// - 索引 / FK / 约束名与 2026-09-13 lab_dev 实测一致（含历史遗留
//   inspection_calculation_rules_pkey），rebaseline 后保持不变；
//   2026-11-09 六裁定批 drizzle/ 全量重新 baseline（老 ALTER 对 TEXT 时间列
//   无法 USING 迁移，走 drop+重灌种子，先例 backups/lab_dev-backup-20260913.json）。
// - updated_at 由各消费后端应用层维护（saas ADR-0025 D5/D6 同款，lab 无触发器）。
// - inspection_objects 与专项关系以 junction 表 inspection_specialty_objects
//   为唯一真源（M:N）；objects 直挂列已删（2026-11-09 人裁 #5，删前实测
//   111 对直挂与 junction 完全一致，零数据丢失）。

import {
  pgTable,
  text,
  integer,
  numeric,
  boolean,
  jsonb,
  timestamp,
  index,
  uniqueIndex,
  unique,
  primaryKey,
  foreignKey,
  check,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

// ── M02 合同 ────────────────────────────────────────────────────────────────

export const contracts = pgTable(
  "contracts",
  {
    id: text("id").primaryKey(),
    contractCode: text("contract_code").notNull(),
    clientUnit: text("client_unit").notNull(),
    // refdata-i18n ①数据孪生（五语 {en,zh-TW,ja,de,es}，nullable=未灌回落基列）；
    // 本文件各 *_i18n jsonb 列同此注（2026-12-29 Task 6，③类列禁孪生由
    // _work/i18n-refdata/check-no-engine-twins.mjs 钉）。
    clientUnitI18n: jsonb("client_unit_i18n"),
    projectName: text("project_name").notNull(),
    projectNameI18n: jsonb("project_name_i18n"),
    projectLocation: text("project_location"),
    projectLocationI18n: jsonb("project_location_i18n"),
    constructionUnit: text("construction_unit").notNull(),
    constructionUnitI18n: jsonb("construction_unit_i18n"),
    inspectionSpecialtyCode: text("inspection_specialty_code"),
    buildingUnit: text("building_unit"),
    buildingUnitI18n: jsonb("building_unit_i18n"),
    supervisorUnit: text("supervisor_unit"),
    supervisorUnitI18n: jsonb("supervisor_unit_i18n"),
    inspectionPerson: text("inspection_person"),
    inspectionPersonI18n: jsonb("inspection_person_i18n"),
    inspectionPhone: text("inspection_phone"),
    witnessUnit: text("witness_unit").notNull(),
    witnessUnitI18n: jsonb("witness_unit_i18n"),
    witness: text("witness").notNull(),
    witnessI18n: jsonb("witness_i18n"),
    witnessPhone: text("witness_phone"),
    contactPerson: text("contact_person"),
    contactPersonI18n: jsonb("contact_person_i18n"),
    contactPhone: text("contact_phone"),
    entrustedDate: text("entrusted_date"),
    status: text("status").default("active").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    tenantId: text("tenant_id").notNull(),
  },
  (t) => [
    index("idx_contracts_tenant").on(t.tenantId),
    uniqueIndex("idx_contracts_tenant_code").on(t.tenantId, t.contractCode),
    foreignKey({
      columns: [t.inspectionSpecialtyCode],
      foreignColumns: [inspectionSpecialties.code],
      name: "contracts_specialty_fk",
    }).onDelete("set null"),
    check("ck_contracts_status", sql`${t.status} in ('active', 'archived')`),
  ],
);

// ── M03 样品受理 / 样品 / 检测记录 ─────────────────────────────────────────

export const sampleReceipts = pgTable(
  "sample_receipts",
  {
    id: text("id").primaryKey(),
    contractId: text("contract_id").notNull(),
    commissionCode: text("commission_code").notNull(),
    commissionDate: text("commission_date").notNull(),
    commissionRegisterCode: text("commission_register_code"),
    commissionRegisterDate: text("commission_register_date"),
    categoryCode: text("category_code").notNull(),
    // 快照语义（2026-11-09 中危 #10）：projectName 至 witnessPhone 为接样时刻自
    // 合同/委托单冻结的副本，不随合同后续变更联动；取值链 = 合同带出 → 接样单可覆盖。
    projectName: text("project_name"),
    projectNameI18n: jsonb("project_name_i18n"),
    clientUnit: text("client_unit"),
    clientUnitI18n: jsonb("client_unit_i18n"),
    buildingUnit: text("building_unit"),
    buildingUnitI18n: jsonb("building_unit_i18n"),
    supervisorUnit: text("supervisor_unit"),
    supervisorUnitI18n: jsonb("supervisor_unit_i18n"),
    constructionUnit: text("construction_unit"),
    constructionUnitI18n: jsonb("construction_unit_i18n"),
    witnessUnit: text("witness_unit"),
    witnessUnitI18n: jsonb("witness_unit_i18n"),
    samplingLocation: text("sampling_location"),
    samplingLocationI18n: jsonb("sampling_location_i18n"),
    witness: text("witness"),
    witnessI18n: jsonb("witness_i18n"),
    witnessPhone: text("witness_phone"),
    inspector: text("inspector"),
    inspectorI18n: jsonb("inspector_i18n"),
    inspectorPhone: text("inspector_phone"),
    receivedBy: text("received_by").notNull(),
    receivedByI18n: jsonb("received_by_i18n"),
    sampleSource: text("sample_source").notNull(),
    sampleSourceI18n: jsonb("sample_source_i18n"),
    testCategory: text("test_category").notNull(),
    testCategoryI18n: jsonb("test_category_i18n"),
    testEnvironment: text("test_environment"),
    testEnvironmentI18n: jsonb("test_environment_i18n"),
    mainEquipment: text("main_equipment"),
    mainEquipmentI18n: jsonb("main_equipment_i18n"),
    testOperator: text("test_operator"),
    testOperatorI18n: jsonb("test_operator_i18n"),
    testStartDate: text("test_start_date"),
    testEndDate: text("test_end_date"),
    originalRecordNo: text("original_record_no"),
    // 复验方式（2026-11-10 人裁，不用布尔）：double = 双倍取样复验（数据录入侧
    // 界面 config 翻倍 rows/count ×2，2026-11-20 收敛批）；original = 原样数量复验
    // （常规行数，仅标记供报告特殊处理）；none = 非复验。
    retestMode: text("retest_mode").default("none").notNull(),
    remark: text("remark"),
    remarkI18n: jsonb("remark_i18n"),
    judgmentBasis: jsonb("judgment_basis"),
    testingBasis: jsonb("testing_basis"),
    testParameters: jsonb("test_parameters"),
    ext: jsonb("ext").default({}).notNull(),
    flowStatus: text("flow_status").default("receiving").notNull(),
    flowHistory: jsonb("flow_history").default([]).notNull(),
    lastSubmittedBy: text("last_submitted_by"),
    lastSubmittedByI18n: jsonb("last_submitted_by_i18n"),
    assigneeId: text("assignee_id"),
    assigneeName: text("assignee_name"),
    assigneeNameI18n: jsonb("assignee_name_i18n"),
    plannedTestDate: text("planned_test_date"),
    reportCode: text("report_code"),
    reportDate: text("report_date"),
    conclusion: text("conclusion"),
    conclusionI18n: jsonb("conclusion_i18n"),
    result: text("result"),
    issuedAt: timestamp("issued_at", { withTimezone: true, mode: "string" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    tenantId: text("tenant_id").notNull(),
  },
  (t) => [
    index("idx_receipts_tenant").on(t.tenantId),
    uniqueIndex("idx_receipts_tenant_commission").on(t.tenantId, t.commissionCode),
    index("idx_sample_receipts_category").on(t.categoryCode),
    index("idx_sample_receipts_contract").on(t.contractId),
    index("idx_sample_receipts_flow_status").on(t.flowStatus),
    foreignKey({
      columns: [t.contractId],
      foreignColumns: [contracts.id],
      name: "sample_receipts_contract_fk",
    }).onDelete("restrict"),
    foreignKey({
      columns: [t.categoryCode],
      foreignColumns: [inspectionReportNames.code],
      name: "receipts_category_fk",
    }).onDelete("restrict"),
    check(
      "ck_receipts_flow_status",
      sql`${t.flowStatus} in ('receiving', 'task_assignment', 'data_entry', 'review', 'approval', 'issuance', 'archived', 'completed')`,
    ),
    check(
      "ck_receipts_retest_mode",
      sql`${t.retestMode} in ('none', 'double', 'original')`,
    ),
  ],
);

export const samples = pgTable(
  "samples",
  {
    id: text("id").primaryKey(),
    receiptId: text("receipt_id").notNull(),
    sampleCode: text("sample_code").notNull(),
    sampleName: text("sample_name"),
    sampleNameI18n: jsonb("sample_name_i18n"),
    // model/grade 值域列不建孪生（③同理：值域翻译=判读风险；CJK 来自 B 案语言副本行基列）
    model: text("model"),
    specification: text("specification"),
    specificationI18n: jsonb("specification_i18n"),
    grade: text("grade"),
    brand: text("brand"),
    manufacturer: text("manufacturer"),
    manufacturerI18n: jsonb("manufacturer_i18n"),
    structuralPart: text("structural_part"),
    structuralPartI18n: jsonb("structural_part_i18n"),
    representQuantity: text("represent_quantity"),
    representQuantityI18n: jsonb("represent_quantity_i18n"),
    sampleQuantity: text("sample_quantity"),
    sampleQuantityI18n: jsonb("sample_quantity_i18n"),
    batchNumber: text("batch_number"),
    supplyUnit: text("supply_unit"),
    supplyUnitI18n: jsonb("supply_unit_i18n"),
    arrivalDate: text("arrival_date"),
    samplingDate: text("sampling_date"),
    // curing_condition / age 已删（2026-11-10 人裁）：按报告名称归属各异的样品
    // 扩展属性统一进 ext（key 由 inspection_report_name_interfaces schema 承载）。
    ext: jsonb("ext").default({}).notNull(),
    remark: text("remark"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    tenantId: text("tenant_id").notNull(),
  },
  (t) => [
    index("idx_samples_receipt").on(t.receiptId),
    uniqueIndex("idx_samples_tenant_code").on(t.tenantId, t.sampleCode),
    foreignKey({
      columns: [t.receiptId],
      foreignColumns: [sampleReceipts.id],
      name: "samples_receipt_fk",
    }).onDelete("cascade"),
    // model/specification/grade/brand 保持裸 TEXT（2026-11-09 人裁翻案：不做字典 FK）。
    // 字典表（brands/models/specs/grades）的职责 = 值域校验 + UI 选项来源——引用字段的
    // 值「不是自由输入而是从字典选择」，应用层负责校验；DB 层保留自由 TEXT，
    // 历史数据（如 specification='标准试样' 等字典外值）不受 FK 阻塞。
  ],
);

export const testRecords = pgTable(
  "test_records",
  {
    id: text("id").primaryKey(),
    sampleId: text("sample_id").notNull(),
    parameterCode: text("parameter_code").notNull(),
    standardCode: text("standard_code"),
    /**
     * 动态表单数据（Ext）——按所属参数界面 config.schema 采集的 key-value
     * 原值 + 计算产物快照（ADR-0056 Schema/Data 解耦；2026-11-10 人裁列名
     * data→ext，与 sample_receipts.ext 命名对齐）。requirement/result/
     * verdict 保留为汇总快照列（报告/列表直读，不必解 JSON）。
     */
    ext: jsonb("ext").default({}).notNull(),
    requirement: text("requirement").notNull(),
    requirementI18n: jsonb("requirement_i18n"),
    // result/verdict ②类（闭集枚举，前端 i18n 字典映射，不建孪生）
    result: text("result").notNull(),
    verdict: text("verdict"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    tenantId: text("tenant_id").notNull(),
  },
  (t) => [
    index("idx_test_records_sample").on(t.sampleId),
    index("idx_test_records_tenant").on(t.tenantId),
    foreignKey({
      columns: [t.sampleId],
      foreignColumns: [samples.id],
      name: "test_records_sample_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.parameterCode],
      foreignColumns: [inspectionParameters.code],
      name: "testrec_param_fk",
    }).onDelete("restrict"),
    foreignKey({
      columns: [t.standardCode],
      foreignColumns: [inspectionStandards.code],
      name: "testrec_standard_fk",
    }).onDelete("set null"),
  ],
);

// ── M04 检测目录：专业 / 检测对象 ───────────────────────────────────────────

export const inspectionSpecialties = pgTable("inspection_specialties", {
  code: text("code").primaryKey(),
  officialNo: text("official_no").notNull(),
  name: text("name").notNull(),
  // 参考数据五语孪生列（2026-12-29 refdata-i18n 5lang，spec ①数据孪生类）：
  // { en, zh-TW, ja, de, es }；nullable=种子未补键的行照常出库（契约层 pick-i18n
  // 回落基列 name）。
  nameI18n: jsonb("name_i18n"),
  isOfficial: boolean("is_official").default(true).notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

export const inspectionObjects = pgTable("inspection_objects", {
  code: text("code").primaryKey(),
  sourceProjectNo: text("source_project_no").notNull(),
  sourceProjectName: text("source_project_name").notNull(),
  sourceProjectNameI18n: jsonb("source_project_name_i18n"),
  name: text("name").notNull(),
  nameI18n: jsonb("name_i18n"),
  isOptionalForQualification: boolean("is_optional_for_qualification")
    .default(false)
    .notNull(),
  isOfficial: boolean("is_official").default(true).notNull(),
  enabled: boolean("enabled").default(true).notNull(),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

export const inspectionSpecialtyObjects = pgTable(
  "inspection_specialty_objects",
  {
    inspectionSpecialtyCode: text("inspection_specialty_code").notNull(),
    inspectionObjectCode: text("inspection_object_code").notNull(),
    remark: text("remark"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.inspectionSpecialtyCode, t.inspectionObjectCode],
      name: "inspection_specialty_objects_pkey",
    }),
    foreignKey({
      columns: [t.inspectionSpecialtyCode],
      foreignColumns: [inspectionSpecialties.code],
      name: "specialty_objects_specialty_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.inspectionObjectCode],
      foreignColumns: [inspectionObjects.code],
      name: "specialty_objects_object_fk",
    }).onDelete("cascade"),
  ],
);

// ── M04 检测对象 × 字典（品牌 / 型号 / 规格 / 等级，全局共享）───────────────
// 四张字典表结构相同，索引/FK 名各自独立（与 lab_dev 实测一致），显式逐张声明。
// 2026-11-09 人裁：字典表全局共享、无 tenant_id（PK=code 唯一真源）。

export const inspectionBrands = pgTable(
  "inspection_brands",
  {
    code: text("code").primaryKey(),
    inspectionObjectCode: text("inspection_object_code"),
    name: text("name").notNull(),
    nameI18n: jsonb("name_i18n"),
    remark: text("remark"),
    remarkI18n: jsonb("remark_i18n"),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("idx_inspection_brands_object").on(t.inspectionObjectCode),
    foreignKey({
      columns: [t.inspectionObjectCode],
      foreignColumns: [inspectionObjects.code],
      name: "brands_object_fk",
    }).onDelete("set null"),
  ],
);

export const inspectionModels = pgTable(
  "inspection_models",
  {
    code: text("code").primaryKey(),
    inspectionObjectCode: text("inspection_object_code"),
    name: text("name").notNull(),
    nameI18n: jsonb("name_i18n"),
    remark: text("remark"),
    remarkI18n: jsonb("remark_i18n"),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("idx_inspection_models_object").on(t.inspectionObjectCode),
    foreignKey({
      columns: [t.inspectionObjectCode],
      foreignColumns: [inspectionObjects.code],
      name: "models_object_fk",
    }).onDelete("set null"),
  ],
);

export const inspectionSpecs = pgTable(
  "inspection_specs",
  {
    code: text("code").primaryKey(),
    inspectionObjectCode: text("inspection_object_code"),
    name: text("name").notNull(),
    nameI18n: jsonb("name_i18n"),
    remark: text("remark"),
    remarkI18n: jsonb("remark_i18n"),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("idx_inspection_specs_object").on(t.inspectionObjectCode),
    foreignKey({
      columns: [t.inspectionObjectCode],
      foreignColumns: [inspectionObjects.code],
      name: "specs_object_fk",
    }).onDelete("set null"),
  ],
);

export const inspectionGrades = pgTable(
  "inspection_grades",
  {
    code: text("code").primaryKey(),
    inspectionObjectCode: text("inspection_object_code"),
    name: text("name").notNull(),
    nameI18n: jsonb("name_i18n"),
    remark: text("remark"),
    remarkI18n: jsonb("remark_i18n"),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    index("idx_inspection_grades_object").on(t.inspectionObjectCode),
    foreignKey({
      columns: [t.inspectionObjectCode],
      foreignColumns: [inspectionObjects.code],
      name: "grades_object_fk",
    }).onDelete("set null"),
  ],
);

// ── M04 参数 / 标准 ─────────────────────────────────────────────────────────

export const inspectionParameters = pgTable(
  "inspection_parameters",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    nameI18n: jsonb("name_i18n"),
    unit: text("unit"),
    unitI18n: jsonb("unit_i18n"),
    sourceType: text("source_type").default("official").notNull(),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [check("ck_params_source_type", sql`${t.sourceType} in ('official', 'custom')`)],
);

export const inspectionStandards = pgTable(
  "inspection_standards",
  {
    code: text("code").primaryKey(),
    name: text("name").notNull(),
    nameI18n: jsonb("name_i18n"),
    version: text("version"),
    status: text("status").default("active").notNull(),
    sourceDocumentId: text("source_document_id"),
    sourceHash: text("source_hash"),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    check("ck_standards_status", sql`${t.status} in ('active', 'superseded', 'draft')`),
  ],
);

export const inspectionStandardParameters = pgTable(
  "inspection_standard_parameters",
  {
    inspectionStandardCode: text("inspection_standard_code").notNull(),
    inspectionParameterCode: text("inspection_parameter_code").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.inspectionStandardCode, t.inspectionParameterCode],
      name: "inspection_standard_parameters_pkey",
    }),
    index("idx_std_param_standard").on(t.inspectionStandardCode),
    foreignKey({
      columns: [t.inspectionStandardCode],
      foreignColumns: [inspectionStandards.code],
      name: "std_param_standard_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.inspectionParameterCode],
      foreignColumns: [inspectionParameters.code],
      name: "std_param_parameter_fk",
    }).onDelete("cascade"),
  ],
);

// ── M05 报告名 ──────────────────────────────────────────────────────────────

export const inspectionReportNames = pgTable("inspection_report_names", {
  code: text("code").primaryKey(),
  name: text("name").notNull(),
  nameI18n: jsonb("name_i18n"),
  fullName: text("full_name"),
  fullNameI18n: jsonb("full_name_i18n"),
  templatePath: text("template_path"),
  summaryName: text("summary_name"),
  summaryNameI18n: jsonb("summary_name_i18n"),
  // ext_fields 已删（2026-11-10 人裁）：样品信息扩展属性的采集结构移交
  // inspection_report_name_interfaces（schema 驱动，参考 param_interfaces）。
  description: text("description"),
  descriptionI18n: jsonb("description_i18n"),
  sortOrder: integer("sort_order").default(0).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
    .defaultNow()
    .notNull(),
});

export const inspectionObjectReportNames = pgTable(
  "inspection_object_report_names",
  {
    inspectionObjectCode: text("inspection_object_code").notNull(),
    reportNameCode: text("report_name_code").notNull(),
    remark: text("remark"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.inspectionObjectCode, t.reportNameCode],
      name: "inspection_object_report_names_pkey",
    }),
    index("idx_obj_rn_object").on(t.inspectionObjectCode),
    foreignKey({
      columns: [t.inspectionObjectCode],
      foreignColumns: [inspectionObjects.code],
      name: "obj_rn_object_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.reportNameCode],
      foreignColumns: [inspectionReportNames.code],
      name: "obj_rn_report_fk",
    }).onDelete("cascade"),
  ],
);

export const inspectionReportNameStandards = pgTable(
  "inspection_report_name_standards",
  {
    reportNameCode: text("report_name_code").notNull(),
    inspectionStandardCode: text("inspection_standard_code").notNull(),
    role: text("role").notNull(),
    remark: text("remark"),
    remarkI18n: jsonb("remark_i18n"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.reportNameCode, t.inspectionStandardCode, t.role],
      name: "inspection_report_name_standards_pkey",
    }),
    index("idx_rn_std_report").on(t.reportNameCode),
    check("ck_rn_std_role", sql`${t.role} in ('TESTING', 'JUDGMENT')`),
    foreignKey({
      columns: [t.reportNameCode],
      foreignColumns: [inspectionReportNames.code],
      name: "rn_std_report_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.inspectionStandardCode],
      foreignColumns: [inspectionStandards.code],
      name: "rn_std_standard_fk",
    }).onDelete("cascade"),
  ],
);

export const inspectionReportNameParameters = pgTable(
  "inspection_report_name_parameters",
  {
    reportNameCode: text("report_name_code").notNull(),
    inspectionParameterCode: text("inspection_parameter_code").notNull(),
    remark: text("remark"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.reportNameCode, t.inspectionParameterCode],
      name: "inspection_report_name_parameters_pkey",
    }),
    index("idx_rn_param_report").on(t.reportNameCode),
    foreignKey({
      columns: [t.reportNameCode],
      foreignColumns: [inspectionReportNames.code],
      name: "rn_param_report_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.inspectionParameterCode],
      foreignColumns: [inspectionParameters.code],
      name: "rn_param_parameter_fk",
    }).onDelete("cascade"),
  ],
);

// ── M04.F05 技术要求 ────────────────────────────────────────────────────────

export const inspectionTechnicalRequirements = pgTable(
  "inspection_technical_requirements",
  {
    inspectionObjectCode: text("inspection_object_code").notNull(),
    inspectionParameterCode: text("inspection_parameter_code").notNull(),
    judgmentStandardCode: text("judgment_standard_code").notNull(),
    // 2026-12-02 规格轴批：conditions 进 PK（'' 哨兵=无条件，同 V020 变体列形状）——
    // IP-0428 定尺/倍尺、IP-0154 高应力/大变形条件行自 spec 轴迁入后，同 8 键
    // 下按 conditions 分行（spec 轴回归纯公称直径语义），9 键防互吞。
    conditions: text("conditions").default("").notNull(),
    valueType: text("value_type").default("numeric").notNull(),
    // 批R45 扩宽 numeric(12,4)→(24,12)：GB 50208-2011 表A.4.3 渗透系数 5e-11~1e-12 m/s
    // 量级 4 位小数存不下（灌库归零 → verdict ≤0 全判不合格），migration 0015
    minValue: numeric("min_value", { precision: 24, scale: 12 }),
    maxValue: numeric("max_value", { precision: 24, scale: 12 }),
    targetValue: text("target_value"),
    expression: text("expression"),
    unit: text("unit"),
    unitI18n: jsonb("unit_i18n"),
    comparison: text("comparison").notNull(),
    judgmentMode: text("judgment_mode").default("manual").notNull(),
    verificationStatus: text("verification_status").default("draft").notNull(),
    clause: text("clause"),
    clauseI18n: jsonb("clause_i18n"),
    sourcePage: integer("source_page"),
    sourceHash: text("source_hash"),
    // V020（2026-11-15 方案 A 人批）：变体列进 PK——同 3 键下不同 brand/model/
    // spec/grade/sieve 变体行（seed 125 行 vs 旧 PK 只活 41 行）不再互吞。
    // '' 哨兵=不限维度；字典 FK 撤除（'' 过不了 FK，set null 会破 NOT NULL PK）。
    brand: text("brand").default("").notNull(),
    model: text("model").default("").notNull(),
    grade: text("grade").default("").notNull(),
    spec: text("spec").default("").notNull(),
    sieve: text("sieve").default("").notNull(),
    remark: text("remark"),
    remarkI18n: jsonb("remark_i18n"),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({
      columns: [
        t.inspectionObjectCode,
        t.inspectionParameterCode,
        t.judgmentStandardCode,
        t.conditions,
        t.brand,
        t.model,
        t.spec,
        t.grade,
        t.sieve,
      ],
      name: "inspection_technical_requirements_pkey",
    }),
    index("idx_tech_req_object").on(t.inspectionObjectCode),
    index("idx_tech_req_parameter").on(t.inspectionParameterCode),
    check(
      "ck_tech_req_value_type",
      sql`${t.valueType} in ('numeric', 'string', 'range', 'formula', 'manual')`,
    ),
    check(
      "ck_tech_req_comparison",
      sql`${t.comparison} in ('≥', '≤', '=', 'range', 'eq')`,
    ),
    check("ck_tech_req_judgment_mode", sql`${t.judgmentMode} in ('automatic', 'manual')`),
    check(
      "ck_tech_req_verification_status",
      sql`${t.verificationStatus} in ('draft', 'reviewed', 'verified', 'rejected')`,
    ),
    foreignKey({
      columns: [t.inspectionObjectCode],
      foreignColumns: [inspectionObjects.code],
      name: "tech_req_object_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.inspectionParameterCode],
      foreignColumns: [inspectionParameters.code],
      name: "tech_req_parameter_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.judgmentStandardCode],
      foreignColumns: [inspectionStandards.code],
      name: "tech_req_judgment_standard_fk",
    }).onDelete("restrict"),
    // V020 撤 brand/model/grade/spec 四字典 FK（'' 哨兵过不了 FK；set null 破 PK）
  ],
);

// ── M06 计算方法（V017 由 inspection_calculation_rules 重命名）──────────────

export const inspectionCalculationMethods = pgTable(
  "inspection_calculation_methods",
  {
    inspectionObjectCode: text("inspection_object_code").notNull(),
    inspectionParameterCode: text("inspection_parameter_code").notNull(),
    // V018（2026-11-14 批H）：PK 补 standard 维度——同参跨标准行（IP-0003|17671
    // 被 GB 175 行吞实锤）不再互吞。NOT NULL 由 PK 成员身份要求。
    testingStandardCode: text("testing_standard_code").notNull(),
    // V019（2026-11-24 evaluate 查找式批，spec 裁定 5）：report_name_code 列退役
    // ——死机制（84 行仅 2 行纯归属注记、零行为消费方），drizzle 0012 drop。
    algorithmType: text("algorithm_type").default("manual").notNull(),
    formula: text("formula"),
    conditions: text("conditions"),
    roundingRule: text("rounding_rule"),
    roundingRuleI18n: jsonb("rounding_rule_i18n"),
    remark: text("remark"),
    remarkI18n: jsonb("remark_i18n"),
    sortOrder: integer("sort_order").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.inspectionObjectCode, t.inspectionParameterCode, t.testingStandardCode],
      // 历史遗留名（V017 重命名表时未同步改约束名），与 lab_dev 实测一致
      name: "inspection_calculation_rules_pkey",
    }),
    index("idx_calc_method_object").on(t.inspectionObjectCode),
    check(
      "ck_calc_algorithm_type",
      sql`${t.algorithmType} in ('simple_avg', 'compressive_strength', 'flexural_strength', 'steel_tensile', 'formula', 'manual', 'auto_calc_ratio')`,
    ),
    foreignKey({
      columns: [t.inspectionObjectCode],
      foreignColumns: [inspectionObjects.code],
      name: "calc_rule_object_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.inspectionParameterCode],
      foreignColumns: [inspectionParameters.code],
      name: "calc_rule_parameter_fk",
    }).onDelete("cascade"),
    // 批H：NOT NULL PK 成员不可 set null——删除被引用标准码从「静默置空」变
    // 「报错阻断」（行为变更，CHANGELOG 记录）
    foreignKey({
      columns: [t.testingStandardCode],
      foreignColumns: [inspectionStandards.code],
      name: "calc_rule_standard_fk",
    }),
  ],
);

// ── M10 参数接口 ────────────────────────────────────────────────────────────

export const inspectionParamInterfaces = pgTable(
  "inspection_param_interfaces",
  {
    code: text("code").notNull(),
    name: text("name"),
    nameI18n: jsonb("name_i18n"),
    description: text("description"),
    descriptionI18n: jsonb("description_i18n"),
    /** 结构版本（表单结构迭代升级用；渲染器按 schema 演进向前兼容）。 */
    version: integer("version").default(1).notNull(),
    /**
     * 表单结构定义（Schema）——JSON 动态表单的渲染真源（ADR-0056）。
     * 形状：{ title?, fields: FieldSpec[], computed?: ComputedSpec[], params? }
     * fields=采集面（input/textarea/number/select/number_series/table，
     * 含 label/required/rules/options/defaultValue）；computed=计算面，
     * 引用算法域（inspection_calculation_methods.algorithm_type 同域）；
     * params=算法域入参（area/span 等常数，随表单走）。
     * 数据面在 test_records.data（key-value 采集原值），两相解耦。
     */
    config: jsonb("config"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    // 主键约束名保留 V013 改表名前的遗留名 param_interfaces_pkey（lab_dev 实测）
    primaryKey({ columns: [t.code], name: "param_interfaces_pkey" }),
  ],
);

export const inspectionObjectParameters = pgTable(
  "inspection_object_parameters",
  {
    inspectionObjectCode: text("inspection_object_code").notNull(),
    inspectionParameterCode: text("inspection_parameter_code").notNull(),
    qualificationLevel: text("qualification_level").default("QUALIFIED").notNull(),
    sourcePage: integer("source_page"),
    remark: text("remark"),
    remarkI18n: jsonb("remark_i18n"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.inspectionObjectCode, t.inspectionParameterCode],
      name: "inspection_object_parameters_pkey",
    }),
    index("idx_obj_params_object").on(t.inspectionObjectCode),
    index("idx_obj_params_param").on(t.inspectionParameterCode),
    check(
      "ck_obj_params_qual_level",
      sql`${t.qualificationLevel} in ('QUALIFIED', 'RESTRICTED')`,
    ),
    foreignKey({
      columns: [t.inspectionObjectCode],
      foreignColumns: [inspectionObjects.code],
      name: "obj_params_object_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.inspectionParameterCode],
      foreignColumns: [inspectionParameters.code],
      name: "obj_params_parameter_fk",
    }).onDelete("cascade"),
  ],
);

export const inspectionObjectStandards = pgTable(
  "inspection_object_standards",
  {
    inspectionObjectCode: text("inspection_object_code").notNull(),
    inspectionStandardCode: text("inspection_standard_code").notNull(),
    role: text("role").notNull(),
    remark: text("remark"),
    remarkI18n: jsonb("remark_i18n"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.inspectionObjectCode, t.inspectionStandardCode, t.role],
      name: "inspection_object_standards_pkey",
    }),
    index("idx_obj_std_object").on(t.inspectionObjectCode),
    check("ck_obj_std_role", sql`${t.role} in ('TESTING', 'JUDGMENT')`),
    foreignKey({
      columns: [t.inspectionObjectCode],
      foreignColumns: [inspectionObjects.code],
      name: "obj_std_object_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.inspectionStandardCode],
      foreignColumns: [inspectionStandards.code],
      name: "obj_std_standard_fk",
    }).onDelete("cascade"),
  ],
);

export const inspectionParamInterfaceLinks = pgTable(
  "inspection_param_interface_links",
  {
    inspectionParameterCode: text("inspection_parameter_code").notNull(),
    paramInterfaceCode: text("param_interface_code").notNull(),
    reportNameCode: text("report_name_code"),
    /** 绑定检测依据（可空=不限依据）；与 report_name_code 同款作用域语义（ADR-0056）。 */
    inspectionStandardCode: text("inspection_standard_code"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    // 2026-11-30 人批（RN-103/107 缺专属卡修复批）：原双列 PK (参数,卡) 塌缩——
    // 同参数同卡无法绑第二份报告（RN-103-3 七卡镜像塌缩 / RN-109-3 换绑环刀卡
    // 均为此病）。改四列作用域唯一（参数,卡,报告,标准）NULLS NOT DISTINCT——
    // 全局行（报告/标准皆 NULL）仍互相唯一，报告作用域行可按报告各挂一行。
    unique("pil_scope_unique")
      .on(
        t.inspectionParameterCode,
        t.paramInterfaceCode,
        t.reportNameCode,
        t.inspectionStandardCode,
      )
      .nullsNotDistinct(),
    index("idx_pil_param").on(t.inspectionParameterCode),
    foreignKey({
      columns: [t.inspectionParameterCode],
      foreignColumns: [inspectionParameters.code],
      name: "pil_param_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.paramInterfaceCode],
      foreignColumns: [inspectionParamInterfaces.code],
      name: "pil_interface_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.reportNameCode],
      foreignColumns: [inspectionReportNames.code],
      name: "pil_report_fk",
    }).onDelete("set null"),
    foreignKey({
      columns: [t.inspectionStandardCode],
      foreignColumns: [inspectionStandards.code],
      name: "pil_standard_fk",
    }).onDelete("set null"),
  ],
);

// 报告名称级样品扩展属性界面（2026-11-10 人裁，参考 inspection_param_interfaces 同构）：
// 取代 inspection_report_names.ext_fields（已删）——样品信息扩展属性的采集结构
// 从静态字段清单升级为 schema 驱动表单（config 形状与 param_interfaces 同款）。
export const inspectionReportNameInterfaces = pgTable(
  "inspection_report_name_interfaces",
  {
    code: text("code").notNull(),
    name: text("name"),
    nameI18n: jsonb("name_i18n"),
    description: text("description"),
    descriptionI18n: jsonb("description_i18n"),
    /** 结构版本（表单结构迭代升级用；渲染器按 schema 演进向前兼容）。 */
    version: integer("version").default(1).notNull(),
    /** 表单结构定义（Schema）：{ title?, fields[], computed?, params? }。 */
    config: jsonb("config"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [primaryKey({ columns: [t.code], name: "report_name_interfaces_pkey" })],
);

export const inspectionReportNameInterfaceLinks = pgTable(
  "inspection_report_name_interface_links",
  {
    reportNameCode: text("report_name_code").notNull(),
    reportNameInterfaceCode: text("report_name_interface_code").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" })
      .defaultNow()
      .notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.reportNameCode, t.reportNameInterfaceCode],
      name: "report_name_interface_links_pkey",
    }),
    index("idx_rnil_report").on(t.reportNameCode),
    foreignKey({
      columns: [t.reportNameCode],
      foreignColumns: [inspectionReportNames.code],
      name: "rnil_report_fk",
    }).onDelete("cascade"),
    foreignKey({
      columns: [t.reportNameInterfaceCode],
      foreignColumns: [inspectionReportNameInterfaces.code],
      name: "rnil_interface_fk",
    }).onDelete("cascade"),
  ],
);
