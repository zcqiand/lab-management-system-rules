// 批R22（2026-11-26 用户报告：建设用砂报告 13 个参数未配置参数界面）。
// 根因：GB/T 14684-2022 junction 13 参数与 inspection_param_interface_links
// 完全脱节（58 条 link 零覆盖；旧守卫 param-interface-link-coverage T1 只钉
// 它自己批次的 12 参数，junction 面无护栏 → 缺口静默）。
// 修复形状（2026-11-20 收敛批设计延续：单值同构参数走 default 卡 + link，零新卡）：
// - 12 单值参数（吸水率/放射性/含水率/含泥量/泥块含量/坚固性/表观密度/堆积密度/
//   空隙率/轻物质含量/有机物含量/贝壳含量）→ 全局 default link（IP-0202 先例）；
// - IP-0170 颗粒级配 → 复用现役 particle-gradation 卡，RN-103-1 作用域
//   （IP-0577 同款——卡 config 为砂 7 筛孔表，RN 作用域防卵石报告串卡）。
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const here = (rel: string) => resolve(HERE, "../..", rel);
const readSeed = (name: string) =>
  JSON.parse(
    readFileSync(here(`../lab-management-system-shared/seeds/${name}`), "utf8"),
  ) as Array<Record<string, unknown>>;

const STD = "GB/T 14684-2022";
const REPORT = "RN-103-1";

// 12 单值参数（junction 全集 13 − IP-0170）
const SINGLE_VALUE = [
  "IP-0059", // 吸水率 %
  "IP-0062", // 放射性（无单位）
  "IP-0156", // 含水率 %
  "IP-0171", // 含泥量 %
  "IP-0172", // 泥块含量 %
  "IP-0175", // 坚固性 %
  "IP-0177", // 表观密度 kg/m³
  "IP-0178", // 堆积密度 kg/m³
  "IP-0179", // 空隙率 %
  "IP-0183", // 轻物质含量 %
  "IP-0184", // 有机物含量 %
  "IP-0185", // 贝壳含量 %
];

