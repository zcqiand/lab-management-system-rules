// 样品界面配置生成面 · 种子护栏（spec §4b / plan Task 4 Step 1）。
// 守护对象：shared/seeds 静态 JSON 单面（B1 唯一源格局）——
//  1. jointType options 收口（JGJ 107-2016 五接头类型，2026-11-14 人裁）
//  2. 五 sri 行结构不变式（code/name/version/config 形状齐全）
//  3. 字典首批行数（按需供货：brands P1=4 / grades 细骨料=1 / models P5=1 /
//     specs P1=2 / specs P2=6）
// RED 基线：现行种子 jointType options=[]（清单 --write 前必然红）。
import { describe, expect, it } from "vitest";
import { loadSharedSeedRaw } from "../helpers/shared-seeds";

interface InterfaceSeedRow {
  code: string;
  name: string;
  version: number;
  config: { fields: { field: string; type: string; options?: string[] }[] };
}

interface DictSeedRow {
  code: string;
  inspection_object_code: string;
  name: string;
  remark: string;
  sort_order: number;
}

interface TrSeedRow {
  inspection_object_code: string;
  inspection_parameter_code: string;
  brand: string;
  model: string;
  grade: string;
  spec: string;
  conditions: string;
  judgment_standard_code: string;
  max_value: number | null;
}

const SRI_CODES = [
  "sri-rebar-mech",
  "sri-mech-joint",
  "sri-welding",
  "sri-concrete-strength",
  "sri-concrete-impermeability",
] as const;

const JOINT_TYPE_OPTIONS = [
  "套筒挤压接头",
  "锥螺纹接头",
  "剥肋滚轧直螺纹接头",
  "直接滚轧直螺纹接头",
  "镦粗直螺纹接头",
] as const;

describe("specimen 种子护栏：jointType options 收口（JGJ 107-2016）", () => {
  const rows = loadSharedSeedRaw(
    "inspection_report_name_interfaces",
  ) as InterfaceSeedRow[];

  it("sri-mech-joint jointType options = JGJ 107-2016 五接头类型", () => {
    const row = rows.find((r) => r.code === "sri-mech-joint");
    expect(row).toBeDefined();
    const jt = row!.config.fields.find((f) => f.field === "jointType");
    expect(jt).toBeDefined();
    expect(jt!.type).toBe("select");
    expect(jt!.options).toEqual([...JOINT_TYPE_OPTIONS]);
  });

  it("五 sri 行结构不变式：code/name/version/config.fields 齐全", () => {
    for (const code of SRI_CODES) {
      const row = rows.find((r) => r.code === code);
      expect(row, `缺行: ${code}`).toBeDefined();
      expect(row!.name.length).toBeGreaterThan(0);
      expect(row!.version).toBeGreaterThanOrEqual(1);
      expect(row!.config.fields.length).toBeGreaterThan(0);
    }
  });
});

