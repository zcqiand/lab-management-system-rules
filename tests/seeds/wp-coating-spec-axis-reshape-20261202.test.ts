// 卷材/涂料域规格轴重塑批护栏（2026-12-02 用户四裁）：
//   A 卷材公称厚度 3mm/4mm/5mm 留 spec 轴；B 试验条件族（处理/老化/温度档/
//   基面部位/方向/时点）迁 conditions 轴；C GB 50208 涂料类别+防水毯工艺型号
//   迁 model 轴；D JC/T 483 IP-0023 拉伸粘结性双子指标拆码（最大拉伸强度新立
//   IP-0757、断裂伸长率复用 IP-0017——既有通用码，避免同语义双码；试验条件迁
//   conditions）。
// 范围外挂账（本批不动）：GB 18242-2008 PE/S 上表面材料 ×2（18242 升版批随批处置——
// 表2 基本性能不分列表面材料，退役不入轴）。IP-0715 元素 ×4 已拆码
//（IP-0758~0761，见 wp-heavy-metal-element-split-20261202.test.ts），spec 轴白名单随之收口。
// RED 基线：迁移前 B=163 行 / C=9 行 / D=6 行 / specs P10 字典 73 行——对旧形状必红。
import { describe, expect, it } from "vitest";
import { loadSharedSeedRaw } from "../helpers/shared-seeds";

interface DictSeedRow {
  code: string;
  inspection_object_code: string;
  name: string;
  remark: string;
  sort_order: number;
}

interface ParamSeedRow {
  code: string;
  name: string;
  unit: string | null;
  source_type: string;
}

interface TrSeedRow {
  inspection_object_code: string;
  inspection_parameter_code: string;
  judgment_standard_code: string;
  brand: string;
  model: string;
  grade: string;
  spec: string;
  conditions: string;
  remark: string;
  expression: string;
}

// spec 轴白名单（A 留轴 + C 待迁 model；IP-0715 元素四值已拆码出轴，2026-12-02）
const KEEP_SPEC = [
  "3mm",
  "4mm",
  "5mm",
  "PE",
  "S",
  "反应型",
  "水乳型",
  "聚合物水泥",
  "针刺法钠基膨润土防水毯",
  "覆膜法钠基膨润土防水毯",
  "胶粘法钠基膨润土防水毯",
] as const;

const COATING_TYPES = ["反应型", "水乳型", "聚合物水泥"] as const;
const GCL_TYPES = [
  "针刺法钠基膨润土防水毯",
  "覆膜法钠基膨润土防水毯",
  "胶粘法钠基膨润土防水毯",
] as const;