describe("建设用砂 GB/T 14684-2022 参数界面挂卡（批R22）", () => {
  const junction = readSeed("inspection_standard_parameters.json").filter(
    (r) => r.inspection_standard_code === STD,
  );
  const links = readSeed("inspection_param_interface_links.json");

  it("junction 全集恰 14 参数（钉面：本护栏守护对象不多不少；批R34人裁1 +IP-0749 片状颗粒含量）", () => {
    expect(junction.map((r) => r.inspection_parameter_code).sort()).toHaveLength(14);
  });

  it("junction 14 参数各 ≥1 挂接（append 前必红；junction 面护栏防缺口静默）", () => {
    const withLink = new Set(links.map((l) => l.inspection_parameter_code));
    const missing = junction
      .map((r) => r.inspection_parameter_code as string)
      .filter((c) => !withLink.has(c));
    expect(missing, "无挂接参数（须补 link）").toEqual([]);
  });

  it("12 单值参数挂卡面：3 参数仍全局 default 恰一条 + IP-0156 default 兜底/RN-109 作用域三行 + IP-0059 default 兜底/吸水率卡 RN-103 四行（缺专属卡修复批）；8 参数批R31b 翻面=sand-*@RN-103-1 专属 + @RN-103-3 复用 + 石子面 gravel-*（修复批）+ default 兜底（resolver scoped-priority 三层，专属恒优先）", () => {
    // 批R31b（2026-11-27 人批两答）裁④翻案：这 8 参数升级 sand-* F3 formula 卡
    // （RN-103-1 作用域），default 兜底保留（其他报告面的兜底缺口回归防护）；
    // IP-0182 硫酸盐硫化物/IP-0680 云母 原零 link 同批闭合
    // （junction 面外参数，见 sand-494-card-batch 护栏）。
    // 2026-11-30 缺专属卡修复批：RN-103-3（普通混凝土用砂）复用同卡；碎（卵）石
    // RN-103-2/4 挂 gravel-* 域新卡（六参数；轻物质/贝壳无石子面）。
    const R31B_CARDS: Record<string, string> = {
      "IP-0171": "sand-fines",
      "IP-0172": "sand-clay-lump",
      "IP-0175": "sand-soundness",
      "IP-0177": "sand-apparent-density",
      "IP-0178": "sand-bulk-density",
      "IP-0179": "sand-void-ratio",
      "IP-0183": "sand-light-matter",
      "IP-0185": "sand-shell",
    };
    const GRAVEL_CARDS: Record<string, string> = {
      "IP-0171": "gravel-clay",
      "IP-0172": "gravel-clay-lump",
      "IP-0175": "gravel-soundness",
      "IP-0177": "gravel-apparent-density",
      "IP-0178": "gravel-bulk-density",
      "IP-0179": "gravel-void-ratio",
    };
    for (const p of SINGLE_VALUE) {
      const all = links.filter((l) => l.inspection_parameter_code === p);
      const card = R31B_CARDS[p];
      if (card) {
        // RN-103-3 复用面七参数（0183 轻物质不在其引用面，仅本域行）
        const wantScope = p === "IP-0183" ? ["RN-103-1"] : ["RN-103-1", "RN-103-3"];
        const scoped = all.filter((l) => l.param_interface_code === card);
        expect(scoped.map((l) => l.report_name_code).sort(), `${p} 专属卡作用域`).toEqual(
          wantScope,
        );
        const gravel = GRAVEL_CARDS[p];
        if (gravel) {
          // 六参数石子面：gravel-*@RN-103-2/4 + sand 两行 + default = 5 行；
          // 批R39：0171/0172/0177/0178/0179 五参数 +RN-103-5 轻集料镜像复用
          //（0175 坚固性不在轻集料引用面，不铺）
          const gscoped = all.filter((l) => l.param_interface_code === gravel);
          const wantG =
            p === "IP-0175"
              ? ["RN-103-2", "RN-103-4"]
              : ["RN-103-2", "RN-103-4", "RN-103-5"];
          expect(
            gscoped.map((l) => l.report_name_code).sort(),
            `${p} 石子专用卡作用域`,
          ).toEqual(wantG);
          expect(all.length, `${p} link 行数`).toBe(p === "IP-0175" ? 5 : 6);
        } else if (p === "IP-0185") {
          expect(all.length, `${p} link 行数（贝壳无石子面）`).toBe(3);
        } else {
          expect(all.length, `${p} link 行数（轻物质无复用/石子面）`).toBe(2);
        }
        expect(
          all.some(
            (l) =>
              l.param_interface_code === "default" &&
              !l.report_name_code &&
              !l.inspection_standard_code,
          ),
          `${p} default 兜底保留`,
        ).toBe(p !== "IP-0177"); // 批R47（2026-12-01）：IP-0177 挂 mortar-apparent-density 通用行（RN-108-1 砂浆面收口），全部引用面有真卡——default 摘除（r39/r41/r42b/r43 先例）；其余七参数兜底面不变
      } else if (p === "IP-0156") {
        // 2026-11-30 RN-109 含水率绑卡批：+RN-109-1/2/3 土工域作用域行
        //（soil-compaction/degree-sand/degree-ring）——砂面不变：无 RN-103-1
        // 作用域行，全局 default 兜底保留供 RN-103-*/106-1/107-1 消费。
        expect(all.length, `${p} link 行数`).toBe(4);
        expect(
          all.filter((l) => l.param_interface_code === "default" && !l.report_name_code)
            .length,
          `${p} 全局 default 恰一条`,
        ).toBe(1);
        expect(
          all.every(
            (l) =>
              l.report_name_code === null ||
              String(l.report_name_code).startsWith("RN-109"),
          ),
          `${p} 作用域仅 RN-109 面`,
        ).toBe(true);
      } else if (p === "IP-0059") {
        // 2026-11-30 缺专属卡修复批：吸水率卡 aggregate-water-absorption 四份
        // 砂石报告共用（RN-103-1/2/3/4）——公式同形（饱和面干/烘干），default
        // 兜底保留供其余引用面。批R39 配置人裁批：+RN-103-5 轻集料 +
        // RN-104-1..5 砖瓦墙板砌块五面（同卡复用，缺专属卡界面配置管线）。
        expect(all.length, `${p} link 行数`).toBe(11);
        expect(
          all.filter((l) => l.param_interface_code === "default" && !l.report_name_code)
            .length,
          `${p} 全局 default 恰一条`,
        ).toBe(1);
        const scoped = all
          .filter((l) => l.param_interface_code === "aggregate-water-absorption")
          .map((l) => l.report_name_code)
          .sort();
        expect(scoped, `${p} 吸水率卡作用域十面`).toEqual([
          "RN-103-1",
          "RN-103-2",
          "RN-103-3",
          "RN-103-4",
          "RN-103-5",
          "RN-104-1",
          "RN-104-2",
          "RN-104-3",
          "RN-104-4",
          "RN-104-5",
        ]);
      } else {
        expect(all.length, `${p} link 行数`).toBe(1);
        expect(all[0]!.param_interface_code, `${p} 挂卡`).toBe("default");
        expect(all[0]!.report_name_code, `${p} 应无报告作用域`).toBeNull();
        expect(all[0]!.inspection_standard_code, `${p} 应无标准作用域`).toBeNull();
      }
    }
  });

  it("IP-0170 → particle-gradation（RN-103-1 作用域，IP-0577 同款防串卡）", () => {
    const all = links.filter((l) => l.inspection_parameter_code === "IP-0170");
    expect(all.length, "IP-0170 link 行数").toBe(1);
    expect(all[0]!.param_interface_code).toBe("particle-gradation");
    expect(all[0]!.report_name_code).toBe(REPORT);
    expect(all[0]!.inspection_standard_code).toBeNull();
  });
});

