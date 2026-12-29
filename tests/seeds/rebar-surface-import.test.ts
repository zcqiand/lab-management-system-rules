// 钢筋组导面批护栏（2026-11-16）——Task 1：字典 23 新码。
// 封 IP-0598~IP-0620 的形状与唯一性，外加字典总数 636 钉死（596 + 23 + 16 ce5 + 1 ce6）。
// 先红后绿：shared 字典 append 之前本文件必红。
// 行形状逐键对齐 IP-0596/0597 既有 11 键形状（无 domain 键，域过滤在 CLI --domain 层）；
// sort_order 全字典零例外口径 = code 数字（IP-0598→598 … IP-0620→620，fix round 1 对齐）。
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import type { SeedCounts } from "@/lib/standard-gen/seed-counts";

const HERE = dirname(fileURLToPath(import.meta.url));
const here = (rel: string) => resolve(HERE, "../..", rel);

// 批 P1-A：全局盘点钉改读快照（种子变了不重生成快照即红，自洽测试在
// seed-counts-snapshot.test.ts）。
const seedCounts = JSON.parse(
  readFileSync(resolve(HERE, "seed-counts.snapshot.json"), "utf8"),
) as SeedCounts;

type Row = Record<string, unknown>;

const params = JSON.parse(
  readFileSync(
    here("../lab-management-system-shared/seeds/inspection_parameters.json"),
    "utf8",
  ),
) as Row[];

// 23 新码钉值（code/name/unit）——钢筋组导面批预排，Task 2/3 管线消费。
const NEW_CODES: Array<[string, string, string | null]> = [
  ["IP-0598", "碳含量", "%"],
  ["IP-0599", "硅含量", "%"],
  ["IP-0600", "锰含量", "%"],
  ["IP-0601", "磷含量", "%"],
  ["IP-0602", "硫含量", "%"],
  ["IP-0603", "碳当量", "%"],
  ["IP-0604", "氮含量", "%"],
  ["IP-0605", "相对肋面积", null],
  ["IP-0606", "晶粒度", "级"],
  ["IP-0607", "金相组织", null],
  ["IP-0608", "截面维氏硬度差", "HV"],
  ["IP-0609", "每米弯曲度", "mm"],
  ["IP-0610", "总弯曲度", "%"],
  ["IP-0611", "非金属夹杂物合格级别", "级"],
  ["IP-0612", "直径允许偏差", "mm"],
  ["IP-0613", "不圆度", "mm"],
  ["IP-0614", "内径允许偏差", "mm"],
  ["IP-0615", "横肋高允许偏差", "mm"],
  ["IP-0616", "横肋间距允许偏差", "mm"],
  ["IP-0617", "横肋末端间隙", "mm"],
  ["IP-0618", "横肋公称间距", null],
  ["IP-0619", "横肋与轴线夹角", "°"],
  ["IP-0620", "横肋侧面角", "°"],
];

describe("rebar surface import T1: new dictionary totals", () => {
  it("dictionary total pinned at 667 (596 + 23 rebar + 16 ce5 + 1 ce6 + 1 batch54 codes + 1 批R13 + 8 批R14 wp 立码 − 29 批F3 撤码 + 1 批R15 + 2 MgO 三参数三卡批 + 1 批R25 IP-0680 云母含量 + 5 批R34批7 wp 立码 + 9 批R34批8 wp 立码 + 2 批R34批9 wp 立码 + 2 批R34批10 wp 立码 − 1 批R49 摘 IP-0012 重复条目退役)", () => {
    // 2026-11-19 批54：IP-0638 标准稠度用水量（GB/T 1346-2024 水泥域）→ 636→637
    // 2026-11-21 批R13：IP-0639 干燥收缩值 mm/m（GB/T 11968-2020 6.4，人批立码）→ 637→638
    // 2026-11-21 批R14：IP-0640~0647 wp 域 8 参（18242-2025，人批立码）→ 638→646
    // 2026-11-21 批F2：+29（646→675）；批F3 同日翻案撤码 → 675→646（中间量改卡字段键，非检测参数）
    // 2026-11-25 批R15：IP-0677 反复弯曲次数 次（GB 13788-2024 表2，人批立码；
    // 初立 IP-0648 撞批F3 退役段 0648~0676，人裁改号）→ 646→647
    // 2026-11-25 MgO 三参数三卡批：IP-0678/0679 三法立码 + IP-0006 改名带方法名（人批）→ 647→649
    // 2026-11-27 批R25：IP-0680 云母含量 %（JG/T 494-2016 表3，人裁⑤立码）→ 649→650
    // 2026-11-29 批R34批8：IP-0736~0744 wp 域 9 参（GB 18242-2008 表2，随批立码）→ 655→664
    // 2026-11-29 批R34批9：IP-0745 脆性温度 ℃ / IP-0746 橡胶与金属粘合 wp 域 2 参（GB/T 18173.2-2014 表3，随批立码）→ 664→666
    // 2026-11-29 批R34批10：IP-0747 高温流淌性 / IP-0748 低温试验 wp 域 2 参（GB/T 18173.3-2014 表3，随批立码）→ 666→668
    // 2026-12-01 批R49：IP-0012 低温柔度与 IP-0022 低温柔性同语义重复（remark 在册裁定），全摘退役 → 668→667
    expect(params.length).toBe(seedCounts.parameters.total);
  });

  it("each of the 23 new codes present with pinned name/unit", () => {
    expect(NEW_CODES.length).toBe(23);
    for (const [code, name, unit] of NEW_CODES) {
      const row = params.find((r) => r.code === code);
      expect(row, `${code} missing from dictionary`).toBeDefined();
      expect(row!.name, `${code} name`).toBe(name);
      expect(row!.unit, `${code} unit`).toBe(unit);
    }
  });

  it("new codes appear exactly once; all codes unique across dictionary", () => {
    for (const [code] of NEW_CODES) {
      const hits = params.filter((r) => r.code === code);
      expect(hits.length, `${code} must appear exactly once`).toBe(1);
    }
    const allCodes = params.map((r) => r.code as string);
    expect(new Set(allCodes).size).toBe(allCodes.length);
  });

  it("new rows key-aligned to existing 7-key row shape (IP-0597 anchor, no domain key)", () => {
    // *_i18n 孪生键剥离（五语批增补元数据，非行形状变化；见 stripI18n 注）
    const baseKeys = (row: Row) =>
      Object.keys(row)
        .filter((k) => !k.endsWith("_i18n"))
        .sort();
    const anchorKeys = baseKeys(params.find((r) => r.code === "IP-0597")!);
    expect(anchorKeys).toEqual(
      [
        "code",
        "created_at",
        "name",
        "sort_order",
        "source_type",
        "unit",
        "updated_at",
      ].sort(),
    );
    for (const [code] of NEW_CODES) {
      const row = params.find((r) => r.code === code);
      expect(row, `${code} row missing`).toBeDefined();
      expect(baseKeys(row!), `${code} key shape`).toEqual(anchorKeys);
    }
  });

  it("new rows sort_order == code number (598..620), numeric, strictly increasing", () => {
    let expected = 598;
    for (const [code] of NEW_CODES) {
      const row = params.find((r) => r.code === code)!;
      expect(row.sort_order, `${code} sort_order`).toBe(expected);
      expect(typeof row.sort_order, `${code} sort_order numeric`).toBe("number");
      expected += 1;
    }
    expect(expected).toBe(621); // 598 + 23 终值哨兵
  });

  it("dictionary-wide invariant: sort_order == code number for all 636 rows", () => {
    for (const r of params) {
      const n = Number.parseInt((r.code as string).split("-")[1]!, 10);
      expect(r.sort_order, `${r.code} sort_order == code number`).toBe(n);
    }
  });
});

// ===========================================================================
// T3 扩展（钢筋组导面批 Task 3）：129 新行落库终态 + 搭车修 HF-1~5 终态；
// 2026-12-02 规格轴批：分段元组逐档展开（spec=Φ 实值，运行时严格等值匹配）；
// IP-0428 定尺三行迁 conditions 后退出元组面（另立迁移钉，见 12-key 前一 it）。
// 先红后绿：搭车修落库前本段对旧形状必红（证据 _work/rebar-t3-hitchfix-red.txt）。
// 深等基准 = _work/rebar-pre-hitchfix-snapshot.json（--write 落库后 / 搭车修前
// 413 行快照）；非搭车触碰行全量 deep-equal 零漂移，删行以键缺席 + 计数差钉死。
// 搭车清单真源 = _work/surface/rebar-hitchfix.md（人看闸 2026-11-16 批准）。

const techReqs = JSON.parse(
  readFileSync(
    here("../lab-management-system-shared/seeds/inspection_technical_requirements.json"),
    "utf8",
  ),
) as Row[];

const bindings = JSON.parse(
  readFileSync(
    here("../lab-management-system-shared/seeds/inspection_standard_parameters.json"),
    "utf8",
  ),
) as Row[];

// 批M 迁移转正（2026-11-27 人裁「过程件通用须转正」）：真源快照自 nextjs
// _work/（gitignored 过程件）迁入 tests/fixtures/ 正式件区——fresh clone 可跑，
// 同 calc-method-gate.test.ts 入库 fixture 先例。
const snapshot = JSON.parse(
  readFileSync(here("tests/fixtures/rebar-pre-hitchfix-snapshot.json"), "utf8"),
) as Row[];