describe("specimen 种子护栏：字典首批（按需供货）", () => {
  it("brands OBJ-SP01-P1 = 10 行（代号注册面，无补全后缀）", () => {
    const rows = loadSharedSeedRaw("inspection_brands") as DictSeedRow[];
    const p1 = rows.filter((r) => r.inspection_object_code === "OBJ-SP01-P1");
    // 2026-12-02 水泥域维度重排批：品种→model、代号→brand（用户裁定）——
    // 原 4 行等级错位行（32.5 等，JC/T 600 溯源）删除，改 10 行代号注册面
    expect(p1.map((r) => r.name).sort()).toEqual([
      "P·C",
      "P·F",
      "P·I",
      "P·II",
      "P·O",
      "P·P",
      "P·S·A",
      "P·S·B",
      "P·W-1",
      "P·W-2",
    ]);
    for (const r of p1) {
      expect(r.name).not.toContain("seed 补全");
      // 2026-12-02 备注补记批后全表零空备注（守卫原钉 remark===""，随批翻面）
      expect(r.remark).not.toBe("");
    }
  });

  it("grades 细骨料 1区收敛 + models P5 C30", () => {
    const grades = loadSharedSeedRaw("inspection_grades") as DictSeedRow[];
    const fine = grades.filter(
      (r) => r.inspection_object_code === "OBJ-SP01-P3-fine-aggregate",
    );
    expect(fine.map((r) => r.name)).toContain("1区");
    for (const r of fine.filter((x) => x.name === "1区")) {
      expect(r.name).toBe("1区");
      // 2026-12-02 备注补记批后零空备注（随批翻面）
      expect(r.remark).not.toBe("");
    }
    const models = loadSharedSeedRaw("inspection_models") as DictSeedRow[];
    const c30 = models.find(
      (r) => r.inspection_object_code === "OBJ-SP01-P5" && r.name === "C30",
    );
    expect(c30).toBeDefined();
    // 2026-12-02 备注补记批后零空备注（随批翻面）
    expect(c30!.remark).not.toBe("");
  });

  it("grades P5/P8 零「品种+等级」混形与脏行（2026-12-02 值级清理批）", () => {
    // 2026-12-02 用户裁定：①全档位录入梯保留（TR 零引用是常态）；
    // ②水泥品种塞进等级轴的混形行（普硅 32.5 等 34 行）与脏行（A?）删除——
    // 删除前实证 TR 零引用、其余种子文件零引用
    const grades = loadSharedSeedRaw("inspection_grades") as DictSeedRow[];
    const bad = grades.filter(
      (r) =>
        (r.inspection_object_code === "OBJ-SP01-P5" ||
          r.inspection_object_code === "OBJ-SP01-P8") &&
        (/(复合|石灰石|普硅|矿渣|砌筑)\s*\d/.test(r.name) || r.name.includes("?")),
    );
    expect(bad.map((r) => `${r.inspection_object_code}:${r.name}`)).toEqual([]);
  });

  it("grades P1 = 水泥强度等级梯白名单 10 档（2026-12-02 多余种子清理批）", () => {
    // 32.5~62.5（+R）=GB 175 通用硅酸盐水泥强度档（JC/T 600 引用面）；
    // 12.5/22.5=砌筑水泥档（GB/T 3183，TR 各 4 行引用）。梯外 numeric 值
    // （如历史残留 `20`，TR/samples/records 三面零引用且非任何水泥标准档位）
    // 一律不入码表。
    const grades = loadSharedSeedRaw("inspection_grades") as DictSeedRow[];
    const p1 = grades
      .filter((r) => r.inspection_object_code === "OBJ-SP01-P1")
      .map((r) => r.name)
      .sort();
    expect(p1).toEqual([
      "12.5",
      "22.5",
      "32.5",
      "32.5R",
      "42.5",
      "42.5R",
      "52.5",
      "52.5R",
      "62.5",
      "62.5R",
    ]);
  });

  it("specs P1 = []（龄期走检测参数名，2026-12-02 用户裁）+ P2=15 行（Φ 实值，规格轴批收口）", () => {
    // 2026-12-02 用户裁：水泥 3d/28d 两行规格残留退役——龄期维度由检测参数名
    // 体现（2026-11-15 人裁「禁龄期进 spec 维度」同向收口），TR/样品/记录
    // 三面零引用实证后删除。钢筋 P2 分段 6 行随规格轴批退役（逐档展开承接，
    // 全量白名单见下方钢筋域 describe），此处只抽查实值语义在位。
    const rows = loadSharedSeedRaw("inspection_specs") as DictSeedRow[];
    const p1 = rows.filter((r) => r.inspection_object_code === "OBJ-SP01-P1");
    expect(p1.map((r) => r.name).sort()).toEqual([]);
    const p2 = rows
      .filter((r) => r.inspection_object_code === "OBJ-SP01-P2")
      .map((r) => r.name);
    expect(p2.length).toBe(15);
    for (const name of ["Φ6", "Φ8", "Φ22", "Φ50"]) {
      expect(p2, `缺 specs P2 行: ${name}`).toContain(name);
    }
    for (const r of rows.filter(
      (x) =>
        (x.inspection_object_code === "OBJ-SP01-P1" ||
          x.inspection_object_code === "OBJ-SP01-P2") &&
        ["Φ6", "Φ8"].includes(x.name),
    )) {
      // 2026-12-02 备注补记批后零空备注（随批翻面）
      expect(r.remark).not.toBe("");
    }
  });

  it("specs P7=2 行（1596 用途二值，批57/账 57② 供货）", () => {
    // 2026-11-19 批57：粉煤灰样品界面配置 spec 字典按需供货——GB/T 1596-2017
    // tech-req spec 维度实值（表1/表2 用途面），1596 tech-req 29 行消费
    const rows = loadSharedSeedRaw("inspection_specs") as DictSeedRow[];
    const p7 = rows
      .filter((r) => r.inspection_object_code === "OBJ-SP01-P7")
      .map((r) => r.name);
    expect(p7).toContain("拌制砂浆和混凝土用");
    expect(p7).toContain("水泥活性混合材料用");
  });
});