// 批R22b（2026-11-26 用户二报：建设用砂余 4 参数未配置界面）：报告名称预览
// 取数走 report_name_parameters（≠ junction），RN-103-1 的 15 参数引用中
// IP-0173 压碎值指标 / IP-0174 针片状颗粒含量 / IP-0442 亚甲蓝值 / IP-0561
// 石粉含量 四参数无 link（批R22 只补了 14684 junction 面）。修复同形状：
// 全局 default link。IP-0176 碱活性在 JGJ 52-2006 junction 面缺挂（预览不显
// 但同类缺口），随批补齐并钉 junction 全覆盖。
describe("建设用砂报告参数面 + JGJ 52 junction 挂卡（批R22b）", () => {
  const links = readSeed("inspection_param_interface_links.json");
  const rnParams = readSeed("inspection_report_name_parameters.json").filter(
    (r) => r.report_name_code === REPORT,
  );
  const jgj52 = readSeed("inspection_standard_parameters.json").filter(
    (r) => r.inspection_standard_code === "JGJ 52-2006",
  );

  it("RN-103-1 报告参数引用全集各 ≥1 挂接（append 前必红）", () => {
    expect(rnParams.length, "RN-103-1 参数引用数").toBe(15);
    const withLink = new Set(links.map((l) => l.inspection_parameter_code));
    const missing = rnParams
      .map((r) => r.inspection_parameter_code as string)
      .filter((c) => !withLink.has(c));
    expect(missing, "报告参数引用无挂接").toEqual([]);
  });

  it("批R22b 四参数挂卡面（缺专属卡修复批：IP-0442 +亚甲蓝卡@RN-103-1 作用域行，default 兜底保留；其余三参数仍全局 default 恰一条）", () => {
    for (const p of ["IP-0173", "IP-0174", "IP-0442", "IP-0561"]) {
      const all = links.filter((l) => l.inspection_parameter_code === p);
      if (p === "IP-0442") {
        // 2026-11-30 缺专属卡修复批：sand-methylene-blue@RN-103-1 作用域行
        expect(all.length, `${p} link 行数（default+专属）`).toBe(2);
        expect(
          all.some(
            (l) =>
              l.param_interface_code === "sand-methylene-blue" &&
              l.report_name_code === "RN-103-1",
          ),
          `${p} 挂 sand-methylene-blue @ RN-103-1`,
        ).toBe(true);
        expect(
          all.some(
            (l) =>
              l.param_interface_code === "default" &&
              !l.report_name_code &&
              !l.inspection_standard_code,
          ),
          `${p} default 兜底保留`,
        ).toBe(true);
      } else {
        expect(all.length, `${p} link 行数`).toBe(1);
        expect(all[0]!.param_interface_code, `${p} 挂卡`).toBe("default");
        expect(all[0]!.report_name_code, `${p} 应无报告作用域`).toBeNull();
        expect(all[0]!.inspection_standard_code, `${p} 应无标准作用域`).toBeNull();
      }
    }
  });

  it("JGJ 52-2006 junction 全集各 ≥1 挂接（IP-0176 碱活性随批补齐）", () => {
    expect(
      jgj52.map((r) => r.inspection_parameter_code).sort(),
      "JGJ 52 junction 面数",
    ).toHaveLength(17);
    const withLink = new Set(links.map((l) => l.inspection_parameter_code));
    const missing = jgj52
      .map((r) => r.inspection_parameter_code as string)
      .filter((c) => !withLink.has(c));
    expect(missing, "JGJ 52 junction 无挂接").toEqual([]);
  });
});
