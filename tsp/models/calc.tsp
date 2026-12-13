using TypeSpec.Http;

// R2 纯增 calc 段模型（2026-11-22 人批「两点处理」）——公式求值 + 记录复现。
// 2026-11-24 evaluate 查找式改形（spec 2026-11-24-calc-evaluate-lookup-design）：
// 请求只带 param+std+contexts(+sample)，formula/守卫旗标/techReq 全服务端读。
// 引擎内核语义镜像 rules 仓 src/lib/calc-engine/types.ts（CalcInput/CalcOutput），
// verdict 语义镜像 nextjs autoVerdict（cement-strength.ts:90-105）。

model CalcError {
  code: ("FORMULA_PARSE_ERROR" | "CONTEXT_KEY_MISSING" | "DIVIDE_BY_ZERO" | "NEGATIVE_RESULT");
  /** 语法错位置（FORMULA_PARSE_ERROR 专用） */
  position?: int32;
  message: string;
  /** 试件组序（逐组错误专用） */
  group?: int32;
}

/** 求值时的判定参照（technical-requirements 行的判定子集） */
model CalcTechReqRef {
  comparison: ("≥" | "≤" | "range");
  minValue?: decimal;
  maxValue?: decimal;
  valueType?: ("numeric" | "string" | "range" | "formula" | "manual");
}

model CalcEvaluateRequest {
  /** 检测参数码（calc_methods.inspection_parameter_code，服务端选行键之一） */
  parameterCode: string;
  /** 判定依据标准码（tech_req.judgment_standard_code 选行键；2026-11-25 人裁：判定依据必填，缺省 400） */
  judgmentStandardCode: string;
  /** 检测依据标准码（calc_methods.testing_standard_code 选行键；2026-11-25 人裁：可空——空时服务端按参数选行，obj 升序首个） */
  testingStandardCode?: string;
  /** 每组试件一个上下文（实测值键值集） */
  contexts: Record<float64>[];
  /** 样品属性上下文（裁定 3：techReq 行属性过滤）；缺省=零过滤 */
  sample?: CalcSampleContext;
}

/** 样品属性上下文（techReq 过滤维度；键缺失/空=该维度不过滤） */
model CalcSampleContext {
  brand?: string;
  grade?: string;
  spec?: string;
  "model"?: string;
}

model CalcEvaluationResult {
  /** 逐组结果；无效组 = null（非 0，不兜 0） */
  strengths: (float64 | null)[];
  /** 有效组全精度均值；无有效组 = null（引擎不修约，展示口径归调用侧） */
  mean: float64 | null;
  errors: CalcError[];
  /** "合格" | "不合格" | ""（mean null / techReq 缺失 / comparison 不命中 → ""） */
  verdict: string;
}