// 129 新行锚表（生成器 _work/rebar-t3-gen-table.mjs，真源=pre-hitchfix 快照
// ——落库后实际形状，含管线 enrich 语义）：
// [std, param, brand, spec, grade, comp, min, max, target, expr, unit, vt, clause, page]
type NewRowTuple = [
  string,
  string,
  string,
  string,
  string,
  string,
  number | null,
  number | null,
  string,
  string,
  string,
  string,
  string,
  number,
];
const EXPECTED_NEW_ROWS: NewRowTuple[] = [
  [
    "GB 1499.1-2024",
    "IP-0612",
    "",
    "Φ6",
    "",
    "range",
    -0.3,
    0.3,
    "",
    "±0.3",
    "mm",
    "numeric",
    "表3",
    6,
  ],
  [
    "GB 1499.1-2024",
    "IP-0612",
    "",
    "Φ8",
    "",
    "range",
    -0.3,
    0.3,
    "",
    "±0.3",
    "mm",
    "numeric",
    "表3",
    6,
  ],
  [
    "GB 1499.1-2024",
    "IP-0612",
    "",
    "Φ10",
    "",
    "range",
    -0.3,
    0.3,
    "",
    "±0.3",
    "mm",
    "numeric",
    "表3",
    6,
  ],
  [
    "GB 1499.1-2024",
    "IP-0612",
    "",
    "Φ12",
    "",
    "range",
    -0.3,
    0.3,
    "",
    "±0.3",
    "mm",
    "numeric",
    "表3",
    6,
  ],
  [
    "GB 1499.1-2024",
    "IP-0612",
    "",
    "Φ14",
    "",
    "range",
    -0.3,
    0.3,
    "",
    "±0.3",
    "mm",
    "numeric",
    "表3",
    6,
  ],
  [
    "GB 1499.1-2024",
    "IP-0612",
    "",
    "Φ16",
    "",
    "range",
    -0.4,
    0.4,
    "",
    "±0.4",
    "mm",
    "numeric",
    "表3",
    6,
  ],
  [
    "GB 1499.1-2024",
    "IP-0612",
    "",
    "Φ18",
    "",
    "range",
    -0.4,
    0.4,
    "",
    "±0.4",
    "mm",
    "numeric",
    "表3",
    6,
  ],
  [
    "GB 1499.1-2024",
    "IP-0612",
    "",
    "Φ20",
    "",
    "range",
    -0.4,
    0.4,
    "",
    "±0.4",
    "mm",
    "numeric",
    "表3",
    6,
  ],
  [
    "GB 1499.1-2024",
    "IP-0612",
    "",
    "Φ22",
    "",
    "range",
    -0.4,
    0.4,
    "",
    "±0.4",
    "mm",
    "numeric",
    "表3",
    6,
  ],
  [
    "GB 1499.1-2024",
    "IP-0612",
    "",
    "Φ25",
    "",
    "range",
    -0.4,
    0.4,
    "",
    "±0.4",
    "mm",
    "numeric",
    "表3",
    6,
  ],
  [
    "GB 1499.1-2024",
    "IP-0613",
    "",
    "",
    "",
    "≤",
    null,
    0.4,
    "",
    "≤0.4",
    "mm",
    "numeric",
    "表3",
    6,
  ],
  [
    "GB 1499.1-2024",
    "IP-0609",
    "",
    "",
    "",
    "≤",
    null,
    4,
    "",
    "≤4",
    "mm",
    "numeric",
    "5.5.1",
    7,
  ],
  [
    "GB 1499.1-2024",
    "IP-0610",
    "",
    "",
    "",
    "≤",
    null,
    0.4,
    "",
    "≤0.4%×总长度",
    "%",
    "numeric",
    "5.5.1",
    7,
  ],
  [
    "GB 1499.1-2024",
    "IP-0598",
    "HPB300",
    "",
    "",
    "≤",
    null,
    0.25,
    "",
    "≤0.25",
    "%",
    "numeric",
    "表5",
    7,
  ],
  [
    "GB 1499.1-2024",
    "IP-0599",
    "HPB300",
    "",
    "",
    "≤",
    null,
    0.55,
    "",
    "≤0.55",
    "%",
    "numeric",
    "表5",
    7,
  ],
  [
    "GB 1499.1-2024",
    "IP-0600",
    "HPB300",
    "",
    "",
    "≤",
    null,
    1.5,
    "",
    "≤1.50",
    "%",
    "numeric",
    "表5",
    7,
  ],
  [
    "GB 1499.1-2024",
    "IP-0601",
    "HPB300",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5",
    7,
  ],
  [
    "GB 1499.1-2024",
    "IP-0602",
    "HPB300",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0150",
    "HRB400E",
    "",
    "",
    "≥",
    16,
    null,
    "",
    "≥16",
    "%",
    "numeric",
    "表6",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0150",
    "HRBF400E",
    "",
    "",
    "≥",
    16,
    null,
    "",
    "≥16",
    "%",
    "numeric",
    "表6",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0150",
    "HRB500E",
    "",
    "",
    "≥",
    15,
    null,
    "",
    "≥15",
    "%",
    "numeric",
    "表6",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0150",
    "HRBF500E",
    "",
    "",
    "≥",
    15,
    null,
    "",
    "≥15",
    "%",
    "numeric",
    "表6",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB400E",
    "Φ28",
    "",
    "eq",
    null,
    null,
    "D=6d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB400E",
    "Φ32",
    "",
    "eq",
    null,
    null,
    "D=6d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB400E",
    "Φ36",
    "",
    "eq",
    null,
    null,
    "D=6d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB400E",
    "Φ40",
    "",
    "eq",
    null,
    null,
    "D=6d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB400E",
    "Φ50",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ6",
    "",
    "eq",
    null,
    null,
    "D=5d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ8",
    "",
    "eq",
    null,
    null,
    "D=5d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ10",
    "",
    "eq",
    null,
    null,
    "D=5d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ12",
    "",
    "eq",
    null,
    null,
    "D=5d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ14",
    "",
    "eq",
    null,
    null,
    "D=5d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ16",
    "",
    "eq",
    null,
    null,
    "D=5d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ18",
    "",
    "eq",
    null,
    null,
    "D=5d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ20",
    "",
    "eq",
    null,
    null,
    "D=5d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ22",
    "",
    "eq",
    null,
    null,
    "D=5d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ25",
    "",
    "eq",
    null,
    null,
    "D=5d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ28",
    "",
    "eq",
    null,
    null,
    "D=6d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ32",
    "",
    "eq",
    null,
    null,
    "D=6d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ36",
    "",
    "eq",
    null,
    null,
    "D=6d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ40",
    "",
    "eq",
    null,
    null,
    "D=6d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF400E",
    "Φ50",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ6",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ8",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ10",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ12",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ14",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ16",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ18",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ20",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ22",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ25",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ28",
    "",
    "eq",
    null,
    null,
    "D=8d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ32",
    "",
    "eq",
    null,
    null,
    "D=8d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ36",
    "",
    "eq",
    null,
    null,
    "D=8d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ40",
    "",
    "eq",
    null,
    null,
    "D=8d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRB500E",
    "Φ50",
    "",
    "eq",
    null,
    null,
    "D=9d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ6",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ8",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ10",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ12",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ14",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ16",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ18",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ20",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ22",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ25",
    "",
    "eq",
    null,
    null,
    "D=7d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ28",
    "",
    "eq",
    null,
    null,
    "D=8d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ32",
    "",
    "eq",
    null,
    null,
    "D=8d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ36",
    "",
    "eq",
    null,
    null,
    "D=8d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ40",
    "",
    "eq",
    null,
    null,
    "D=8d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0152",
    "HRBF500E",
    "Φ50",
    "",
    "eq",
    null,
    null,
    "D=9d",
    "",
    "",
    "string",
    "表7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ6",
    "",
    "≤",
    null,
    1.8,
    "",
    "≤1.8",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ8",
    "",
    "≤",
    null,
    2.5,
    "",
    "≤2.5",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ10",
    "",
    "≤",
    null,
    3.1,
    "",
    "≤3.1",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ12",
    "",
    "≤",
    null,
    3.7,
    "",
    "≤3.7",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ14",
    "",
    "≤",
    null,
    4.3,
    "",
    "≤4.3",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ16",
    "",
    "≤",
    null,
    5,
    "",
    "≤5.0",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ18",
    "",
    "≤",
    null,
    5.6,
    "",
    "≤5.6",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ20",
    "",
    "≤",
    null,
    6.2,
    "",
    "≤6.2",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ22",
    "",
    "≤",
    null,
    6.8,
    "",
    "≤6.8",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ25",
    "",
    "≤",
    null,
    7.7,
    "",
    "≤7.7",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ28",
    "",
    "≤",
    null,
    8.6,
    "",
    "≤8.6",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ32",
    "",
    "≤",
    null,
    9.9,
    "",
    "≤9.9",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ36",
    "",
    "≤",
    null,
    11.1,
    "",
    "≤11.1",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ40",
    "",
    "≤",
    null,
    12.4,
    "",
    "≤12.4",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "Φ50",
    "",
    "≤",
    null,
    15.5,
    "",
    "≤15.5",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0614",
    "",
    "Φ6",
    "",
    "range",
    -0.3,
    0.3,
    "",
    "±0.3",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0614",
    "",
    "Φ22",
    "",
    "range",
    -0.5,
    0.5,
    "",
    "±0.5",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0614",
    "",
    "Φ40",
    "",
    "range",
    -0.7,
    0.7,
    "",
    "±0.7",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0614",
    "",
    "Φ50",
    "",
    "range",
    -0.8,
    0.8,
    "",
    "±0.8",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0615",
    "",
    "Φ6",
    "",
    "range",
    -0.3,
    0.3,
    "",
    "±0.3",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0615",
    "",
    "Φ50",
    "",
    "range",
    -1.2,
    1.2,
    "",
    "±1.2",
    "mm",
    "numeric",
    "表3",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ6",
    "",
    "≥",
    0.055,
    null,
    "0.055",
    "≥0.055",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ8",
    "",
    "≥",
    0.055,
    null,
    "0.055",
    "≥0.055",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ10",
    "",
    "≥",
    0.055,
    null,
    "0.055",
    "≥0.055",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ12",
    "",
    "≥",
    0.055,
    null,
    "0.055",
    "≥0.055",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ14",
    "",
    "≥",
    0.06,
    null,
    "0.060",
    "≥0.060",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ16",
    "",
    "≥",
    0.06,
    null,
    "0.060",
    "≥0.060",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ18",
    "",
    "≥",
    0.065,
    null,
    "0.065",
    "≥0.065",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ20",
    "",
    "≥",
    0.065,
    null,
    "0.065",
    "≥0.065",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ22",
    "",
    "≥",
    0.065,
    null,
    "0.065",
    "≥0.065",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ25",
    "",
    "≥",
    0.065,
    null,
    "0.065",
    "≥0.065",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ28",
    "",
    "≥",
    0.065,
    null,
    "0.065",
    "≥0.065",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ32",
    "",
    "≥",
    0.065,
    null,
    "0.065",
    "≥0.065",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ36",
    "",
    "≥",
    0.065,
    null,
    "0.065",
    "≥0.065",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ40",
    "",
    "≥",
    0.065,
    null,
    "0.065",
    "≥0.065",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0605",
    "",
    "Φ50",
    "",
    "≥",
    0.065,
    null,
    "0.065",
    "≥0.065",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0619",
    "",
    "",
    "",
    "≥",
    45,
    null,
    "",
    "≥45",
    "°",
    "numeric",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0618",
    "",
    "",
    "",
    "≤",
    null,
    null,
    "0.7d",
    "≤0.7d",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0620",
    "",
    "",
    "",
    "≥",
    45,
    null,
    "",
    "≥45",
    "°",
    "numeric",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0617",
    "",
    "",
    "",
    "≤",
    null,
    null,
    "0.2×公称周长",
    "≤0.2×公称周长",
    "",
    "string",
    "5.3.1",
    7,
  ],
  [
    "GB 1499.2-2024",
    "IP-0609",
    "",
    "",
    "",
    "≤",
    null,
    4,
    "",
    "≤4",
    "mm",
    "numeric",
    "5.5.1",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0610",
    "",
    "",
    "",
    "≤",
    null,
    0.4,
    "",
    "≤0.4%×总长度",
    "%",
    "numeric",
    "5.5.1",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0598",
    "HRB400",
    "",
    "",
    "≤",
    null,
    0.25,
    "",
    "≤0.25",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0598",
    "HRBF400",
    "",
    "",
    "≤",
    null,
    0.25,
    "",
    "≤0.25",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0598",
    "HRB400E",
    "",
    "",
    "≤",
    null,
    0.25,
    "",
    "≤0.25",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0598",
    "HRBF400E",
    "",
    "",
    "≤",
    null,
    0.25,
    "",
    "≤0.25",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0599",
    "HRB400",
    "",
    "",
    "≤",
    null,
    0.8,
    "",
    "≤0.80",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0599",
    "HRBF400",
    "",
    "",
    "≤",
    null,
    0.8,
    "",
    "≤0.80",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0599",
    "HRB400E",
    "",
    "",
    "≤",
    null,
    0.8,
    "",
    "≤0.80",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0599",
    "HRBF400E",
    "",
    "",
    "≤",
    null,
    0.8,
    "",
    "≤0.80",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0600",
    "HRB400",
    "",
    "",
    "≤",
    null,
    1.6,
    "",
    "≤1.60",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0600",
    "HRBF400",
    "",
    "",
    "≤",
    null,
    1.6,
    "",
    "≤1.60",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0600",
    "HRB400E",
    "",
    "",
    "≤",
    null,
    1.6,
    "",
    "≤1.60",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0600",
    "HRBF400E",
    "",
    "",
    "≤",
    null,
    1.6,
    "",
    "≤1.60",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0601",
    "HRB400",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0601",
    "HRBF400",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0601",
    "HRB400E",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0601",
    "HRBF400E",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0602",
    "HRB400",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0602",
    "HRBF400",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0602",
    "HRB400E",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0602",
    "HRBF400E",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0603",
    "HRB400",
    "",
    "",
    "≤",
    null,
    0.54,
    "",
    "≤0.54",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0603",
    "HRBF400",
    "",
    "",
    "≤",
    null,
    0.54,
    "",
    "≤0.54",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0603",
    "HRB400E",
    "",
    "",
    "≤",
    null,
    0.54,
    "",
    "≤0.54",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0603",
    "HRBF400E",
    "",
    "",
    "≤",
    null,
    0.54,
    "",
    "≤0.54",
    "%",
    "numeric",
    "表5",
    9,
  ],
  [
    "GB 1499.2-2024",
    "IP-0598",
    "HRB500",
    "",
    "",
    "≤",
    null,
    0.25,
    "",
    "≤0.25",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0598",
    "HRBF500",
    "",
    "",
    "≤",
    null,
    0.25,
    "",
    "≤0.25",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0598",
    "HRB500E",
    "",
    "",
    "≤",
    null,
    0.25,
    "",
    "≤0.25",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0598",
    "HRBF500E",
    "",
    "",
    "≤",
    null,
    0.25,
    "",
    "≤0.25",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0599",
    "HRB500",
    "",
    "",
    "≤",
    null,
    0.8,
    "",
    "≤0.80",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0599",
    "HRBF500",
    "",
    "",
    "≤",
    null,
    0.8,
    "",
    "≤0.80",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0599",
    "HRB500E",
    "",
    "",
    "≤",
    null,
    0.8,
    "",
    "≤0.80",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0599",
    "HRBF500E",
    "",
    "",
    "≤",
    null,
    0.8,
    "",
    "≤0.80",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0600",
    "HRB500",
    "",
    "",
    "≤",
    null,
    1.6,
    "",
    "≤1.60",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0600",
    "HRBF500",
    "",
    "",
    "≤",
    null,
    1.6,
    "",
    "≤1.60",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0600",
    "HRB500E",
    "",
    "",
    "≤",
    null,
    1.6,
    "",
    "≤1.60",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0600",
    "HRBF500E",
    "",
    "",
    "≤",
    null,
    1.6,
    "",
    "≤1.60",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0601",
    "HRB500",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0601",
    "HRBF500",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0601",
    "HRB500E",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0601",
    "HRBF500E",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0602",
    "HRB500",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0602",
    "HRBF500",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0602",
    "HRB500E",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0602",
    "HRBF500E",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0603",
    "HRB500",
    "",
    "",
    "≤",
    null,
    0.55,
    "",
    "≤0.55",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0603",
    "HRBF500",
    "",
    "",
    "≤",
    null,
    0.55,
    "",
    "≤0.55",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0603",
    "HRB500E",
    "",
    "",
    "≤",
    null,
    0.55,
    "",
    "≤0.55",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0603",
    "HRBF500E",
    "",
    "",
    "≤",
    null,
    0.55,
    "",
    "≤0.55",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0598",
    "HRB600",
    "",
    "",
    "≤",
    null,
    0.28,
    "",
    "≤0.28",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0603",
    "HRB600",
    "",
    "",
    "≤",
    null,
    0.58,
    "",
    "≤0.58",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0599",
    "HRB600",
    "",
    "",
    "≤",
    null,
    0.8,
    "",
    "≤0.80",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0600",
    "HRB600",
    "",
    "",
    "≤",
    null,
    1.6,
    "",
    "≤1.60",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0601",
    "HRB600",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0602",
    "HRB600",
    "",
    "",
    "≤",
    null,
    0.045,
    "",
    "≤0.045",
    "%",
    "numeric",
    "表5(续)",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0604",
    "",
    "",
    "",
    "≤",
    null,
    0.012,
    "",
    "≤0.012",
    "%",
    "numeric",
    "6.2.3",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0603",
    "",
    "",
    "",
    "≤",
    null,
    0.03,
    "",
    "≤+0.03",
    "%",
    "numeric",
    "6.2.4",
    10,
  ],
  [
    "GB 1499.2-2024",
    "IP-0606",
    "HRBF400",
    "",
    "",
    "≥",
    9,
    null,
    "",
    "≥9",
    "级",
    "numeric",
    "6.7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0606",
    "HRBF400E",
    "",
    "",
    "≥",
    9,
    null,
    "",
    "≥9",
    "级",
    "numeric",
    "6.7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0606",
    "HRBF500",
    "",
    "",
    "≥",
    9,
    null,
    "",
    "≥9",
    "级",
    "numeric",
    "6.7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0606",
    "HRBF500E",
    "",
    "",
    "≥",
    9,
    null,
    "",
    "≥9",
    "级",
    "numeric",
    "6.7",
    11,
  ],
  [
    "GB 1499.2-2024",
    "IP-0607",
    "",
    "",
    "",
    "eq",
    null,
    null,
    "铁素体+珠光体（基圆无回火马氏体）",
    "",
    "",
    "string",
    "6.8",
    12,
  ],
  [
    "GB 1499.2-2024",
    "IP-0608",
    "",
    "",
    "",
    "≤",
    null,
    40,
    "",
    "≤40",
    "HV",
    "numeric",
    "B.2.3",
    18,
  ],
  [
    "GB 1499.2-2024",
    "IP-0103",
    "",
    "",
    "",
    "eq",
    null,
    null,
    "按GB/T 28900 检验并提供疲劳性能检验报告",
    "",
    "",
    "string",
    "6.5",
    11,
  ],
  [
    "GB/T 20065-2016",
    "IP-0602",
    "",
    "",
    "",
    "≤",
    null,
    0.035,
    "",
    "≤0.035",
    "%",
    "numeric",
    "7.1.1",
    7,
  ],
  [
    "GB/T 20065-2016",
    "IP-0601",
    "",
    "",
    "",
    "≤",
    null,
    0.035,
    "",
    "≤0.035",
    "%",
    "numeric",
    "7.1.1",
    7,
  ],
  [
    "GB/T 20065-2016",
    "IP-0609",
    "",
    "",
    "",
    "≤",
    null,
    4,
    "",
    "≤4",
    "mm",
    "numeric",
    "6.6.1",
    6,
  ],
  [
    "GB/T 20065-2016",
    "IP-0610",
    "",
    "",
    "",
    "≤",
    null,
    0.4,
    "",
    "≤0.4%×总长度",
    "%",
    "numeric",
    "6.6.1",
    6,
  ],
  [
    "GB/T 20065-2016",
    "IP-0153",
    "",
    "",
    "",
    "range",
    -4,
    4,
    "",
    "±4",
    "%",
    "numeric",
    "6.7.2",
    6,
  ],
  [
    "GB/T 20065-2016",
    "IP-0611",
    "PSB1080",
    "",
    "",
    "≤",
    null,
    2,
    "",
    "≤2.0",
    "级",
    "numeric",
    "7.5",
    7,
  ],
  [
    "GB/T 20065-2016",
    "IP-0611",
    "PSB1200",
    "",
    "",
    "≤",
    null,
    2,
    "",
    "≤2.0",
    "级",
    "numeric",
    "7.5",
    7,
  ],
  [
    "GB/T 20065-2016",
    "IP-0103",
    "",
    "",
    "",
    "eq",
    null,
    null,
    "2×10^6 次循环 0.7Fm～(0.7Fm+Fr) 不断裂",
    "",
    "",
    "string",
    "8.4.2",
    8,
  ],
];

