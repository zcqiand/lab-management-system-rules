// calc 查找 helper（2026-11-24 evaluate 查找式批，spec 裁定 2/3）：
// selectCalcMethod = records 同构选行（param+std 过滤，obj 升序首个）；
// lookupTechReq = obj/param/judgmentStandard 查行 + 样品属性过滤 + verified
// 优先、sortOrder 升序取首。evaluate 与 records 共用——选择逻辑单源，
// 不再前端/rules 各抄一遍（spec §2 动机 2）。
import { and, asc, eq, sql, type SQL } from "drizzle-orm";
import { db } from "../db/client.js";
import { localeScope } from "./locale-scope.js";
import {
  inspectionCalculationMethods,
  inspectionTechnicalRequirements,
} from "../db/schema.js";
import type { TechReqLike } from "./verdict.js";

type MethodRow = typeof inspectionCalculationMethods.$inferSelect;
type TechReqRow = typeof inspectionTechnicalRequirements.$inferSelect;

/** 样品属性上下文（shared CalcSampleContext 镜像；前端 specification → wire spec）。 */
export interface CalcSample {
  brand?: string;
  grade?: string;
  spec?: string;
  model?: string;
}

/**
 * param+std 选方法行：多行取 inspectionObjectCode 升序首个（裁定 2，records 同构）。
 * 2026-11-25 人裁批：testingStandardCode 可空——空时仅按参数过滤（「就算没有检测
 * 依据也应该通过检测参数找到计算方法」）。
 * 多语言切片（2026-12-28 locale-scope 批）：tenantId 带语言后缀 ⇒ 只看 -<sfx> 副本行；
 * 基础租户 ⇒ 排除全部副本行；缺省（旧测试直调）= 不切片。
 */
export async function selectCalcMethod(
  parameterCode: string,
  testingStandardCode?: string,
  tenantId?: string,
): Promise<MethodRow | undefined> {
  const conds: (SQL | undefined)[] = [];
  if (tenantId)
    conds.push(localeScope(tenantId, inspectionCalculationMethods.inspectionObjectCode));
  conds.push(eq(inspectionCalculationMethods.inspectionParameterCode, parameterCode));
  if (testingStandardCode)
    conds.push(eq(inspectionCalculationMethods.testingStandardCode, testingStandardCode));
  const rows = await db
    .select()
    .from(inspectionCalculationMethods)
    .where(and(...conds))
    .orderBy(asc(inspectionCalculationMethods.inspectionObjectCode))
    .limit(1);
  return rows[0];
}

/** 样品属性过滤（spec 裁定 3 人裁；2026-11-25 人裁 B 改严格）：
 * 行属性非空且 ≠ sample 对应键 ⇒ 排除；行属性空=通配不过滤（镜像前端
 * reqOptions 过滤语义）。sample 键缺失/空串一律按空串严格比对（前端
 * compactSample 把空键剔除 ⇒ 服务端缺键与空串同形；非空行全排除——
 * 三氧化硫 GB 175 品种门控「技术要求 — 但评定不合格」事故收口：旧
 * 「空串=零过滤」会兜底选中 P·I 行判不合格）。
 * sample 缺省=零过滤（records replay 路径未接线 sample，保持存档判定
 * 复现语义；evaluate 路径恒带 compacted sample 不走此分支）。 */
function passesSampleFilter(row: TechReqRow, sample: CalcSample | undefined): boolean {
  if (!sample) return true;
  const dims = ["brand", "grade", "spec", "model"] as const;
  for (const dim of dims) {
    const want = sample[dim] ?? "";
    const have = row[dim];
    if (have != null && have !== "" && have !== want) return false; // 非空且不等 ⇒ 排除（前端同款严格）
  }
  return true;
}

/** techReq 选行：verified 优先、sortOrder 升序（SQL 排序镜像 records 原查询），
 * 样品过滤查询后内存过滤（裁定 3），TechReqLike Number() 映射原样。
 * 2026-11-25 人裁批：选行键改**判定依据** judgmentStandardCode（tech_req 的
 * judgment_standard_code）——不再硬绑试验方法标准；方法标准（GB/T 176 等）名下
 * 通常无限值行（限值挂产品标准 GB 175 等）。judgmentStandardCode 空 = 不查（undefined）。
 * 跨对象补查（2026-12-01 氧化镁事故收口）：method.obj 名下该判定依据**零行**时按
 * param+判定依据跨对象补查（同参数可挂多对象——IP-0006 方法行只挂 P1、GB/T 23439
 * 判定行只挂 P6，obj 硬绑 ⇒ 零行 ⇒ verdict 恒空）。只在 DB 零行时触发——
 * 有行但被样品过滤排除仍 undefined（三氧化硫品种门控收口不回退）。 */
export async function lookupTechReq(
  method: MethodRow,
  parameterCode: string,
  judgmentStandardCode: string,
  tenantId?: string,
  sample?: CalcSample,
): Promise<TechReqLike | undefined> {
  if (!judgmentStandardCode) return undefined;
  const scope = tenantId
    ? localeScope(tenantId, inspectionTechnicalRequirements.inspectionObjectCode)
    : undefined;
  const order = [
    sql`case when ${inspectionTechnicalRequirements.verificationStatus} = 'verified' then 0 else 1 end`,
    asc(inspectionTechnicalRequirements.sortOrder),
    asc(inspectionTechnicalRequirements.inspectionObjectCode),
  ];
  const rows = await db
    .select()
    .from(inspectionTechnicalRequirements)
    .where(
      and(
        scope,
        eq(
          inspectionTechnicalRequirements.inspectionObjectCode,
          method.inspectionObjectCode,
        ),
        eq(inspectionTechnicalRequirements.inspectionParameterCode, parameterCode),
        eq(inspectionTechnicalRequirements.judgmentStandardCode, judgmentStandardCode),
      ),
    )
    .orderBy(...order);
  const pool =
    rows.length > 0
      ? rows
      : await db
          .select()
          .from(inspectionTechnicalRequirements)
          .where(
            and(
              scope,
              eq(inspectionTechnicalRequirements.inspectionParameterCode, parameterCode),
              eq(
                inspectionTechnicalRequirements.judgmentStandardCode,
                judgmentStandardCode,
              ),
            ),
          )
          .orderBy(...order);
  const tr = pool.filter((r) => passesSampleFilter(r, sample))[0];
  return tr
    ? {
        comparison: tr.comparison,
        minValue: tr.minValue != null ? Number(tr.minValue) : null,
        maxValue: tr.maxValue != null ? Number(tr.maxValue) : null,
        valueType: tr.valueType,
      }
    : undefined;
}
