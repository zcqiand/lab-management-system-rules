// IP-0715 拆码批护栏（2026-12-02 用户裁「拆码」）：GB/T 19250-2013 表3 可溶性
// 重金属按元素拆码——铅/镉/铬/汞各立子码（IP-0758~0761），元素值出 spec 轴
//（spec 轴回归纯规格语义，卷材涂料规格轴批同向）；拆码后 IP-0715 零引用随批
// 摘码（批R49 摘 IP-0012 先例）。共用品复用优先于新立码不适用：四元素为表3
// 分列子指标，无既有通用码可复用（IP-0645 总铅=GB/T 18242-2025 6.4 另一面）。
// 背景：×4 行为 OCR 判读行（remark 自记「错字以原 PDF 为准」），挂账经用户
// 原文实证后裁拆码。
// RED 基线：拆码前 IP-0715 ×4 挂 spec 轴（铅Pb/镉Cd/铬Cr/汞Hg）——对旧形状必红。
import { describe, expect, it } from "vitest";
import { loadSharedSeedRaw } from "../helpers/shared-seeds";

interface TrSeedRow {
  inspection_object_code: string;
  inspection_parameter_code: string;
  judgment_standard_code: string;
  spec: string;
  conditions: string;
  expression: string;
  remark: string;
  clause: string;
}

interface ParamSeedRow {
  code: string;
  name: string;
  unit: string | null;
  source_type: string;
}

interface ObjParamSeedRow {
  inspection_object_code: string;
  inspection_parameter_code: string;
}

const NEW_CODES = [
  { code: "IP-0758", name: "可溶性铅", max: 90 },
  { code: "IP-0759", name: "可溶性镉", max: 75 },
  { code: "IP-0760", name: "可溶性铬", max: 60 },
  { code: "IP-0761", name: "可溶性汞", max: 60 },
] as const;

describe("IP-0715 拆码批（2026-12-02）", () => {
  const tr = loadSharedSeedRaw("inspection_technical_requirements") as TrSeedRow[];

  it("① IP-0715 TR 清零（四行全拆）", () => {
    expect(tr.filter((r) => r.inspection_parameter_code === "IP-0715").length).toBe(0);
  });

  it("② 四元素子码落 GB/T 19250-2013 表3，spec/conditions 归空", () => {
    const rows = tr.filter(
      (r) =>
        r.judgment_standard_code === "GB/T 19250-2013" &&
        NEW_CODES.some((c) => c.code === r.inspection_parameter_code),
    );
    expect(rows.length).toBe(4);
    for (const c of NEW_CODES) {
      const r = rows.find((x) => x.inspection_parameter_code === c.code);
      expect(r, c.code).toBeDefined();
      expect(r!.inspection_object_code).toBe("OBJ-SP01-P10-waterproof-coating");
      expect(r!.spec).toBe("");
      expect(r!.conditions).toBe("");
      expect(r!.clause).toBe("表3");
      expect(r!.expression).toBe(`≤${c.max}`);
      expect(r!.remark).toContain("2026-12-02 IP-0715 拆码批");
    }
  });

  it("③ parameters：四子码在册（unit mg/kg）+ IP-0715 摘码", () => {
    const ps = loadSharedSeedRaw("inspection_parameters") as ParamSeedRow[];
    for (const c of NEW_CODES) {
      const p = ps.find((x) => x.code === c.code);
      expect(p, c.code).toBeDefined();
      expect(p!.name).toBe(c.name);
      expect(p!.unit).toBe("mg/kg");
      expect(p!.source_type).toBe("official");
    }
    expect(ps.find((x) => x.code === "IP-0715")).toBeUndefined();
  });

  it("④ object_parameters：防水涂料对象四子码绑定在册、IP-0715 清零", () => {
    const op = loadSharedSeedRaw("inspection_object_parameters") as ObjParamSeedRow[];
    const obj = "OBJ-SP01-P10-waterproof-coating";
    for (const c of NEW_CODES) {
      expect(
        op.find(
          (x) =>
            x.inspection_object_code === obj && x.inspection_parameter_code === c.code,
        ),
        c.code,
      ).toBeDefined();
    }
    expect(op.filter((x) => x.inspection_parameter_code === "IP-0715").length).toBe(0);
  });
});