// 搭车触碰行判定（快照/现库两态通用；触碰 = HF-1 删 7+1 / 留 2 补键 +
// HF-2 回填 9 + HF-3 随 HF-1 + HF-4 订正 8 + HF-5 补注记 2，快照中共 29 行）
const isTouched = (r: Row): boolean => {
  const std = r.judgment_standard_code as string;
  const param = r.inspection_parameter_code as string;
  if (std === "GB 1499.1-2024") {
    return (param === "IP-0086" || param === "IP-0150") && r.clause === "表6"; // HF-5
  }
  if (std !== "GB 1499.2-2024") return false;
  if (r.clause === "") return true; // HF-1：草稿行（快照态；删 7 / 留 2 补键）
  if (param === "IP-0151") return true; // HF-2（草稿行已在上面命中）
  if (param === "IP-0559" || param === "IP-0560") return true; // HF-3/HF-4
  if (param === "IP-0153" && r.spec === "Φ6~12") return true; // HF-1 同键 dup 删 + 留存行补键
  if (param === "IP-0152" && r.brand === "HRB400E" && r.spec === "Φ6~25") {
    return true; // HF-1 留存行补键（现库态 clause 已非空）
  }
  return false;
};

// *_i18n 孪生键（refdata-i18n 五语批 2026-12-29）是增补翻译元数据，非行内容；
// 零漂移护栏盯基列，剥离后基列漂移照样红
const stripI18n = (r: Row | undefined) =>
  r
    ? Object.fromEntries(Object.entries(r).filter(([k]) => !k.endsWith("_i18n")))
    : undefined;

// 键序列化（深等多重集比较用；键序无关；*_i18n 孪生键剥离见 stripI18n 注）
const canonical = (r: Row): string =>
  JSON.stringify(
    r,
    Object.keys(r)
      .filter((k) => !k.endsWith("_i18n"))
      .sort(),
  );

