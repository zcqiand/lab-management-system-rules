// GB/T 18046-2017（粒化高炉矿渣粉）tech-req 导入批护栏（2026-11-19）。
// 净导入面 5 行：表1 全级别单值行——流动度比 ≥95（IP-0222）/ 含水量 ≤1.0
// （IP-0565，表值「\1.0」≤ OCR 破损归一）/ 三氧化硫 ≤4.0（IP-0008）/
// 烧失量 ≤1.0（IP-0218，前言双证 3.0→1.0）/ 放射性 IRa·Iγ ≤1.0（IP-0062，
// string/expression，照 GB 175-2023 合一单行族形）。
// 先红后绿：shared 种子 append 之前必红（shared 种子 stash 后跑 gate L4 取红证据，
// 正门消费——批R3/批21372 stash 取证流程）。锚纪律：禁 clause_id 直取，表行全串
// 文本双证，candidates 由 _work/import-r4-techreq.py 产出（锚自审计全绿，5 HIGH）。
// 定性不导面（挂账另批，账 64）：比表面积/活性指数 per-grade 表行错位、密度/初凝
// 时间比/玻璃体/不溶物码不在 P7 链、氯离子 OCR 值反转不可靠、calc 候选面
// 附录A 式A.1-A.4 + 附录B 式B.1 + 6.6 烧失量校正式(1)(2)。
// 批R44 勘误（2026-11-30）：上列「氯离子 OCR 值反转不可靠」被 r44 语料 dump
// 翻案——表1 氯离子行干净可证（批R42「七标全零块」系探针 bucket 键/值错位
// bug 假象），IP-0582 ≤0.06 已随批导入（S105/S95/S75 同值 grade 塌缩）。
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const HERE = dirname(fileURLToPath(import.meta.url));
const here = (rel: string) => resolve(HERE, "../..", rel);

const techReqs = JSON.parse(
  readFileSync(
    here("../lab-management-system-shared/seeds/inspection_technical_requirements.json"),
    "utf8",
  ),
) as Array<Record<string, unknown>>;

const STD = "GB/T 18046-2017";
const OBJ = "OBJ-SP01-P7";
const rows = techReqs.filter((r) => r.judgment_standard_code === STD);