describe("钢筋域维度重排（2026-12-02 用户裁：型号=类别、牌号=brand、规格=公称直径）", () => {
  const OBJ = "OBJ-SP01-P2";

  it("models P2 = 类别 6 行白名单，零连接工艺行", () => {
    // 原型号轴塞机械连接工艺 15 行（套筒挤压/直螺纹等，TR 零引用）——用户裁删除，
    // 连接方式语义由 sri-mech-joint jointType 界面配置承接。类别行对齐水泥批
    // 「品种→model」同构：型号轴=产品类别。
    const rows = loadSharedSeedRaw("inspection_models") as DictSeedRow[];
    const p2 = rows
      .filter((r) => r.inspection_object_code === OBJ)
      .map((r) => r.name)
      .sort();
    expect(p2).toEqual([
      "余热处理带肋钢筋",
      "冷轧带肋钢筋",
      "普通热轧带肋钢筋",
      "热轧光圆钢筋",
      "细晶粒热轧带肋钢筋",
      "预应力混凝土用钢棒",
    ]);
  });

  it("brands P2 = 纯牌号 25 值白名单（无类别前缀、零重复、零废止牌号）", () => {
    // 2026-12-02 用户裁：牌号轴=纯牌号（HPB300/HRB400…），「热轧带肋 HRB400」类
    // 前缀混写行与 auto 三重重复行归一；废止牌号（HPB235/HRB335 族，GB 1499.1/2
    // 现行版已淘汰，TR 零引用）删除；CRB/PSB 牌号自 grades 轴迁入。
    const rows = loadSharedSeedRaw("inspection_brands") as DictSeedRow[];
    const p2 = rows.filter((r) => r.inspection_object_code === OBJ);
    const names = p2.map((r) => r.name).sort();
    expect(names).toEqual([
      "CPB550",
      "CRB550",
      "CRB600H",
      "CRB650",
      "CRB800",
      "CRB800H",
      "CRB970",
      "HPB300",
      "HRB400",
      "HRB400E",
      "HRB500",
      "HRB500E",
      "HRB600",
      "HRBF400",
      "HRBF400E",
      "HRBF500",
      "HRBF500E",
      "PSB1080",
      "PSB1200",
      "PSB785",
      "PSB830",
      "PSB930",
      "RRB400",
      "RRB400W",
      "RRB500",
    ]);
    expect(new Set(names).size).toBe(names.length);
    for (const r of p2) expect(r.name).not.toContain(" ");
  });

  it("grades P2 = Ⅰ/Ⅱ/Ⅲ级 3 行（JGJ 107 接头等级），零牌号混形零 A~E", () => {
    // CRB×5/PSB×5 牌号混形迁 brand（TR 53 行改键随批）；A~E 六行 TR/种子文件
    // 双零引用且无任何钢筋标准轴对应——脏行删除。
    const rows = loadSharedSeedRaw("inspection_grades") as DictSeedRow[];
    const p2 = rows
      .filter((r) => r.inspection_object_code === OBJ)
      .map((r) => r.name)
      .sort();
    expect(p2).toEqual(["Ⅰ级", "Ⅱ级", "Ⅲ级"]);
  });

  it("specs P2 = 公称直径 15 档全齐且仅此（分段/交货/条件行退役，2026-12-02 规格轴批）", () => {
    // 2026-12-02 用户裁：规格轴=纯公称直径（样品选 Φ22 即可）——检验批分段
    // （Φ6~12 等）/交货形态（定尺交货）/机械连接条件（d≤32、高应力反复拉压等）
    // 不再入字典：分段语义由 TR 判定行逐档展开承接（spec=Φ 实值），条件语义
    // 迁 TR conditions 轴。规格轴与「规格=Φ6、Φ8 实际直径」裁定同构。
    const rows = loadSharedSeedRaw("inspection_specs") as DictSeedRow[];
    const p2 = rows.filter((r) => r.inspection_object_code === OBJ).map((r) => r.name);
    expect(p2.sort()).toEqual([
      "Φ10",
      "Φ12",
      "Φ14",
      "Φ16",
      "Φ18",
      "Φ20",
      "Φ22",
      "Φ25",
      "Φ28",
      "Φ32",
      "Φ36",
      "Φ40",
      "Φ50",
      "Φ6",
      "Φ8",
    ]);
  });

  it("TR P2 零牌号挂 grade 键；CRB/PSB 行 brand=牌号（混形迁移随批）", () => {
    const tr = loadSharedSeedRaw("inspection_technical_requirements") as TrSeedRow[];
    const p2 = tr.filter((r) => r.inspection_object_code === OBJ);
    const stale = p2.filter((r) => /^(CRB|PSB)/.test(r.grade));
    expect(stale.map((r) => `${r.brand}/${r.grade}`)).toEqual([]);
    const migrated = p2.filter((r) => /^(CRB|PSB)/.test(r.brand));
    expect(migrated.length).toBeGreaterThan(0);
    for (const r of migrated) {
      expect(r.grade).toBe("");
    }
  });

  it("TR P2 全行 model 空（REQ-2026-038 维度门同向：判定表无型号维度）", () => {
    // 2026-12-02 钢筋域维度重排批初版曾随水泥批先例给 TR model 填类别——
    // nextjs param-dimension-deps 越维门真红拦下（GB 1499.2-2024 判定表无
    // 型号维度，2026-11-11 人裁「不是猜的」）：类别信息由 brand 前缀与码表
    // model 轴承载，TR 判定面 model 恒空。此钉与该门同向。
    const tr = loadSharedSeedRaw("inspection_technical_requirements") as TrSeedRow[];
    const filled = tr
      .filter((r) => r.inspection_object_code === OBJ && r.model !== "")
      .map((r) => `${r.inspection_parameter_code}/${r.brand}/${r.model}`);
    expect(filled).toEqual([]);
  });

  it("TR P2 零分段 spec、零条件 spec（2026-12-02 规格轴批：逐档展开+迁 conditions）", () => {
    // 用户裁：①检验批分段（Φ6~12 等）由 TR 判定行逐档展开承接——样品选
    // Φ22 实值即可命中尺寸偏差/弯曲行（运行时 spec 严格等值匹配）；②交货
    // 形态（定尺交货）/机械连接条件（d≤32、高应力反复拉压等）迁 conditions 轴。
    // 规格轴回归纯公称直径语义。
    const tr = loadSharedSeedRaw("inspection_technical_requirements") as TrSeedRow[];
    const p2 = tr.filter((r) => r.inspection_object_code === OBJ);
    // 高应力/大变形 u4/u8 已随批迁 conditions 轴——spec 轴只认 Φ 实值，无豁免清单
    const segLike = p2.filter((r) => r.spec !== "" && !/^Φ\d+$/.test(r.spec));
    expect(segLike.map((r) => `${r.inspection_parameter_code}:${r.spec}`)).toEqual([]);
    const condLike = p2.filter((r) =>
      [
        "定尺交货",
        "定尺/倍尺交货",
        "d≤32",
        "d>32",
        "高应力反复拉压",
        "大变形反复拉压u4",
        "大变形反复拉压u8",
      ].includes(r.spec),
    );
    expect(condLike.map((r) => `${r.inspection_parameter_code}:${r.spec}`)).toEqual([]);
    // 展开抽锚：尺寸偏差 IP-0153 Φ6~12 段 → Φ6/Φ12 同限值行在案
    const d6 = p2.filter(
      (r) => r.inspection_parameter_code === "IP-0153" && r.spec === "Φ6",
    );
    const d12 = p2.filter(
      (r) => r.inspection_parameter_code === "IP-0153" && r.spec === "Φ12",
    );
    expect(d6.length).toBe(2); // 尺寸偏差 ±% 行 + 重量偏差分段行
    expect(d6[0]!.max_value).toBe(d12[0]!.max_value);
    // 迁移抽锚：IP-0154 高应力反复拉压落 conditions
    const cond = p2.filter(
      (r) =>
        r.inspection_parameter_code === "IP-0154" && r.conditions === "高应力反复拉压",
    );
    expect(cond.length).toBe(3); // Ⅰ/Ⅱ/Ⅲ级各一行
    for (const r of cond) expect(r.spec).toBe("");
  });
});