describe("rebar surface import T3: 185 new rows terminal facets", () => {
  const stdCount = (std: string) =>
    techReqs.filter((r) => r.judgment_standard_code === std).length;

  it("total pinned 1299; snapshot 413 − 8 hitchfix + 批AG 骨料单行 + 三部批 35 + CE7 1596×29 + 批21372×3 + 批R4 18046×5 + 批R5 13544×5 + 批R6 21144×8 + 批R7 50119×4 + 批R8 11945×5 + 批R9 25779×3 + 批R10 18243×3 + 批R11 864×6 + 批R12 25181×10 + 批R13 5101×5+11968×16 + 批R14 18242×38 + 批R15 13788×31 + MgO 批 IP-0678/0679×10 镜像×2=20 + 批R16 13545×4+26538×7 + 批R25 494×34 + 批R26 107×6 + 批R27 55030×9 + 批R28 51003×61 + 批R29 8076×8 + 批R30 51003×10 + 批R32 107×11批R34 12952×9批R34批2 18173.1×68批R34批3 18445×23批R34批4 19250×58批R34批5 23445×43批R34批6 23457×2=73+54批R34批7 984×30批R34批8 18242×33批R34批9 18173.2×10批R34批10 18173.3×11批R34批11 175细度×2批R34批12 14685碎石×6批R34批13 18046矿渣粉×11批R34批14 25181保水率×12批R34批15 21144吸水率×3批R34人裁1 14684/14685 TR×4批R35 缺导入修复批 5101×5+11968×10+JGJ63×9+18046×1+25181×9=34（负差=快照后净增 862 + 批R37b 23439×11=873 + 批R37c 终凝×1=874 + 批R38 7=881 + 批R39 1=882 + 批R40 4=886 + 批R44 三面 17431.1筒压×21+18046氯离子×1+8076经时变化量×5=27 → 913 + 批R45 防水域缺导入 GB 50208×13+GB/T 326×1=14 → 927 + 批R47 砂浆保塑时间 GB/T 25181 表9×5 → 932 + 批R50 下垂度 GB 50208 表A.3.2×2 → 934 + 批R52 JC/T 746-2023 承载力 IP-0090×9 → 943 + 批R54 密封胶 JC/T 483-2022 表3 IP-0023×6 → 949 + 批R55 墙板 JG/T 169-2016 表6 四参数×19 → 968 + 2026-12-02 水泥域维度重排批 GB 175 细度 2→7 ×5 → 973；同日规格轴批 分段逐档展开 +195 → 1299）", () => {
    expect(snapshot.length).toBe(413);
    expect(techReqs.length).toBe(seedCounts.technical_requirements.total);
    expect(snapshot.length - techReqs.length).toBe(-1168); // 批R36 净导入 ×9 → −862；批R37b TR×11 → −873；批R37c 终凝×1 → −874；批R38 轻集料4+烧结瓦3 → −881；批R39 跨标委托 IP-0587 ×1 → −882；批R40 描述性行 ×4 → −886；批R44 三面 17431.1筒压×21+18046氯离子×1+8076经时变化量×5=27 → −913；批R45 防水域缺导入 GB 50208×13+GB/T 326×1=14 → −927；批R47 砂浆保塑时间 GB/T 25181 表9×5 → −932；批R50 下垂度 GB 50208 表A.3.2 垂直/水平×2 → −934；批R52 JC/T 746-2023 承载力表3 IP-0090×9（常量 6+公式档 3）→ −943；批R54 JC/T 483-2022 表3 IP-0023×6（Q+G 全导）→ −949；批R55 JG/T 169-2016 表6 四参数×19（抗冲击1+抗弯4+吊挂力1+面密度13）→ −968；2026-12-02 维度重排批细度 2→7 → −973；同日规格轴批 分段逐档展开 1499.1+15/1499.2+180 → −1168
    // 三部：旧 8/79/20 + 新 11/109/9 − 搭车删 0/8/0（规格轴批逐档展开 1499.1 19→34 / 1499.2 180→360）
    expect(stdCount("GB 1499.1-2024")).toBe(34); // 规格轴批 +15（分段逐档展开）
    expect(stdCount("GB 1499.2-2024")).toBe(360); // 规格轴批 +180（分段逐档展开）
    expect(stdCount("GB/T 20065-2016")).toBe(29);
    expect(stdCount("GB 13788-2024")).toBe(31); // 批R15：挂账 33 解锁，表2 整表解码 + 松弛/反复弯曲 web 独证
    expect(stdCount("GB/T 13545 - 2014")).toBe(4); // 批R16：表3 四级平均值行（在册码带空格）
    expect(stdCount("GB/T 26538-2011")).toBe(7); // 批R16：表3 五级平均值 + 表5 吸水率两行
    expect(stdCount("JG/T 494-2016")).toBe(34); // 批R25：挂账 89 收口，表1 级配区间行+表2/3/4/5
    // 三部：旧 8/79/20 + 新 11/109/9 − 搭车删 0/8/0（规格轴批逐档展开 1499.1 19→34 / 1499.2 180→360）
    expect(stdCount("GB 1499.1-2024")).toBe(34); // 规格轴批 +15（分段逐档展开）
    expect(stdCount("GB 1499.2-2024")).toBe(360); // 规格轴批 +180（分段逐档展开）
    expect(stdCount("GB/T 20065-2016")).toBe(29);
    expect(stdCount("GB 13788-2024")).toBe(31); // 批R15：挂账 33 解锁，表2 整表解码 + 松弛/反复弯曲 web 独证
    expect(stdCount("GB/T 13545 - 2014")).toBe(4); // 批R16：表3 四级平均值行（在册码带空格）
    expect(stdCount("GB/T 26538-2011")).toBe(7); // 批R16：表3 五级平均值 + 表5 吸水率两行
    // 其余标准零触碰（对快照逐 std 对平；三部已单独钉死跳过；批AG 14685-2022
    // 触碰 +1（IP-0177 表观密度），单独钉死见 cement-surface-import 同名 pin）
    const rebarStds = new Set([
      "GB 1499.1-2024",
      "GB 1499.2-2024",
      "GB/T 20065-2016",
      "GB 13788-2024", // 批R15: 31 行新标单独钉死见 r15-13788-techreq.test.ts（新 test 文件另批建）
      "GB/T 13545 - 2014", // 批R16: 4 行新标（表3 四级，在册码带空格；本批内已单独钉死）
      "GB/T 26538-2011", // 批R16: 7 行新标（表3 五级 + 表5 吸水率；本批内已单独钉死）
      "JG/T 494-2016", // 批R25: 34 行新标单独钉死见 r25-494-techreq.test.ts
      "JGJ 107-2016", // 批R26+R32: 17 行（R26 翻案三面 11 行续入）单独钉死见 R32-107-techreq.test.ts
      "GB 55030-2022", // 批R27: 9 行新标单独钉死见 R27-55030-techreq.test.ts
      "GB/T 51003-2014", // 批R28: 61 行新标单独钉死见 R28-51003-techreq.test.ts
      "GB 8076-2008", // 批R29: 8 行新标单独钉死见 R29-8076-techreq.test.ts
      "GB/T 14685-2022",
      "TB 10424-2018",
      "TB∕T 3275-2018",
      "GB/T 1596-2017", // CE7: 29 行单独钉死见 cement-surface-import
      "GB/T 21372-2024", // 批21372: 3 行新标单独钉死见 clinker-21372-techreq.test.ts
      "GB/T 18046-2017", // 批R4: 5 行新标单独钉死见 slag-18046-techreq.test.ts
      "GB/T 13544-2011", // 批R5: 5 行新标单独钉死见 brick-13544-techreq.test.ts
      "GB/T 21144-2023", // 批R6: 8 行新标单独钉死见 concrete-brick-21144-techreq.test.ts
      "GB 50119-2013", // 批R7: 4 行新标单独钉死见 admixture-app-50119-techreq.test.ts
      "GB/T 11945-2019", // 批R8: 5 行新标单独钉死见 sand-lime-brick-11945-techreq.test.ts
      "GB/T 25779 - 2010", // 批R9: 3 行新标单独钉死见 loadbearing-brick-25779-techreq.test.ts（在册码带空格）
      "GB18243-2008", // 批R10: 3 行新标单独钉死见 membrane-18243-techreq.test.ts（在册码无空格）
      "JC/T 864-2023", // 批R11: 6 行新标单独钉死见 membrane-864-techreq.test.ts（在册码=语料形）
      "GB/T 25181-2019", // 批R12: 10 行新标单独钉死见 mortar-25181-techreq.test.ts
      "GB/T 5101-2017", // 批R13: 5 行新标单独钉死见 brick-r13-5101-11968-techreq.test.ts
      "GB/T 11968-2020", // 批R13: 16 行新标同上（双标同批）
      "GB/T 18242-2025", // 批R14: 38 行新标单独钉死见 wp-r14-18242-techreq.test.ts
      "GB 175-2023", // MgO 批 2026-11-25: IP-0678/0679 ×8 镜像 +16，单独钉死见 cement-surface-import（GB 175 档 58→74）
      "JC/T 600-2010", // MgO 批: ×1 镜像 +2，cement-surface-import 同批钉（在册码 2010 非 2011）
      "GB/T 200-2025", // MgO 批: ×1 镜像 +2，cement-surface-import 同批钉
      "GB 12952-2011", // 批R34: 9 行新标单独钉死见 批R34-12952-techreq.test.ts
      "GB 18173.1-2012", // 批R34批2: 68 行新标单独钉死见 批R34-批2-18173.1-techreq.test.ts
      "GB 18445-2012", // 批R34批3: 23 行新标（涂料 13+防水剂 10）单独钉死见 批R34-批3-18445-{a,b}-techreq.test.ts
      "GB/T 19250-2013", // 批R34批4: 58 行新标单独钉死见 批R34-批4-19250-techreq.test.ts
      "GB/T 23445-2009", // 批R34批5: 43 行新标单独钉死见 批R34-批5-23445-techreq.test.ts
      "GB/T 23457-2025", // 批R34批6: 73 行新标单独钉死见 批R34-批6-23457-2025-techreq.test.ts
      "GB/T 23457-2017", // 批R34批6: 54 行新标单独钉死见 批R34-批6-23457-2017-techreq.test.ts
      "JC/T 984-2011", // 批R34批7: 30 行新标单独钉死见 批R34-批7-984-techreq.test.ts
      "GB 18242-2008", // 批R34批8: 33 行新标单独钉死见 批R34-批8-18242-techreq.test.ts（带空格码；legacy 无空格码历史行在快照内零触碰）
      "GB/T 18173.2-2014", // 批R34批9: 10 行新标单独钉死见 批R34-批9-18173-techreq.test.ts（可自洽面）
      "GB/T 18173.3-2014", // 批R34批10: 11 行新标单独钉死见 批R34-批10-18173-techreq.test.ts（表2/表3 可自洽面）
      "GB/T 14684-2022", // 批R34人裁1: +IP-0749 §6.7×1（14684 计数脱离快照；cement-surface-import 同批钉 12）
      "GB/T 14685-2022", // 批R34人裁1: +IP-0750 表6×3（14685 计数脱离快照；cement-surface-import 同批钉 11）
      "JGJ 63-2006", // 批R35: 9 行新标单独钉死见 批R35-missing-import-techreq.test.ts
      "GB/T 23439-2017", // 批R37b: 11 行新标（膨胀剂 tech-req 判定面）单独钉死见 批R37b-23439-techreq.test.ts
      "GB/T 17431.1-2010", // 批R38: 4 行新标（轻集料粒型/软化系数）单独钉死见 tech-req-guard-r38-17431
      "GB/T 21149-2019", // 批R38: 3 行新标（烧结瓦抗弯曲性能）单独钉死见 tech-req-guard-r38-21149
      "GB 50208-2011", // 批R45: 13 行新标（防水域缺导入收口，快照零行）单独钉死见 批R45 面B 段
      "GB/T 326-2007", // 批R45: 1 行新标（IP-0015 耐热度 string eq，快照零行）
      "JC/T 746-2023", // 批R52: 9 行新标（承载力表3 IP-0090，快照零行）单独钉死见 R52-JC-T746-2023-bearing-IP0090-746-techreq.test.ts
      "JC/T 483-2022", // 批R54: 6 行新标（密封胶表3 IP-0023，快照零行）单独钉死见 R54-JCT483-2022-tensile-adhesion-IP0023-483-techreq.test.ts
      "JG/T 169-2016", // 批R55: 19 行新标（墙板表6 四参数，快照零行）单独钉死见 R55-JGT169-2016-wallboard-four-params-169-techreq.test.ts
    ]);
    const stds = new Set([
      ...snapshot.map((r) => r.judgment_standard_code as string),
      ...techReqs.map((r) => r.judgment_standard_code as string),
    ]);
    for (const s of stds) {
      if (rebarStds.has(s)) continue;
      expect(
        techReqs.filter((r) => r.judgment_standard_code === s).length,
        `std ${s} count`,
      ).toBe(snapshot.filter((r) => r.judgment_standard_code === s).length);
    }
  });

  // 2026-12-02 钢筋域维度重排批（用户裁）：P2 本体行 model 填类别——锚谓词随批
  // 从 model==="" 换 model=牌号族类别映射（brand="" 行映射仍为 ""，不受扰）。
  it("each of the 185 new rows matches the pinned key facets exactly once", () => {
    expect(EXPECTED_NEW_ROWS.length).toBe(185);
    for (const t of EXPECTED_NEW_ROWS) {
      const [
        std,
        param,
        brand,
        spec,
        grade,
        comp,
        min,
        max,
        target,
        expr,
        unit,
        vt,
        clause,
        page,
      ] = t;
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === std &&
          r.inspection_parameter_code === param &&
          r.brand === brand &&
          r.spec === spec &&
          r.grade === grade &&
          r.model === "" &&
          r.sieve === "" &&
          r.inspection_object_code === "OBJ-SP01-P2",
      );
      const label = `${std}/${param}/brand=${brand}/spec=${spec}`;
      expect(hits.length, `${label} must appear exactly once`).toBe(1);
      const row = hits[0]!;
      expect(row.comparison, `${label} comparison`).toBe(comp);
      expect(row.min_value, `${label} min_value`).toBe(min);
      expect(row.max_value, `${label} max_value`).toBe(max);
      expect(row.target_value, `${label} target_value`).toBe(target);
      expect(row.expression, `${label} expression`).toBe(expr);
      expect(row.unit, `${label} unit`).toBe(unit);
      expect(row.value_type, `${label} value_type`).toBe(vt);
      expect(row.clause, `${label} clause`).toBe(clause);
      expect(row.source_page, `${label} source_page`).toBe(page);
      expect(
        String(row.remark ?? "").length,
        `${label} remark non-empty`,
      ).toBeGreaterThan(0);
    }
  });

  it("2026-12-02 规格轴批：IP-0428 定尺/倍尺条件行迁 conditions 轴（spec 归空，限值不动）", () => {
    // 原 EXPECTED_NEW_ROWS 三行 spec=定尺交货/定尺倍尺交货 元组随批退役——
    // 迁移后 spec='' 且 conditions 承接，元组 14 键无法与同键空 spec 行区分，
    // 改立本钉。限值/条款面逐字保持（迁移只动 spec→conditions 两列 + remark 批记）。
    const mig = techReqs.filter(
      (r) =>
        r.inspection_parameter_code === "IP-0428" &&
        ["定尺交货", "定尺/倍尺交货"].includes(String(r.conditions)),
    );
    expect(mig.length).toBe(3);
    for (const r of mig) {
      expect(r.spec).toBe("");
      expect(r.brand).toBe("");
      expect(r.remark).toContain("规格轴条件迁移批");
    }
    const a = mig.find((r) => r.judgment_standard_code === "GB 1499.1-2024");
    expect(a!.conditions).toBe("定尺交货");
    expect(a!.comparison).toBe("range");
    expect(a!.min_value).toBe(-50);
    expect(a!.max_value).toBe(50);
    expect(a!.expression).toBe("±50");
    expect(a!.unit).toBe("mm");
    expect(a!.clause).toBe("5.4.1");
    expect(a!.source_page).toBe(6);
    const b = mig.find((r) => r.judgment_standard_code === "GB 1499.2-2024");
    expect(b!.conditions).toBe("定尺交货");
    expect(b!.max_value).toBe(50);
    expect(b!.clause).toBe("5.4.1");
    expect(b!.source_page).toBe(9);
    const c = mig.find((r) => r.judgment_standard_code === "GB/T 20065-2016");
    expect(c!.conditions).toBe("定尺/倍尺交货");
    expect(c!.min_value).toBe(0);
    expect(c!.max_value).toBe(20);
    expect(c!.expression).toBe("0~+20");
    expect(c!.clause).toBe("6.5.2");
  });

  it("12 key rows pinned full-value (逐值抽锚，含三冲突/疲劳形状/推导链留痕)", () => {
    // GB 1499.1-2024/IP-0612/表3/Φ6
    {
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === "GB 1499.1-2024" &&
          r.inspection_parameter_code === "IP-0612" &&
          r.spec === "Φ6",
      );
      expect(hits.length, "GB 1499.1-2024/IP-0612/表3/Φ6 anchor unique").toBe(1);
      expect(stripI18n(hits[0])).toEqual({
        inspection_object_code: "OBJ-SP01-P2",
        inspection_parameter_code: "IP-0612",
        judgment_standard_code: "GB 1499.1-2024",
        conditions: "",
        value_type: "numeric",
        min_value: -0.3,
        max_value: 0.3,
        target_value: "",
        expression: "±0.3",
        unit: "mm",
        comparison: "range",
        judgment_mode: "automatic",
        verification_status: "verified",
        clause: "表3",
        source_page: 6,
        source_hash: "e766e664534c5f6f",
        brand: "",
        model: "",
        grade: "",
        spec: "Φ6",
        sieve: "",
        remark:
          "表3 直径允许偏差；原表带 ± 归一 range；OCR 分档行错位（14/16 边界归属待原文）；MED 人看闸；2026-12-02 规格轴逐档展开批：原 spec=Φ6~14 按公称直径档展开（运行时 spec 严格等值匹配，样品选实值直径即命中）",
        sort_order: 2184,
        created_at: "2026-11-16T06:23:35.559Z",
        updated_at: "2026-11-16T06:23:35.559Z",
      });
    }
    // GB 1499.2-2024/IP-0152/表7/Φ28
    {
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === "GB 1499.2-2024" &&
          r.inspection_parameter_code === "IP-0152" &&
          r.brand === "HRB400E" &&
          r.spec === "Φ28",
      );
      expect(hits.length, "GB 1499.2-2024/IP-0152/表7/Φ28 anchor unique").toBe(1);
      expect(stripI18n(hits[0])).toEqual({
        inspection_object_code: "OBJ-SP01-P2",
        inspection_parameter_code: "IP-0152",
        judgment_standard_code: "GB 1499.2-2024",
        conditions: "",
        value_type: "string",
        min_value: null,
        max_value: null,
        target_value: "D=6d",
        expression: "",
        unit: "",
        comparison: "eq",
        judgment_mode: "automatic",
        verification_status: "verified",
        clause: "表7",
        source_page: 11,
        source_hash: "ffe880ebafca8ccf",
        brand: "HRB400E",
        model: "",
        grade: "",
        spec: "Φ28",
        sieve: "",
        remark:
          "反向弯曲（6.4.2.1 仅 E 牌号）；判定基准：反弯后受弯曲部位表面不应产生裂纹；D=表7 弯曲压头直径+1d（6.4.2.2）；7.2.3 时效工艺（100℃±10℃ 保温≥30min 后反弯 20°，出厂准许室温直接反弯，仲裁检验须时效后）；eq/string；2026-12-02 规格轴逐档展开批：原 spec=Φ28~40 按公称直径档展开（运行时 spec 严格等值匹配，样品选实值直径即命中）",
        sort_order: 2334,
        created_at: "2026-11-16T06:23:35.559Z",
        updated_at: "2026-11-16T06:23:35.559Z",
      });
    }
    // GB 1499.2-2024/IP-0599/表5
    {
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === "GB 1499.2-2024" &&
          r.inspection_parameter_code === "IP-0599" &&
          r.brand === "HRB400" &&
          r.clause === "表5",
      );
      expect(hits.length, "GB 1499.2-2024/IP-0599/表5 anchor unique").toBe(1);
      expect(stripI18n(hits[0])).toEqual({
        inspection_object_code: "OBJ-SP01-P2",
        inspection_parameter_code: "IP-0599",
        judgment_standard_code: "GB 1499.2-2024",
        conditions: "",
        value_type: "numeric",
        min_value: null,
        max_value: 0.8,
        target_value: "",
        expression: "≤0.80",
        unit: "%",
        comparison: "≤",
        judgment_mode: "automatic",
        verification_status: "verified",
        clause: "表5",
        source_page: 9,
        source_hash: "e1c768d3b5be3378",
        brand: "HRB400",
        model: "",
        grade: "",
        spec: "",
        sieve: "",
        remark:
          "表5 400 组；Si dump 三组一致读 0.80（2018 版对照 0.80），gap 报告读 0.55——dump 为准；MED 人看闸",
        sort_order: 2794,
        created_at: "2026-11-16T06:23:35.559Z",
        updated_at: "2026-11-16T06:23:35.559Z",
      });
    }
    // GB 1499.2-2024/IP-0617/表3/Φ50
    {
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === "GB 1499.2-2024" &&
          r.inspection_parameter_code === "IP-0617" &&
          r.spec === "Φ50",
      );
      expect(hits.length, "GB 1499.2-2024/IP-0617/表3/Φ50 anchor unique").toBe(1);
      expect(stripI18n(hits[0])).toEqual({
        inspection_object_code: "OBJ-SP01-P2",
        inspection_parameter_code: "IP-0617",
        judgment_standard_code: "GB 1499.2-2024",
        conditions: "",
        value_type: "numeric",
        min_value: null,
        max_value: 15.5,
        target_value: "",
        expression: "≤15.5",
        unit: "mm",
        comparison: "≤",
        judgment_mode: "automatic",
        verification_status: "verified",
        clause: "表3",
        source_page: 7,
        source_hash: "0682d92b969bfdf4",
        brand: "",
        model: "",
        grade: "",
        spec: "Φ50",
        sieve: "",
        remark: "表3 横肋末端最大间隙（=公称周长10%弦长）；MED 人看闸",
        sort_order: 2584,
        created_at: "2026-11-16T06:23:35.559Z",
        updated_at: "2026-11-16T06:23:35.559Z",
      });
    }
    // GB 1499.2-2024/IP-0605/5.3.1/Φ6
    {
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === "GB 1499.2-2024" &&
          r.inspection_parameter_code === "IP-0605" &&
          r.spec === "Φ6",
      );
      expect(hits.length, "GB 1499.2-2024/IP-0605/5.3.1/Φ6 anchor unique").toBe(1);
      expect(stripI18n(hits[0])).toEqual({
        inspection_object_code: "OBJ-SP01-P2",
        inspection_parameter_code: "IP-0605",
        judgment_standard_code: "GB 1499.2-2024",
        conditions: "",
        value_type: "string",
        min_value: 0.055,
        max_value: null,
        target_value: "0.055",
        expression: "≥0.055",
        unit: "",
        comparison: "≥",
        judgment_mode: "manual",
        verification_status: "verified",
        clause: "5.3.1",
        source_page: 7,
        source_hash: "6b4b8c1aebc65395",
        brand: "",
        model: "",
        grade: "",
        spec: "Φ6",
        sieve: "",
        remark:
          "5.3.1-e) 相对肋面积；字典无单位（unit=None）→ string 手判；计算式附录A（资料性）不碍限值入面；2026-12-02 规格轴逐档展开批：原 spec=Φ≤12 按公称直径档展开（运行时 spec 严格等值匹配，样品选实值直径即命中）",
        sort_order: 2654,
        created_at: "2026-11-16T06:23:35.559Z",
        updated_at: "2026-11-16T06:23:35.559Z",
      });
    }
    // GB 1499.2-2024/IP-0618/5.3.1
    {
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === "GB 1499.2-2024" &&
          r.inspection_parameter_code === "IP-0618" &&
          r.spec === "",
      );
      expect(hits.length, "GB 1499.2-2024/IP-0618/5.3.1 anchor unique").toBe(1);
      expect(stripI18n(hits[0])).toEqual({
        inspection_object_code: "OBJ-SP01-P2",
        inspection_parameter_code: "IP-0618",
        judgment_standard_code: "GB 1499.2-2024",
        conditions: "",
        value_type: "string",
        min_value: null,
        max_value: null,
        target_value: "0.7d",
        expression: "≤0.7d",
        unit: "",
        comparison: "≤",
        judgment_mode: "manual",
        verification_status: "verified",
        clause: "5.3.1",
        source_page: 7,
        source_hash: "6b4b8c1aebc65395",
        brand: "",
        model: "",
        grade: "",
        spec: "",
        sieve: "",
        remark:
          "5.3.1-b) 横肋公称间距不应大于钢筋公称直径的 70%；比例限值（字典无单位）→ string 手判，target 存 0.7d",
        sort_order: 2694,
        created_at: "2026-11-16T06:23:35.559Z",
        updated_at: "2026-11-16T06:23:35.559Z",
      });
    }
    // GB 1499.2-2024/IP-0617/5.3.1
    {
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === "GB 1499.2-2024" &&
          r.inspection_parameter_code === "IP-0617" &&
          r.spec === "",
      );
      expect(hits.length, "GB 1499.2-2024/IP-0617/5.3.1 anchor unique").toBe(1);
      expect(stripI18n(hits[0])).toEqual({
        inspection_object_code: "OBJ-SP01-P2",
        inspection_parameter_code: "IP-0617",
        judgment_standard_code: "GB 1499.2-2024",
        conditions: "",
        value_type: "string",
        min_value: null,
        max_value: null,
        target_value: "0.2×公称周长",
        expression: "≤0.2×公称周长",
        unit: "",
        comparison: "≤",
        judgment_mode: "manual",
        verification_status: "verified",
        clause: "5.3.1",
        source_page: 7,
        source_hash: "6b4b8c1aebc65395",
        brand: "",
        model: "",
        grade: "",
        spec: "",
        sieve: "",
        remark:
          "5.3.1-d) 相邻两面上横肋末端之间的间隙（含纵肋宽度）总和不大于公称周长的 20%；比例限值 → string 手判；与表3 逐档间隙（spec=Φ档）维度互补，8 键不撞",
        sort_order: 2714,
        created_at: "2026-11-16T06:23:35.559Z",
        updated_at: "2026-11-16T06:23:35.559Z",
      });
    }
    // GB/T 20065-2016/IP-0103/8.4.2
    {
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === "GB/T 20065-2016" &&
          r.inspection_parameter_code === "IP-0103" &&
          r.clause === "8.4.2",
      );
      expect(hits.length, "GB/T 20065-2016/IP-0103/8.4.2 anchor unique").toBe(1);
      expect(stripI18n(hits[0])).toEqual({
        inspection_object_code: "OBJ-SP01-P2",
        inspection_parameter_code: "IP-0103",
        judgment_standard_code: "GB/T 20065-2016",
        conditions: "",
        value_type: "string",
        min_value: null,
        max_value: null,
        target_value: "2×10^6 次循环 0.7Fm～(0.7Fm+Fr) 不断裂",
        expression: "",
        unit: "",
        comparison: "eq",
        judgment_mode: "manual",
        verification_status: "verified",
        clause: "8.4.2",
        source_page: 8,
        source_hash: "a2c10c9c2484ffdc",
        brand: "",
        model: "",
        grade: "",
        spec: "",
        sieve: "",
        remark:
          "8.4.2 疲劳试验（协商项：7.4.4「经供需双方协商，可进行疲劳试验」→ 选择性入 remark）；形状提案（flag 人看闸）：eq/string 手判，循环次数+负荷区间+应力范围 195 MPa 记 target/remark，字典单位 kN 不适用；8.4.3 方法按 GB/T 21839 入 remark",
        sort_order: 3464,
        created_at: "2026-11-16T06:23:35.559Z",
        updated_at: "2026-11-16T06:23:35.559Z",
      });
    }
    // GB 1499.2-2024/IP-0103/6.5
    {
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === "GB 1499.2-2024" &&
          r.inspection_parameter_code === "IP-0103" &&
          r.clause === "6.5",
      );
      expect(hits.length, "GB 1499.2-2024/IP-0103/6.5 anchor unique").toBe(1);
      expect(stripI18n(hits[0])).toEqual({
        inspection_object_code: "OBJ-SP01-P2",
        inspection_parameter_code: "IP-0103",
        judgment_standard_code: "GB 1499.2-2024",
        conditions: "",
        value_type: "string",
        min_value: null,
        max_value: null,
        target_value: "按GB/T 28900 检验并提供疲劳性能检验报告",
        expression: "",
        unit: "",
        comparison: "eq",
        judgment_mode: "manual",
        verification_status: "verified",
        clause: "6.5",
        source_page: 11,
        source_hash: "d1633638493e4a6b",
        brand: "",
        model: "",
        grade: "",
        spec: "",
        sieve: "",
        remark:
          "6.5 疲劳性能（选择性：公路桥涵/铁路桥涵/城市轨道交通地下结构等承受动力循环作用的结构或构件时触发）；报告面无数值限值，eq/string 手判；取样 5 支入 remark；型式检验触发 7.1.3、方法矩阵表9；字典单位 kN 不适用（报告性指标），值面 string；flag 人看闸",
        sort_order: 3374,
        created_at: "2026-11-16T06:23:35.559Z",
        updated_at: "2026-11-16T06:23:35.559Z",
      });
    }
    // GB/T 20065-2016/IP-0611/7.5
    {
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === "GB/T 20065-2016" &&
          r.inspection_parameter_code === "IP-0611" &&
          r.brand === "PSB1080" &&
          r.grade === "",
      );
      expect(hits.length, "GB/T 20065-2016/IP-0611/7.5 anchor unique").toBe(1);
      expect(stripI18n(hits[0])).toEqual({
        inspection_object_code: "OBJ-SP01-P2",
        inspection_parameter_code: "IP-0611",
        judgment_standard_code: "GB/T 20065-2016",
        conditions: "",
        value_type: "numeric",
        min_value: null,
        max_value: 2,
        target_value: "",
        expression: "≤2.0",
        unit: "级",
        comparison: "≤",
        judgment_mode: "automatic",
        verification_status: "verified",
        clause: "7.5",
        source_page: 7,
        source_hash: "688618b9ece6effc",
        brand: "PSB1080",
        model: "",
        grade: "",
        spec: "",
        sieve: "",
        remark:
          "7.5 非金属夹杂物（选择性：需方要求+经双方协商才做，选择性入 remark）；「各类夹杂物合格级别应分别不高于2.0级」归一 ≤2.0 级，类别（各类分别判定）维度入 remark；grade≥PSB1080 门槛按档拆行；MED 人看闸",
        sort_order: 3444,
        created_at: "2026-11-16T06:23:35.559Z",
        updated_at: "2026-11-16T06:23:35.559Z",
      });
    }
    // GB 1499.2-2024/IP-0150/表6
    {
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === "GB 1499.2-2024" &&
          r.inspection_parameter_code === "IP-0150" &&
          r.brand === "HRB400E" &&
          r.clause === "表6",
      );
      expect(hits.length, "GB 1499.2-2024/IP-0150/表6 anchor unique").toBe(1);
      expect(stripI18n(hits[0])).toEqual({
        inspection_object_code: "OBJ-SP01-P2",
        inspection_parameter_code: "IP-0150",
        judgment_standard_code: "GB 1499.2-2024",
        conditions: "",
        value_type: "numeric",
        min_value: 16,
        max_value: null,
        target_value: "",
        expression: "≥16",
        unit: "%",
        comparison: "≥",
        judgment_mode: "automatic",
        verification_status: "verified",
        clause: "表6",
        source_page: 10,
        source_hash: "7bb3d82502d60d98",
        brand: "HRB400E",
        model: "",
        grade: "",
        spec: "",
        sieve: "",
        remark:
          "表6 断后伸长率 A，E 牌号补行（表级「不小于」归一 ≥）；E 牌号 A 值 16 与普通 400 组（15）不同",
        sort_order: 2294,
        created_at: "2026-11-16T06:23:35.559Z",
        updated_at: "2026-11-16T06:23:35.559Z",
      });
    }
    // GB 1499.2-2024/IP-0614/表3/Φ40
    {
      const hits = techReqs.filter(
        (r) =>
          r.judgment_standard_code === "GB 1499.2-2024" &&
          r.inspection_parameter_code === "IP-0614" &&
          r.spec === "Φ40",
      );
      expect(hits.length, "GB 1499.2-2024/IP-0614/表3/Φ40 anchor unique").toBe(1);
      expect(stripI18n(hits[0])).toEqual({
        inspection_object_code: "OBJ-SP01-P2",
        inspection_parameter_code: "IP-0614",
        judgment_standard_code: "GB 1499.2-2024",
        conditions: "",
        value_type: "numeric",
        min_value: -0.7,
        max_value: 0.7,
        target_value: "",
        expression: "±0.7",
        unit: "mm",
        comparison: "range",
        judgment_mode: "automatic",
        verification_status: "verified",
        clause: "表3",
        source_page: 7,
        source_hash: "0682d92b969bfdf4",
        brand: "",
        model: "",
        grade: "",
        spec: "Φ40",
        sieve: "",
        remark:
          "表3 内径允许偏差；5.3.3 条件放宽入 remark；仅锚定可直解档，其余挂账 RA-D5；MED 人看闸",
        sort_order: 2614,
        created_at: "2026-11-16T06:23:35.559Z",
        updated_at: "2026-11-16T06:23:35.559Z",
      });
    }
  });

  it("conflicts/derivation/inheritance traces carried into remark (冲突/推导/继承留痕抽验)", () => {
    // Si 0.80 vs gap 0.55 冲突行留痕（裁决 1：冲突依据入 remark；dump 为准）
    const si = techReqs.find(
      (r) =>
        r.judgment_standard_code === "GB 1499.2-2024" &&
        r.inspection_parameter_code === "IP-0599" &&
        r.brand === "HRB400",
    );
    expect(String(si!.remark)).toContain("Si dump 三组一致读 0.80");
    expect(String(si!.remark)).toContain("gap 报告读 0.55");
    // 反弯 6d 推导链留痕（D=表7 弯曲压头直径+1d 入 remark）
    const bend = techReqs.find(
      (r) =>
        r.judgment_standard_code === "GB 1499.2-2024" &&
        r.inspection_parameter_code === "IP-0152" &&
        r.brand === "HRB400E" &&
        r.spec === "Φ28",
    );
    expect(String(bend!.remark)).toContain("D=表7 弯曲压头直径+1d（6.4.2.2）");
    // HRB600 Si/Mn/P/S 合并格继承依据留痕（flag 行）
    const hr600 = techReqs.find(
      (r) =>
        r.judgment_standard_code === "GB 1499.2-2024" &&
        r.inspection_parameter_code === "IP-0599" &&
        r.brand === "HRB600",
    );
    expect(String(hr600!.remark)).toContain("合并格继承");
    expect(String(hr600!.remark)).toContain("flag 人看闸");
    // 20065 疲劳行 flag 留痕（裁决 2：195 MPa 入 remark）
    const fatigue = techReqs.find(
      (r) =>
        r.judgment_standard_code === "GB/T 20065-2016" &&
        r.inspection_parameter_code === "IP-0103" &&
        r.clause === "8.4.2",
    );
    expect(String(fatigue!.remark)).toContain("195 MPa");
    expect(String(fatigue!.remark)).toContain("flag 人看闸");
    expect(fatigue!.value_type).toBe("string");
    expect(fatigue!.judgment_mode).toBe("manual");
    expect(fatigue!.target_value).toBe("2×10^6 次循环 0.7Fm～(0.7Fm+Fr) 不断裂");
    // 1499.2 6.5 疲劳报告面（裁决 2：eq「按 GB/T 28900 检验并提供报告」）
    const fatigue2 = techReqs.find(
      (r) =>
        r.judgment_standard_code === "GB 1499.2-2024" &&
        r.inspection_parameter_code === "IP-0103" &&
        r.clause === "6.5",
    );
    expect(fatigue2!.comparison).toBe("eq");
    expect(fatigue2!.target_value).toBe("按GB/T 28900 检验并提供疲劳性能检验报告");
    expect(fatigue2!.value_type).toBe("string");
  });
});

