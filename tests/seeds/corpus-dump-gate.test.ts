// 批R20 Task 1：corpus-dump 等值门纯函数（先红后绿）。
// 挂账转正（用户 2026-11-26 人裁）：--std 子串混部（2653→26538 先例，批R17 实锤）
// + dump 文件名斜杠落 corpus-JG/ 子目录（批R19 实锤）。
import { describe, expect, it } from "vitest";
import {
  normalizeStdCode,
  exactGate,
  safeDumpName,
} from "../../src/lib/standard-gen/corpus-dump-gate";

describe("corpus-dump 等值门（批R20 工具修）", () => {
  it("normalizeStdCode 去全部空白+/T 归一（spaced 真形与 GB/T≡GB 同形等值）", () => {
    expect(normalizeStdCode("GB/T 13545 - 2014")).toBe("GB13545-2014");
    expect(normalizeStdCode("JG/T 163-2013")).toBe("JG163-2013");
  });

  it("normalizeStdCode /T 形等值（语料 /T 丢字符码形事实，批R34批9 GB/T 18173.2-2014 实锤）", () => {
    expect(normalizeStdCode("GB/T 18173.2-2014")).toBe(
      normalizeStdCode("GB 18173.2-2014"),
    );
    expect(normalizeStdCode("JG/T 163-2013")).toBe(normalizeStdCode("JG 163-2013"));
    // 同号跨 /T 形不串不同标准：年份/号不同仍互斥
    expect(normalizeStdCode("GB/T 18173.2-2014")).not.toBe(
      normalizeStdCode("GB 18173.2-2012"),
    );
    expect(normalizeStdCode("GB/T 18173.2-2014")).not.toBe(
      normalizeStdCode("GB 18242-2008"),
    );
  });

  it("exactGate：全码命中单变体；spaced 真形经 normalize 命中", () => {
    const v = { "GB/T 13545 - 2014": 41, "GB/T 13544-2011": 39 };
    expect(exactGate(v, "GB/T 13545 - 2014").exact).toEqual(["GB/T 13545 - 2014"]);
    expect(exactGate(v, "GB/T 13545-2014").exact).toEqual(["GB/T 13545 - 2014"]);
  });

  it("exactGate：子串混部码零 exact、其余进 others（2653→26538 先例）", () => {
    const v = { "GB/T 26538-2011": 54, "GB/T 2653-2008": 45 };
    const g = exactGate(v, "2653");
    expect(g.exact).toEqual([]);
    expect(g.others).toEqual(["GB/T 2653-2008", "GB/T 26538-2011"]); // 确定序=字典序
  });

  it("safeDumpName：JG/T 形斜杠消毒（corpus-JG/ 子目录事故）", () => {
    expect(safeDumpName("JG/T 163-2013")).toBe("JG-T 163-2013");
    expect(safeDumpName("GB/T 50081-2019")).toBe("GB-T 50081-2019");
  });
});