describe("GB/T 18046-2017 tech-req 批护栏", () => {
  it("恰 18 行（净导入面钉死：表1 全级别单值行×5；批R34批13 +11——密度/比表面积×3/活性指数 7d·28d×6/玻璃体含量；批R35 IP-0566 初凝时间比 ≤200 +1（OCR 裸值缺符邻接行符号模式+语义方向单证归一旗标 remark）；批R44 IP-0582 氯离子 ≤0.06 +1（S105/S95/S75 同值 grade 塌缩；批R42「氯离子阻塞面」系探针 bucket 键/值错位假象勘误——语料一直在库；不溶物仍阻塞面不导）", () => {
    expect(rows.length).toBe(18);
  });

  it("IP-0222 流动度比 ≥95 %（numeric，表1 pg4，全级别单行哨兵空）", () => {
    const r = rows.find((x) => x.inspection_parameter_code === "IP-0222");
    expect(r, "IP-0222 row missing").toBeDefined();
    expect(r!.inspection_object_code).toBe(OBJ);
    expect(r!.value_type).toBe("numeric");
    expect(r!.min_value).toBe(95);
    expect(r!.max_value).toBeNull();
    expect(r!.expression).toBe("≥95");
    expect(r!.unit).toBe("%");
    expect(r!.comparison).toBe("≥");
    expect(r!.judgment_mode).toBe("automatic");
    expect(r!.verification_status).toBe("verified");
    expect(r!.clause).toBe("表1");
    expect(r!.source_page).toBe(4);
    expect(typeof r!.source_hash).toBe("string");
    expect((r!.source_hash as string).length).toBe(16);
    for (const k of ["brand", "model", "grade", "spec", "sieve"]) {
      expect(r![k], `${k} sentinel`).toBe("");
    }
  });

  it("IP-0565 含水量 ≤1.0 %（numeric，表1 pg4；表值「\\1.0」≤ OCR 破损归一）", () => {
    const r = rows.find((x) => x.inspection_parameter_code === "IP-0565");
    expect(r, "IP-0565 row missing").toBeDefined();
    expect(r!.value_type).toBe("numeric");
    expect(r!.min_value).toBeNull();
    expect(r!.max_value).toBe(1.0);
    expect(r!.expression).toBe("≤1.0");
    expect(r!.unit).toBe("%");
    expect(r!.comparison).toBe("≤");
    expect(r!.judgment_mode).toBe("automatic");
    expect(r!.clause).toBe("表1");
    expect(r!.source_page).toBe(4);
  });

  it("IP-0008 三氧化硫 ≤4.0 %（numeric，表1 pg4；1596 同码族行形互证）", () => {
    const r = rows.find((x) => x.inspection_parameter_code === "IP-0008");
    expect(r, "IP-0008 row missing").toBeDefined();
    expect(r!.value_type).toBe("numeric");
    expect(r!.max_value).toBe(4.0);
    expect(r!.expression).toBe("≤4.0");
    expect(r!.unit).toBe("%");
    expect(r!.comparison).toBe("≤");
    expect(r!.clause).toBe("表1");
    expect(r!.source_page).toBe(4);
  });

  it("IP-0218 烧失量 ≤1.0 %（numeric，表1 pg4；前言双证 3.0→1.0）", () => {
    const r = rows.find((x) => x.inspection_parameter_code === "IP-0218");
    expect(r, "IP-0218 row missing").toBeDefined();
    expect(r!.value_type).toBe("numeric");
    expect(r!.max_value).toBe(1.0);
    expect(r!.expression).toBe("≤1.0");
    expect(r!.unit).toBe("%");
    expect(r!.comparison).toBe("≤");
    expect(r!.clause).toBe("表1");
    expect(r!.source_page).toBe(4);
  });

  it("IP-0062 放射性 string/expression ≤1.0（表1 pg4；IRa·Iγ 合一单行族形，语料 I→Iγ 归一）", () => {
    const r = rows.find((x) => x.inspection_parameter_code === "IP-0062");
    expect(r, "IP-0062 row missing").toBeDefined();
    expect(r!.value_type).toBe("string");
    expect(r!.target_value).toBe("");
    expect(r!.expression).toBe("≤1.0");
    expect(r!.unit).toBe("");
    expect(r!.comparison).toBe("≤");
    expect(r!.judgment_mode).toBe("automatic");
    expect(r!.clause).toBe("表1");
    expect(r!.source_page).toBe(4);
  });

  it("9 键唯一：批内 (obj,param,std) 无撞 + 与全库零撞", () => {
    const key = (r: Record<string, unknown>) =>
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
    const batchKeys = rows.map(key);
    expect(new Set(batchKeys).size).toBe(batchKeys.length);
    const allKeys = new Set(techReqs.map(key));
    expect(allKeys.size).toBe(techReqs.length);
  });

  it("source_hash 按语料代际两组：批R4-R35 十七行同源（同一表1 语料块全串锚）+ 批R44 IP-0582 行 r44 dump 独立溯源（同一表1 块、不同 dump 代际 sha16 不同）", () => {
    const legacy = rows.filter((x) => x.inspection_parameter_code !== "IP-0582");
    const legacyHashes = new Set(legacy.map((x) => x.source_hash));
    expect(legacyHashes.size).toBe(1);
    const r44 = rows.find((x) => x.inspection_parameter_code === "IP-0582");
    expect(r44, "IP-0582 row missing").toBeDefined();
    expect(r44!.source_hash).not.toEqual(legacy[0]!.source_hash);
    expect(String(r44!.source_hash).length).toBe(16);
  });
});