describe("rebar surface import T3: ride-along fixes HF-1..HF-5 terminal state", () => {
  const in14992 = (param: string) =>
    techReqs.filter(
      (r) =>
        r.judgment_standard_code === "GB 1499.2-2024" &&
        r.inspection_parameter_code === param,
    );

  it("HF-1: 9 draft rows normalized — 7 deleted by 8-key, 2 kept with clause/target/page", () => {
    // 草稿行清零
    expect(
      techReqs.filter(
        (r) => r.judgment_standard_code === "GB 1499.2-2024" && r.clause === "",
      ).length,
    ).toBe(0);
    // 删 7 行按 8 键判：有正式行同键的 5 行删后现库恰剩正式行 1 行
    const deletedWithFormal: Array<[string, string, string]> = [
      ["IP-0086", "HRB400", ""],
      ["IP-0087", "HRBF400", ""],
      ["IP-0150", "HRB400", ""],
      ["IP-0151", "HRB400", ""],
      ["IP-0155", "HRB400", "Φ6"],
    ];
    for (const [param, brand, spec] of deletedWithFormal) {
      const hits = in14992(param).filter(
        (r) =>
          r.brand === brand &&
          r.spec === spec &&
          r.model === "" &&
          r.grade === "" &&
          r.sieve === "",
      );
      expect(
        hits.length,
        `${param}/${brand} draft deleted (one formal row remains)`,
      ).toBe(1);
      expect(hits[0]!.clause === "" ? "draft" : "formal").toBe("formal");
    }
    // 错挂单行（HF-3）：IP-0559/0560 brand=HRB400 草稿行删后整键清零
    expect(in14992("IP-0559").filter((r) => r.brand === "HRB400").length).toBe(0);
    expect(in14992("IP-0560").filter((r) => r.brand === "HRB400").length).toBe(0);
    // 留 1：IP-0152 HRB400E Φ6（原 Φ6~25 逐档展开首档）补 clause=表7、page=11、target=D=5d（d 为公称直径）
    const keep152 = in14992("IP-0152").filter(
      (r) => r.brand === "HRB400E" && r.spec === "Φ6",
    );
    expect(keep152.length).toBe(1);
    expect(keep152[0]!.clause).toBe("表7");
    expect(keep152[0]!.source_page).toBe(11);
    expect(keep152[0]!.target_value).toBe("D=5d（d 为公称直径）");
    expect(keep152[0]!.comparison).toBe("eq");
    // 留 2：IP-0153 Φ6（原 Φ6~12 逐档展开首档）补 clause=表4、page=9（min/max -5.5/5.5 已回填不动）
    const keep153 = in14992("IP-0153").filter((r) => r.spec === "Φ6");
    expect(keep153.length).toBe(1);
    expect(keep153[0]!.clause).toBe("表4");
    expect(keep153[0]!.source_page).toBe(9);
    expect(keep153[0]!.min_value).toBe(-5.5);
    expect(keep153[0]!.max_value).toBe(5.5);
  });

  it("HF-2: IP-0151 Agt backfilled 9.0 (E) / 7.5 (普通), zero null, DDL note gone", () => {
    const rows = in14992("IP-0151");
    expect(rows.length).toBe(9); // 10 − HF-1 删 HRB400 草稿行
    expect(rows.filter((r) => r.min_value == null).length).toBe(0);
    const eBrands = ["HRB400E", "HRBF400E", "HRB500E", "HRBF500E"];
    const normalBrands = ["HRB400", "HRBF400", "HRB500", "HRBF500", "HRB600"];
    for (const r of rows) {
      if (eBrands.includes(r.brand as string)) {
        expect(r.min_value, `${r.brand} E 牌号 Agt`).toBe(9);
      } else if (normalBrands.includes(r.brand as string)) {
        expect(r.min_value, `${r.brand} 普通 Agt`).toBe(7.5);
      } else {
        throw new Error(`unexpected brand on IP-0151 row: ${r.brand}`);
      }
    }
    expect(
      rows.filter((r) => String(r.remark ?? "").includes("DDL integer 存不下")).length,
    ).toBe(0);
    expect(rows.filter((r) => r.clause === "表6").length).toBe(9);
  });

  it("HF-3: non-E draft rows of IP-0559/0560 deleted; E formal rows kept (4+4)", () => {
    expect(in14992("IP-0559").filter((r) => r.brand === "HRB400").length).toBe(0);
    expect(in14992("IP-0560").filter((r) => r.brand === "HRB400").length).toBe(0);
    const eBrands = ["HRB400E", "HRBF400E", "HRB500E", "HRBF500E"];
    expect(in14992("IP-0559").length).toBe(4);
    expect(in14992("IP-0560").length).toBe(4);
    for (const r of in14992("IP-0559")) expect(eBrands).toContain(r.brand);
    for (const r of in14992("IP-0560")) expect(eBrands).toContain(r.brand);
    expect(in14992("IP-0559").every((r) => r.clause === "表6")).toBe(true);
    expect(in14992("IP-0560").every((r) => r.clause === "表6")).toBe(true);
  });

  it("HF-4: IP-0559/0560 remarks un-swapped to ratio semantics (4+4)", () => {
    const r559 =
      "实测强屈比 Rm/ReL ≥1.25（表6 表头 R°m/R°eL 列）；小数落 expression（V014 挂账）";
    const r560 = "实测超强比 R°eL/ReL ≤1.30；小数落 expression（V014 挂账）";
    for (const r of in14992("IP-0559")) {
      expect(r.remark, `IP-0559/${r.brand} remark`).toBe(r559);
      expect(r.expression).toBe("≥1.25");
    }
    for (const r of in14992("IP-0560")) {
      expect(r.remark, `IP-0560/${r.brand} remark`).toBe(r560);
      expect(r.expression).toBe("≤1.30");
    }
    // 互倒旧字样全库（1499.2）清零
    const wrong = techReqs.filter(
      (r) =>
        r.judgment_standard_code === "GB 1499.2-2024" &&
        (String(r.remark ?? "").includes("实测下屈服强度比") ||
          String(r.remark ?? "").includes("实测强屈比上限")),
    );
    expect(wrong.length).toBe(0);
  });

  it("HF-5: 1499.1 IP-0086/IP-0150 remarks carry dump 注区依据 + Agt/A 复核标记 (值面不动)", () => {
    const tag = "Agt/A 替代方向已对 dump 原文复核，原版 PDF 定稿时再核";
    const r86 = techReqs.find(
      (r) =>
        r.judgment_standard_code === "GB 1499.1-2024" &&
        r.inspection_parameter_code === "IP-0086" &&
        r.clause === "表6",
    );
    expect(r86).toBeDefined();
    expect(String(r86!.remark)).toContain("无明显屈服时 ReL 采用规定塑性延伸强度 Rp0.2");
    expect(String(r86!.remark)).toContain(tag);
    expect(r86!.min_value).toBe(300); // 值面不动
    expect(r86!.expression).toBe("≥300");
    const r150 = techReqs.find(
      (r) =>
        r.judgment_standard_code === "GB 1499.1-2024" &&
        r.inspection_parameter_code === "IP-0150" &&
        r.clause === "表6",
    );
    expect(r150).toBeDefined();
    expect(String(r150!.remark)).toContain("出厂检验时准许采用A");
    expect(String(r150!.remark)).toContain("仲裁检验时采用A");
    expect(String(r150!.remark)).toContain(tag);
    expect(r150!.min_value).toBe(25); // 值面不动
    expect(r150!.expression).toBe("≥25");
  });
});

