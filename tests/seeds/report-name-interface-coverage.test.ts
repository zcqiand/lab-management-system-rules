// 批R24（2026-11-26 用户三报「还有很多报告参数界面缺少，请补充」）：全表面守卫——
// 每个报告名称引用的每个检测参数都必须能解析到参数界面（报告专属 link 优先、
// 通用 link 兜底，与 ReportNamePreviewModal 缺卡口径一致）。批R22/R22b 逐点修
// 的教训：缺口按报告逐个冒出来，缺的是一张全表面护栏。
// 修复形状（批R22/R22b 延续）：缺口调研（_work/iface-gap-survey.cjs）出 81 参数
// → 全局 default link（零新卡；scoped link 解析优先级更高，加全局兜底不串卡）。
// IP-0577 石子级配的专用筛孔卡属新卡设计（14685 筛孔矩阵按公称粒级分档）=人批面，
// 挂账另批，本批 default 保录入功能可用。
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

// 钉面：报告名称×参数引用对全集 260（去重后；含已解析面——护栏守护的是全表面，
// 不是只有缺口）。引用面扩容时随批改此数——改数即显式扩守护对象，禁止静默漂移。
const PAIR_TOTAL = 248; // 批R53：摘 IP-0584@RN-104-1（用户裁定放弃导入清显，批R49 IP-0012 同款形状），rnp 249→248

// 批R24 缺口调研的参数清单（批回归锚；硬编码显式钉，后续批次加 link 不动此列；
// 原始 81，删 IP-0564 拆双码后 80（2026-11-29 批R34人裁1），删 IP-0226 后 79
//（2026-11-30 环刀法最大干密度绑卡批——引用面 RN-109-1/3 双双有作用域卡，
// default 同批摘除无失卡面，IP-0568 先例），删 IP-0056/IP-0189/IP-0195 后 76
//（2026-11-30 批R41 新卡批——三参数各挂真卡 flexural-strength/dry-density/
// frost-resistance 通用行摘 default，IP-0564/IP-0226 先例），删 IP-0010/IP-0011/
// IP-0034/IP-0045 后 72（2026-11-30 批R42b 四直录卡批——tensile-force/
// tensile-elongation/tensile-strength/solid-content 通用行摘 default，批R41 同款），
// 删 IP-0003 后 71（2026-11-30 批R43 人裁 A 案——cement-mortar-strength-ratio
// 直录卡「28d 抗压强度比 (%)」通用行摘 default，JGJ 63-2006 强度比试验；
// IP-0564/IP-0226/IP-0003 三保留先例至此全部清账），删 IP-0223 后 70
//（2026-12-01 批R47 建筑砂浆缺专属卡批——mortar-consistency 纯 input 直录卡
// 通用行摘 default；同批 IP-0177 挂 mortar-apparent-density 但不在本列），
// 删 IP-0012 后 69（2026-12-01 批R49 重复条目退役——IP-0012 低温柔度与
// IP-0022 低温柔性同语义重复（23445 remark 在册裁定在册码=IP-0022），
// rnp/junction/default link/字典本体四行全摘，RN-110-4 缺导入转绿），
// 删 IP-0584 后 68（2026-12-01 批R53 清显批——用户裁定放弃导入的常驻 UI 面：
// rnp RN-104-1 行 + default link 两行摘除、字典本体保留（sample_receipts 引用），
// 批R49 IP-0012 同款形状、junction 本不在册零动），
// 删 IP-0023 后 67（2026-12-02 JC/T 483 拆码挂链收尾批——IP-0023 拆码→IP-0757
// 最大拉伸强度（IP-0017 断裂伸长率复用通用码），四链面 rnp/junction×2/pi_links
// default 随批换指 IP-0757，default link 一行随迁非摘除，故本列摘 IP-0023 出列）
const BATCH_R24_PARAMS = [
  "IP-0005",
  "IP-0009",
  "IP-0013",
  "IP-0014",
  "IP-0015",
  "IP-0017",
  "IP-0018",
  "IP-0019",
  "IP-0020",
  "IP-0021",
  "IP-0022",
  "IP-0025",
  "IP-0026",
  "IP-0027",
  "IP-0028",
  "IP-0030",
  "IP-0031",
  "IP-0032",
  "IP-0033",
  "IP-0053",
  "IP-0054",
  "IP-0090",
  "IP-0108",
  "IP-0181",
  "IP-0186",
  "IP-0187",
  "IP-0191",
  "IP-0192",
  "IP-0193",
  "IP-0194",
  "IP-0199",
  "IP-0200",
  "IP-0205",
  "IP-0206",
  "IP-0207",
  "IP-0209",
  "IP-0212",
  "IP-0214",
  "IP-0215",
  "IP-0220",
  "IP-0222",
  "IP-0293",
  "IP-0322",
  "IP-0327",
  "IP-0383",
  "IP-0386",
  "IP-0387",
  "IP-0396",
  "IP-0397",
  "IP-0544",
  "IP-0562",
  "IP-0563",
  "IP-0566",
  "IP-0567",
  "IP-0569",
  "IP-0570",
  "IP-0571",
  "IP-0577",
  "IP-0578",
  "IP-0579",
  "IP-0580",
  "IP-0581",
  "IP-0582",
  "IP-0583",
  "IP-0585",
  "IP-0586",
  "IP-0587",
];

