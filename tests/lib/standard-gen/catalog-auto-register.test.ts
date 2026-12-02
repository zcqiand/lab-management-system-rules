// 四码表随批自动注册（2026-12-02 用户指令「四码表要接入导入链中，这个涉及到
// 技术要求」+ 原则裁定「硅酸盐水泥 P·I 友好名」）：tech-req 导入链在 gate 之后、
// --write 之前，对本批新落 TR 行的 brand/model/grade/spec 四维非空值做码表缺行
// 注册计划——缺行即随批生成码表行（名称=TR 值逐字，友好名「品种全名+代号」形
// 由 extract 端负责，导入端不猜不落裸代号）。纯函数，无 IO 无 env（管线分层同款）。
//
// 背景：水泥 GB 175-2023 导面时 TR model=P·I 落库而型号码表无行（导入链对
// inspection_models 零引用），录入端选不到导入面引用的品种——本模块使缺行在
// 导入批内自愈，shared catalog-tr-model-alignment 守卫兜底不变。
import { describe, expect, it } from "vitest";
import {
  planCatalogAutoRegistrations,
  type CatalogDictRow,
} from "@/lib/standard-gen/catalog-auto-register";
import type { TechReqSeedRow } from "@/lib/standard-gen/tech-req-gate";

const NOW = "2026-12-02T00:00:00.000Z";

function mkRow(over: Partial<TechReqSeedRow>): TechReqSeedRow {
  return {
    inspection_object_code: "OBJ-SP01-P1",
    inspection_parameter_code: "IP-0385",
    judgment_standard_code: "GB 175-2023",
    conditions: "",
    value_type: "numeric",
    min_value: null,
    max_value: 0.75,
    target_value: "",
    expression: "≤0.75",
    unit: "%",
    comparison: "≤",
    judgment_mode: "automatic",
    verification_status: "verified",
    clause: "表4",
    source_page: 6,
    source_hash: "4e21a17b11708a20",
    brand: "",
    model: "",
    grade: "",
    spec: "",
    sieve: "",
    remark: "",
    sort_order: 10,
    created_at: NOW,
    updated_at: NOW,
    ...over,
  };
}

function mkDict(
  over: Partial<CatalogDictRow> & { dimension: "models" | "grades" | "specs" | "brands" },
): CatalogDictRow {
  const { dimension, ...rest } = over;
  return {
    code: `${dimension === "models" ? "MO" : dimension === "grades" ? "GR" : dimension === "specs" ? "SP" : "BR"}-X-1`,
    inspection_object_code: "OBJ-SP01-P1",
    name: "既有行",
    remark: "",
    sort_order: 1,
    created_at: NOW,
    updated_at: NOW,
    ...rest,
  };
}

const EMPTY_DICTS = {
  models: [] as CatalogDictRow[],
  grades: [] as CatalogDictRow[],
  specs: [] as CatalogDictRow[],
  brands: [] as CatalogDictRow[],
};

describe("四码表随批自动注册计划（纯函数）", () => {
  it("缺行四维注册：名称=TR 值逐字 + 对象归属 + auto 码确定性 + remark 携标准码", () => {
    const rows = [mkRow({ model: "硅酸盐水泥 P·I", grade: "42.5" })];
    const plan = planCatalogAutoRegistrations(rows, EMPTY_DICTS, NOW);
    expect(plan.models).toHaveLength(1);
    expect(plan.models[0]!.name).toBe("硅酸盐水泥 P·I");
    expect(plan.models[0]!.name).toBe(rows[0]!.model); // 逐字全等（友好名原则）
    expect(plan.models[0]!.inspection_object_code).toBe("OBJ-SP01-P1");
    expect(plan.models[0]!.code).toMatch(/^MO-OBJ-SP01-P1-auto-[0-9a-f]{8}$/);
    expect(plan.models[0]!.remark).toContain("随批自动注册");
    expect(plan.models[0]!.remark).toContain("GB 175-2023");
    expect(plan.grades).toHaveLength(1);
    expect(plan.grades[0]!.name).toBe("42.5");
    expect(plan.grades[0]!.code).toMatch(/^GR-OBJ-SP01-P1-auto-[0-9a-f]{8}$/);
    expect(plan.specs).toHaveLength(0);
    expect(plan.brands).toHaveLength(0);
    expect(plan.registered).toEqual([
      { dimension: "model", inspectionObjectCode: "OBJ-SP01-P1", name: "硅酸盐水泥 P·I" },
      { dimension: "grade", inspectionObjectCode: "OBJ-SP01-P1", name: "42.5" },
    ]);
    // 确定性：同输入同码
    const again = planCatalogAutoRegistrations(rows, EMPTY_DICTS, NOW);
    expect(again.models[0]!.code).toBe(plan.models[0]!.code);
  });

  it("已在册（同对象同名）跳过；空值跳过；跨对象同名不互吞", () => {
    const dicts = {
      ...EMPTY_DICTS,
      models: [mkDict({ dimension: "models", name: "硅酸盐水泥 P·I" })],
    };
    const rows = [
      mkRow({ model: "硅酸盐水泥 P·I" }),
      mkRow({ model: "" }),
      mkRow({
        inspection_object_code: "OBJ-SP01-P10-防水卷材",
        model: "硅酸盐水泥 P·I", // 跨对象同名：另一对象仍需注册
      }),
    ];
    const plan = planCatalogAutoRegistrations(rows, dicts, NOW);
    expect(plan.models).toHaveLength(1);
    expect(plan.models[0]!.inspection_object_code).toBe("OBJ-SP01-P10-防水卷材");
    expect(plan.registered).toHaveLength(1);
  });

  it("幂等：把第一批注册行并入码表后再算，同批重算零新增", () => {
    const rows = [mkRow({ model: "硅酸盐水泥 P·I", grade: "42.5" })];
    const first = planCatalogAutoRegistrations(rows, EMPTY_DICTS, NOW);
    const dicts = {
      models: [...EMPTY_DICTS.models, ...first.models],
      grades: [...EMPTY_DICTS.grades, ...first.grades],
      specs: [...EMPTY_DICTS.specs, ...first.specs],
      brands: [...EMPTY_DICTS.brands, ...first.brands],
    };
    const second = planCatalogAutoRegistrations(rows, dicts, NOW);
    expect(second.registered).toHaveLength(0);
    expect(second.models).toHaveLength(0);
    expect(second.grades).toHaveLength(0);
  });

  it("sort_order=各码表现行 max 递增 +1 起步；批内同维多值逐行 +1", () => {
    const dicts = {
      ...EMPTY_DICTS,
      models: [mkDict({ dimension: "models", sort_order: 41 })],
      grades: [mkDict({ dimension: "grades", sort_order: 7 })],
    };
    const rows = [
      mkRow({ model: "硅酸盐水泥 P·I" }),
      mkRow({ model: "硅酸盐水泥 P·II" }),
      mkRow({ grade: "42.5" }),
    ];
    const plan = planCatalogAutoRegistrations(rows, dicts, NOW);
    expect(plan.models.map((r) => r.sort_order)).toEqual([42, 43]);
    expect(plan.grades.map((r) => r.sort_order)).toEqual([8]);
  });

  it("批内同键去重：同对象同维同值多行只注册一行", () => {
    const rows = [
      mkRow({ model: "硅酸盐水泥 P·I" }),
      mkRow({ model: "硅酸盐水泥 P·I", inspection_parameter_code: "IP-0218" }),
    ];
    const plan = planCatalogAutoRegistrations(rows, EMPTY_DICTS, NOW);
    expect(plan.models).toHaveLength(1);
  });
});