describe("rebar surface import T3: uniqueness + zero-touch surfaces", () => {
  it("full-repo 9-keys unique in batch and disjoint from all pre-existing rows", () => {
    const newKeys = new Set<string>();
    for (const r of techReqs) {
      const k = [
        r.inspection_object_code,
        r.inspection_parameter_code,
        r.judgment_standard_code,
        r.brand,
        r.model,
        r.spec,
        r.grade,
        r.sieve,
        r.conditions,
      ].join("|");
      newKeys.add(k);
    }
    // 全库 8 键唯一（搭车删行后批内+历史零撞；历史重复键若残留，此处红 → T4 seed:check 收口）
    expect(newKeys.size).toBe(techReqs.length);
  });

  it("binding surface zero-touch: total 540; rebar stds pinned 6/7/0", () => {
    // 2026-11-19 批CE4：挂链 +3（GB/T 176-2025 × IP-0006/0385/0403，挂账 53① 人批）
    // → 511→514（rebar 档 6/7/0 不变）
    // 2026-11-19 批CE5：挂链 +16（GB/T 176-2025 × IP-0621~0636，挂账 53③ 人批）
    // → 514→530（rebar 档 6/7/0 不变）
    // 2026-11-19 批CE6：挂链 +7（GB/T 1596-2017 × 7 码，挂账 55 人批）→ 530→537
    // 2026-11-19 批54：挂链 +1（GB/T 1346-2024 × IP-0638，账 54①）→ 537→538
    // 2026-11-20 批R12：挂链 +1（GB/T 25181-2019 × IP-0569，人批补绑定）→ 538→539
    // 2026-11-21 批R13：挂链 +1（GB/T 11968-2020 × IP-0639，本批人批立码绑定）→ 539→540
    // 2026-11-21 批R14：挂链 +12（GB/T 18242-2025 × IP-0013/0059/0421/0297 补绑 4 + IP-0640~0647 立码 8）→ 540→552
    // 2026-11-21 批F2：挂链 +29（552→581）；批F3 同日翻案撤码 → 581→552（rebar 档面不变回 F2 前值）
    // 2026-11-25 MgO 批：+6（552→558，GB 175 档 +2 / 176 档 +2 / JCT600 档 +2；
    // cement-surface-import.test.ts 同批改钉 558——两处同 commit）
    // 2026-11-29 批R34批9：挂链 +4（GB/T 18173.2-2014 × IP-0352/0695/0745/0746）→ 532→536
    // 2026-11-29 批R34批10：挂链 +4（GB/T 18173.3-2014 × −IP-0016 删 + IP-0034/0041/0352 复用补绑 + IP-0747/0748 立码；净 −1+5）→ 536→540
    expect(bindings.length).toBe(seedCounts.standard_parameters.total);
    const countFor = (std: string) =>
      bindings.filter((b) => b.inspection_standard_code === std).length;
    expect(countFor("GB 1499.1-2024")).toBe(6);
    expect(countFor("GB 1499.2-2024")).toBe(7);
    expect(countFor("GB/T 20065-2016")).toBe(0);
    // T1 的 23 新字典码零绑定（本批绑定面零触碰；复用旧码 IP-0150 等绑定不在本批面内）
    const newCodes = new Set(NEW_CODES.map(([code]) => code));
    for (const b of bindings) {
      expect(
        newCodes.has(b.inspection_parameter_code as string),
        `unexpected binding on new code ${b.inspection_parameter_code}`,
      ).toBe(false);
    }
  });

  it("zero-drift: all non-hitchfix rows deep-equal the pre-hitchfix snapshot", () => {
    const isBackfill20261123 = (r: Row) =>
      r.inspection_parameter_code === "IP-0004" &&
      (r.judgment_standard_code === "GB 175-2023" ||
        (r.judgment_standard_code === "GB/T 14684-2022" && r.grade === "Ⅰ类"));
    // 码表对齐改名批 + 维度重排批（2026-12-02 用户裁定，两波同日）：GB 175-2023
    // model 面三代形状——①P·I 族 8 代号（快照代）→②「品种全名+代号」合并形（改名批）
    // →③品种→model/代号→brand 拆分形（重排批终态）；细度 IP-0548/0549 两代
    // （快照 model="" grade=品种 / 现网 model=品种 七行）；GB/T 2015 P·W-1/P·W-2
    // →白色硅酸盐水泥；JC/T 600-2010 强度等级 16 行 brand→grade 平移。快照侧旧值/
    // 现网侧新值同批键身份对称滤出；单独钉死见 cement-surface-import.test.ts
    //（EXPECTED_NEW_ROWS 已同批改新值）。
    const isModelRename20261202 = (r: Row) => {
      if (r.judgment_standard_code === "GB 175-2023") {
        return (
          [
            "P·I",
            "P·II",
            "P·O",
            "P·S·A",
            "P·S·B",
            "P·P",
            "P·F",
            "P·C",
            "硅酸盐水泥 P·I",
            "硅酸盐水泥 P·II",
            "普通硅酸盐水泥 P·O",
            "矿渣硅酸盐水泥 P·S·A",
            "矿渣硅酸盐水泥 P·S·B",
            "火山灰质硅酸盐水泥 P·P",
            "粉煤灰硅酸盐水泥 P·F",
            "复合硅酸盐水泥 P·C",
            "硅酸盐水泥",
            "普通硅酸盐水泥",
            "矿渣硅酸盐水泥",
            "火山灰质硅酸盐水泥",
            "粉煤灰硅酸盐水泥",
            "复合硅酸盐水泥",
          ].includes(String(r.model)) ||
          String(r.brand) !== "" ||
          r.inspection_parameter_code === "IP-0548" ||
          r.inspection_parameter_code === "IP-0549"
        );
      }
      if (r.judgment_standard_code === "GB/T 2015-2017") {
        return ["P·W-1", "P·W-2", "白色硅酸盐水泥"].includes(String(r.model));
      }
      if (r.judgment_standard_code === "JC/T 600-2010") {
        // 快照代 brand=等级值（grade=""）；重排后 brand="" grade=等级值
        return (
          String(r.brand) !== "" ||
          ["32.5", "32.5R", "42.5", "42.5R"].includes(String(r.grade))
        );
      }
      return false;
    };
    // 2026-12-02 钢筋域维度重排批（用户裁：型号=类别、牌号=brand、规格=公称直径）：
    // P2 本体行 model 填类别（HPB/HRB/HRBF 146 行）+ CRB/PSB 牌号混形 grade→brand
    // 迁移（53 行，快照代 grade=牌号 / 现网代 brand=牌号）。快照侧旧值/现网侧新值
    // 同批键身份对称滤出；单独钉死见 specimen-config.test.ts 钢筋域 describe。
    const isRebarReshape20261202 = (r: Row) =>
      r.inspection_object_code === "OBJ-SP01-P2" &&
      (String(r.brand) !== "" || /^(CRB|PSB)/.test(String(r.grade)));
    // 2026-12-02 规格轴批（用户裁：分段逐档展开 + 条件迁 conditions）：快照侧
    // 段值/条件值 spec 行按 spec 形状滤出（brand 空串 11 分段 + 定尺 3；brand
    // 非空的 39 段行已被 isRebarReshape 滤出）；现网侧展开子行/迁移行按 remark
    // 批记滤出。同批键身份对称滤出后两侧仍相等。
    const isSpecReshape20261202 = (r: Row) =>
      r.inspection_object_code === "OBJ-SP01-P2" &&
      (String(r.remark).includes("2026-12-02 规格轴") ||
        (String(r.spec) !== "" && !/^Φ\d+$/.test(String(r.spec))));
    const snapUntouched = snapshot.filter(
      (r) =>
        !isTouched(r) &&
        !isBackfill20261123(r) &&
        !isModelRename20261202(r) &&
        !isRebarReshape20261202(r) &&
        !isSpecReshape20261202(r),
    );
    // 批AG 14685 单行 + 账 6 三部批 35 行（TB 10424 / TB∕T 3275 全码）+ CE7 1596 全码
    // + 批21372 3 行滤出 + 批R4 18046 5 行滤出 + 批R5 13544 5 行滤出 + 批R6 21144 8 行滤出
    // + 批R7 50119 4 行滤出 + 批R8 11945 5 行滤出 + 批R9 25779 3 行滤出 + 批R10 18243 3 行滤出
    // + 批R11 864 6 行滤出 + 批R12 25181 10 行滤出
    const isAgRow = (r: Row) =>
      (r.inspection_object_code === "OBJ-SP01-P3-coarse-aggregate" &&
        r.inspection_parameter_code === "IP-0177" &&
        r.judgment_standard_code === "GB/T 14685-2022") ||
      r.judgment_standard_code === "TB 10424-2018" ||
      r.judgment_standard_code === "TB∕T 3275-2018" ||
      r.judgment_standard_code === "GB/T 1596-2017" ||
      r.judgment_standard_code === "GB/T 21372-2024" ||
      r.judgment_standard_code === "GB/T 18046-2017" ||
      r.judgment_standard_code === "GB/T 13544-2011" ||
      r.judgment_standard_code === "GB/T 21144-2023" ||
      r.judgment_standard_code === "GB 50119-2013" ||
      r.judgment_standard_code === "GB/T 11945-2019" ||
      r.judgment_standard_code === "GB/T 25779 - 2010" ||
      r.judgment_standard_code === "GB18243-2008" ||
      r.judgment_standard_code === "JC/T 864-2023" ||
      r.judgment_standard_code === "GB/T 25181-2019" ||
      r.judgment_standard_code === "GB/T 5101-2017" ||
      r.judgment_standard_code === "GB/T 11968-2020" ||
      r.judgment_standard_code === "GB/T 18242-2025" ||
      r.judgment_standard_code === "GB 13788-2024" || // 批R15: 31 行滤出（挂账 33 解锁，表2 整表）
      r.judgment_standard_code === "GB/T 13545 - 2014" || // 批R16: 4 行滤出（在册码带空格）
      r.judgment_standard_code === "GB/T 26538-2011" || // 批R16: 7 行滤出（表3 五级 + 表5 吸水率两行）
      r.judgment_standard_code === "GB/T 23439-2017" || // 批R37b: 11 行滤出（膨胀剂 tech-req 判定面）
      r.judgment_standard_code === "GB/T 17431.1-2010" || // 批R38: 4 行滤出（轻集料粒型/软化系数）
      r.judgment_standard_code === "GB/T 21149-2019"; // 批R38: 3 行滤出（烧结瓦抗弯曲性能）
    const nowUntouched = techReqs.filter(
      (r) =>
        !isTouched(r) &&
        !isAgRow(r) &&
        !isBackfill20261123(r) &&
        !isModelRename20261202(r) &&
        !isRebarReshape20261202(r) &&
        !isSpecReshape20261202(r) &&
        // MgO 三参数三卡批（2026-11-25 人批）：IP-0678/0679 ×10 镜像 = +20 行滤出
        !["IP-0678", "IP-0679"].includes(String(r.inspection_parameter_code)) &&
        // 批R25：JG/T 494-2016 34 行滤出（单独钉死见 r25-494-techreq.test.ts）
        r.judgment_standard_code !== "JG/T 494-2016" &&
        // 批R26+R32：JGJ 107-2016 17 行滤出（单独钉死见 R32-107-techreq.test.ts）
        r.judgment_standard_code !== "JGJ 107-2016" &&
        // 批R27：GB 55030-2022 9 行滤出（单独钉死见 R27-55030-techreq.test.ts）
        r.judgment_standard_code !== "GB 55030-2022" &&
        // 批R28：GB/T 51003-2014 61 行滤出（单独钉死见 R28-51003-techreq.test.ts）
        r.judgment_standard_code !== "GB/T 51003-2014" &&
        // 批R29：GB 8076-2008 8 行滤出（单独钉死见 R29-8076-techreq.test.ts）
        r.judgment_standard_code !== "GB 8076-2008" &&
        // 批R34：GB 12952-2011 9 行滤出（单独钉死见 批R34-12952-techreq.test.ts）
        r.judgment_standard_code !== "GB 12952-2011" &&
        // 批R34批2：GB 18173.1-2012 68 行滤出（单独钉死见 批R34-批2-18173.1-techreq.test.ts）
        r.judgment_standard_code !== "GB 18173.1-2012" &&
        // 批R34批3：GB 18445-2012 23 行滤出（单独钉死见 批R34-批3-18445-{a,b}-techreq.test.ts）
        r.judgment_standard_code !== "GB 18445-2012" &&
        // 批R34批4：GB/T 19250-2013 58 行滤出（单独钉死见 批R34-批4-19250-techreq.test.ts）
        r.judgment_standard_code !== "GB/T 19250-2013" &&
        // 批R34批5：GB/T 23445-2009 43 行滤出（单独钉死见 批R34-批5-23445-techreq.test.ts）
        r.judgment_standard_code !== "GB/T 23445-2009" &&
        // 批R34批6：GB/T 23457-2025×73 + 2017×54 双版滤出（单独钉死见 批R34-批6-23457-{2025,2017}-techreq.test.ts）
        r.judgment_standard_code !== "GB/T 23457-2025" &&
        r.judgment_standard_code !== "GB/T 23457-2017" &&
        // 批R34批7：JC/T 984-2011 30 行滤出（单独钉死见 批R34-批7-984-techreq.test.ts）
        r.judgment_standard_code !== "JC/T 984-2011" &&
        // 批R34批8：GB 18242-2008 33 行滤出（单独钉死见 批R34-批8-18242-techreq.test.ts；
        // legacy 无空格 GB18242-2008 历史行在快照内不动）
        r.judgment_standard_code !== "GB 18242-2008" &&
        // 批R34批9：GB/T 18173.2-2014 10 行滤出（单独钉死见 批R34-批9-18173-techreq.test.ts）
        r.judgment_standard_code !== "GB/T 18173.2-2014" &&
        // 批R34批10：GB/T 18173.3-2014 11 行滤出（单独钉死见 批R34-批10-18173-techreq.test.ts）
        r.judgment_standard_code !== "GB/T 18173.3-2014" &&
        // 批R34批11：GB 175-2023 细度 2 行滤出（IP-0548/0549——旧 GB175 行在快照内不动，
        // 仅滤本批新参数行）
        !(
          r.judgment_standard_code === "GB 175-2023" &&
          ["IP-0548", "IP-0549"].includes(String(r.inspection_parameter_code))
        ) &&
        // 批R34批12：GB/T 14685-2022 碎石 6 行滤出（IP-0179 空隙率×3 + IP-0059 吸水率×3——
        // 批AG IP-0177 单行 isAgRow 已滤，14685 std 级滤出在 rebarStds 单独钉死面=cement 同名 pin）
        !(
          r.judgment_standard_code === "GB/T 14685-2022" &&
          ["IP-0179", "IP-0059"].includes(String(r.inspection_parameter_code))
        ) &&
        // 批R34人裁1：14684×IP-0749 §6.7×1 + 14685×IP-0750 表6×3 滤出（TR 立行随批）
        !(
          (r.judgment_standard_code === "GB/T 14684-2022" &&
            r.inspection_parameter_code === "IP-0749") ||
          (r.judgment_standard_code === "GB/T 14685-2022" &&
            r.inspection_parameter_code === "IP-0750")
        ) &&
        // 批R35：JGJ 63-2006 拌合用水 9 行滤出（单独钉死见 批R35-missing-import-techreq.test.ts）
        r.judgment_standard_code !== "JGJ 63-2006" &&
        // 批R45：防水域缺导入 GB 50208-2011 13 行 + GB/T 326-2007 1 行滤出（快照无此两标，
        // 零触碰面不变；批内钉值见本文件 批R45 段）
        r.judgment_standard_code !== "GB 50208-2011" &&
        r.judgment_standard_code !== "GB/T 326-2007" &&
        // 批R52：JC/T 746-2023 承载力表3 IP-0090×9 滤出（快照无此标，零触碰面不变；
        // 单独钉死见 R52-JC-T746-2023-bearing-IP0090-746-techreq.test.ts）
        r.judgment_standard_code !== "JC/T 746-2023" &&
        // 批R54：JC/T 483-2022 密封胶表3 IP-0023×6 滤出（快照无此标，零触碰面不变；
        // 单独钉死见 R54-JCT483-2022-tensile-adhesion-IP0023-483-techreq.test.ts）
        r.judgment_standard_code !== "JC/T 483-2022" &&
        // 批R55：JG/T 169-2016 墙板表6 四参数×19 滤出（快照无此标，零触碰面不变；
        // 单独钉死见 R55-JGT169-2016-wallboard-four-params-169-techreq.test.ts）
        r.judgment_standard_code !== "JG/T 169-2016",
    );
    expect(snapUntouched.length).toBe(170); // 382 − 码表对齐改名批 31 行 − 水泥维度重排批快照侧 18 行（JC/T 600 brand=等级 16 + GB/T 2015 P·W-1/2 2）− 钢筋域维度重排批 150 行（P2 brand=牌号 146 + grade=CRB/PSB 混形 4；GB 13788/T 20065 行不在快照内）− 规格轴批快照侧 13 行（brand 空串分段 10 + 定尺/倍尺 3；IP-0153 Φ6~12 ×3 已被 isTouched 先扣）
    expect(nowUntouched.length).toBe(170); // 同上：现网侧新值滤出（水泥批同前 + 钢筋批 P2 brand=牌号全部行；规格轴批 13 行——10 段行已展开删除、定尺 3 迁移行 remark 批记滤出），同一批键身份对称滤出后两侧仍相等
    const a = snapUntouched.map(canonical).sort();
    const b = nowUntouched.map(canonical).sort();
    expect(b).toEqual(a);
  });

  it("2026-11-23 氯离子限值回填两行新值钉死（legacy DDL null 欠账清偿）", () => {
    const hit = (std: string, grade: string) =>
      techReqs.find(
        (r) =>
          r.inspection_parameter_code === "IP-0004" &&
          r.judgment_standard_code === std &&
          r.grade === grade,
      );
    const gb175 = hit("GB 175-2023", "");
    expect(gb175?.max_value, "GB 175-2023 ≤0.06").toBe(0.06);
    expect(gb175?.expression).toBe("≤0.06");
    expect(gb175?.unit).toBe("%");
    const b14684 = hit("GB/T 14684-2022", "Ⅰ类");
    expect(b14684?.max_value, "14684 Ⅰ类 ≤0.01").toBe(0.01);
    expect(b14684?.expression).toBe("≤0.01");
    expect(b14684?.unit).toBe("%");
  });

  it("hitchfix touched rows: exactly 29 in snapshot; deleted 8 gone by 8-key; surviving 21 all changed", () => {
    const touchedSnap = snapshot.filter(isTouched);
    expect(touchedSnap.length).toBe(29);
    const keyOf = (r: Row) =>
      [
        r.inspection_object_code,
        r.inspection_parameter_code,
        r.judgment_standard_code,
        r.brand,
        r.model,
        r.spec,
        r.grade,
        r.sieve,
        r.conditions,
      ].join("|");
    const curKeys = new Set(techReqs.map(keyOf));
    expect(curKeys.size).toBe(techReqs.length); // 现库 9 键全唯一（2026-12-02 规格轴条件迁移批后 8 键不含 conditions 不再唯一——IP-0154 JGJ 107 三对只差 conditions，键列随批扩）
    // 删 8 行按 HF-1 清单身份判定（人裁判据=8 键）：7 条 clause="" 草稿 +
    // IP-0153 clause=表4 同键空值 dup；每条的快照原文在现库查无
    const isDeleted = (r: Row): boolean => {
      if (r.judgment_standard_code !== "GB 1499.2-2024") return false;
      if (r.clause === "") {
        const k = `${r.inspection_parameter_code}/${r.brand}/${r.spec}`;
        return [
          "IP-0086/HRB400/",
          "IP-0087/HRBF400/",
          "IP-0150/HRB400/",
          "IP-0151/HRB400/",
          "IP-0155/HRB400/Φ6~25",
          "IP-0559/HRB400/",
          "IP-0560/HRB400/",
        ].includes(k);
      }
      return (
        r.inspection_parameter_code === "IP-0153" &&
        r.spec === "Φ6~12" &&
        r.min_value == null &&
        r.max_value == null
      );
    };
    const deletedSnap = snapshot.filter(isDeleted);
    expect(deletedSnap.length).toBe(8);
    for (const r of deletedSnap) {
      expect(
        techReqs.some((x) => canonical(x) === canonical(r)),
        `deleted row must be gone: ${keyOf(r)}`,
      ).toBe(false);
    }
    const goneKeys = new Set(deletedSnap.map(keyOf));
    expect(goneKeys.has("OBJ-SP01-P2|IP-0086|GB 1499.2-2024|HRB400|||||")).toBe(true);
    expect(goneKeys.has("OBJ-SP01-P2|IP-0087|GB 1499.2-2024|HRBF400|||||")).toBe(true);
    expect(goneKeys.has("OBJ-SP01-P2|IP-0150|GB 1499.2-2024|HRB400|||||")).toBe(true);
    expect(goneKeys.has("OBJ-SP01-P2|IP-0151|GB 1499.2-2024|HRB400|||||")).toBe(true);
    expect(goneKeys.has("OBJ-SP01-P2|IP-0155|GB 1499.2-2024|HRB400||Φ6~25|||")).toBe(
      true,
    );
    expect(goneKeys.has("OBJ-SP01-P2|IP-0559|GB 1499.2-2024|HRB400|||||")).toBe(true);
    expect(goneKeys.has("OBJ-SP01-P2|IP-0560|GB 1499.2-2024|HRB400|||||")).toBe(true);
    expect(goneKeys.has("OBJ-SP01-P2|IP-0153|GB 1499.2-2024|||Φ6~12|||")).toBe(true);
    // 存活 21 行（留 2 草稿补键 2 + HF-2 回填 9 + HF-4 订正 8 + HF-5 补注记 2）
    // 全部与快照不同（都被改到：现库中不再存在快照原文）
    const unchanged = touchedSnap.filter((r) =>
      techReqs.some((x) => canonical(x) === canonical(r)),
    );
    expect(unchanged.length).toBe(0);
  });
});