describe("卷材/涂料规格轴重塑批（2026-12-02 四裁）", () => {
  const tr = loadSharedSeedRaw("inspection_technical_requirements") as TrSeedRow[];

  it("① P10 spec 轴白名单：B 族 163 行迁 conditions 后 spec 轴只认 KEEP（A+挂账）", () => {
    const p10 = tr.filter((r) => r.inspection_object_code.startsWith("OBJ-SP01-P10"));
    expect(p10.length).toBe(481);
    const stale = p10.filter(
      (r) => r.spec !== "" && !(KEEP_SPEC as readonly string[]).includes(r.spec),
    );
    expect(stale.map((r) => `${r.inspection_parameter_code}:${r.spec}`)).toEqual([]);
  });

  it("② B 迁移抽锚：无处理·热熔/碱处理/常温23℃/垂直/初凝 spec 归空落 conditions", () => {
    const picks = [
      { std: "GB/T 23457-2025", cond: "无处理·热熔", n: 1 },
      { std: "GB/T 23445-2009", cond: "碱处理(168h)", n: 9 },
      { std: "GB 18173.1-2012", cond: "常温(23℃)", n: 8 },
      { std: "GB 50208-2011", cond: "垂直", n: 1 }, // IP-0571 下垂度方向
      { std: "GB 18445-2012", cond: "初凝", n: 1 }, // IP-0386 凝结时点
    ];
    for (const p of picks) {
      const rows = tr.filter(
        (r) => r.judgment_standard_code === p.std && r.conditions === p.cond,
      );
      expect(rows.length, `${p.std}/${p.cond}`).toBe(p.n);
      for (const r of rows) {
        expect(r.spec).toBe("");
        expect(r.remark).toContain("2026-12-02 卷材涂料规格轴批");
      }
    }
  });

  it("③ C 迁移：GB 50208 涂料类别 ×2/值 + 防水毯型号 ×1/值落 model 轴", () => {
    for (const m of [...COATING_TYPES, ...GCL_TYPES]) {
      const n = (COATING_TYPES as readonly string[]).includes(m) ? 2 : 1;
      const rows = tr.filter((r) => r.model === m && r.spec === "");
      expect(rows.length, m).toBe(n);
      for (const r of rows) {
        expect(r.remark).toContain("2026-12-02 卷材涂料规格轴批");
        expect(r.conditions).toBe("");
      }
    }
  });

  it("④ D 拆码：JC/T 483 IP-0023 清零；IP-0757 ×3 / IP-0017 ×3 落 conditions", () => {
    const j483 = tr.filter((r) => r.judgment_standard_code === "JC/T 483-2022");
    expect(j483.filter((r) => r.inspection_parameter_code === "IP-0023").length).toBe(0);
    const ts = j483.filter((r) => r.inspection_parameter_code === "IP-0757");
    const el = j483.filter((r) => r.inspection_parameter_code === "IP-0017");
    expect(ts.length).toBe(3);
    expect(el.length).toBe(3);
    for (const r of [...ts, ...el]) {
      expect(r.spec).toBe("");
      expect(["标准条件", "28d浸水后"]).toContain(r.conditions);
      expect(r.remark).toContain("2026-12-02 JC/T 483 参数粒度拆分批");
    }
    expect(
      ts.find((r) => r.grade === "渠道衬砌接缝用（Q）" && r.conditions === "标准条件")!
        .expression,
    ).toBe("≥0.3");
    expect(
      el.find((r) => r.grade === "管道接缝用（G）" && r.conditions === "标准条件")!
        .expression,
    ).toBe("≥100");
    expect(ts.find((r) => r.conditions === "28d浸水后")!.expression).toBe("≥0.2");
    expect(el.find((r) => r.conditions === "28d浸水后")!.expression).toBe("≥200");
  });

  it("⑤ parameters 码表：IP-0757 最大拉伸强度在册（unit MPa）", () => {
    const ps = loadSharedSeedRaw("inspection_parameters") as ParamSeedRow[];
    const p = ps.find((x) => x.code === "IP-0757");
    expect(p).toBeDefined();
    expect(p!.name).toBe("最大拉伸强度");
    expect(p!.unit).toBe("MPa");
    expect(p!.source_type).toBe("official");
  });

  it("⑥ specs 字典：P10 收口 5 行（3mm/4mm/5mm/PE/S，68 行退役）", () => {
    const sp = loadSharedSeedRaw("inspection_specs") as DictSeedRow[];
    const p10 = sp.filter((r) => r.inspection_object_code.startsWith("OBJ-SP01-P10"));
    expect([...p10.map((r) => r.name)].sort()).toEqual(["3mm", "4mm", "5mm", "PE", "S"]);
  });

  it("⑦ models 字典按需供货：涂料类别 3 行 + 土工合成材料防水毯型号 3 行", () => {
    const md = loadSharedSeedRaw("inspection_models") as DictSeedRow[];
    for (const [obj, m] of [
      ["OBJ-SP01-P10-waterproof-coating", "反应型"],
      ["OBJ-SP01-P10-waterproof-coating", "水乳型"],
      ["OBJ-SP01-P10-waterproof-coating", "聚合物水泥"],
      ["OBJ-SP07-P2", "针刺法钠基膨润土防水毯"],
      ["OBJ-SP07-P2", "覆膜法钠基膨润土防水毯"],
      ["OBJ-SP07-P2", "胶粘法钠基膨润土防水毯"],
    ] as const) {
      const row = md.find((r) => r.inspection_object_code === obj && r.name === m);
      expect(row, `${obj}/${m}`).toBeDefined();
    }
  });
});