describe("报告名称参数引用 → 参数界面 全表面覆盖（批R24）", () => {
  const rnParams = readSeed("inspection_report_name_parameters.json");
  const links = readSeed("inspection_param_interface_links.json");

  it("引用对全集规模钉面（本护栏守护对象；扩容随批改 PAIR_TOTAL）", () => {
    const pairs = new Set(
      rnParams.map((r) => `${r.report_name_code}|${r.inspection_parameter_code}`),
    );
    expect(pairs.size, "报告名称×参数引用对数").toBe(PAIR_TOTAL);
  });

  it("每个报告名称引用的参数都能解析到界面（报告专属或通用兜底；append 前必红）", () => {
    const missing: string[] = [];
    const seen = new Set<string>();
    for (const r of rnParams) {
      const rn = r.report_name_code as string;
      const pc = r.inspection_parameter_code as string;
      const key = `${rn}|${pc}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const candidates = links.filter((l) => l.inspection_parameter_code === pc);
      const resolved =
        candidates.find((l) => l.report_name_code === rn) ??
        candidates.find((l) => !l.report_name_code);
      if (!resolved) missing.push(key);
    }
    expect(missing, "报告引用参数无法解析到参数界面").toEqual([]);
  });

  it("RN-109 含水率 IP-0156 挂土工域作用域卡（2026-11-30 含水率绑卡批；default 兜底仅供其余引用面）", () => {
    // 用户令「都没有含水率，请修复」：IP-0156 此前仅 default 兜底（v3 口径④
    // 判齐但无真卡面），按 IP-0189 补绑批同款绑到土工域现役卡——击实卡含水率
    // w 列 / 灌砂·环刀卡 waterContents 列。
    const CASES: Array<[string, string]> = [
      ["RN-109-1", "soil-compaction"],
      ["RN-109-2", "soil-compaction-degree-sand"],
      ["RN-109-3", "soil-compaction-degree-ring"],
    ];
    for (const [rn, card] of CASES) {
      const scoped = links.filter(
        (l) => l.inspection_parameter_code === "IP-0156" && l.report_name_code === rn,
      );
      expect(scoped.length, `${rn} IP-0156 作用域行数`).toBe(1);
      expect(scoped[0]!.param_interface_code, `${rn} IP-0156 挂卡`).toBe(card);
    }
    // default 兜底保留：RN-103-1..4/RN-106-1/RN-107-1 六份引用面仍消费
    const generic = links.filter(
      (l) => l.inspection_parameter_code === "IP-0156" && !l.report_name_code,
    );
    expect(generic.length, "IP-0156 全局 default 行数（其余引用面兜底）").toBe(1);
  });

  it("RN-103/107 缺专属卡修复批五报告绑卡钉（2026-11-30 人批扩 PK：pi_links 作用域唯一四列化）", () => {
    // 用户五报缺专属卡（RN-107-2/RN-103-2/RN-103-3/RN-103-4/RN-103-1）。
    // RN-103-3（普通混凝土用砂）复用批R31b sand-* 卡（扩 PK 后同卡跨报告各挂
    // 一行）；RN-103-2/4（碎（卵）石）挂 gravel-* 新卡；吸水率卡四份砂石报告
    // 共用（公式同形）；RN-107-2（粉煤灰）挂掺合料域新卡。default 全保留。
    const CASES: Array<[string, string[]]> = [
      ["RN-103-1", ["IP-0059", "IP-0442"]],
      [
        "RN-103-2",
        [
          "IP-0059",
          "IP-0171",
          "IP-0172",
          "IP-0175",
          "IP-0177",
          "IP-0178",
          "IP-0179",
          "IP-0577",
        ],
      ],
      [
        "RN-103-3",
        [
          "IP-0059",
          "IP-0171",
          "IP-0172",
          "IP-0175",
          "IP-0177",
          "IP-0178",
          "IP-0179",
          "IP-0185",
          "IP-0577",
        ],
      ],
      [
        "RN-103-4",
        [
          "IP-0059",
          "IP-0171",
          "IP-0172",
          "IP-0175",
          "IP-0177",
          "IP-0178",
          "IP-0179",
          "IP-0577",
        ],
      ],
      ["RN-107-2", ["IP-0219", "IP-0549"]],
    ];
    for (const [rn, ips] of CASES) {
      for (const ip of ips) {
        const scoped = links.filter(
          (l) =>
            l.inspection_parameter_code === ip &&
            l.report_name_code === rn &&
            l.param_interface_code !== "default",
        );
        expect(scoped.length, `${rn} / ${ip} 作用域真卡行数（append 前必红）`).toBe(1);
      }
    }
    // 批R44（2026-11-30）：IP-0565 转 flyash-oven-moisture 通用行（report null，
    // default 同批摘除）——RN-107-1（矿粉）缺专属卡收口 + RN-107-2 两面齐
    //（②口径：通用具体卡 reportNameCode 空 + interface≠default）。
    const ip0565 = links.filter((l) => l.inspection_parameter_code === "IP-0565");
    expect(ip0565, "IP-0565 link 行数").toHaveLength(1);
    expect(ip0565[0]!.param_interface_code, "IP-0565 挂卡").toBe("flyash-oven-moisture");
    expect(ip0565[0]!.report_name_code, "IP-0565 通用行").toBeNull();
    // RN-103-3 八行复用绑定：sand-*/particle-gradation 同卡第二份报告
    const REUSE: Array<[string, string]> = [
      ["IP-0171", "sand-fines"],
      ["IP-0172", "sand-clay-lump"],
      ["IP-0175", "sand-soundness"],
      ["IP-0177", "sand-apparent-density"],
      ["IP-0178", "sand-bulk-density"],
      ["IP-0179", "sand-void-ratio"],
      ["IP-0185", "sand-shell"],
      ["IP-0577", "particle-gradation"],
    ];
    for (const [ip, card] of REUSE) {
      const row = links.find(
        (l) =>
          l.inspection_parameter_code === ip &&
          l.param_interface_code === card &&
          l.report_name_code === "RN-103-3",
      );
      expect(row, `RN-103-3 复用 ${card}（${ip}）`).toBeDefined();
    }
  });

  it("批R24 的 67 参数各恰一条全局 default link（无任何作用域；批R53 摘 IP-0584、拆码收尾批摘 IP-0023 后）", () => {
    expect(BATCH_R24_PARAMS.length, "批R24 参数清单数").toBe(67);
    for (const pc of BATCH_R24_PARAMS) {
      const generic = links.filter(
        (l) =>
          l.inspection_parameter_code === pc &&
          !l.report_name_code &&
          !l.inspection_standard_code,
      );
      expect(generic.length, `${pc} 全局 default link 行数`).toBe(1);
      expect(generic[0]!.param_interface_code, `${pc} 挂卡`).toBe("default");
    }
  });

  it("JC/T 483 拆码挂链收尾：IP-0023 四链面清零、IP-0757 随批接管（2026-12-02；append 前必红）", () => {
    // 2026-12-02 拆码批（用户裁）清零了 IP-0023 的 TR 行（→IP-0757 最大拉伸强度
    // +IP-0017 断裂伸长率复用），但 rnp/junction/pi_links 挂链没跟——RN-110-2
    // 「缺导入 1」复发（importedParams=sp∪tr 口径，IP-0023 四链面在而导入痕迹零）。
    // 本钉守护换指终态；换指前本测试红（真红目击在案）。
    const rnpRows = rnParams.filter((r) => r.inspection_parameter_code === "IP-0023");
    expect(rnpRows, "rnp IP-0023 残留行").toEqual([]);
    const rn1102 = rnParams.find(
      (r) =>
        r.report_name_code === "RN-110-2" && r.inspection_parameter_code === "IP-0757",
    );
    expect(rn1102, "RN-110-2 × IP-0757 rnp 行在").toBeDefined();

    const junction = readSeed("inspection_object_parameters.json");
    expect(
      junction.filter((r) => r.inspection_parameter_code === "IP-0023"),
      "junction IP-0023 残留行",
    ).toEqual([]);
    for (const oc of [
      "OBJ-SP01-P10-sealing-and-other-waterproofing-materials",
      "OBJ-SP07-P15",
    ]) {
      expect(
        junction.find(
          (r) =>
            r.inspection_object_code === oc && r.inspection_parameter_code === "IP-0757",
        ),
        `${oc} × IP-0757 junction 行在`,
      ).toBeDefined();
    }

    const default0757 = links.filter(
      (l) =>
        l.inspection_parameter_code === "IP-0757" &&
        !l.report_name_code &&
        !l.inspection_standard_code,
    );
    expect(default0757.length, "IP-0757 全局 default link 行数").toBe(1);
    expect(default0757[0]!.param_interface_code, "IP-0757 挂卡").toBe("default");
    // 引用可解析性（护栏测试②同口径）：换指后 RN-110-2 的 IP-0757 引用须解析到界面
    const resolved = links.filter((l) => l.inspection_parameter_code === "IP-0757");
    expect(
      resolved.some((l) => l.report_name_code === "RN-110-2") ||
        resolved.some((l) => !l.report_name_code),
      "RN-110-2 × IP-0757 引用可解析到界面",
    ).toBe(true);
  });
});
