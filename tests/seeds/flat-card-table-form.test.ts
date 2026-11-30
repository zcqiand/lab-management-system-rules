// 参数卡表格化批（2026-11-18 用户裁定两则 + 图示）：
// ①「凝结时间参数界面布局应改成表格形式，其他类似的也要改成表格形式」
//   图示：表头「凝结时间(min)」列 初凝(min)/标准要求(min)/终凝(min)/标准要求(min)
// ②「氯离子含量界面布局应改成表格形式，一般都需要有技术要求，其他类似的也要改成表格形式」
//   图示：技术要求 / ✳检测结果 / 评定（评定保留卡头右上角自动评定，表内不做——
//   GB 175 氯离子行 max=null 技术要求面未拆，机判不成立，裁定在案）。
// 2026-11-20 收敛批（用户裁定「同构卡直接用默认卡+link 引用；单位由参数传入」）：
//   20 张纯单值同构卡（rows=1 + 技术要求(req_select)/检测结果(unit)(input) 两列）
//   全部删除，link 重指 default；列头单位由渲染端按 tech-req 行 unit（优先）/
//   参数字典 unit（兜底）动态注入——本文件钉收敛面：删卡面/link 重指面/
//   无列头写死单位面/default 卡形状面；多行表卡（凝结时间）与 computed 卡不收敛，
//   形状钉留在本文件与 formula-calc-wiring.test.ts。
// 渲染行为（table/req_select/单位注入通用面）由 DynamicFormRenderer.dom 覆盖。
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

const interfaces = readSeed("inspection_param_interfaces.json");
const byCode = (code: string) =>
  interfaces.find((r) => r.code === code) as {
    code: string;
    name: string;
    version: number;
    config: { fields: Array<Record<string, unknown>> };
  };

type Col = { field: string; label: string; mode: string };

// 收敛批删除的 20 张单值同构卡 → 承接参数（link 重指 default）
const MERGED: Array<[string, string]> = [
  ["cement-chloride", "IP-0004"],
  ["cement-alkali", "IP-0007"],
  ["cement-so3", "IP-0008"],
  ["cement-loss-on-ignition", "IP-0218"],
  ["concrete-elastic-modulus", "IP-0202"],
  ["soil-optimum-moisture", "IP-0227"],
  ["cement-mgo", "IP-0006"],
  ["cement-fineness-surface", "IP-0548"],
  ["cement-initial-set", "IP-0550"],
  ["cement-final-set", "IP-0551"],
  ["cement-soundness-boil", "IP-0552"],
  ["cement-soundness-autoclave", "IP-0553"],
  ["cement-water-requirement", "IP-0638"],
  ["flyash-fineness", "IP-0549"],
  ["flyash-water-requirement-ratio", "IP-0219"],
  ["flyash-activity-index", "IP-0221"],
  ["flyash-moisture-content", "IP-0565"],
  ["flyash-free-calcium-oxide", "IP-0403"],
  ["flyash-density", "IP-0074"],
  ["flyash-calcium-sulfite-hemihydrate", "IP-0637"],
];

describe("平铺卡表格化（2026-11-18 表格化批种子护栏；多行表卡形状）", () => {
  it("cement-setting-time v2：表格 初凝/标准要求/终凝/标准要求（图示形状）", () => {
    const i = byCode("cement-setting-time");
    expect(i.version).toBe(2);
    const table = i.config.fields[0] as Record<string, unknown>;
    expect(table.type).toBe("table");
    expect(table.rows).toBe(2);
    const cols = table.columns as Col[];
    expect(cols.map((c) => c.label)).toEqual([
      "初凝 (min)",
      "标准要求 (min)",
      "终凝 (min)",
      "标准要求 (min)",
    ]);
    expect(cols.map((c) => c.mode)).toEqual([
      "input",
      "req_select",
      "input",
      "req_select",
    ]);
    expect(table.showLabel).toBe(false);
  });
});

