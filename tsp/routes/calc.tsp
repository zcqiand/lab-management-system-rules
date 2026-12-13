using TypeSpec.Http;

// M06.F10 公式求值与记录复现（R2 纯增，2026-11-22 人批「两点处理」）。
// evaluate = 业务查找式求值（2026-11-24 改形）：请求只带 param+std+contexts(+sample)，
// 服务端选行读 formula/conditions 守卫旗标/techReq；records/{recordId} = 服务读库复算，
// 只读不落库。
@route("/calc")
@tag("calc")
namespace Lab.Management.Shared.Calc {
  // M06.F10.I01 公式求值（业务查找式：服务端选行读公式/旗标/techReq）
  @post
  @route("/evaluate")
  op evaluateCalc(@body body: CalcEvaluateRequest): CalcEvaluationResult | ErrorResponse;

  // M06.F10.I02 检测记录复现（读 test_records + calc_methods 复算，只读不落库）
  @get
  @route("/records/{recordId}")
  op getCalcRecord(@path recordId: string): CalcEvaluationResult | ErrorResponse;
}
