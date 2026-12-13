import "@typespec/http";
import "@typespec/openapi3";
import "@typespec/rest";

// ============================================================
// rules 仓本地 TypeSpec SSOT — M06 检测能力 / M04 基础数据(码表)
//
// 本仓自持 SSOT：M06/M04 契约面自 2026-12-13（REQ-2026-044 批② / ADR-0061 人裁）
// 迁入本仓，shared 仓已摘除该面——**不回同步 shared**。M06/M04 演进只改本仓 tsp，
// 产 openapi → 本仓 gen-shared（api-types.gen.ts 对拍）→ 家族前端双源 gen（批②③）。
// 文件为 shared 时点拷贝（fork base = shared c96a63c）；emit 管道 = shared
// scripts/codegen/emit-openapi.ts 逐字拷贝（fuzz:skip 注入同款）。
// ============================================================
import "./tsp/models/inspection-catalog.tsp";
import "./tsp/models/inspection-dictionary.tsp";
import "./tsp/models/technical-requirement.tsp";
import "./tsp/models/calculation-method.tsp";
import "./tsp/models/report-name.tsp";
import "./tsp/models/param-interface.tsp";
import "./tsp/models/calc.tsp";

import "./tsp/routes/inspection-dictionary.tsp";
import "./tsp/routes/inspection-catalog.tsp";
import "./tsp/routes/technical-requirements.tsp";
import "./tsp/routes/calculation-methods.tsp";
import "./tsp/routes/report-names.tsp";
import "./tsp/routes/param-interfaces.tsp";
import "./tsp/routes/report-name-interfaces.tsp";
import "./tsp/routes/calc.tsp";

using TypeSpec.Http;

// 注意：@service 必须挂在 Lab.Management.Shared——8 个 route 文件显式声明
// Lab.Management.Shared.* 子命名空间（shared fork 逐字拷贝），ops 落此命名空间内。
// blockless namespace 须先声明，后续 model 落入该命名空间（shared main.tsp 同款顺序）。
@service
@server("https://api.example.com", "Production")
@route("/api")
namespace Lab.Management.Shared;

// ============================================================
// Common error response
// ============================================================
@error
model ErrorResponse {
  @example("BAD_REQUEST") code: string;
  message: string;
  details?: Record<unknown>;
}

// ============================================================
// Pagination wrapper
// ============================================================
model Page<T> {
  items: T[];
  @doc("当前实现仅回显，不切片：参照实现返回全量，无分页语义。") @example(1) page: int32;
  @doc("当前实现仅回显，不切片。") @example(20) pageSize: int32;
  @example(0) total: int64;
}

// ============================================================
// Generic ID wrapper
// ============================================================
model CreatedResponse {
  id: string;
}