describe("收敛批：单值同构卡→默认卡+link（2026-11-20 用户裁定）", () => {
  it("20 张单值同构卡已删除（渲染统一走 default）", () => {
    for (const [code] of MERGED) {
      expect(byCode(code), `${code} 应已删除`).toBeUndefined();
    }
  });

  it("20 参数 link 重指 default 且恰好一条（append 前必红）", () => {
    // 2026-11-21 批F2 收官修正：IP-0004/0007/0008/0218/0403 五参数获专用
    // formula 卡（cement-chem-*），default 旧 link 随批摘除（IP-0568 挂真卡
    // 摘 default 先例）——resolveInterfaceByParam pool[0] 先落库先赢，残留
    // default=新卡被遮蔽（用户上屏验收发现）。其余 15 参数维持 default。
    // 2026-11-30 缺专属卡补绑批（完成度列口径 v3 落地面）：五参数挂现行 v2
    // 表格卡并同批摘 default（引用面仅 RN-101/RN-109-1，摘除无失卡面）；
    // IP-0549 随缺专属卡修复批再翻面（RN-107-2 挂 flyash-sieve-fineness 真卡，
    // default 摘除），断言见 IP-0549 专用分支。
    const F2_REALLOCATED: Record<string, string> = {
      "IP-0004": "cement-chem-chloride",
      "IP-0007": "cement-chem-alkali",
      "IP-0008": "cement-chem-sulfate",
      "IP-0218": "cement-chem-loi",
      "IP-0403": "cement-chem-fcao",
      // MgO 三参数三卡批（2026-11-25 人批）：IP-0006 default link 重指
      // EDTA 差减法 formula 卡（同批 F2 五参数先例）。
      "IP-0006": "cement-chem-mgo-edta",
      // 2026-11-30 补绑批：水泥/土工五参数挂现行真卡（摘 default）；
      // IP-0549 双 link 特例（值仅作分支路由，断言见 IP-0549 专用分支）。
      "IP-0548": "cement-fineness",
      "IP-0549": "cement-fineness",
      "IP-0550": "cement-setting-time",
      "IP-0551": "cement-setting-time",
      "IP-0552": "cement-soundness",
      "IP-0227": "soil-compaction",
      // 2026-11-30 缺专属卡修复批：粉煤灰面三参数（路由值仅作分支入口，
      // 断言见各专用分支）
      "IP-0219": "flyash-water-demand-ratio",
      "IP-0565": "flyash-oven-moisture",
    };
    const links = readSeed("inspection_param_interface_links.json") as Array<
      Record<string, unknown>
    >;
    for (const [code, paramCode] of MERGED) {
      const old = links.filter((l) => l.param_interface_code === code);
      expect(old.length, `${code} 残留 link`).toBe(0);
      const all = links.filter((l) => l.inspection_parameter_code === paramCode);
      const realloc = F2_REALLOCATED[paramCode];
      if (realloc) {
        // 批R31（2026-11-27 人批裁④）：IP-0004 双 link（IP-0577 先例）——
        // 水泥 176 面 cement-chem-chloride 全局 + 海砂 494 面
        // sea-sand-chloride RN-103-1 作用域；其余 realloc 参数维持恰一条。
        if (paramCode === "IP-0004") {
          expect(all.length, `${paramCode} link 行数（双卡并存）`).toBe(2);
          expect(
            all.some((l) => l.param_interface_code === realloc),
            `${paramCode} 挂 ${realloc}`,
          ).toBe(true);
          expect(
            all.some(
              (l) =>
                l.param_interface_code === "sea-sand-chloride" &&
                l.report_name_code === "RN-103-1",
            ),
            `${paramCode} 挂 sea-sand-chloride @ RN-103-1`,
          ).toBe(true);
        } else if (paramCode === "IP-0549") {
          // 2026-11-30 缺专属卡修复批：RN-107-2 挂 flyash-sieve-fineness 真卡
          //（45μm 筛析 formula 卡；收敛批旧码 flyash-fineness 已删不复活）——
          // RN-101/RN-107-2 两面真卡齐，default 兜底随批摘除（批F2 无失卡面先例）。
          expect(all.length, `${paramCode} link 行数（双面真卡）`).toBe(2);
          expect(
            all.some(
              (l) =>
                l.param_interface_code === "cement-fineness" &&
                l.report_name_code === "RN-101",
            ),
            `${paramCode} 挂 cement-fineness @ RN-101`,
          ).toBe(true);
          expect(
            all.some(
              (l) =>
                l.param_interface_code === "flyash-sieve-fineness" &&
                l.report_name_code === "RN-107-2",
            ),
            `${paramCode} 挂 flyash-sieve-fineness @ RN-107-2`,
          ).toBe(true);
        } else if (paramCode === "IP-0219") {
          // 2026-11-30 缺专属卡修复批：IP-0219 仅 RN-107-2 引用且已挂
          // flyash-water-demand-ratio 真卡（需水之比 formula 卡）——default 摘除。
          expect(all.length, `${paramCode} link 行数（真卡齐面）`).toBe(1);
          expect(all[0]!["param_interface_code"], `${paramCode} 挂卡`).toBe(
            "flyash-water-demand-ratio",
          );
          expect(all[0]!["report_name_code"], `${paramCode} 作用域`).toBe("RN-107-2");
        } else if (paramCode === "IP-0565") {
          // 批R44（2026-11-30）：RN-107-1 缺专属卡收口——pi_links PK 双键
          //（param,interface）塌缩约束下不能再加第二条 flyash-oven-moisture
          // 行，改为 RN-107-2 作用域行转通用行（report null）+ default 摘除：
          // 单条通用具体卡两面齐（RN-107-1/RN-107-2 均 ②口径命中）。
          expect(all.length, `${paramCode} link 行数（单条通用行）`).toBe(1);
          expect(
            all[0]!["param_interface_code"],
            `${paramCode} 挂 flyash-oven-moisture`,
          ).toBe("flyash-oven-moisture");
          expect(
            all[0]!["report_name_code"],
            `${paramCode} 通用行（report null）`,
          ).toBeNull();
          expect(
            all[0]!["inspection_standard_code"],
            `${paramCode} 无标准作用域`,
          ).toBeNull();
        } else {
          expect(all.length, `${paramCode} link 行数`).toBe(1);
          expect(all[0]!["param_interface_code"], `${paramCode} 挂卡`).toBe(realloc);
        }
      } else {
        const hits = all.filter((l) => l.param_interface_code === "default");
        expect(hits.length, `${paramCode}→default link 缺失`).toBe(1);
        expect(all.length, `${paramCode} link 行数`).toBe(1);
      }
    }
  });

  it("无列头写死单位：全 interfaces 无「检测结果 (…)」形 label（单位走渲染端注入）", () => {
    for (const i of interfaces) {
      const fields = (i.config as { fields?: Array<Record<string, unknown>> }).fields;
      for (const f of fields ?? []) {
        const cols = f.columns as Col[] | undefined;
        if (!Array.isArray(cols)) continue;
        for (const c of cols) {
          expect(c.label, `${i.code}/${c.field}`).not.toMatch(/^检测结果 \(/);
        }
      }
    }
  });

  it("default 兜底卡 v2：更名「默认卡」+ 表格 技术要求(req_select)+检测结果(input)（纯标签无单位后缀）", () => {
    const i = byCode("default");
    expect(i.name).toBe("默认卡");
    expect(i.version).toBe(2);
    const table = i.config.fields[0] as Record<string, unknown>;
    expect(table.type).toBe("table");
    expect(table.rows).toBe(1);
    expect(table.showLabel).toBe(false);
    const cols = table.columns as Col[];
    expect(cols.map((c) => c.mode)).toEqual(["req_select", "input"]);
    expect(cols[0]!.label).toBe("技术要求");
    expect(cols[1]!.label).toBe("检测结果");
  });

  // 批R47（2026-12-01）建筑砂浆缺专属卡批：IP-0223 稠度/mortar-consistency、
  // IP-0177 表观密度/mortar-apparent-density 两张纯 input 直录卡（恰 1 input
  // 列无 req 列——砂浆面无 tr 限值行，JGJ/T 70-2009 方法标无限值，cement-soundness
  // 先例；表观密度不复用 sand/gravel 容量瓶法卡，字段语义错域）+ 通用行挂真卡摘
  // default（r39/r41/r42b/r43 先例）。批R46 v3 全库对账唯一残面 RN-108-1 ×2 收口。
  it("批R47：砂浆两直录卡 v1 纯 input 形 + 单条通用行摘 default", () => {
    for (const code of ["mortar-consistency", "mortar-apparent-density"]) {
      const i = byCode(code);
      expect(i.version, `${code} 版本`).toBe(1);
      const table = i.config.fields[0] as Record<string, unknown>;
      expect(table.type, `${code} 表格形`).toBe("table");
      expect(table.rows, `${code} 单行`).toBe(1);
      const cols = table.columns as Col[];
      expect(cols.length, `${code} 恰 1 列`).toBe(1);
      expect(cols[0]!.mode, `${code} 纯 input 无 req 列`).toBe("input");
    }
    const links = readSeed("inspection_param_interface_links.json") as Array<
      Record<string, unknown>
    >;
    const CASES: Array<[string, string]> = [
      ["IP-0223", "mortar-consistency"],
      ["IP-0177", "mortar-apparent-density"],
    ];
    for (const [paramCode, card] of CASES) {
      const all = links.filter((l) => l.inspection_parameter_code === paramCode);
      const generic = all.filter((l) => !l.report_name_code);
      expect(generic.length, `${paramCode} 通用行数（恰 1，default 已摘）`).toBe(1);
      expect(generic[0]!["param_interface_code"], `${paramCode} 挂卡`).toBe(card);
      expect(
        all.filter((l) => l.param_interface_code === "default").length,
        `${paramCode} default 残留`,
      ).toBe(0);
    }
  });
});
