# Changelog

## [Unreleased]

- fix(gen-shared): **prettier 归一时序修复——schema.ts 归一挪到 step 3 拷贝之后（2027-01-02 人批）**：step 2 归一（含 schema.ts）先于 step 3 `copyFileSync` 整文件覆盖，归一被撤销——每次 regen 后 schema.ts 格式漂移、须手工补 prettier 才过 L1（9544829「schema.ts prettier 形态补齐」即本缺陷实证）。修复后 step 2 归一只管 api-types.gen.ts，schema.ts 在拷贝后归一；regen 复跑验证双生成物零 diff（schema.ts 字节回 HEAD），门 L0-L5 全绿。补丁经 `_work/fix-gen-shared-prettier-order.py --install` 通道（用户执行）。本仓独有 file 通道（无 drizzle-kit），兄弟仓无同构面、无同步清单。

- **shared 5.147 分页 @doc 校准镜像（2027-01-01，shared 0888649）**：gen-shared regen
  生成物（op/model 描述注释面漂移，纯描述零线格式）；shared 侧通用 `Page<T>` 中性化 +
  切片域 8 op 语义落定见 shared CHANGELOG 正典条。


- feat(routes): **refdata-i18n 批 Task 8——keyword 三路匹配（code / 基列 name / Accept-Language locale 译文键 LIKE）**：新 `src/lib/i18n-keyword.ts` 单点 helper（`resolveLocaleKey` 首标签主子标签解析，非五语 null；`keywordI18nCond` 三路条件，localeKey null → i18n 路全扫五语键=缺头/乱值回退全扫，spec §「keyword 三路匹配」）——四 routes 同一 helper 勿拷贝：`inspection.ts`（standards+parameters，DictCfg 补 nameI18n 列）/`objects.ts`/`param-interfaces.ts`（brief 三 routes）+ `specialties.ts`（brief 清单漏项，CT 硬存在钉唯一 live 可验域，Ruling 在台账）。TDD 证据链：RED=三文件新测 3 failed/29 passed（en/ja 译文关键词空集）→ phase --to red 手动入红（pre_bash_guard 对 Edit 绝对路径不触发代写入红——hook 面 Windows 反斜杠路径缺口，挂账候选）→ gate L4 红灯取证 → 出红区 → GREEN=32/32 → 全量 vitest 1591/1591 → 门 L0-L5 全绿。CT live 面：`CONTRACT_RULES_TARGET=rules` 单通道跑 inspection-dictionary.test.ts 29/29（keyword 探针 en 头/缺头双命中 specialties 种子真译文行；http.ts ProbeRequestOptions 补 `headers?` 透传）。挂账：report-names/report-name-interfaces/catalog 仍二路——译文落库（Task 10/11）若覆盖这些域须随批接线，否则译文关键词搜不到。兄弟仓同步清单：contract-test（探针 headers 通道 + keyword 断言同批）。

- fix(objects)+chore(gen): **refdata-i18n 批 Task 7——契约 66 *I18n 全量进 api-types + objects list 漏包 toDto 真缺陷修复（TDD 红先修）**：shared 0776e35/436c055（spec 10 文件 66 孪生字段）→ `npm run gen-shared` api-types.gen.ts +30 处 I18n / schema 不变（Task 6 已镜像）。**objects list 真缺陷（CT 存在形状断言红先证，CT L4 live + 单测双红）**：list 装配漏包 toDto（specialties/tech-req/calc 正典同款），`*_i18n` 可空列 null 直出违契约 optional 语义——`tests/routes/objects.test.ts` 新钉「list 行零 null」RED（1 failed）→ list `.map(toDto)` GREEN → 全量 1591/1591。dev server 重启双杀（18:21 旧进程缺键 + null 形状），live 复验 objects 出参键集干净。门 L0-L5 全绿（prettier 随批）。兄弟仓同步清单：shared（spec 真源 0776e35）、contract-test（断言同批）。

- chore(gen): **refdata-i18n 批 Task 6——gen-shared schema pull 镜像：①数据孪生全量 67 列进 `src/db/schema.ts`**：shared f8ba5fe（schema 20 表 66 新列 + seed-db 语言副本行镜像修复）→ 本仓 `npm run gen-shared` DB schema 拷贝随批（`*_i18n jsonb` nullable ×67 含 Task 3 name_i18n；api-types.gen.ts 零 diff——DTO 契约面归 Task 7 全量字段批）。**select(*) 透出面自然扩**：新列 nullable 全 NULL（种子未灌），toDto 剔 null → 出参零变化；全量 vitest 1590/1590 verdict 分布与迁移前一致（引擎零风险 by construction 钉面）。**③类零孪生护栏**在 shared 侧 `_work/i18n-refdata/check-no-engine-twins.mjs`（tech_req 判定语义列等，扫 schema+drizzle SQL）。rules gen marker 停 shared 旧 HEAD（regen 时 shared 未 commit 同 Task 4 前例，Task 7 随全量字段批刷新）。门 L0-L5 全绿（prettier 随批）。兄弟仓同步清单：shared（真源本批主仓 f8ba5fe）、nextjs（Task 5 已 regen specialties 面，其余 Task 7/9 随波）。

- chore(gen): **refdata-i18n 批 Task 4——gen-shared 产物刷新：specialties nameI18n 透出（零路由代码）**：shared 契约 InspectionSpecialty 加 `nameI18n?: Record<string>`（Task 4，方案 A 案①数据孪生首字段）→ 本仓 `npm run gen-shared` 顺带清偿 Task 3 延后的 pull schema——`src/gen/api-types.gen.ts` 含 `nameI18n?` + `src/db/schema.ts` 含 `nameI18n: jsonb("name_i18n")` 列。**specialties 路由零改动即透出**：`db.select()` 全行查询随 schema 列自动携带 + toDto 剔 null（未灌译文行出参不含键，契约 optional 语义一致）。TDD 证据链（CT live 面旧进程 RED 取证）：`行 SP01 缺 nameI18n`（5214 stale 进程 11:38 版，18:21:36）→ 重启吃新码 → CT 断言绿（18:22:16）+ live curl 探针 9 基行 nameI18n 五语全非空、缺 en 行=无。routes 文件名注记：brief 写 `inspection.ts` 实际= `specialties.ts`（ADR-0061 批① 起独立文件，plan 时点偏差，Ruling 在台账）。门 L0-L5 全绿（prettier 随批）。兄弟仓同步清单：shared（spec 真源，本批主仓）、contract-test（断言同批）。

- feat(routes): **locale-scope 按租户语言切片——在途半成品批接手收官（2026-12-29 人裁接手，refdata-i18n 五语批 Task 4 前置解锁）**：语言租户（tenantKey `acme-<sfx>`，sfx∈tw|en|ja|de|es）经 `localeScope()` 只见 code 以 `-<sfx>` 结尾的 B 案副本行（shared seeds-i18n 机制服务端切片器）；基础租户排除全部副本行。接手面：①`src/lib/locale-scope.ts` 修复 noUncheckedIndexedAccess 类型错；②`calc-lookup.ts` 补缺件——`selectCalcMethod`/`lookupTechReq` 加 tenantId 第参（obj code 列切片，跨对象补查 pool 同批），`calc.ts` 4 调用点随迁（calc-lookup 测试 sample 实参第 4→5 位）；③原批已接 6 routes 之外补齐 `report-names`（CRUD 四处+links 三族 scopeKey）/`param-interfaces`/`report-name-interfaces`/`inspection-links`（三族 junction）——GET 切片读、DELETE 错切片不可删（含 links），POST 不接（body 全键，不发明语义）。TDD 证据链：接手 RED=locale-scope.test.ts 22F/23P（18:04）→ 实现 → GREEN=locale-scope+calc-lookup+calc 85/85（18:08）→ 全量 **1590/1590**（121 文件）→ 门 L0-L5 全绿。语义推断注记：POST 不接 scope、links scope 列取父实体侧码列系按测试与 nextjs 形状推断，落账可纠。

- test(seeds): **Task 2 码值规范化 rules 镜像债回放（2026-12-29，refdata-i18n 批——shared seeds 老中文码→ASCII 码全量对齐）**：Task 2 规范化 shared seeds 码列（166 条映射）时本仓门被在途批挡住漏镜像。回放两件：①tests/seeds/ 32 文件 94 处（boundary-guard replaceAll，脚本 `_work/i18n-refdata/apply-slug-rules-tests.mjs`——head-seeds 快照 vs 现行 seeds 位置对齐提取映射，dry-run 默认）；②`tests/fixtures/rebar-pre-hitchfix-snapshot.json` 15 处（rebar zero-drift 假红根因=fixture 只吃 .ts 扫描漏网，12 处 object_code 老码+2 处 grade `1区`+remark 1 处）。**歧义教训两度实付**：映射含 `1区→zone-1`（来自某 *_code 列）但 tech_req/fixture 的 `1区` 是 grade 值列字面量——盲替后诊断脚本按 8 键配对差异字段分布定性，两处回滚（脚本映射提取应限定码列语义验证，挂账收口候选）。验证链：全量 vitest 1590/1590 → 门 L0-L5 全绿。

- fix(deploy): **LAB_JWT_SECRET 双源 reconcile 根修（2026-12-16 prod 401 事故）**：M06 批②浏览器直连 rules 后 prod 全站 401（lab-react/lab-nextjs 接样管理页 inspection 三族请求 401、refresh 200 后重放仍 401——token 本身合法：iss=lab-management-system、exp 有效、tenant_id=acme，用户请求头实锤）。根因=rules 侧 LAB_JWT_SECRET（GitHub secret 经 CI 转发）与 nextjs VPS lab.env（openssl rand 现场生成、只在 VPS）是两个独立值；2026-12-02 曾同修一次（secrets 补齐批取 lab.env 真值 gh secret set），其后 nextjs 侧轮换（v0.3.55 AUTH_JWT_SECRET→LAB_JWT_SECRET 迁移「就地生成新随机值」嫌疑）再度漂移，「发布前人工比对」纪律实付失效。修法=print 首航先例的 by-construction 版：deploy 脚本在 append_if_missing 族后新增 reconcile 块——读 VPS 上 nextjs lab.env 真值与 rules.env 现值逐字比对，不一致原位 sed 改写（容器随后重建即生效）；nextjs lab.env 缺失/无键 = fail fast 禁兜底（ADR-0019）；同值时 no-op 回显。注：repo `.env.production` 的 LAB_JWT_SECRET 非签发真值（nextjs 密钥只在 VPS），本地探针 token 打 prod 仍 401 属预期，验修以 CI deploy 日志 reconcile 回显 + 浏览器面为准。兄弟仓同步清单：print（同构人工比对块→同款 reconcile 防复发，另行提交）；nextjs（签发侧零改动）。

- feat(cors): **REQ-2026-044 批② Task 17——CORS origin 全集收口（vue dev + vue/flutter prod，ADR-0061 M06/M04 前端直连第五前端）**：①`.env.example` 补 5203 vue 双形态（localhost + 127.0.0.1，「127.0.0.1≠localhost」指纹镜像）——vue SPA 本批起直连本服务（字典/技术要求/求值面）；②deploy 脚本 prod 白名单补 `https://lab-vue.xiangru.uk` + `https://lab-flutter.xiangru.uk`（bootstrap 值翻五前端全集 + 各一 reconcile 块同 angular 2026-12-07 形状；flutter prod 直连此批兑现，退役 2026-12-13「属后续批」注记）；③测试同批：`tests/routes/cors.test.ts` 新钉 5203 双形态预检 204+回显（进程内显式白名单，5208 同款）+ **`.env.example` 模板内容钉**（读模板断言 5203 双形态在列——TDD 真红实付：模板缺件先红后补，env 模板面从此有机器牙）。服务端零改动（逗号拆分多 origin 本就支持）；本地 `.env`（不入库）已先行含 5203（live server 5203 直连可用）。门禁 L0-L5 exit 0。兄弟仓同步清单：vue/flutter（消费端 origin 面，本批主仓已各自落地）；无后端契约面变更。

- feat(contract): **REQ-2026-044 批② Task 1——M06/M04 SSOT 迁入本仓（ADR-0061 人裁，摘面方案候选 a）**：本仓自此自持 M06 检测能力全域（F01-F10）+ M04 四码表（F06-F09）契约。①`tsp/` 本地 fork——7 models + 8 routes 自 shared c96a63c 时点逐字拷贝（TypeSpec 全局作用域解析，外引核实仅注释文本零真实依赖），`main.tsp` 头注「本仓自持 SSOT 不回同步 shared」+ `@service` 挂 `Lab.Management.Shared`（route 文件显式声明该命名空间，ops 落此）；②emit 管道——`scripts/codegen/emit-openapi.ts` 逐字拷贝（fuzz:skip 注入同款）+ `tspconfig.yaml`（omit-unreachable-types）+ `npm run emit:openapi:local`；③钉版对齐 shared 锁版——@typespec/\* exact 1.15.0/0.85.0 + **@typespec/asset-emitter 0.79.1 钉版**（fresh 安装落 0.79.3 会 import compiler 1.15.0 不存在的 `sanitizePathSegment` 导出=编译 JS-error，shared 首装时点 0.79.1 兼容——新仓复刻必踩，指纹在案）+ ajv 8.20.0/ajv-draft-04（openapi3 依赖树）；④`scripts/gen-shared.ts` step1/2 切本仓本地 yaml（step3 DB schema 直拷 shared 照旧），marker 语义不变（api/db_synced_sha 记 shared HEAD，schema 真源仍是 shared）。验证链：本地 emit 37 paths（M06/M04 全量 + B3 路径零残留）→ gen-shared OK → 门 L0-L5 exit 0（首跑 L4 红 3 = cors/auth 超时族在册 flaky，复跑绿）。**兄弟仓同步清单**：shared（批② Task 2 摘面，本仓不依赖其后时序）；前端双源 gen 各仓（Task 13-16，输入=本仓 generated/openapi/openapi.yaml）；CT（M06/M04 断言 rules target 不变）。
- chore(cors): **LAB_CORS_ALLOWED_ORIGINS 补 flutter dev origin 5208（2026-12-13，flutter 表单镜像批跨仓件——flutter SPA dev 直连本服务）**：lab-flutter dev（http://localhost:5208）本轮起直连 rules 域（字典/技术要求/求值面），白名单须显式放行。`.env.example` 补 `http://localhost:5208` + `http://127.0.0.1:5208` 双形态（2026-12-12「127.0.0.1≠localhost」指纹同批镜像）；本地 `.env`（不入库）同批追加。服务端零改动（`src/app.ts` 逗号拆分多 origin 本就支持）。测试同批：`tests/routes/cors.test.ts` 新钉「5208 双形态预检 204 + 回显 Allow-Origin + credentials:true」（进程内显式设白名单保证断言确定性），vitest 3/3 绿。prod 面注记：deploy 脚本 prod 白名单未含 lab-flutter.xiangru.uk——flutter prod 直连本域属后续批（本批仅 dev origin）。兄弟仓同步清单：print（同批补 5208）、lab-management-system-flutter（消费端，本批主仓）。

- feat(routes): **REQ-2026-044 批① 承接面补齐——M06.F01 检测专项 / M06.F02 检测项目（ADR-0061 2026-12-13 人裁：M06 全域+M04 四码表收敛 rules）**：①新 routes `src/routes/specialties.ts`（M06.F01.I01-I04 CRUD，springboot InspectionDictionaryService 正典语义：create 必填 code/officialNo/name，isOfficial/enabled 缺省 **true**、sortOrder 缺省 0，dup→400 BAD_REQUEST「专项编码已存在」）+ `src/routes/objects.ts`（M06.F02.I01-I04+I09：keyword code/name 双 strpos、专项过滤=junction EXISTS 子查询（springboot InspectionObjectRepository.filter 正典），DTO inspectionSpecialtyCode 由 junction 首条批量装配，create 校验必填但不落 junction，isOptionalForQualification 缺省 false）+ `src/routes/inspection-links.ts`（M06.F01.I05-I07 + M06.F02.I05-I10 三族 junction link 工厂：GET Page envelope+多键过滤 / POST 幂等 upsert **204**（onConflictDoNothing，REQ-2026-001）/ DELETE @body+query 双通道幂等 204，junction DTO 无 id 列）；②**统一状态面**（REQ-2026-044 摘 rules 201 分叉）：全部既有 routes create 201→**200**、delete/unlink→**204**（calculation-methods/catalog/inspection/param-interfaces/report-name-interfaces/report-names/technical-requirements 七族 routes+tests 同批翻）；③M04 四码表 models/specs/grades 全 CRUD 测试补齐（catalog.test.ts 22 用例，brands 既有）；④树镜像登记 M06.F01（I01-I07）+ M06.F02（I01-I10）19 行（免批类①，/tree-change 正门两段提案令牌各一写一焚）。验证链：TDD 红目击（specialties 4 / objects 5 / links 8 用例 404 先红）→ 全套 vitest **1539/1539** → 门 L0-L5 exit 0；CT 侧 `CONTRACT_TARGETS=rules` live 全绿（见 contract-test 仓 CHANGELOG 同批段）。**兄弟仓同步清单**：contract-test（断言面收窄 rules target，ace896d）；nextjs/aspnetcore/springboot 等消费栈 M06/M04 摘面=批②（摘面方案先报人裁）；前端切换=批③。**树行文漂移注记（报人裁）**：shared 树 M06.F01.I06/F02.I06/I08 行文写「unlink 404 if 不存在」，REQ-2026-001 钉幂等 204（report-names links 正典同款）——本批实现按 204，shared 树行文订正待人批。

- chore(shared): 同步契约镜像——四码表 tenantId 摘键 + models 中文 @doc 补齐（shared 8546aa6..4d42191 随批）；catalog 剥键逻辑转正当保留。

- fix(cors): **LAB_CORS_ALLOWED_ORIGINS 补 `127.0.0.1` 形态 dev origin（2026-12-12，接样单「报告名称选不出来」live 排障实证）**：用户从 `http://127.0.0.1:5201` 开 lab-nextjs 时 rules 域跨源请求（report-names/standards/parameters/links）预检 204 **不带** `access-control-allow-origin` → 浏览器拦响应 → 下拉/依据/参数全空；同源 BFF 路由（contracts 等）正常——症状「只有 rules 域空」。根因=白名单只列 `localhost` 形态（服务端逐 origin 精确匹配，`127.0.0.1`≠`localhost`）。修复：`.env`（本地 dev，不入库）与 `.env.example` 白名单补 `http://127.0.0.1:5201/5202/5212`（+`.env` 存量的 5203）——origin 双形态镜像。服务端零改动（`src/app.ts` 逗号拆分多 origin 本就支持）。重启后两 origin 预检双 204 带 allow-origin + token 探针 report-names(水泥 RN-101)/parameters/links 全 200 实证。无合同过滤逻辑（前端 reportNames 三源全量拉取，用户疑似的「按合同过滤」不存在）。兄弟仓同步清单：无（本仓 CORS 白名单唯一定义处；家族其他后端白名单形如 `localhost:5201` 是否需补双形态未审计，挂账）。

- fix(db+routes): **「tr 8 键」0016 追补镜像——conditions 升 PK 第 4 键（2026-12-10，#11，真源=shared drizzle/0016_spec_axis_conditions_pk + rails 正典）**：shared 0016 已把 `inspection_technical_requirements` PK 8→9 列（conditions NULL→'' 回填 + SET NOT NULL DEFAULT ''，双库已应用、rails 正典 VARIANTS 六列在案），本仓 schema/routes 副本 stale。修复三件：①`src/db/schema.ts` conditions `.default("").notNull()` + primaryKey 九列（conditions 第 4 位，与 shared PK 序一致；本仓无 migrations 目录，DDL 真源=shared 迁移链）；②`src/routes/technical-requirements.ts` conditions 入 `VARIANT_KEYS`（rails 正典 `%w[brand model spec grade sieve conditions]` 同序）——dup 预查 8→9 键、显式 null 归一 ''、PK 不可 patch 三处随族自动扩；`sentinelWhere` 补 `conditions=''`（'' 哨兵语义自此覆盖第 6 变体维度；dup 400 消息同步补 conditions）；③calc-lookup 核对**零改动**：`lookupTechReq` 在全部变体行中按 verified-first+sortOrder+obj 选行，按设计不按 PK 寻址，0016 对其无影响（核对结论在案）。TDD 红目击 2F（gate --only L4 取证：同 8 键不同 conditions POST 误判 400 已存在；PUT conditions 载荷波及双行 9 键撞 PK→500）→ 修复 → L4 1513/1513 绿 → 门 L0-L5 exit 0。**兄弟仓同步清单**：nextjs 基线同面缺陷（schema/queries 8 键 stale，dup 预查漏 conditions→真 23505→500 风险）同批回放（见下条）。

- chore(cors): **LAB_CORS_ALLOWED_ORIGINS 补 lab-angular prod origin（2026-12-07，angular X15 槽位进 deploy 链前置件）**——lab-angular SPA 生产浏览器直连本服务（rules 域 UI/求值/复现卡，同 react 2026-12-04 先例；angular 无构建期 env 烘焙，prod rules 域=backend-config.ts prod 域名表常量 `https://lab-rules.xiangru.uk`）。deploy 脚本三处同批：bootstrap printf 初值 / `append_if_missing` 缺省值 / **存量 rules.env reconcile**（append_if_missing 对存量行不回填——grep 现行行缺 `https://lab-angular.xiangru.uk` 即 sed 原位追加，不整值覆盖）。server 侧零改动（`src/app.ts` 逗号拆分本就支持多 origin）。部署序：本仓先 tag 重部署（env reconcile 随链落）→ lab-angular 后 tag（angular prod 包 rules 域常量已含本域）。

- fix(auth): **require-tenant 401/403 分档 + refresh 租户保留链（2026-12-05 三缺陷批③②，镜像 nextjs 6517279）**——③requireTenant 语义分档镜像 nextjs R16：缺头/garbage/验签失败 → 401「missing or invalid bearer token」、有效签名缺 tenant_id claim → 403 FORBIDDEN「tenant_id claim is required (ADR-0019)」（此前两者统一 401 同消息，排障误导；消费方 statusCode-in passthrough 零改动 403 直通；七个路由「无 token」401 全域钉面随批同步新信封）。②refresh 租户保留链：Authorization 头 claim（ignoreExpiration）→ RT claim → 成员校验守卫 → 快照首租户；login RT 嵌 currentTenantId（issueRefresh 第三参）；轮换 RT 同步嵌保下来的租户。jose 5.x 无 ignoreExpiration 选项（传了静默忽略 JWTExpired 实锤）——等价实现 = decodeJwt 读自身 exp + jwtVerify currentDate 拨钟。TDD：require-tenant 四例/jwt 五钉/auth.test 三链例先红后绿，vitest 1511/1511，门 L0-L5 exit 0。**兄弟仓同步清单**：nextjs（同批已落 6517279）/contract-test（c5c075e 契约化）；aspnetcore/springboot/rails/fastapi/laravel/go 六仓 sso/callback+refresh 同缺陷回放**挂账另批**；prod tag 部署另批。

- chore(deploy): **CORS 白名单补 react origin（2026-12-04，react M06.F09/F10 rules 直连 UI 上线前置件）**——react 浏览器直连本服务（F09 界面面/F10 求值/复现卡全走 `VITE_LAB_RULES_API_URL`→本域），`LAB_CORS_ALLOWED_ORIGINS` 现仅 `https://lab-nextjs.xiangru.uk`，react 部署后全直连请求会被 CORS 拦。deploy 脚本三处同批：bootstrap 行、`append_if_missing` 缺省值（均改逗号分隔双 origin）+ **存量 rules.env reconcile**（append_if_missing 对存量行不回填——grep 现行行缺 `https://lab-react.xiangru.uk` 即 sed 原位重写）。server 侧零改动（`src/app.ts` 逗号拆分本就支持多 origin）。部署序：本仓先 tag 重部署（env reconcile 随链落）→ react 后 tag（react Dockerfile 同批补烘 `VITE_LAB_RULES_API_URL`）。
- test(seeds): **sample_receipts 判定/检测依据数量约束批随批（2026-12-03 用户令，真源=shared 仓「sample_receipts 判定/检测依据数量约束批」段）**：shared 检测依据 70/175 行超限（生成器堆「该 RN 全部方法标准」5~13 个）按人裁「按运行时覆盖度留 2」确定性裁剪。本仓随批件：新护栏 `tests/seeds/sample-receipts-basis-limits.test.ts` 两钉（判定 ≤1 允许 0 / 检测 ≤2 允许 0-1；仅数量不变量不钉内容）——红目击 1F（检测 70 违例行 gate L4 FAIL 10:00 取证 gate.partial.json）→ shared 裁剪 → 绿。验证链：本仓门全绿；lab_dev+lab_test 双库 --reset 重浇（lab_test 走 bash inline DATABASE_URL + export SAAS_TENANT_ID= 空串双键铁律）+ seed:check clean + DB 探针（双库超限 0/RN-101 实值 ['GB/T 1346-2024','GB/T 176-2025']/lab_test 租户面 acme×175）全对；nextjs 门全绿（loadSharedSeedCamel 直读唯一源零副本零内容钉）。裁剪脚本 `_work/trim-receipts-testing-basis.py` 过程件留档。

- chore(deploy): **deploy 链 secret 缺失补齐（2026-12-02，扩键不同批=首航假红指纹第二次命中，这次在 CI envs 转发侧）**：refresh-token 批（11-24）把 `LAB_JWT_SECRET`/`LAB_SAAS_SERVICE_PASSWORD` 加进 deploy 脚本 fail-fast 清单而 GitHub secrets 未随批建——rules 仓 secrets 仍是 11-22 首航四件（批M 后 deploy 链 dead 掩盖了这层）。补齐=VPS 真值恢复（deploy 脚本双源一致性纪律）：`LAB_JWT_SECRET` 取自 nextjs lab.env（双源一致性要求两侧同值）、`LAB_SAAS_SERVICE_PASSWORD=dev123456` 同源；`gh secret set` 后 deploy job rerun 绿（rerun 合规注记：本轮零 ci.yml 改动，非「rerun 钉旧 ci.yml」指纹场景）。VPS rules.env 仍只 2 键（11-22 自举面），本次 deploy 的 append_if_missing 族随链补键。
- fix(ci): **CI 复活批（2026-12-02，批M 迁仓后 CI 首次真跑到 L4）**：①ci.yml 补 shared sibling checkout（批M 把 shared-直读测试迁入本仓而 CI 无兄弟仓 → 85 文件 ENOENT；nextjs ci.yml 同款 clone 形状，multi-repo-family §2）——deploy 链随 CI 绿复活（批M 起 dead）；②`scripts/seed-paths.ts` POSIX 路径修复——`import.meta.url.replace(/^file:\/\/\//)` 在 Linux 把 `file:///home/...` 三个斜杠全剥掉，scriptsDir 变相对路径、resolve 拼 cwd 出双倍路径 ENOENT（Windows 恰不炸=本地全绿假象），改 `fileURLToPath`（nextjs 孪生件双边同步）；③postgres service 随批补上（R2 接 drizzle 时欠账，lab-go ci 同形：54321 映射）+ shared drizzle 全链 bootstrap（0000+0001..0016 按序，26 表彩排零失败；lab-go 旧形状只挑 0000+0001 不取——其引用的 0001_early_quasimodo.sql 已不存在）+ `npm run seed:db` 直灌（种子唯一源；DATABASE_URL+空 SAAS_TENANT_ID 双键纪律）。验证链：scratch 库全链彩排 → 全测试 **1501/1501**（CI 形状 DB=纯 schema+种子，无本地残渣）→ 门全绿。
- test(seeds): **JC/T 483 拆码挂链收尾批随批（2026-12-02，真源=shared 仓「批R58」段）**：coverage 守卫随批改钉——BATCH_R24_PARAMS 摘 IP-0023 出列（68→**67**，批R53 摘 IP-0584 同款形状；default link 一行随迁非摘除）+ 新钉「IP-0023 四链面清零、IP-0757 随批接管」真红目击（新钉红/其余 5 钉绿）→ shared 种子换指 → 6/6 绿 → 双库 --reset 重浇 + seed:check clean + DB 探针全对 → v3 探针缺导入全集=0（RN-110-2 归零、全产品线闭环）→ rules 门全绿，shared 唯一红=templates-parity 既有 foreign 红照录。
- test(seeds): **IP-0715 拆码批随批（2026-12-02 用户裁「拆码」）**：新护栏 wp-heavy-metal-element-split-20261202.test.ts 四钉（①TR IP-0715 清零 ②四子码 IP-0758~0761 落 GB/T 19250-2013 表3 且 spec/conditions 归空 ③parameters 四子码在册+IP-0715 摘码 ④object_parameters 四绑定在册+IP-0715 清零）；批R34-批4-19250 元素四钉翻面（pick 改 IP-0758~0761、spec 实参归空、it 题改名、批注翻「元素轴=spec 轴」承载）；wp-coating-spec-axis-reshape KEEP_SPEC 白名单摘元素四值 + 挂账注记更新（IP-0715 已拆码；PE/S ×2 处置改由 18242 升版批承接——表2 基本性能不分列表面材料，退役不入轴）；seed-counts 快照随批（parameters 724→727 / object_parameters 1079→1082）。红目击 9/9→绿。
- feat(seeds): **卷材/涂料域规格轴重塑批护栏随批（2026-12-02 用户四裁）**：①新护栏 wp-coating-spec-axis-reshape-20261202.test.ts 七钉（P10 spec 白名单/B 抽锚 5 组/C model 轴/D 拆码 IP-0023 清零+IP-0757×3+IP-0017×3/参数码表/specs P10 收口 5 行/models 按需供货 6 行）红目击 7/7→绿；②九生成守卫随批翻面：轴分派 helper（AXIS_CONDITIONS 61 条件值 + AXIS_MODEL 6 类别·型号值，pick 实参不变按值分派查轴）×批R34 批2/3a/3b/4/5/6a/6b + R50；③R54-JCT483 拆码改参：IP-0023→IP-0757（最大拉伸强度）/IP-0017（断裂伸长率复用通用码），spec 实参→条件值，六标题随批；④counts 快照重生成（parameters 724/specs 125）+ nextjs 同步。验证链：seeds 1136/1136 → 全测试 1496/1496 → 双库 --reset + seed:check clean + 探针全对 → 门全绿。
- feat(seeds): **规格轴批护栏随批（2026-12-02 用户两裁：分段逐档展开+条件迁 conditions 轴）**：①rebar-surface-import 16 分段元组展开 ×72 子行锚翻面（keep/HF-1/弯曲链锚 spec 实值化）+ 9 键守卫（8 键 join 全族 +|r.conditions，零漂移滤出器 isSpecReshape20261202 计数 183→170/170 对称，EXPECTED_NEW_ROWS 129→185 + IP-0428 定尺迁移专钉 3 行，计数钉 1499.1 19→34/1499.2 180→360）；②16 守卫文件 9 键扩展（8 键 join +r.conditions，标题 8 键唯一→9 键唯一）；③R32-107 pick helper 条件实参改查 conditions 轴（2026-11-27「spec 维度堆叠全导」先例随批翻转取代，pick 签名不变）；④specimen-config specs P2 钉 6→15 Φ 实值 + segLike 谓词收口零豁免 + TrSeedRow 接口补 conditions/max_value；⑤cement-surface 计数钉 1499.1/1499.2 翻面 + IP-0153 zero-drift 锚取展开 Φ6 子行。验证链：seeds 1129/1129 → 全测试 1489/1489 → 双库 migrate 0016 + --reset + seed:check clean + 探针全对 → 门全绿。
- test(seeds): **钢筋域维度重排批随批（2026-12-02 用户三裁，真源=shared 仓「钢筋域维度重排批」段）**：码表四面重塑（models P2 类别 6 行/brands 25 纯牌号/grades 3 行/specs Φ22 档钉）+ TR 53 行 CRB/PSB grade→brand 键迁移。本仓随批件：①`specimen-config.test.ts` 新 describe 六钉（红目击 5F→绿；models 白名单/brands 25 值/grades 3 行/Φ22 档/TR 迁移/TR model 恒空钉——末钉系 nextjs 越维门真红翻案后改立，与 REQ-2026-038 维度门同向）；②`rebar-surface-import.test.ts` 四锚随批翻面：EXPECTED_NEW_ROWS PSB 两元组 brand/grade 对调、IP-0611 全值锚 brand=PSB1080+grade=""、HF-1 deletedWithFormal 谓词、zero-drift 对称滤出器 `isRebarReshape20261202`（P2 brand≠"" ∨ grade 前缀 CRB/PSB）+ 计数钉 333→183（快照侧 150 行/现网侧对称）。验证链：seeds 1127/1127 → 全测试 1487/1487 → counts 快照+nextjs 字节同步 → 双库 --reset 重浇+探针全对 → rules/nextjs 门全绿，shared 唯一红=templates-parity 既有 foreign 红照录。

- test(seeds): **多余种子清理批两钉随批（2026-12-02 用户两裁，真源=shared 仓「多余种子清理批」段）**：shared grades 水泥 P1 删非标档位 `20`（三面零引用非标准档位）402→401 白名单 10 档收口；specs P1 删 `3d`/`28d` 两行（用户裁「龄期通过检测参数体现」，2026-11-15「禁龄期进 spec 维度」同向收口）214→212。本仓随批件 `tests/seeds/specimen-config.test.ts` 两钉：①新 it「grades P1 = 水泥强度等级梯白名单 10 档」（10 值全等，红目击 1F）→ 删行 → 绿；②「specs P1=2 行」钉翻面「specs P1 = []（龄期走检测参数名）」（红目击 1F）→ 删行 → 8/8 绿。双库 --reset 重浇 + seed:check clean + 探针（grades P1=10/specs P1=0）→ rules 门全绿，shared 唯一红=templates-parity 既有 foreign 红照录。

- test(seeds): **grades 值级混形清理批随批（2026-12-02 用户裁「只清②混形+脏行」，真源=shared 仓「grades 值级混形清理批」段）**：shared grades 437→402（删 35 行：P5 混凝土 16「普硅 32.5」族品种+等级混形 + P8 砂浆 18 同族 + 脏行 `A?`；删除前 TR+种子文件双零引用实证；①全档位录入梯 ~420 行经用户裁定保留）。本仓随批件：`tests/seeds/specimen-config.test.ts` 新 it「grades P5/P8 零「品种+等级」混形与脏行」（regex `(复合|石灰石|普硅|矿渣|砌筑)\s*\d` + `'?'` 脏行形）——红目击 35 行全数列出（1F）→ 删除 → 7/7 绿 → seeds 全组 1120/1120 → 门禁全绿（L1 prettier 随批格式化）。**恢复事故注记照录 shared 段**：grades.json 被误 checkout 回退未提交三批叠加态 → lab_dev DB 真值反向重建（HEAD 序骨架∩DB 覆写+DB 独有行尾插，models round-trip 逐字节校验）；seed-drift-check normRow 键缺席≈NULL 归一（420 行假红，source_standards 列批引入）照录 shared 段。双库 --reset 重浇 + seed:check clean + 探针（TR 1386 保持/grades 402）→ rules/nextjs 门全绿，shared 唯一红=templates-parity 既有 foreign 红照录。
- feat(seeds+tests): **水泥域维度重排批钉值回放（2026-12-02 用户裁定，真源=shared 仓「水泥域维度重排批」段）**：品种→model、代号→brand、等级→grade（教训：不轻易合并标准分类）。本仓随批件：①红目击 11F → 四钉文件回放全绿 1119/1119：批R34-批11 fineness 整重写（pick 改按 model 锚，IP-0548 双行+IP-0549 五品种行断言）；specimen-config brands 10 行 pin（P·I 族 sort 序）；age-param-migration brand→grade 平移（VALUE_BASELINE 键语义 grade、`r.grade===grade`+`brand===""`）；cement-surface-import 76 元组加 brand 槽（31「品种 代号」拆 (品种，代号)+2 P·W→白色硅酸盐水泥+43 插空槽）、facet/uniqueness 加 brand 六维锚、GB 175 档 76→81（+5=细度 2→7）、total 847→852、zero-drift 锚① JC/T IP-0555 brand→grade 翻转；rebar-surface-import 负差钉 −968→−973+zero-drift 滤出器扩三代形状（P·I 码形/合并形/重排新形 + GB 175 细度两代 + P·W 两代 + JC/T brand→grade 两代）；②seed-counts 快照重生成（TR 1386）+ nextjs 消费副本字节同步；③双库 `--reset` 重浇（改键批唯一收口；铁律 DATABASE_URL+空 SAAS_TENANT_ID 双键）+探针全对（TR 1386/细度 7 行 model 轴/合并形 0/brands 错位 0/grades 品种行 0/JC/T grade 16）。门禁：rules L0-L5 全绿；nextjs 全绿；shared 唯一红=templates-parity 既有 foreign 红照录。
- ~~feat(standard-gen+db): **四码表 source_standards 出处列随批（2026-12-02 用户裁定候选 A，真源=shared 仓「四码表 source_standards 出处列批」段）**~~ **【已退役 2026-12-02 用户翻裁「不要加了」——随真源批整批回滚】**：本仓回滚面=schema.ts 四块摘除+auto-register 出处列逻辑（并集合并/零引用不落键）与对应 it 摘除+api-types gen-shared 重产（print 三端点保留）。验证链：auto-register 5/5 → 全测试 1317/1317 → 门全绿。原文照录：归属轴 inspection_object_code 不动，值级标准出处走独立可空列。本仓随批件：①`src/db/schema.ts` 四表 `sourceStandards: jsonb("source_standards")`——手改镜像后发现 gen-shared 第 3 步本就是 shared schema 整文件拷贝通道，改跑 `npm run gen-shared` 全三步收口（顺带清偿生成面同步欠账：api-types 补 print 三端点 `/api/print/*` + 路径序刷新；路径集 old 69 vs new 72 逐项 diff 核证仅 print 增量，prettier 随批收折行差）；②`catalog-auto-register.ts` 注册行随批携 `source_standards`（TR 引用面 judgment_standard_code 去重排序集；**批内同键多行不同标准码并集合并**进已计划行——种子面「引用面=N 标准的行」同形状；零引用不落键=undefined，序列化后种子无此键，shared 守卫禁空键同语义）；③TDD 新 it「注册行携 source_standards：批内同键多行并集合并，零引用不落键」——红目击 1F → 6/6 绿 → 全套 1480/1480 → 门禁全绿；④DB 面=shared migration 0016 双库已应用+常规浇灌，本仓无 drizzle-kit 零迁移件。CT 免同步注记：码表 CT 域 2026-11-24 已收窄 rules 单目标，断言行为级子集形状，附加可空字段不破（硬规则 §2 端点增改删未触发）。
- test(seeds): **四码表备注补记批随批——specimen-config 四钉翻面（2026-12-02，真源=shared 仓「四码表空备注补记批」段）**：shared 四码表 613 行空备注全补记（值级溯源 66 + 对象级标准面 547，其中 92 行对象零挂链如实记「无」；详 shared CHANGELOG 段）。本仓随批改钉一件——`tests/seeds/specimen-config.test.ts` 四处 `remark===""` 钉（brands P1 四行 / grades 细骨料 1区 / models P5 C30 / specs P1+P2 面）翻面 `not.toBe("")`（新不变式=全表零空备注；真红目击 3F 在案——守卫钉「无补全后缀」时代不变式，备注补记批随批翻面）→ 6/6 → seeds 全组 1479/1479 → 门禁全绿。挂账清偿注记：这批钉原意=钉「无补全后缀」反注水不变式（REQ-2026-042 清理批产物），remark 空只是当时的从属断言。
- feat(standard-gen): **四码表接入导入链——tech-req 随批自动注册（2026-12-02 用户指令「四码表要接入导入链中，这个涉及到技术要求」+裁定「随批自动注册」「brand/model/grade/spec 四维」+原则「硅酸盐水泥 P·I 友好名」）**：背景=水泥 GB 175-2023 导面时 TR model=P·I 落库而型号码表无行（导入链对 inspection_models 零引用，session.json 挂账前移收口）。新纯函数模块 `src/lib/standard-gen/catalog-auto-register.ts`（`planCatalogAutoRegistrations(appendedRows, dicts, now)`，无 IO 无 env 管线分层同款）：本批新落 TR 行（appended=rows.slice(currentRows.length)）四维非空值 ∖ 现码表 (对象,同名) → 注册计划；名称=TR 值逐字全等（友好名「品种全名+代号」由 extract 端负责，导入端不猜不落裸代号）；码 deterministic=`<MO/GR/SP/BR>-<对象码>-auto-<sha256(对象|值) 前 8 hex>`（同输入同码，重跑零新增=幂等）；已在册/空值跳过、跨对象同名不互吞、批内同键去重、sort_order=各表 max+1 批内递增。CLI 接线 `scripts/tech-req-pipeline.ts`：读腿=SPECIMEN_DICT_SEED_PATHS 四表；dry-run 报告加「四码表随批注册计划」段（linkPlan 先例形状）+ stdout catalogAdd 计数；--write 有新增才回写四表种子（2 空格+尾换行，写失败非零退出 fail-fast）。TDD：`tests/lib/standard-gen/catalog-auto-register.test.ts` 五 it（缺行四维注册+逐字名+auto 码确定性 / 已在册·空值跳过·跨对象不互吞 / 幂等重算零新增 / sort_order 递增 / 批内去重）——红目击（模块缺失 import fail）→ 5/5 绿 → 全套 1479/1479 → 门 exit 0。端到端冒烟：R55 candidates dry-run 四表读腿+报告段通（acceptedNew=0/catalogAdd=0 幂等路径实跑）。全局存量缺口（grade 108 值/spec 156 值/brand 6 值）不在本自治范围——随批注册只管本批新落行，存量待人批另批。
- test(seeds): **码表对齐改名批随批——TR model 面钉值同批回放（2026-12-02，真源=shared 仓「码表对齐补种批」段）**：shared 侧 TR 导入端 model 76 行改「品种全名+代号」形（水泥 P·I 族 8 代号 + 卷材 SBS/APP/PY + 涂料 G/T；用户裁定「不是放宽 guard 匹配规则，而是技术要求 models 也按这个要求填充」，与型号码表行名全等对齐）。本仓随批改钉九文件——`cement-surface-import.test.ts` EXPECTED_NEW_ROWS 元组 model 位 P· 族 8 值改新形（36 it 全绿）/ `membrane-18243-techreq.test.ts` model==="PY"→「塑性体改性沥青防水卷材 PY」/ `membrane-864-techreq.test.ts` T/G→「聚合物乳液建筑防水涂料 T 型/G 型」/ `wp-r14-18242-techreq.test.ts` 表2/表3 轴元组+by() pick 的 "SBS"/"APP"→「弹性体/塑性体改性沥青防水卷材 …」/ `rebar-surface-import.test.ts` zero-drift 新谓词 `isModelRename20261202`（GB 175-2023 model 面，快照侧旧值/现网侧新值同批键身份 31 行对称滤出，双侧计数 382→**351**）。**核证不动面**：批R34 系 pick() 第二参=grade 轴（PY/PE/TPO/PYG/PY I 型 等，techreq:guard 生成器签名 pick(param, grade, spec, sieve, clause)）非 model，不改；批R36 元组第三位 "PY" 同为 grade 轴（IP-0383 实行 grade=PY/model="" 实证），不改。验证链：受影响 9 文件 252/252 → seeds 全组 **1119/1119** → 门 exit 0（L1 prettier 随批格式化 + L3 strict 修 String(r.model) 装箱）→ DB 双库 --reset 重浇+探针（total 1381/旧值 0/新值 76/P1 型号 13；**TR 表 PK 八列含 model，改键批常规浇必炸唯一收口=--reset**，db-seed 总账在册指纹实锤一次）。
- fix(calc): **records 复现链 totalTable 嵌套袋展开（批R56 挂账清偿——T_MgO 实锤批）**：`src/routes/calc.ts extToContext` 旧版只收 ext 平袋数值键，公式卡表字段存袋不存平键（nextjs 真形状 `ext.totalTable={V44:[11],...}`，formula-sources readCell 实证）→ 存档复现 GET /api/calc/records/:id 袋被整袋丢弃 → CONTEXT_KEY_MISSING / mean null / verdict 恒 ""（挂账原文「contexts 组装 extToContext 只收 ext 平铺数值键、不展开 totalTable 嵌套」）。修复=袋内展开兜底：平袋直键优先（同则=nextjs readCell：direct 命中不再看袋内）、袋内值取行首元素（数组）/有限数值、撞键不覆盖平键；evaluate 请求路径零改动（contexts 由前端组装已含袋展开）。TDD：`tests/routes/calc.test.ts` +REC_7（袋-only 复现夹具 ext={totalTable:{R1:[33],R2:[34],R3:[35]}}）+REC_8（撞键平键优先钉 ext={R1:33,totalTable:{R1:[99],...}}）+2 it（袋-only fnTest M06.F10.I02 / 直键优先工程钉）——红目击 2F（mean null 旧行为）→ 修复 → 29/29 绿 → 全门 exit 0。lab_dev 无 totalTable 存量记录（事故记录随库重灌消散，live 复现不可行——route 夹具走 lab_test 真库覆盖行为面）。
- feat(standard-gen): **批R55 墙板四参数导面批随批（JG/T 169-2016 表6，2026-12-01 用户确认语料收口后导入）**：真源=shared 批R55 段（TR 1362→**1381** +19 行：IP-0108 抗冲击 ≥5 次 通格塌缩 ×1 / IP-0193 抗弯破坏荷载 板厚档 ≥1.5/≥1.5/≥2 ×3 + 脚注 a 复合条板 150 mm ≥2 展开 ×1 / IP-0194 吊挂力 ≥1000 N ×1 / IP-0585 面密度 三品类×板厚档 ≤上限 ×13；standards 110→111 + objstd 212→213 + op 1078→1079 IP-0585@P4 随批注册）。本仓随批件：guard 新件 `R55-JGT169-2016-wallboard-four-params-169-techreq.test.ts`（19 行全量逐值 22/22 绿，techreq:guard 生成器产出）+ **coverage 随批改钉四处**——judgment-link-snapshot 锚数组 +1 对（OBJ-SP01-P4×JG/T 169-2016）+ 锚长 122→**123** + total 212→**213**（calc-method-formula 同源 import 副作用双清）/ rebar-surface total 负差 −949→**−968**（+批R55 ×19）+ zero-drift 零触碰面滤出 JG/T 169-2016 + std 集补新标 / cement-surface 标题 total 链 828→**847**（断言体走快照自洽）/ seed-counts 快照重生成（723/**1079**/556/**1381**/120）+ 字节拷贝 nextjs 消费副本（批R44 先例，BYTES-IDENTICAL 验证）。验证链：manifest 19 行 extract 19/19 HIGH 零旗标 → dry-run 零拒收 → --write → seeds 全组 **1119/1119** → seed:db + seed:check clean → DB 探针（19 行实值抽锚+junction JUDGMENT 唯一+op IP-0585@P4=1+total 1381）ALL OK → v3 探针缺导入 4→**0**（with_gaps=0，全产品线缺导入清零）→ rules 门 exit 0；真红证据合规取证（改钉前 L4 witness FAIL，钉面陈旧所致非断言缺陷）。真源=shared 批R55 段。**面差挂账照录 shared 段**（JG/T 169-2016 其余 7 参数导面清单在 `_work/r55-169-manifest.json` reportMeta 待人裁）。
- feat(standard-gen): **批R54 密封胶拉伸粘结性导面批（2026-12-01 人裁「Q+G 全 6 行」）**：真源=shared 批R54 段（TR 1356→1362 +6 行 JC/T 483-2022 表3 IP-0023，grade=Q/G×spec=条件×子项；standards 109→110 + objstd 211→212 随批手写注册）。本仓随批件：guard 新件 `R54-JCT483-2022-tensile-adhesion-IP0023-483-techreq.test.ts`（6 行全量逐值 9/9 绿，techreq:guard 生成器产出）+ **coverage 随批改钉四处**——judgment-link-snapshot 锚数组 +1 对（密封材料×JC/T 483-2022）+ 锚长 121→**122** + total 211→**212**（calc-method-formula 同源 import 副作用双清）/ rebar-surface total 负差 −943→**−949** + zero-drift 零触碰面滤出 JC/T 483-2022 + std 集补新标 / cement-surface total 822→**828** / seed-counts 快照重生成（TR 1362）+ 字节拷贝 nextjs 消费副本（批R44 先例，BYTES-IDENTICAL 验证）。验证链：manifest 6 行 extract 6/6 HIGH 零旗标 → dry-run 零拒收 → --write → seeds 全组 1097/1097 → seed:db + seed:check clean → DB 探针（六行实值+junction+total 1362）→ v3 探针缺导入 5→**4**（RN-110-2 归零）→ rules 门 exit 0；真红证据合规取证（改钉前 L4 witness FAIL 13.12s，钉面陈旧所致非断言缺陷）。15762 四参数仍等人侧补灌。
- fix(seeds): **批R53 IP-0584 清显批护栏随批（2026-12-01 用户裁「摘行清显」）**：coverage 三钉改——PAIR_TOTAL 249→**248**（rnp 摘 RN-104-1×IP-0584）/ BATCH_R24_PARAMS 摘 IP-0584 **69→68**+注释链（default link 同批摘；字典本体保留=sample_receipts 引用）/ it 标题 69→68。TDD 红目击 2F（PAIR_TOTAL+IP-0584 default 行数）→ 5/5 绿，seeds 全组 1088/1088；双库重浇 + seed:check clean + DB 探针（IP-0584 三表零残留+totals 248/94）→ v3 探针缺导入 **6→5**（RN-104-1 缺导入 5→4，IP-0584 出列）→ 门 exit 0。真源=shared 批R53 段；**15762 四参数缺面 dump 复核实锤**（220 块表块逐一过目，板材物理性能限值表整表未摄入库——等用户补灌）。
- feat(standard-gen): **批R52-B 公式限值行导面批（2026-12-01 用户裁 B「判定链扩公式限值能力」）**：批R52 真分叉工程收口——机械门拒 3 公式档（SANITY_INVALID「≥undefined」）的根因=manifest 无公式表达式载体字段，emitRow ≥ 分支 `expression=comparison+String(spec.min)` 对 min 缺省产 "≥undefined"。本批扩产码（TDD 全程红目击→75/75 绿）：
  ①**manifest 三处同步**（批R40 指纹在册：接口+白名单拷贝+校验缺一即静默丢失）——`tech-req-extract-manifest.ts` RowSpec 加 `formula?`（公式表达式主体，不含 comparison 前缀）+ validateManifest 校验三连：formula 与 min/max 互斥（公式档无量值）/ formula 行须显式 `valueType="formula"`（禁静默 numeric——门 numeric 限值不变量按 value_type 分流）/ comparison 只配 ≥|≤。
  ②**pipeline 两处**——`tech-req-extract-pipeline.ts` EmitSpec 加 `formula?`（RowSpec→EmitSpec 走 `{...row}` 展开自动透传，rangeRows 组合格无此字段）+ emitRow 公式分支前置：`expression=comparison+spec.formula`、min/max 保持 null。
  ③**gate 零改**（characterization 钉测三 it 收口）：value_type=formula 行本就过门——VALUE_TYPES 已含 formula、post-enrich numeric 限值不变量只压 `value_type==="numeric"`；钉死「公式行静默被拒」与「公式行被当 numeric 缺限值」两方向漂移（formula 行缺 unit 仍 SANITY_INVALID——unit 纪律不因公式行豁免；同 expression 但 value_type 缺省 numeric 仍拒）。
  ④**批R52 主链 9/9 全过门收官**：manifest 构造器 `_work/r52-build-manifest.py` 公式 3 行改发新形状（formula+valueType，remark 记批R52-B 裁定与 runtime 语义）→ extract candidates=9 high=9 → dry **acceptedNew=9 零拒零旗标**（对比批R52 拒 3）→ guard `R52-JC-T746-2023-bearing-IP0090-746-techreq.test.ts`（9 行全量逐值，公式 3 行钉 expression=≥6b₁+200/≥4b₁+200/≥4b₁+value_type formula+min/max null）→ --write **TR 1347→1356**。
  ⑤验证链：改钉四处（cement 标题 813→**822** / rebar total 1095→**1104**+负差 −934→**−943**+zero-drift 滤出 JC/T 746-2023+rebarStds skip 集 +1 / seed-counts 快照重产 **723/1078/556/1356/120**）→ seeds 全组 **1088/1088** → seed:db --reset 双库 + seed:check clean → DB 探针（9 行=6 常量 min_value 机读+3 公式档 value_type=formula 实值）ALL-GREEN → v3 探针**缺导入全集 7→6**（IP-0090 出列；余 IP-0023+15762 四参数 RN-104-1 面等补灌）→ rules 门 exit 0；shared 门 templates-parity foreign 红照录（PDF 批）。runtime 判定链零改动（autoVerdict 对 min/max null 行落 ""=人工判定面，不崩溃）；records 复现链 extToContext 不展开 totalTable 挂账照录前条。真源=shared 批R52-B 段。
- fix(calc): **单项评定 verdict 空修复——lookupTechReq 跨对象补查（2026-12-01 用户实测事故）**：现象=氧化镁 EDTA（IP-0006）检测结果照算（1.0）但评定恒「——」。根因（lab_dev 实证）=同一检测参数挂多对象而方法行与判定行异对象——IP-0006 calc_methods 只挂 OBJ-SP01-P1（GB/T 176），接样单判定依据 GB/T 23439-2017 的 TR 行只挂 OBJ-SP01-P6，`lookupTechReq` obj 硬绑 `method.inspectionObjectCode` ⇒ DB 零行 ⇒ techReq undefined ⇒ verdict ""。修复=严格查询（obj=method.obj）**DB 零行时按 param+判定依据跨对象补查**（排序 verified 优先+sortOrder+obj 升序；补查同样过样品过滤）——只可能把 "" 变有值，不可能翻转已有判定；有行但被样品过滤排除仍 undefined（三氧化硫品种门控收口语义不回退）。TDD：`tests/lib/calc-lookup.test.ts` +2 it（真标准码 FK/夹具行 model=M-CROSS 门控隔离种子面）红目击 1 failed → 11/11 绿；`tests/routes/calc.test.ts` 27/27 零回归。live 复现验证：重启 rules 5214（陈旧进程 11/30 起服 tsx 无 watch 指纹二度在案）后同形 evaluate（IP-0006 × GB/T 23439-2017 × sample.spec=标准试样 × 卡值 contexts）→ **verdict=合格**。rules 门 exit 0（seed-counts 快照顺带重产 723/**1078**——shared junction 批R52 伴生件行随批）。挂账：records 复现链 contexts 组装 `extToContext` 只收 ext 平铺数值键、不展开 totalTable 嵌套 ⇒ 存档复现 verdict 恒 ""（T_MgO 实锤）——另批修。
- test(seeds+db): **批R51 版本漂移升版批·JC/T 746 随批（shared 三行升版同批）**：改钉 1 处——`judgment-link-snapshot` P4×JC/T 746 对 2007→**2023**（批R39 批注追加批R51 升版附记）。种子先落（`_work/r51-upgrade-746.py` 文本级行块编辑：standards code+version 双字段 / obj-std / rn-std 三行 in-place，rn remark 批R51 附记、批R39 史录保留）→ seeds **1070/1070** → seed:db --reset 双库 + seed:check clean → DB 探针（2023 active 在库 + 2007 零残留 + obj-std/rn-std 双链 2023）ALL-GREEN → v3 探针缺导入 **7 不变**（IP-0090 承载力仍在册——2023 表3 判定面 9 档中 **3 档公式型限值（6b₁+200/4b₁+200/4b₁，依赖实测 b₁）TR 常量列承载不了**，导面=人裁停点挂账）→ rules 门 exit 0；shared 门 templates-parity foreign 红照录。真源=shared 批R51 段。挂账照录 shared 段（仍等补灌：15762 四参数语料未动 + IP-0023 等密封胶产品标准 + IP-0090 导面分叉待人裁：常量 6 档可导、公式 3 档语义挂账）。
- test(seeds+db): **批R50 下垂度导入批随批（shared junction+1+TR+2 同批）**：改钉随批 4 处——①`seed-counts.snapshot.json` 重产（parameters 723 / object_parameters **1077** / tr **1347**）②`cement-surface-import` 标题链 811→**813**（+批R50 下垂度 GB 50208 表A.3.2×2）③`rebar-surface-import` total 1093→**1095**+负差 −932→**−934**（+批R50 ×2）④新护栏 `R50-GB50208-2011-sagacity-IP0571-50208-techreq.test.ts`（techreq:guard 生成，禁手改）。junction 伴生件先行（`_work/r50-junction-append.py` 文本级 append 1076→**1077**，批R36/R44 同款）→ TR 经清单方式现役全链（manifest=**盘派生构造器**生成——Write 工具长 CJK 采样级退化 5 连坏写事故改道，全部 CJK 串从 dump+种子盘面派生脚本纯 ASCII；extract candidates=2 high=2 → import --domain wp dry acceptedNew=2 零旗标 → guard → --write）→ seeds **1070/1070**（80 文件）→ seed:db --reset 双库 + seed:check clean → DB 探针（TR 1347+IP-0571 垂直/水平 ≤3 实值+junction 1）ALL-GREEN → v3 探针**缺导入全集 8→7**（IP-0571 出列；RN-110-2 缺导入 2→1 余 IP-0023 等密封胶产品标准）→ rules 门 exit 0；shared 门 templates-parity foreign 红照录。真源=shared 批R50 段。挂账照录 shared 段（仍等补灌：15762 四参数 IP-0108/0193/0194/0585 语料未动 + IP-0023 等密封胶产品标准；**JC/T 746-2007 作废处置=人批分叉停点**：删除摘三行 RN-104-2 失判定面 IP-0090 随动 / 升级等新版语料走版本漂移常设令——待人裁）。
- test(seeds+db): **批R49 重复条目摘除批随批（shared 摘 6 行+夹具换码同批）**：guard 改钉 5 文件——①`cement-surface-import` 665→**664**+注释链尾批R49 段 ②`rebar-surface-import` 668→**667**+注释链尾同款 ③`report-name-interface-coverage` PAIR_TOTAL 251→**249** + BATCH_R24_PARAMS 摘 IP-0012（70→**69**，注释链记史「同语义重复、四行全摘」；IP-0387 保留在列=其 default link 未摘断言仍真）④`wp-r14-18242` P10 junction 68→**67**（IP-0012@P10-卷材 摘除）⑤`seed-counts.snapshot.json` 重产（**723/1076**；TR 1345 零触碰）。**calc 夹具 ×2 换码 IP-0012→IP-0387**（`tests/lib/calc-lookup.test.ts` PARAM+`tests/routes/calc.test.ts` REC_2：junction SP07-P17 真行 FK 必真+全库零 calc 行同性质，同码两处同构原状）。种子先落（`_work/r49-prune.py` 文本级行块摘除 6 行，dry 6/6 对中+落盘回验）→ rules 真红 6 → 改钉 → seeds+夹具 **1101/1101** → seed:db --reset 双库 + seed:check clean → DB 探针（IP-0012 四表零残留+totals 723/95/249）ALL-GREEN → v3 探针缺导入全集 10→**8** 零新增（RN-110-4/RN-106-2 转绿退场，余 8 全在册挂账）→ rules 门 exit 0；shared 门 templates-parity foreign 红照录。真源=shared 批R49 段。挂账照录 shared 段（R45/R44 三条挂账全闭；nextjs manifests `param:IP-0012` 三处 source 死引用随 PDF 批收口）。
- test(seeds): **批R48 版本漂移升版批随批（shared 两标 7 行升版同批）**：快照钉 ×2 改（`judgment-link-snapshot` GB/T 21839-2008→**2019**、GB/T 2653-2008→**2026**，列表字典序原位替换保序）；corpus-dump-gate 的 2653-2008=测试自有 mock 数据零触碰。种子先落→真红目击（judgment-link-snapshot 1 红）→改钉→seeds **1065/1065**；seed:db --reset + seed:check clean + DB 探针（两新版在库旧版零残留）ALL-GREEN；rules 门 exit 0。真源=shared 批R48 段。对账探针两件在档 `_work/r48-version-drift-scan.py`（130×104 基号配对）+ `_work/r48-drift-candidates.py`（完备性门）。**numeric(12,4) ORM 镜像回放定性翻案=契约耦合人批面照录 shared 段**（openapi minValue integer int32 全后端同型，ADR-0029 三候选方案挂账停人）。
- test(seeds+db): **批R47 建筑砂浆缺专属卡批随批（shared 两直录卡+摘 default+IP-0583 五行同批）**：guard 改钉五处——①`flat-card-table-form` 新 it「批R47：砂浆两直录卡 v1 纯 input 形 + 单条通用行摘 default」（两卡 v1/table/rows:1/恰 1 列 mode=input；每参数 generic 行恰 1 挂对应卡+default 摘除）②`report-name-interface-coverage` BATCH_R24_PARAMS 删 IP-0223 → **70**（IP-0177 摘 default 但不在本列，注释链记史）③`mortar-25181-techreq` 31→**36**+参数面五码→六码 +IP-0583（头注批R47 段记表9 翻案——批R12「OCR 损形」挂账被 r47 dump 翻案，R44 先例同款）④`sand-14684-interface-links` IP-0177 default 兜底断言 `toBe(true)`→`toBe(p !== "IP-0177")`（全部引用面有真卡 default 摘除；其余七参数兜底面不变）⑤`rebar-surface-import` 负差 −927→**−932**（+批R47 5）+ `cement-surface-import` 25181 计数 31→**36**、tech-req 总 806→**811** + `seed-counts.snapshot.json` 重生成（**1345**）。**探针④分支 bug 修正版在档 `_work/r47-v3-completeness.py`**（r46「generic default 无 calc→齐④」未验 sp∪tr——批R42 同族探针 bug 复发；修正=④须 sp∪tr 有行，default-only 零痕迹→缺导入）：全库重对账 reports=30 with_gaps=5，10 缺导入参数全部映射在册挂账零新增（15762 四参数等补灌/0584 用户裁定放弃/0090 等补灌/0012 人裁/0023 等补灌/0571 等原版 PDF/0387 junction 人裁）。IP-0177 行数断言勘误在册：初版「link 总行数=1」错（实为 5 scoped+1 generic=6 行），改 generic 恰 1+default 零残留。seeds **1065/1065**（79 文件）；seed:db --reset + seed:check clean；DB 探针（两卡 v1+两链接+IP-0583 五行 4/6/8/12/24h 实值+TR 1345）ALL-GREEN；rules 门 exit 0。真源=shared 批R47 段。挂账照录 shared 段（在册 10 参数=残面非新缺口，批R45「全库缺导入清零」表述勘误=r46 探针④分支 bug 假象——缺导入残面恒在等补灌/人裁解锁）。
- test(seeds+db): **批R45 防水域缺导入收口批随批（shared +14 行 + 挂链 3 + migration 0015 同批）**：guard 改钉七处——①`rebar-surface-import` 负差 −913→**−927**（+批R45 14）+ 标题链批R45 段 + zero-drift 滤出面整标 +2（GB 50208-2011/GB/T 326-2007，快照零行零触碰）+ rebarStds 逐标对账滤出 +2 同两标 ②`judgment-link-snapshot` 锚 118→**121**（+3 对：50208@涂料/密封材料/SP07-P2）+ 标题 117→**120 pairs** + total 208→**211** ③`cement-surface-import` 标题链 792→**806**（断言吃 counts 快照 total=1340 零改）④`seed-counts.snapshot.json` 重生成（TR **1340**）⑤`src/db/schema.ts` min/max_value numeric(12,4)→**(24,12)** 随 shared migration 0015（渗透系数 5e-11~1e-12 m/s 量级）。MED 旗标 4 进报告不停人（IP-0397 OCR 上标负号归一 ×3 + IP-0015 型列塌缩单值面）。探针四件在档 `_work/r45-*.py`（缺导入探针/语料 dump ×4/全库 132 标准清单/13 术语全库扫描/build-candidates）。seeds 1064/1064；seed:db --reset + seed:check clean（首跑 IP-0397 三行漂移红=numeric(12,4) 灌库归零指纹，0015 后 clean）；DB 探针 14 行实值 ALL-GREEN（渗透系数精确落库）；rules 门 exit 0。真源=shared 批R45 段。挂账 3 参数照录 shared 段（IP-0012 人裁/IP-0023 等补灌/IP-0571 等原版 PDF）。
- test(seeds): **批R44 缺导面对账+导入批随批（shared 三面 27 行同批）**：护栏面六改钉——①`tech-req-guard-r38-17431` total 4→**25**（批R44 筒压 ×21，挂账①翻案注释）②`slag-18046` 17→**18**（IP-0582 氯离子 ×1；头注「氯离子阻塞面」勘误=探针 bucket 键/值错位假象）+「五行同源」改**双 hash 代际**钉（批R4-R35 十七行同源 37b07b1c6cf9c2fb + IP-0582 行 r44 dump 独立 sha16）③`cement-surface-import` 18046 计数 17→**18** ④`rebar-surface-import` 负差 −886→**−913**（+批R44 27）⑤`report-name-interface-coverage` + IP-0565 通用行钉（flyash-oven-moisture report null 单条，RN-107-2 作用域清单移出 IP-0565）⑥`flat-card-table-form` IP-0565 分支改「单条通用行」钉（default 摘除+转通用行）+ `seed-counts-snapshot` 重生成（**1326/1078**）。guard 新件两份：批R44-17431.1 筒压（21 行）+ 批R44-18046 氯离子（1 行）。R29-8076 手补三 it（IP-0751 三品种/IP-0752 两品种含注5 语义逐行 remark/五行 source_page=7+source_hash=55427f66c7d80090）+ total 8→**13**。探针两件在档 `_work/r44-*.py`（对账探针+语料 dump）。seeds 1064/1064（79 文件全绿）；rules 门 exit 0。真源=shared 批R44 段。
- test(seeds): **seed-counts 快照随批补同步（批R41-44 种子推进累积漂移清偿）**：`tests/seeds/seed-counts.snapshot.json` 重产——junction 1075→**1078**（批R44 缺导面对账导入批 +3）、TR 1299→**1326**（批R41-44 累积 +27）、其余不变。快照自批R40 起漏随批（各批种子落地时未重生成），nextjs 仓 cement-176-formula-batch ② guard 红暴露。再生成=`_work/regen-seed-counts-snapshot.mts`（buildSeedCounts(现行 shared seeds)，真源侧自洽测试 2/2 绿）→ 字节拷贝 nextjs（先例=批R37c/R38/R40 同款）。**挂账：快照随批同步缺流程钩子，靠 guard 红兜底——候选进 shared 导面批 checklist。**rules 门 exit 0。真源=shared seeds 现行树。
- test(seeds): **批R43 胶砂强度直录卡批随批（shared 人裁 A 案同批）**：coverage 改钉 BATCH_R24_PARAMS 72→**71**（IP-0003 移出；头注释记史——IP-0564/IP-0226/IP-0003 三保留先例至此全部清账）。探针 _work/r43-rn105-3-probe.py（UI 精确口径）；**探针指纹勘误在册：缺导入口径痕迹面=sp∪tr 双表（首版只查 TR 漏 sp，IP-0207 假报 MISS-import）**。seeds 1033/1033 + coverage 5/5；seed:db --reset 双库 + seed:check clean；DB 探针（74 卡/IP-0003 挂真卡/default 99）ALL-GREEN；rules 门 exit 0。
- test(seeds): **批R42 防水域导面批随批（shared 四直录卡+摘 default 同批）**：coverage 改钉 BATCH_R24_PARAMS 76→**72**（IP-0010/0011/0034/0045 四码移出+头注释记史，批R41 同款）。缺导入面（RN-110-2×5/110-3×3/110-4×3 共 11 参数）=七标语料全零块，挂账等用户补灌（r42-corpus-dump.py 在档）。seeds 1033/1033；rules 门 exit 0。**探针口径指纹**：UI classifyParam 四输入无 default——default+calc→缺专属卡、default 无 calc 无痕迹→缺导入（r41 探针「default 单独→齐④」是探针 bug）。
- test(seeds): **批R41 新卡批随批（shared 三直录卡+挂真卡摘 default 同批）**：coverage 改钉 `report-name-interface-coverage.test.ts` BATCH_R24_PARAMS 79→**76**（IP-0056/IP-0189/IP-0195 三码移出+头注释记史，IP-0564/IP-0226 先例；**IP-0003 保留 default**=胶砂强度抗折+抗压双值参数直录卡装不下、需公式卡设计=挂账另批）。TDD：nextjs dom 加钉 RN-104-4/RN-104-5「已完成」红目击（缺专属卡 3）→落种子 7/7 绿；rules seeds 1033/1033；seed:db --reset 双库 + seed:check clean；DB 探针（69 卡/214 links/三参数挂真卡/default 104）ALL-GREEN；rules 门 exit 0（shared 门 L4 与 nextjs L1 残红=并行 PDF 模板批 untracked 105_*，零触碰）。**批R40 勘误**：mock=shared/seeds 直读非 msw 独立副本（详 shared CHANGELOG 批R41 段）。
- feat(standard-gen): **批R40 描述性行导面批（2026-11-30 常设令，verdict 扩枚举批定性翻转）**：原挂账「verdict 扩枚举（IP-0192/IP-0195 描述性判定枚举表达不了）」被现网 32 行 manual 行先例推翻——`eq + target_value + value_type string + judgment_mode manual` 形状已表达描述性判定，**无需扩枚举**；runtime `DynamicFormRenderer` autoVerdict 由卡公式 outputs 驱动不消费 TR 行 judgment_mode，manual 行零运行时改动。本批实绩两面：
  ①**judgmentMode 透传产码（TDD 红目击→39/39 绿）**：`tech-req-extract-pipeline.ts` EmitSpec 加 `judgmentMode?` + emitRow `judgment_mode: spec.judgmentMode ?? "automatic"`（原写死 automatic）；`tech-req-extract-manifest.ts` RowSpec 加 `judgmentMode?` + validateManifest 白名单拷贝 + 枚举校验（manual|automatic 外即红）——首轮绿失败的根因=白名单重建丢字段（rows[i] 只拷已知键），指纹在册：**manifest 新字段须三处同步（接口+白名单拷贝+枚举校验）缺一即静默丢失**。
  ②**描述行导面 4 行，TR 1295→1299**：GB/T 21149-2019 表7 ×3（IP-0192 耐急冷急热性 有釉瓦(10次急冷急热循环) grade 轴 + IP-0195 抗冻性能 慢冻法(15次)/快冻法(100次) spec 轴两行同 target——PK 8 键 spec 列区分；条件轴=grade 品种轴批R38 先例、方法轴=spec R26 先例）+ GB/T 11968-2020 表5 ×1（IP-0195 冻后质量平均值损失 ≤5.0 % automatic，r39 同标增量）。IP-0584 冻后外观=两标语料锚不足维持挂账。junction 零动（IP-0192/IP-0195@P4 均在册，linkAdd=0）。
  验证链：双标 extract 4/4 HIGH 零旗标 → dry-run 零拒收 → --write ×2（单槽 accepted 手动保存 r40-21149/r40-11968 两份）→ 快照重产 724/1075/556/**1299**（11968=28、21149=6）→ 改钉四处（brick-r13 27→28+37→38 / r38-21149 total 3→6 / rebar 负差 −882→−886）→ 新 guard 两件 tech-req-guard-r40-21149/r40-11968 → seeds 全组 1023/1023 → nextjs seeds 25/25（dom 测试 RN-104-3 无钉不动；~~mock 数据源=msw 仓独立副本~~ **批R41 勘误：mock=shared/seeds 直读（loadSharedSeedCamel），dom 绿真实原因=RN-104-3 不在断言面**）→ seed:db --reset 双库 + seed:check clean → DB 探针（TR@11968=28 / TR@21149=6 / IP-0192 manual+grade / IP-0195 两行 spec 轴 manual / IP-0195@11968 ≤5 automatic）ALL-GREEN → rules 门 exit 0。nextjs L1 残余红=并行 PDF 模板批工作区（105 coords.json 等 untracked），零触碰。

- feat(seeds): **批R39 配置人裁批（2026-11-30 用户拍板「按推荐处理」三合一批：跨标委托拍板+绑定错配改绑+缺专属卡界面配置管线）**：
  ①跨标委托导面——TR 1294→**1295**：IP-0587 抗压强度损失率平均值 @P4×GB/T 11968-2020 表5 ≤20%（RN-104-1 墙板缺导入面；委托依据=GB/T 15762-2020 语料 6.5/8.2.3.3 判定按 11968 执行；表5 原文「\20」=OCR 丢 ≤ 符按上限值语义归一（单证旗标）；跨强度级别同值→grade 留空塌缩行先例；junction 手术先行 op 1074→**1075** IP-0587@P4 QUALIFIED；extract existingRowsOk 增量批声明——批R30 首例形状）。IP-0584 冻后外观=描述性挂 verdict 扩枚举批（批R40，禁硬凑）；15762 四参数（抗冲击/抗弯破坏荷载/吊挂力/面密度）语料全域零判定面（grep 实锤）挂账等补灌。
  ②绑定错配改绑——`inspection_standards` 108→**109** 新行 **JC/T 746-2007 混凝土瓦**（sort_order 82）+ obj-std 207→**208**（P4×JC/T 746 JUDGMENT）+ `inspection_report_name_standards` RN-104-2 JUDGMENT 误挂 GB/T 21144-2023（混凝土实心砖）→ JC/T 746-2007（remark 记纠正依据；21144 行保留=实心砖自身有效标准）。IP-0090 承载力 JC/T 746 语料缺挂补灌。
  ③缺专属卡补绑 pi_links 203→**214** +11（report 级行四键，2026-11-30 补绑批先例形状）：RN-103-5 轻集料 ×6（IP-0059→aggregate-water-absorption + IP-0171/0172/0177/0178/0179→gravel-* 五卡镜像复用，同 RN-103-3 复用先例；0175 坚固性不在轻集料面不铺）+ RN-104-1..5 ×IP-0059→aggregate-water-absorption ×5。**挂账新卡批**：IP-0056 抗折/IP-0189 干密度/IP-0195 抗冻=现役卡域无近似卡（禁硬凑 cement-flexural 等）。
  验证链：manifest 锚唯一性预检全过 → dry-run 零拒收零旗标 → --write acceptedNew=1 行数自洽 → 快照重产 724/1075/556/1295 → seeds 1022/1022（改钉六处：brick-r13 ×3 / judgment-link 锚 117→118+obj-std 207→208 / sand-14684 IP-0059 十一面+gravel 分参 / sand-494 分参 / rebar 负差 −882）→ seed:db --reset 双库 + seed:check clean → DB 探针五点 ALL-GREEN。RN-103-5 完成度：缺专属卡 6→0，仅剩缺导入 1（IP-0186 语料挂账）。消费仓同步：rules（护栏 r39 + 改钉六处）、nextjs（快照字节拷贝 + dom 钉值 RN-103-5 缺导入 1）。

- test(seeds): **批R38 护栏与 gate 随批（shared RN 缺口队列导面 7 行同批）**：新护栏两件 `tests/seeds/tech-req-guard-r38-17431.test.ts`（7 断言）+ `tech-req-guard-r38-21149.test.ts`（6 断言）——techreq:guard 从 accepted 产物生成，全量逐值含跨行异 unit（N/MPa）与整数比值 ≤2。**产码随批三件（均 TDD 红目击）**：①`tech-req-gate.ts` ratioExempt 正则 `\d+\.\d+`→`\d+(?:\.\d+)?`（整数比值放行——粒型系数 ≤2 为 extract 引擎去尾零形状；enrichNumericLimits 本吃整数 `\d+(?:\.\d+)?`，机读限值/运行时判定链不受影响；红 32→绿 33）；②`scripts/tech-req-pipeline.ts` ratioParamAllowlist 扩 `IP-0187`/`IP-0578`（真无量纲比值，17431.1 表6/5.4.2 限值无单位量纲；先例 IP-0559/0560/0682）。③改钉四件：rebar-surface-import 负差 −874→**−881**（批R38 ×7）+ zero-drift isAgRow 滤出 GB/T 17431.1-2010 / GB/T 21149-2019 + rebarStds skip 集 +两标（新标不参与逐 std 对平）。**产线指纹**：techreq:guard 缺省读 `_work/tech-req-import-accepted.json`（单槽被后一次 --write 覆盖）——同批双标时第二标的 guard 须 `--accepted` 显式指路或从种子反抽重建 accepted 文件（本批 17431.1 首跑读残 21149 accepted 红实锤）。seeds 全组 1018/1018 绿；rules 门 exit 0。

- test(seeds): **批R37c 护栏——新护栏一件 + 两钉改（shared 23439 终凝行补导同批）**：新护栏 `tests/seeds/批R37c-23439-final-techreq.test.ts`（techreq:guard 从 accepted 产物生成，12 行全量逐值含 IP-0551 ≤600 min）。改钉两件：①旧护栏 批R37b-23439 total 11→12（std 域全量过滤，批R37c +1）；②rebar-surface-import 负差 −873→−874 + 标题记名。seeds 全组 1005/1005 绿。产线指纹增补：①增量批 extract 预检——existingRowsOk 声明过「现网零行」关，但 newCodes 声明须随新码在册摘除（新码已在册时声明 newCodes=预检红「新码不在册」语义反转）；②prose 定位器收 bt=clause 块型（clause_id 精确匹配）——OCR 孤行块错挂 clause_id（1.18）可锚，「终凝/min」全语料唯一文本锚兜底；③gate L1 prettier 只查 src/tests——scripts/*.ts 的 prettier 警告是门外既有漂移（迁移批遗留，非本批面）。

- test(seeds): **批R37b 护栏——新护栏一件 + rebar-surface-import 改钉（shared 批R37b 判定面 11 行同批）**：新护栏 `tests/seeds/批R37b-23439-techreq.test.ts` 15 断言（techreq:guard 从 dry-run accepted 产物生成——恰 11 行分标 facet 钉/8 键唯一/新码 junction-bind 联测；**stash 红目击 12F|3P → --write 后 15/15 绿**）。改钉四件：①负差 −862→**−873**（23439 TR×11，快照 413 面）；②zero-drift isAgRow 滤出 GB/T 23439-2017（整标滤出后零触碰面 382 不变）；③rebarStds skip 集 +GB/T 23439-2017（新标不参与「其余标准零触碰」对快照逐 std 对平）；④字典总数钉（cement-surface-import 字典面为快照推导自动绿，零动）。seeds 全组 990/990 绿。产线指纹（nextjs tech-req 产线 rules 首航）：既有码 junction 须 extract 前落种子（junction 在册预检 EXIT=2 五红）——两段手术顺序 A（既有码 junction）→extract→B（新码 params+junction+bind）；DB 探针 print 遇 m² 等 GBK 外字面须 `sys.stdout.reconfigure(encoding="utf-8")`（PYTHONIOENCODING 对 anaconda python 不生效实锤）。shared 门与 nextjs 门残余红（templates-parity 105 模板 extras / nextjs L1 prettier）归属并行在途 PDF 模板预览批（nextjs untracked 105_* 四件+导出脚本+plan/spec 2026-11-30 在案），本批零触碰。

- test(seeds): **批R37 升版批——judgment-link-snapshot 一钉改钉（shared GB 23439-2009→GB/T 23439-2017 升版同批）**：`["OBJ-SP01-P6", "GB 23439-2009"]` → `["OBJ-SP01-P6", "GB/T 23439-2017"]`，种子升版后先红目击（1 failed）→改钉→绿，seeds 全组 975/975。其余钉零动（纯码串替换无行数变化）。

- test(seeds): **批R36 治理批护栏——新护栏一件 + 两件改钉（shared 批R36 治理批种子手术同批，2026-11-30 人批「批准合并批」）**：新护栏 `tests/seeds/批R36-governance-techreq.test.ts` 6 断言（恰 9 行分标计数 18242×3+JGJ63×6/逐行 facet 钉/8 键唯一/source_hash 分标组数/remark 旗标钉——镜像行先行码互证 IP-0044/IP-0019+立码行真源 pg6/junction-params 联测钉 params +2+junction +11+RN-110-1 改挂 no-space 零残留；facet 表由 _work/r36-guard-build.py 种子实值直读生成禁手抄；**stash 红目击 4F|2P→6/6 绿**）。两件改钉：①rebar-surface-import 负差 −853→−862（批R36 净导入 ×9）+ 标题同步；②wp-r14-18242 P10 junction 计数 67→68（批R36 补行 IP-0383@P10 镜像先行 IP-0019）。seeds 全组 975/975 绿；L3 首跑红=j1101[0] strict 判空缺 !——非空断言修复即绿（指纹：联测 filter 结果直索引须 `!`，tsc strict 不认前置 length 断言）。

- test(seeds): **批R35 缺导入修复批护栏七件随批（shared 批R35 五标准 34 行同批）**：新护栏 `tests/seeds/批R35-missing-import-techreq.test.ts` 5 断言（恰 34 行分标计数/逐行 facet 钉/8 键唯一/source_hash 分标组数/remark 旗标钉——IP-0566 单证归一挂账旗标+镜像行先行码互证 IP-0055/IP-0189；facet 表由 _work/r35-guard-build.py 种子实值直读生成禁手抄；**stash 红目击 4F|1P→5/5 绿**）+ 六件改钉：①brick-r13 总数 21→36 + 5101 表3 形状收窄 IP-0055 + 8 键唯一 21→36；②mortar-25181 总数 22→31 + 参数面三码→五码（+IP-0293/IP-0322）+ 形状/source_hash 收窄批R12 两码；③slag-18046 16→17（初凝时间比从 OCR 阻塞面解挂）；④rebar-surface-import 负差 −819→−853 + zero-drift nowUntouched 滤出 +JGJ 63-2006 + rebarStds skip 集 +JGJ 63-2006；⑤cement-surface-import countFor 18046 档 16→17 + 25181 档 22→31；⑥seed-counts.snapshot.json 重产 TR 1232→1266（字节拷贝 nextjs 同路径）。

- fix(tests): **RN-103/107 缺专属卡修复批护栏改钉**（shared 批R35 前批）：coverage 新增五报告绑卡钉（RN-103-1 缺 2/RN-103-2 缺 8/RN-103-3 缺 9（八行复用 REUSE 表）/RN-103-4 缺 8/RN-107-2 缺 3，各恰 1 行作用域真卡）；sand-14684 R31b 八参数行数形状改钉（六参数 5 行=sand@103-1+@103-3+gravel@103-2/4+default、贝壳 3、轻物质 2）+ IP-0442 双行分支（default+亚甲蓝卡@RN-103-1）；sand-494 用例3 行数映射（GRAVEL_CARDS 6 参数→5）+用例3 本域行恰一改判 + 用例4 IP-0577 五行；R31-494 面扩 IP-0059（12+1 行，formula/回归锚/remark 批记分支）；calc-method-formula 用例2b 118→120 + 用例3 r31 豁免面 +IP-0059。

- test(seeds): **RN-109 含水率绑卡批——coverage 新钉 + sand-14684 IP-0156 形状改钉（2026-11-30，shared 种子手术同批）**：shared +3 行 IP-0156→土工域作用域卡（详见 shared CHANGELOG RN-109 含水率绑卡批段）。改钉两件：①coverage 新增 it()——IP-0156 三份报告挂卡断言（soil-compaction@RN-109-1 / degree-sand@RN-109-2 / degree-ring@RN-109-3）+ 全局 default 恰一条保留断言（**TDD stash 红灯目击：种子 stash 下 1 failed → pop 转绿**）；②sand-14684「12 单值参数」IP-0156 专用分支——link 行数 1→4（default 1 + RN-109 作用域 3），断言无 RN-103-1 作用域（砂面不变）+ 全局 default 恰一条。seeds 全组 963/963 绿。

- test(seeds): **RN-109-3 最大干密度绑卡批——coverage BATCH_R24_PARAMS 80→79 改钉（2026-11-30，shared 种子手术同批）**：shared 绑定 IP-0226→soil-compaction-degree-ring @ RN-109-3 + 同批摘 IP-0226 default 通用行（详见 shared CHANGELOG RN-109-3 最大干密度绑卡批段）——护栏用例「批R24 的 80 参数各恰一条全局 default link」红（IP-0226 全局 default 行数 0≠1），按批R34人裁1 删 IP-0564 先例将 IP-0226 移出清单（80→79，头注释记两笔摘除史：IP-0564 拆双码 / IP-0226 引用面全被作用域卡覆盖后 default 摘除）。PAIR_TOTAL 251 不动（report_name_parameters 零动）；seeds 全组 962/962 绿。

- test(seeds): **RN-109 干密度摘除批——report-name-interface-coverage PAIR_TOTAL 改钉（2026-11-30 用户裁定，shared 种子手术同批）**：shared `inspection_report_name_parameters` 摘 RN-109-1/2/3 × IP-0189 三行 + orphan 卡绑定 `IP-0189→soil-compaction @ RN-109-1` 摘除（详见 shared CHANGELOG RN-109 干密度摘除批段）——引用对全集 254→**251**，PAIR_TOTAL 随批改钉（TDD：改钉前红灯取证 expected 251 to be 254）。护栏其余断言零动：IP-0189 仍被 RN-104-4/5 砂浆面引用、default 通用行解析不变；seeds 全组 962/962 绿。

- test(seeds): **缺专属卡补绑批——flat-card-table-form 护栏改钉（2026-11-30，shared 种子手术同批，完成度列口径 v3 落地面）**：shared `inspection_param_interface_links.json` 五参数挂现行 v2 表格卡并同批摘 default（IP-0568 挂真卡摘 default 先例——resolveInterfaceByParam pool[0] 先落库先赢，残留 default=新卡被遮蔽）：IP-0548→cement-fineness / IP-0550/0551→cement-setting-time / IP-0552→cement-soundness / IP-0227→soil-compaction；**IP-0549 双 link 特例**（RN-101 水泥面挂 cement-fineness 作用域行 + 粉煤灰 RN-107-2 面保留 default 兜底，IP-0004 批R31 双 link 先例同形）。改钉：F2_REALLOCATED 增五参数 + IP-0549 专用分支（all===2：cement-fineness@RN-101 + default 保留；realloc 清单值仅作分支路由）。本批护栏真源=shared 种子手术（详见 shared CHANGELOG 缺专属卡补绑批段）；TDD 纪律注记：rules 仓写测试不自动入红（nextjs 有 hook），须显式 `phase.py --to red` → gate --only L4 取证 → `--to green`（--force 须人批未用，ADR-0044）。

- test(seeds): **批R34人裁1 工序二——seeds 护栏六件随批改钉（2026-11-29 人裁九裁，shared 种子手术同批）**：①report-name-interface-coverage PAIR_TOTAL 260→254 + BATCH_R24_PARAMS 删 IP-0564（81→80，标题同步）；②cement-surface-import countFor 14684 档 11→12 / 14685 档 8→11；③rebar-surface-import 负差 −815→−819 + zero-drift nowUntouched 滤出链 +14684×IP-0749/14685×IP-0750 + rebarStds skip 集 +14684/14685 两行；④sand-14684-interface-links junction 13→14（14684×IP-0749）；⑤seed-counts.snapshot.json counts:snapshot 重产（parameters 718→720 / object_parameters 1051→1053 / standard_parameters 542→544 / 1232 TR / calculation_methods 118 不变），字节拷贝 nextjs 同路径；⑥**judgment-link-snapshot 快照锚 +4 对 113→117**（⑤⑦ 判定依据挂链的对象链背书随批：P5×JGJ 63-2006、P3-轻集料×17431.1-2010、P4×21149-2019、涂料×18173.2-2014）+ 总行 203→207——背书护栏（shared report-name-standards-links）四红收口随批。验证链：rules 全量 vitest 1309/1309 → 门 L0-L5 exit 0；护栏真源=shared 种子手术（详见 shared CHANGELOG 批R34人裁1 工序二段）。

- feat(schema-sync): **批R34人裁1 工序一——inspection_parameters 删 raw_name/canonical_name/method_text/aliases 四列同步（2026-11-29 人裁，shared 契约同批）**：gen-shared 重生成 api-types.gen.ts + db/schema.ts（prettier 随批——gen 产物裸出不合格式=rules L1 首红指纹）；tests 三件改钉：routes/inspection.test.ts（insert/payload 删 rawName/canonicalName ×9 处 + item.aliases 断言删）、seeds/rebar-surface-import.test.ts（行形状锚 11 键→7 键）、seeds/cement-surface-import.test.ts（method_text 断言 ×3 删 + 注释形状行更新）。**首红指纹：rules L4「PostgresError: null value in column raw_name」= lab_test 未打迁移 0013——shared db:migrate 须双库各打（dev+test），只打 dev 必假红**。验证链：迁移 0013 补打 lab_test → 门 L0-L5 exit 0。semantic-dictionary 的 aliases 是标准导入术语字典另码事，不随本批删。

- feat(standard-gen): **批R34批15——砖族 GB/T 21144-2023《混凝土实心砖》表5 吸水率可判面 3 行入库（报告名审计战役批7）**——tech-req:extract 引擎第 15 次实战，用户常设令零人裁停点。导面：IP-0059 吸水率 A/B/C 级 ≤11/≤13/≤17 %（A级 显式符照录；**B 级 OCR 碎符「\\13%」缺符单调归一 ≤**——邻接链 11<13<17 唯一自洽（批12 表8 同款），「\\」疑 ≤ 左半残印列用户复核点；C 级原文 < 归一 ≤ 枚举无 < 先例同款）。junction 零动；bind +1（21144×IP-0059 seed-prep 补绑，541→542）。**schema 指纹二度实锤：≤ 行 manifest 字段须 "max" 非 "min"（≤undefined SANITY_INVALID 三连拒——批12 形照抄时字段名未随 comparison 翻转）**；**锚指纹升级：值行锚串须含行间双管道「||」（squash 保留行尾+行首管道成 ||——批15 表5 三行锚首用）**。TDD：techreq:guard 6 断言，stash 种子红目击 **3 failed|3 passed** → pop → 6/6 绿。验证链：extract 3/3 HIGH 零旗标 → import WRITE 3 全收 linkAdd=0 → rules seeds 962/962 → nextjs 25/25 → seed:db --reset+seed:check clean → DB 探针（A/B/C ≤11/13/17 +21144 总 11+binds 3）ALL GREEN → 三门 exit 0。随批改钉：concrete-brick-21144 护栏 rows 收窄 IP-0055+总数 8→11 / cement countFor 21144 档 8→11 / rebar 负差 −812→−815+标题 / counts 快照重产（TR 1225→1228，std_params 541→542）/ nextjs 字节拷贝。挂账等原版 PDF（禁本机扫盘）：表7 抗冻性（质量/强度损失率值跨行合并 F15/F50 空格=延续假设机器不裁，IP-0195 待此面）/表6 干燥收缩率相对含水率（「%08≤」倒印碎值+三列映射歧义）/表3 密度等级（值清晰但等级名管道区空缺 grade 不可判）/表4 单块最小值列（无独立参数码）；IP-0090 承载力=RN-104-2 错挂清理挂账（21144 无承载力检验面）。

- feat(standard-gen): **批R34批14——砂浆族 GB/T 25181-2019《预拌砂浆》表5/表10 保水率可判面 12 行入库（报告名审计战役批6）**——tech-req:extract 引擎第 14 次实战，用户常设令零人裁停点（⚠️ 14 条清单含 25181=人批推进面；批R12 账74 部分解挂授权+列位判读双表互证新证据）。导面：IP-0005 保水率 表5 湿拌×5（砌筑/普通抹灰/机喷抹灰/地面/防水 ≥88/88/92/88/88 %，grade=产品类别 designation）+ 表10 干混×7（普通砌筑/薄层砌筑/薄层抹灰/普通抹灰/机喷抹灰/地面/普通防水 ≥88/99/99/88/92/88/88 %——99 落薄层砌筑+薄层抹灰双列自洽、92=机喷抹灰列位双表互证锚列）。**列位判读法批14 升级形**：值行连续单行（列序完整）×表头分组逐位对应+双表互证（批R12「列乱序」定性由 quote 表头行序歧义起，本批以值序自洽裁决）。junction 零动零链变更（P8×IP-0005 junction 与 25181×IP-0005 std-bind 均在册，linkAdd=0 纯 TR 导入）。TDD：techreq:guard 15 断言，stash 种子红目击 **13 failed|2 passed** → pop → 15/15 绿。验证链：extract 12/12 HIGH 零旗标 → import WRITE 12 全收 linkAdd=0 → rules seeds 956/956 → nextjs 25/25 → seed:db --reset+seed:check clean → DB 探针（IP-0005 12 行实值全对平/25181 总 22）ALL GREEN → 三门 exit 0。随批改钉：mortar-25181 护栏总数 10→22+参数面加 IP-0005+批R12 行形状断言收窄 / cement countFor 25181 档 22 新钉+标题 746→758 / rebar 负差 −800→−812+标题（25181 std 级滤出已在册零滤出改钉） / counts 快照重产（TR 1213→1225，余键零变）/ nextjs 字节拷贝。挂账等原版 PDF（禁本机扫盘）：凝结时间（4 值 7 列缺列位映射）/拉伸粘结强度（M5/>M5 条件行+薄层值混排碎片）/收缩率「0.20…≤0.15」值行交错/压力泌水率 <40 无列位/抗冻性组条件碎片/2h 稠度损失率值缺/表9 保塑时间「≥12≥6」值粘连/表8 稠度允许偏差 ± 区间形管线不支持/表观密度 266 块全扫无限值行——九面挂账。

- feat(standard-gen): **批R34批13——掺合料族 GB/T 18046-2017《粒化高炉矿渣粉》表1 可判面 11 行入库（报告名审计战役批5）**——tech-req:extract 引擎第 13 次实战，用户常设令零人裁停点。导面：IP-0074 密度 ≥2.8 g/cm³（全级别统一；OCR 上标 3 平排，单位取参数链声明——批AG 同款）+ IP-0220 比表面积 S95/S105/S75 ≥400/≥500/≥300 m²/kg + IP-0221 活性指数 7d ≥70/95/55 %·28d ≥95/105/75 %（**龄期进 spec 维度 8-key 区分首用**——IP-0221 一码两面，autoVerdict 消费端首用复核点）+ IP-0567 玻璃体含量 ≥85 %。**列位判读法批13 形**：表1 单渲染无双源（无 quote 区），列位靠三组值行（比表面积/活性指数 7d/28d）同列序单调互证——表头「S95 S105 S75」逐位对应。junction 零动（四码×掺合料均在册）；bind +1（18046×IP-0567 seed-prep 补绑，540→541）。**schema 指纹：统一限值行 grade 须整体省略非空串（「grade 若给须非空字符串」manifest 校验）**。TDD：techreq:guard 14 断言，stash 种子红目击 **12 failed|2 passed** → pop → 14/14 绿。验证链：extract 11/11 HIGH 零旗标 → import WRITE 11 全收 linkAdd=0 → rules seeds 941/941（首跑红 1=cement 测试 18046 档 5→16 漏钉，补钉绿）→ nextjs 25/25 → seed:db --reset+seed:check clean → DB 探针（11 行实值+spec 维度落库+18046 总 16+bind 在库）ALL GREEN → 三门 exit 0。随批改钉：slag-18046 测试 5→16+cement 18046 档 5→16 / rebar 负差 −789→−800+标题（18046 std 级滤出 isAgRow 已覆盖零滤出改钉） / counts 快照重产（TR 1202→1213，std_params 540→541）/ nextjs 字节拷贝。挂账等原版 PDF（禁本机扫盘）：氯离子「90°0」碎值+IP-0582 码名「氧离子含量」氯→氧错字人裁改名 / 初凝时间比「200」缺符（IP-0566 码在册）/ 不溶物管道区值行缺失。

- feat(standard-gen): **批R34批12——骨料族 GB/T 14685-2022《建设用卵石、碎石》表8/表9 可判面 6 行入库（报告名审计战役批2）**——tech-req:extract 引擎第 12 次实战：战役台账队列第 2 项，用户常设令「⚠️/✅ 面直接推进不人工复核，机器判不了挂账后一并处理」零人裁停点。导面：IP-0179 空隙率 Ⅰ/Ⅱ/Ⅲ类 ≤43/≤45/≤47 %（表8「<43」显式符枚举无 < 归一 ≤+Ⅱ/Ⅲ缺符单调 43<45<47 邻接归一）+ IP-0059 吸水率 Ⅰ/Ⅱ/Ⅲ类 ≤1/≤2/≤2.5 %（表9 全缺符上限语义归一 ≤（IP-0059 族内现行 9 行全 ≤ 互证+JC/T 984 批「表值缺符归一 ≤」同款先例）；**Ⅱ/Ⅲ列 OCR 合并印「2.02.5」拆分算术唯一（1.0<2.0<2.5 单调自洽，Ⅲ类表头丢列由值拆分补位）**——用户复核点等原版 PDF 终核）。junction +1（粗骨料×IP-0059 补绑 seed-prep 预置，linkAdd=0 纯 TR 导入 existingRowsOk 增量批——14685 既有 IP-0171/0177 两行不动）；**抽取器预检「junction 在册」首跑实锤：复用码 junction 缺位须 seed-prep 预置后才过抽取预检（import 挂链≠junction，两门分立）**；锚指纹首用：**表格块锚串须含管道符（squash 仅剥空白，「吸水率/%」裸锚撞表24/表10 同词块——titleContains「表9吸水率」+值行带 | 锚串双唯一断言**）。TDD：techreq:guard 9 断言，stash 种子红目击 **7 failed|2 passed** → pop → 9/9 绿。验证链：extract 6/6 HIGH 零旗标 → import WRITE 6 全收 linkAdd=0 → rules seeds 927/927 → nextjs 25/25 → seed:db --reset + seed:check clean → DB 探针（IP-0179 三档/IP-0059 三档/14685 总 8/junction 粗骨料×IP-0059 在库）ALL GREEN → 三门 exit 0。随批改钉：rebar 负差 −783→−789+标题+zero-drift 14685×IP-0179/0059 参数级滤出 / cement GB/T 14685-2022 档 2→8+注 / counts 快照重产（TR 1196→1202，op 1050→1051）/ nextjs 字节拷贝。挂账（台账在案等原版 PDF，禁本机扫盘）：表1 颗粒级配矩阵退化（93*10070*90/5570 等破碎格）/表2 含泥量族列错位（IP-0172/0173/0175）/表3 针片状列残（IP-0174 行名人裁挂账）/表5 坚固性列缺失/表7 压碎指标非单调不自洽（Ⅱ类20>Ⅲ类16）/表6 岩石抗压强度参数归属人裁（IP-0055 语义不符，新码 vs 改绑）；6.11 含水率和堆积密度=需方实测值（IP-0156/IP-0178 碎石报告 Type B 不导——14684 砂侧 §6.8 ≥1400 有真实限值另批导）；IP-0181 压碎指标（人工砂）挂碎石报告=错挂清理面另批。

- feat(standard-gen): **批R34批11——水泥族 GB 175-2023 §7.4.4 细度面 2 行补导（报告名审计战役首批）**——tech-req:extract 引擎第 11 次实战：审计驱动（/report-names 30 条盘点→RN-101 水泥 13/16 未覆盖 3 参数中 2 参数有真实判定行）→用户 2026-11-29 授权「⚠️/✅ 未覆盖面直接推进，机器判不了挂账」。导面：IP-0548 细度（比表面积）硅酸盐水泥 range 300~400 m²/kg（2023 版新增上限 400，2007 版无上限——更改单互证）+ IP-0549 细度（45μm 筛孔筛余）普通/矿渣/粉煤灰/火山灰质/复合硅酸盐水泥 ≥5 %（**2023 版更改后行文方向与 2007 版相反（80μm≤10%/45μm≤30% → 45μm≥5%），实印两处「应不低于」一致+更改单互证采信，列用户复核点等原版 PDF 终核**）。零新码零树变更：junction OBJ-SP01-P1×IP-0548/0549 与 std-bind GB 175-2023×IP-0548/0549 均已预置在册（linkAdd=0 纯 TR 导入，增量批 existingRowsOk 首用 GB175 既有 74 行）。IP-0007 碱含量=§7.3 协商项无固定限值不导（excluded 在案，审计 Type B）。TDD：techreq:guard 5 断言，stash 种子红目击 **2 failed|3 passed** → pop → 5/5 绿。验证链：extract 2/2 HIGH 零旗标 → import WRITE 2 全收 linkAdd=0 → rules seeds 913/913（首跑红 4|909=钉面红目击）→ nextjs 25/25 → seed:db --reset + seed:check clean → DB 探针（IP-0548 range 300~400/IP-0549 ≥5/GB175 总 76）ALL GREEN → 三门 exit 0（首跑 L1 红=guard 产物未过 prettier，--write 后绿——**指纹：techreq:guard 产物须过 prettier 再进门**）。随批改钉：rebar 负差 −781→−783+标题+zero-drift 滤出（GB175×IP-0548/0549 参数级滤出——同标既有行在快照内不动的新滤出形首用）/ cement GB175 74→76+注 / counts 快照重产（TR 1194→1196）/ nextjs 字节拷贝。挂账（本战役台账 _work/r34-reportnames-campaign.md）：RN-103-1/3 IP-0174 针片状←14684「片状颗粒含量」行名不符待人裁。

- feat(standard-gen): **批R34批10——防水族 GB/T 18173.3-2014《高分子防水材料 第3部分：遇水膨胀橡胶》表2/表3 可自洽面 11 行入库**——tech-req:extract 引擎第 10 次实战：人裁两答在案（①密封材料 OBJ-SP01-P10-防水密封材料及其他防水材料 os JUDGMENT 在册零树变更，导可自洽面 11 行：表2（制品型）体积膨胀倍率 PZ-150/250/400/600 ≥150/250/400/600 %+低温弯折 eq 无裂纹+拉伸强度 ≥3.5 MPa；表3（腻子型）体积膨胀倍率 PN-220/150/300 ≥220/150/300 %+高温流淌性 eq 无流淌+低温试验 eq 无脆裂 ②拉伸强度复用 IP-0034——R14 预置 bind IP-0016 断裂拉伸强度行名不符人裁改绑，seed-prep DROP_BINDS 通道新立删 1 加 5）。**列位判读法批10 复用**：表3 体积膨胀倍率行首值「220」=PN-220 列位（quote 列名行实印序 PN-220/PN-150/PN-300 与值序 220/150/300 逐位一致互证，非常规序照导列复核点）；表2 三互证（管道区行值 150/250/400/600+quote 列名行 PZ-150~600+4.2.2 标记示例「PZ-400=≥400%」，grade=PZ 等级 designation）；quote 区矛盾行「150 250 300 500」裁 OCR 噪声不导；「流尚」→流淌（6.3.7 条款正文互证）；负号判读（低温试验行名缺印经 6.3.8「(-20±2)℃」互证；低温弯折「--20」双连字符=负号重复印）。码面 2 新码 IP-0747 高温流淌性/IP-0748 低温试验 string 面（字典全扫零候选）+ 复用 3 码 IP-0039 体积膨胀倍率（R14 预置 bind 在册）/IP-0041 低温弯折/IP-0034 拉伸强度；junction 密封材料 61→63；std-bind 2→6（IP-0016 删+5 加；IP-0352 邵氏硬度=挂账面预置 bind 批9 同款）。**工序指纹（长 CJK 坏写二度实锤升级）**：manifest builder 全新形状脚本两连坏写（语法碎裂+mojibake）→按「三连坏写即弃用」纪律改**数据/代码分离**——行定义全落 r34b10-rows.json（Write+json.load 逐字段回验）+r34b10-assemble.py 短脚本程序化拼装（锚 uniq 断言内嵌）；**新指纹：PostToolUse formatter hook 会在成功 Edit 后微调文件文本（「同列同值拆」→「同列拆」）致下一次 Edit old_string 失配——Edit 前须 repr 核对当前真实文本，大块替换改小步+程序化**。TDD：techreq:guard 14 断言，stash 种子红目击 **12 failed|2 passed** → pop → 14/14 绿。验证链：extract 11/11 HIGH 零旗标 → import WRITE 11 全收 linkAdd=0 → rules seeds 913/913 → nextjs 25/25 → seed:db --reset + seed:check clean → DB 探针十项（TR 11/std 123/junction 63/binds 6 全码集 IP-0016 已删/表2 PZ 四档/低温弯折/拉伸 3.5/表3 PN 三档/流淌/脆裂）ALL GREEN → 三门 exit 0。随批改钉：rebar 字典 666→668+TR 1082→1093+负差 −770→−781+白名单滤出 GB/T 18173.3-2014+zero-drift 滤出 / cement 字典 663→665+TR 735→746+挂链注 536→540（18173.3 档 2→6） / counts 快照重产（params 718/op 1050/std_params 540/TR 1194）/ nextjs 字节拷贝 / nextjs cement-176 字典 716→718（judgment-link 锚零动——os 未变）。**探针指纹**：string 面 eq 行 unit 列空串非 NULL（批8 spec 空串≠NULL 同族，探针首跑实锤）。挂账等原版 PDF（禁本机扫盘）：硬度 42±10/45±10/48±10 三值四列分组歧义（IP-0352 bind 预置等补导批）/拉断伸长率 450/350 两值四列/反复浸水拉断伸长率 350/250+条件行（处理轴化名族形等补导批）；复核点：表3 列序非常规序/表2 注成品切片 80% 接头 50% 折扣规则/「--20」双连字符。

- feat(standard-gen): **批R34批9——防水族 GB/T 18173.2-2014《高分子防水材料 第2部分：止水带》表3 可自洽面 10 行入库**——tech-req:extract 引擎第 9 次实战：人裁三答在案（①密封材料 OBJ-SP01-P10-防水密封材料及其他防水材料 os JUDGMENT 在册零树变更 ②只导可自洽面（硬度/脆性温度/臭氧老化/橡胶与金属粘合四参数面；拉伸强度/拉断伸长率/压缩永久变形/热老化三行/撕裂强度/帘布粘合 JY 列缺印或条件归属不明面挂账等原版 PDF）③无第二渲染源不硬判（quote 区无值列））。**列位判读法批9 新立**：管道区行首值=表3 B、S 列位（「60±5硬度…」×「40脆性温度…」两行同构互证），三值序=B、S/JX/JY；grade 串「B类/S类/JX类/JY类」=标准自用 designation（表1 标题实印）；B、S 同列同值拆两行（8-key per-grade，autoVerdict 按记录 grade 匹配需拆行）。码面 2 新码 IP-0745 脆性温度 ℃/IP-0746 橡胶与金属粘合 string 面 + 复用 2 码 IP-0352 邵氏硬度（邵尔A=Shore A 语义同源；字典 unit=HB 行级「度」覆盖）/IP-0695 臭氧老化（18173.1 同码 eq 先例）；junction 密封材料 57→61；std-bind 3→7（预置挂链 linkAdd=0；现有 3 bind 恰为挂账三参数 IP-0016/0018/0040）。**normalizeStdCode /T 形归一（TDD 先红后绿）**：语料码形 GB 18173.2-2014 丢 /T vs 种子 GB/T 18173.2-2014——extract 等值门首跑零命中实锤→normalizeStdCode 增 /T 剥离（GB/T≡GB 同号同形等值，混部防护不松——不同号/年仍互斥；JG/T 等同族同理），corpus-dump-gate.test.ts 新钉 5/5（红目击 2 failed→绿）。TDD：techreq:guard 13 断言，stash 种子红目击 **11 failed|2 passed** → pop → 13/13 绿。验证链：extract 10/10 HIGH 零旗标 → import WRITE 10 全收 linkAdd=0 → rules seeds 899/899 → nextjs 25/25 → seed:db --reset + seed:check clean → DB 探针八项（TR 10/std 122/junction 61/binds 7 全码集/硬度 55~65×3+40~70/脆性单调降链/臭氧/金属粘合）ALL GREEN → 三门 exit 0。随批改钉八处：rebar 字典 664→666+TR 1072→1082+负差 −760→−770+白名单滤出 GB/T 18173.2-2014+zero-drift 滤出 / cement 字典 661→663+TR 标题 725→735 / counts 快照重产（params 716/op 1048/std_params 536/TR 1183）/ nextjs 字节拷贝 / nextjs cement-176 字典 714→716（judgment-link 锚零动——os 未变）。**管线归一指纹**：± 实印面（60±5）经管线 expression 归一为 min~max 形（55~65），± 实印存 remark——DB 探针首跑实锤。挂账等原版 PDF（禁本机扫盘）：拉伸强度（JY 缺印+序号列混排）/拉断伸长率（同）/压缩永久变形两条件行（归属乱）/热老化三行（缺列混排）/撕裂强度（JY 缺印）/帘布粘合（值缺印）/臭氢单值行合并印制判读复核点。

- feat(standard-gen): **批R34批8——防水族 GB 18242-2008《弹性体改性沥青防水卷材》
  表2 材料性能全可判读面 33 行入库**——tech-req:extract 引擎第 8 次实战：人裁三答在案
  （①防水卷材 OBJ-SP01-P10 零树变更 ②表2 全可判读面一起、表1 规格面+表3 试件面不导
  ③互证判读=管道区×quote 区双渲染+I/II 语义链+单调性互证）。**双码形并存人裁 A**
  （2026-11-29）：本批带空格 GB 18242-2008 与 R14 遗留壳 GB18242-2008（superseded，
  9 条 std-bind 历史面不动保 FK）并存，判定面由带空格码承载，legacy os 行 remark 互注
  （r34b8-dualcode-remark.py）。码面 9 新码 IP-0736~0744（最大峰拉力/次高峰拉力/第二峰
  时延伸率/浸水后质量增加/延伸率保持率/热老化后低温柔性/人工气候老化拉力保持率/人工
  气候老化低温柔性/人工气候老化外观——处理轴化名族形 8-key 结构约束；复用 IP-0723 拉伸
  现象/IP-0721 撕裂力语义精确同免新码）+std+1（sort 156）+os+1（JUDGMENT）+junction
  卷材 58→67。**8-key 双面冲突裁定**：数值行+eq 现象行同码同 grade 撞 PK 互吞（首轮
  dry 4 skip 实锤）→ 现象 remark 并入温度行（工程约束非偏好，IP-0741/0743 处理轴化名
  族形同判），37→33 行全收。锚避撞：低温行「无裂缝」全语料 3 处同文 → 连续行段拼接过
  锚（批3 先例）。TDD：techreq:guard 36 断言，stash 种子红目击 **35 failed|1 passed** →
  pop → 36/36 绿。验证链：extract 33/33 HIGH 零旗标 → import WRITE 33 全收 linkAdd=0 →
  rules seeds 885/885 → nextjs 25/25 → seed:db --reset + seed:check clean → DB 探针九项
  （TR 33/std 156/junction 67/九码/双码 A/可溶物 2100·2900·3500/低温 −20·−25/最大峰
  500·800·900/外观 string 面）ALL GREEN → 三门 exit 0。随批改钉十处：judgment-link
  锚清单 112→113+os 202→203+total link 202→203 / wp-r14 junction 58→67 / rebar TR
  1039→1072+负差 −727→−760+白名单滤出 GB 18242-2008+zero-drift 滤出 / 字典钉两处
  652→661+655→664 / counts 快照重产（params 714/op 1044/TR 1173）/ nextjs 字节拷贝 /
  nextjs cement-176 字典 705→714。挂账等原版 PDF（禁本机扫盘）：18173.2 整标+本批四面
  （最大峰时延伸率「40」列归属不明/最大峰拉力 II=800 未见实印复核点/渗油性值面缺失/
  胎基不燃双渲染矛盾）。

- feat(standard-gen): **批R34批7——防水族 JC/T 984-2011《聚合物水泥防水砂浆》
  表1 全可判读面 30 行入库**——tech-req:extract 引擎第 7 次实战：人裁三答在案
  （①聚合物水泥防水砂浆→OBJ-SP01-P10-防水密封材料及其他防水材料「其他」兜底，
  零树变更（批3 防水剂先例同款）②表1 全可判读面一起（excluded=[]，本批零挂账
  面）③前半 OCR 塌缩单列值（「45初凝」「24终凝」「1.0柔韧」「无开裂耐碱」×3）
  两型同值采信）。码面 5 新码 IP-0731~0735 随批立码（r34b7-seed-prep.py 种子面
  先行：std+1（JC/T 984-2011 sort 155）/os+1（JUDGMENT 兜底）/params+5/junction
  +13=5 立码+8 复用补绑 IP-0550/0551/0557/0558/0107/0570/0059/0452）+龄期两码
  制先例复用（IP-0046「7d 粘结强度」在册+新立 IP-0734「28d 粘结强度」；抗渗压力
  形态×龄期组合→三新码 IP-0731 涂层 7d/IP-0732 砂浆 7d/IP-0733 砂浆 28d；单龄期
  记 remark 不码化——收缩率 28d）。**锚避撞指纹**：粘结 7d 锚「>7d0.8」——frag
  「7d0.81.0」与抗渗砂浆行（0.8 1.0）构成子串关系，改用行首标记串避开（la 全语料
  唯一断言兜住）；终凝行 unit="h" 行级覆盖（字典 IP-0551 unit=min，b6 IP-0035
  unit=HB 先例同款）。TDD：techreq:guard 33 断言，stash 种子回 HEAD 红目击
  **32 failed|1 passed** → pop 恢复 → 33/33 绿。验证链：extract 30/30 HIGH 零
  旗标 → import 全收 linkAdd=0 linkSkip=49 → rules seeds 849/849 → nextjs 25/25
  → seed:db --reset + seed:check clean → DB 探针 candidates↔DB 8-key 30 行逐值
  全对账（junction 兜底 57+JUDGMENT+std sort 155+字典 705+IP-0731~0735 名称单位
  核验）ALL GREEN → 三门 exit 0。随批改钉九处：judgment-link 锚清单 111→112+
  os 201→202+total link 201→202 / rebar TR 1009→1039+负差 −697→−727+白名单滤出
  JC/T 984-2011+zero-drift 滤出 / 字典钉两处 650→655+647→652 / counts 快照重产
  （params 705/op 1035/TR 1140）/ nextjs 字节拷贝 / nextjs cement-176 字典
  700→705。

- feat(standard-gen): **批R34批6——防水族 GB/T 23457 双版入库（2025 73 行 +
  2017 54 行 = 127 行）**——tech-req:extract 引擎第 6 次实战：人裁四答在案
  （①预铺防水卷材→OBJ-SP01-P10-防水卷材零树变更 ②表2 全可判读面一起（表1
  厚度面挂账；表3/4/5 不导）③两版都导各立 TR 面 ④塌缩行互证判读+不可判挂账）。
  **弹豫自洽互证判读法确立**：老化行相对非老化行 2℃/3℃ 弛豫自洽终裁列归属
  （2025 低柔 PE=-35 由「若 -20 则老化 -33 为不可能方向」反证定案；2017 弯折/
  低柔/老化弯折/老化低柔合并格 grade="PE/TPO" 2 行组）。**行数裁定翻案**：
  2017 浸水后剥离值行实印三值 [1.0,1.0,0.5]（「15」=序号与值前印刷混行），
  旧定案 53 行系算术 sloppy → 54 行终裁（TPO 0.5 行内聚破坏措辞入 remark）。
  值前印刷序直取先例批量复用（「800拉力 600 350」=[col1,param,col2,col3]）。
  码面 12 新码 IP-0719~0730 随批立码（r34b6-seed-prep.py 种子面先行：std+2
  /os+2/params+12/junction+14 含 IP-0035/IP-0027 复用补绑）；manifest 摘
  newCodes（b5 形状）。**锚指纹两条**：2025「拉伸时现象」prose 行×2+表行
  nth=2；2017「浸水后剥离」nth=0=pg1 项目清单行（非表2值行）须 nth=1。首轮
  import 拦 SANITY_INVALID 1（IP-0035 硬度 numeric 无 unit）→ 行级补 unit=HB
  → 全收。TDD：双 guard 133 断言，**stash 种子回 HEAD 红目击 131 failed|
  2 passed** → pop 恢复 → 133/133 绿。验证链：extract 73/73+54/54 HIGH 零
  旗标 → import 全收 linkAdd=0 linkSkip=47/48 → rules seeds 816/816 →
  nextjs 872（1 红改钉后绿）→ seed:db --reset + seed:check clean → DB 探针
  双标 candidates↔DB 8-key 逐值全对账+junction 58+JUDGMENT 双标+std sort
  153/154+字典 700 ALL GREEN → 三门 exit 0（nextjs 首跑 L4 红=字典钉 688
  漏改真红非负载假红，隔离复跑定性）。挂账（等原版 PDF）：2025 抗穿刺四值/
  渗油/尺寸冲突/吸水率/拉力 PE·TPO 列+表1 厚度面；2017 钉杆撕裂/渗油/尺寸/
  保持率×2。随批改钉九钉：judgment-link 锚清单 109→111+os 199→201 / rebar
  TR 1009+负差 −697+白名单滤出 23457×2+zero-drift 滤出 / counts 快照重产
  （TR 1110）/ nextjs 字节拷贝 / cement-176 字典 688→700 / wp-r14 junction
  44→58 / prettier 门红即修×2。防水涂料卡模板供货（Step 4 param_interfaces
  零防水条目，RN-110-4 用户问在案）挂账另批候选。

- feat(standard-gen): **批R34批5——防水族 GB/T 23445-2009（聚合物水泥防水涂料）
  导面 43 行**——tech-req:extract 引擎第 5 次实战：人裁四答在案（2026-11-28
  全推荐项：①聚合物水泥防水涂料→OBJ-SP01-P10-防水涂料零树变更 ②表1 全可
  判读面一起（表2 试件清单、6.3 自闭性零限值面不导）③不透水/抗渗采信 8.1.1
  互证判读——不透水仅Ⅰ型 1 行、抗渗 Ⅱ0.6/Ⅲ0.8 两行，出厂检验项目清单=列
  归属互证源先例确立 ④紫外线两行单值挂账等原版 PDF）。**引擎词表修复**：
  locateBlock prose 锚分支收 `["prose","clause"]` 双词表——真语料（corpus:dump）
  叙述块 block_type 是 "clause"（23445 全 72 块）、fixture 语料是 "prose"，
  批3 指纹终局修复（hooks 逃生舱路径不再需要）；TDD：红测试「锚块唯一:c62」
  目击→修复→22/22 绿。43 行=固3+拉3+热保3+碱保3+浸保3+伸长率四组12+低温柔
  性1+不透水1+抗渗2+粘结强度四组12；码面 11 码零新码为主（复用 IP-0022 本标
  原生名/IP-0058/IP-0691/0693 同款条件/IP-0699 潮湿基层），新码仅 IP-0718
  浸水处理拉伸强度保持率（随批立码绑 junction）；OCR 行名断裂「断裂/伸长率
  碱处理/%」拼合判读记 remark、错字「1. c」=1.0 原读记 remark。**值修正
  事故与路径确立**：manifest builder 六组 `for g in (...)` 硬编码 min→Ⅱ/Ⅲ
  型 12 行吃Ⅰ型值——guard 抓不住（guard 断言值取自 accepted=管线输出，
  seeds==管线输出≠真值），DB 探针抓到；CROSS_SOURCE_MISMATCH 机械门拦下
  修正候选→**先删种子错行（键+错值双匹配恰 12）→dry-run→--write 补写**
  修正路径确立；值修正轮 guard RED 13 目击→GREEN 46/46。验证链：extract
  43/43 HIGH 零旗标 → import 全收 linkAdd=0 linkSkip=46 → rules seeds
  683/683 → nextjs 25/25 → seed:db --reset + seed:check clean → DB 探针
  43 行逐值+IP-0718+junction 46+JUDGMENT+std sort 152 ALL GREEN → 三门
  exit 0。挂账：紫外线两行+表2+自闭性等原版 PDF。随批改钉六钉（judgment-
  link 锚清单 109+os 199/rebar TR 983+负差 −570+白名单滤出/counts 快照
  重产/nextjs 字节拷贝+cement-176 688/prettier 门红即修）。

- feat(standard-gen): **批R34批4——防水族 GB/T 19250-2013（聚氨酯防水涂料）导面
  58 行**——tech-req:extract 引擎第 4 次实战：人裁四答在案（①聚氨酯防水涂料→
  OBJ-SP01-P10-防水涂料零树变更 ②表1+表2+表3 可判读面一起（表4 试件形状非限值
  面不导）③三值列带塌缩行判读全导、列归属记 remark ④表3 A类/B类→grade 轴，
  18173.1 FL/FF 类轴先例）；**三值列序互证定案**：处理后断裂伸长率 [400,450,200]
  = 处理前 [450,500,250] 每型减 50 三行自洽锁列序，Ⅱ型=高伸长低强度变形适应型
  （前言高铁桥梁定位自洽）；拉伸强度Ⅱ型 2.00 无跨检互证→疑位面 remark 挂账等
  原版 PDF；**锚指纹两条**：`>` quote 行的 `>` 字符保留在 squash 串（燃烧性能锚
  须 `>18燃烧性能b>无燃烧滴落物引燃滤纸` 双 `>` 形，count=0 两轮后修）；弯折跨行
  锚 `||` 拼接撞双→补序号 14 唯一化（「40014断裂伸长率/%450200||一30℃…」）；
  **eq 定性行显式 valueType:"string"**（9 拒 SANITY_INVALID「numeric 但 unit 空」
  后 builder 后处理补钉——批2 先例复用）；处理轴码复用 IP-0691/0693/0696（热/碱/
  人工气候，18173.1 语义同源）+ 酸处理新立 IP-0709；新码 12（IP-0706~0717：实干
  时间/流平性/加热伸缩率/酸处理保持率/VOC/甲苯+乙苯+二甲苯/苯酚/蒽/萘/可溶性
  重金属/耐冲击性/接缝动态变形能力）；种子面先行幂等脚本（std +1 sort_order=151 /
  JUDGMENT os +1 P10×19250 / params +12 / junction +22 REBIND 15+NEW 12 skip 5
  已绑 → P10 23→45）；挂链先行 linkAdd=0；TDD：techreq:guard 61 断言（--write
  前 59 红目击）→ --write（TR 882→940）→ 61/61 绿；随批改钉六钉（judgment-link
  锚清单 107→108 + os 197→198 / rebar TR 总数 940 + 负差 −527 + 19250 白名单
  滤出 / counts 快照重产 / nextjs counts 字节拷贝 / nextjs cement-176 675→687 /
  guard 测试 prettier L1 门红即修）；manifest 禁 newCodes 摘除纪律批2 先例
  规避命中；验证链：extract 58/58 HIGH 零旗标 → import 干跑 58/58 全收 →
  rules seeds 636/636 → seed:db --reset + seed:check clean → DB 探针 58 行逐值
  全对 + 12 新码名值 + junction 45 + JUDGMENT 1 + std sort 151 ALL GREEN →
  三门 exit 0（串行防负载假红）；18259-2018 裁定跳过（纯术语标准零限值面，
  非 tech-req 导入对象）；挂账：硬度（邵AM）行值缺失 / 游离 TDI 值缺失 /
  「无裂纹及变形」×2 归属三义歧 / 拉伸强度Ⅱ型 2.00 疑位 等原版 PDF；表1 注a
  （流平性商定条款）注b（仅外露）已入 remark；同步清单：shared（种子五件
  +CHANGELOG）、nextjs（counts 快照字节拷贝+cement-176 687+CHANGELOG）、
  suite（HISTORY 批R34 段补批4+gitlink）

- feat(standard-gen): **批R34批3——防水族 GB 18445-2012（水泥基渗透结晶型
  防水材料）导面 23 行（涂料 13+防水剂 10，双对象双 manifest）**——tech-req:extract
  引擎第 3 次实战：人裁四答在案（①涂料 C→防水涂料对象+防水剂 A→密封材料「其他」
  兜底零树变更 ②表1+表2 可判读面一起 ③「报告实测值」×7 不导+「—」不考核采信
  ④五码全立表行名原文命名）；**跨行锚对策确立**（抗渗压力比 4 行同文复现 250×2/
  175×2——checkRowAnchor 全语料唯一强制下单行锚发不了，连续行段拼接（前导行名+
  目标行 ns=[570,571] 形）过锚，非连续拼接 count=0 实锤；同一锚串可多行复用批2
  先例）；**excluded.label=语料锚语义确立**（预检 excluded 锚=label 经 squash 须
  为某语料块子串——描述性 label 三连红后全换 dump 原文串）；**≤ 行引擎吃 max
  键**（manifest helper 统一 `d["max" if cmp_=="≤" else "min"]`，≤undefined
  SANITY_INVALID 四连红后修）；**双对象共用一标=双 guard 增量态**（M/MB 均
  existingRowsOk，total 改下限+全 OBJ 限批行——严格态 total=10 撞涂料 13 行
  两断言红后改）；龄期规则落地零停人（2026-11-15 常设规则+字典先例：表2 抗压
  强度比 7d/28d 两码制 IP-0704/0705、IP-0209 age-neutral 留用；表1 抗折/抗压
  复用 IP-0557/0558）；种子面先行幂等脚本（std +1 / JUDGMENT os +2 / params
  +7 IP-0699~0705 / junction +19 涂料 14→23+密封材料 34→44）；挂链先行
  linkAdd=0；TDD：techreq:guard 双 guard（A 16 断言 14 红目击 / B 13 断言
  12 红目击）→ --write（TR 859→882）→ 29/29 绿；随批改钉五钉（judgment-link
  锚清单 105→107+os 195→197+calc 同源 / rebar TR 总数 882+负差 −469+18445
  白名单滤出 / counts 快照重产 / nextjs counts 快照字节拷贝 / nextjs
  cement-176 668→675）；生成退化 6+ 连坏写史无前例——微 chunk+逐 chunk
  py_compile+截断重做对策收敛（独立采样）；验证链：rules seeds 575/575 →
  seed:db --reset + seed:check clean → DB 探针 23 行逐值全对 → 三门 exit 0
  （nextjs 首跑 L4 红=负载假红，隔离 vitest 871/872 绿定性，二跑绿）；挂账：
  表1 细度值缺失/表2 细度·减水率「—」不考核/表2 终凝差缺失/总碱量+实测值×7
  等原版 PDF；同步清单：shared（种子五件+CHANGELOG）、nextjs（counts 快照
  字节拷贝+cement-176 675+CHANGELOG）、suite（HISTORY 批R34 段补批3+gitlink）

- feat(standard-gen): **批R34批2——防水族 GB 18173.1-2012（高分子防水材料
  第1部分：片材）导面 68 行**——tech-req:extract 引擎第 2 次实战：manifest 68
  rows 零 hooks（表5 复合片 60 = 16 族×FL/FF/FS1/FS2 类轴 grade + 表6 自粘层
  8 = IP-0041 -25℃ / IP-0698 持粘性 ≥20min / IP-0042 剥离强度 6 spec；温度/
  粘接部位/状态轴 spec 批R32 先例）；**锚串程序化直取新对策**（build-manifest
  `line_anchor(key)` dump 行 squash 直取+全语料唯一断言内置，免转写免管道符
  猜测，25 distinct anchors 全过）；excluded 5 面有据挂账（表4 九类列带塌缩/
  表7 膜厚三档推读/表8 DS2·TS2 半缺/规格允差 OCR 破损/5.2 定性外观——四面等
  原版 PDF，批R26 先例）；人裁三答在案（①片材绑 P10-防水卷材 remark 记形态
  ②表5+表6 一起③「—」格按不考核采信：FS1 低温伸长率/臭氧 FS1·FS2/浸水
  FL·FS1 行不发+FS2 低温 300 remark 记原版 PDF 复核候选；5.3.2.2/5.3.2.3
  子型从严条款入 remark 不立行，12952 注a 先例）；TDD：techreq:guard 生成
  批R34-批2-18173.1-techreq.test.ts 71 断言 69 红目击 → --write（TR
  791→859）→ 71/71 绿；随批改钉四钉（judgment-link 锚清单 104→105+
  object_standards 195 / wp-r14 P10 junction 31→44 / rebar TR 总数 859+负差
  −446+18173.1 白名单+滤出 / counts 快照重产）；**预检两红两裁定**——新码
  不在册×9=引擎设计「extract 时新码须未立码」而本批种子面先行已立码 →
  manifest 摘除 newCodes（junction 已预置在册照过）；表6 锚块不唯一=
  「自粘层性能」裸串撞表10 → titleContains 改唯一标题串「表 6自粘层性能」；
  挂链先行 linkAdd=0（批R31 先例同款）；验证链：rules seeds 组 546/546 →
  nextjs 25/25 → seed:db --reset + seed:check clean → DB 探针 68 行逐值全对
  → 三门 exit 0；同步清单：shared（种子五件+CHANGELOG）、nextjs（counts 快照
  字节拷贝+cement-176 668+CHANGELOG）、suite（HISTORY 批R34 段补批2+gitlink）

- feat(standard-gen): **批R34——防水族批1 GB 12952-2011 导面 9 行（域排队人批
  先导；50208 验收规范族暂缓人裁另批）**——tech-req:extract 声明式引擎（批2
  工具化产物）首航实战：manifest 7 rows + hooks 2 rows（5.1 厚度 ≥1.20mm /
  5.4 抗风揭 ≥4.3kPa——pipeline prose 锚 block_type 词表与本语料 clause 词表
  失配，走 hooks findBlock 谓词逃生舱）共 9 行落 OBJ-SP01-P10-防水卷材
  （不透水 0.3MPa·2h / 冲击 0.5kg·m / 静载 20kg / 吸水率 ≤4.0% / 胎基树脂层
  ≥0.40 P/G/GL 三档 + hooks 两行）。新码 4（IP-0686~0689）shared 随批立码+绑
  junction；**挂链先行**（JUDGMENT junction 手写预置在册）补链 linkAdd=0，绕开
  预检/补链鸡蛋问题（批R31 先例同款）。表2 OCR 列带塌缩 11 面 excluded 有据
  挂账等原版 PDF（批R26 先例；拉伸性能族/撕裂×2/尺寸变化率/低温弯折/接缝剥离/
  老化族/表1 允差）。TDD：techreq:guard 生成 `批R34-12952-techreq.test.ts`
  10 断言，8 红目击 → `--write`（TR 782→**791**，GB 12952-2011 0→**9**）→
  10/10 绿；dry-run acceptedNew=9 零旗标零拒收。随批改钉六处：judgment-link
  锚清单+1=104、object_standards 194、rebar zero-drift 滤出条件+TR 总数 791+
  负差 -378+逐标白名单、wp-r14 P10 junction 27→31、counts 快照重产+nextjs
  字节拷贝、nextjs cement-176 字典 655→659。新指纹在册：**长 CJK payload
  生成退化 4 连命中**（Write 工具截断/断引号×2 + heredoc 截断×2）→ 微 chunk
  拼装对策（≤10 行短块渐进构建 python 拼装器+锚唯一性 assert 回验）；pipeline
  prose 锚词表=clause 非 prose；hooks ctx 无 corpus（findBlock 谓词替代）。
  验证链：rules 822/822 → seed:db --reset + seed:check clean → DB 探针 9 行
  逐值全对（verified×9，IP-0688 三档）→ 三门 exit 0（L1 prettier 漂移两测试
  文件随批修，批R31b 同款指纹）。同步清单：shared（standards 97/os 194/
  params 659/op 953/tr 791 种子五件+CHANGELOG）；nextjs（快照+cement-176
  659+CHANGELOG）；suite（HISTORY 批R34 段+gitlink）。

- feat(standard-gen): **批R33——calc 回补批·桶A 16 行导面（B1 审计收官前半；
  人批四裁：挂判值标/IP-0103 不立/OCR 破损等原版 PDF/全量一批）**——calc
  102→**118**：GB 1499.2-2024 ×6（IP-0153/0603/0605/0608/0615/0618，P2）+
  GB/T 51003-2014 ×8（P7 掺合料）+ GB/T 1596-2017 ×1（IP-0219 需水比，P7）+
  GB/T 18242-2025 ×1（IP-0646 avg 三试件，P10）。姿态=手写种子+护栏（批R31
  Ruling① 先例）；formula ident 自命名 camelCase；公式原文全部经 dump 逐段核读。
  差值类 2 行旗标豁免人批（IP-0153/IP-0608，NEGATIVE_FLAG_EXEMPT 显式清单）。
  护栏 R33-b1-calc-backfill 六用例（formula 逐字钉/回归锚 ε=1e-9/旗标/溯源/
  rounding）+ 随批改钉四处（calc-method-formula 118/19+全域豁免、non-negative
  豁免清单、judgment-link 白名单+3、counts 快照 118）。新指纹在册：引擎函数
  必须调用形式（`PI()` 非 `PI`——裸 ident 报 CONTEXT_KEY_MISSING）。桶B 24 行
  等 15 件原版 PDF+21839 语料补给挂批（禁本机扫盘）。验证链：rules seeds 51
  文件 465/465 → seed:db --reset 双库 + seed:check clean → DB 探针全中 →
  三门 exit 0。同步清单：shared（calc 种子+16+计数护栏+CHANGELOG）；nextjs
  （引擎 avg+counts 快照+CHANGELOG）；suite（HISTORY 批R33 段+gitlink）。

- feat(standard-gen): **批R32——JGJ 107-2016 表3.0.7 Agt/高应力/大变形导面批
  （批R26 翻案三面；人批两答：表3.0.7 导面 + spec 维度堆叠全导）**——11 行
  tech_req 落 OBJ-SP01-P2（Agt IP-0151×3：Ⅰ/Ⅱ ≥6.0%、Ⅲ ≥3.0%；高应力
  IP-0154×3：全等级 ≤0.3mm；大变形 IP-0154×5：u₄ 0.3/0.3/0.6 + u₈ 0.6/0.6，
  Ⅲ 级无 u₈ 行）。值面真源=原版 PDF（`_work/r32-jgj107-2016.pdf` 印刷页5 视读
  快照）+语料碎片互证+条文说明佐证三重验证（R15 先例三度）；spec 维承载加载
  制度轴与批R26 d 档轴并存（用户明批，选项明示无先例）。**TDD 红先目击**：删
  批R26 旧护栏（total=6 翻案失效）→ techreq:guard 生成 R32-107-techreq.test.ts
  → 12 红 20:57:10 → --write +297 行=11 行自洽 → 14/14 绿；随批改钉 rebar-
  surface total 771→782 + 负差 369 + 指针注释两处；counts 快照重生成（782/
  JGJ 107=17）。验证链：rules seeds 50 文件 459/459 → seed:db --reset 双库 +
  seed:check clean → DB 探针双库 17 行逐值全对 → nextjs seeds 25/25 → 三门
  exit 0。同步清单：shared（tech-req 种子 +11 + CHANGELOG）；nextjs（counts
  快照同步 + CHANGELOG）；suite（HISTORY 批R32 段 + 账 24/62/82 + gitlink）。

- feat(standard-gen): **批R31b——JG/T 494-2016 检测依据面 10 参数卡面补卡（批R31
  裁③挂账收口；人批两答：10 张全补 + IP-0179 本卡直采两密度）**——10 张 F3 形状
  formula 卡 v1（sand-fines/clay-lump/soundness/apparent-density/bulk-density/
  void-ratio/sulfate/light-matter/shell/mica；单 table + computed total，采集列
  =公式键集，sea-sand-chloride R31 先例）+ 10 条 `RN-103-1` 作用域 link；IP-0182
  硫酸盐硫化物/IP-0680 云母原零 link 顺带闭合；IP-0179 空隙率卡两输入（堆积/
  表观密度）本卡直采（人批裁②：两次平均后值人工录入，不采质量三键重算）。参数
  interface 44→**54**、links 158→**168**。**Ruling（裁④翻案，已记录）**：人批
  选项原案「default link 随批摘除防 pool[0] 遮蔽」翻为 **default 保留**——现行
  resolver scoped-priority 三层（std→report→generic，ADR-0056，nextjs/react/vue
  同构）下专属 link 恒优先于兜底（F2 事故遮蔽机理已不存在），摘除的代价=批R22
  修的「报告参数面兜底缺口」回归（RN-103-2/3/4/5/108-1 五报告的 10 参数失去
  default 卡，用户二报同款缺口重现）；翻案在落盘前撞红（report-name-interface-
  coverage 25 命中全红目击）后裁定。护栏 sand-494-card-batch.test.ts 五用例
  （卡形状 v1/采集列=idents 集合（列序=人因语义序不比公式出现序）/link 面含
  0004 双 link 与 0577 双 link 不回归/calc 真源存在性）；随批改钉：sand-14684-
  interface-links 12 单值钉面翻 8 参数双条（专属+兜底）。验证链：rules seeds
  454/454 + shared 全绿 + nextjs seeds 全绿 → seed:db --reset 双库 + seed:check
  clean → DB 探针 10 卡/10 link/8 参数双条逐值实读全对 → live evaluate 探针
  12/12 ALL-GREEN（5214 端口先查孤儿再起，taskkill 收尾）。同步清单：shared
  （seeds 两文件 + CHANGELOG）；suite（HISTORY 批R31b 段 + session）。

- feat(standard-gen): **批R31——JG/T 494-2016 检测依据面 calc 零可达收口（账 96
  引用展开批，14684-2011 废止版全本语料补给后人批四答①②③④）**——12 参数
  formula 行落 `testing_standard_code="JG/T 494-2016"` 名下（前端传 494 为检测
  依据 → runtime selectCalcMethod 字面匹配命中；14684-2011 废止退役仓不落源行），
  calc total 90→**102**。公式真源=GB/T 14684-2011 **注日期冻结**（注日期引用按
  引用原文版本）；公式翻向证据：7.13.1.4.3「用各粒级试样中的最大损失率作为判定
  结果」→ 坚固性判定值 = **max(四粒级损失率)**（式(12) 内联×4，式(13) 总质量损失
  为报告面进 remark）；贝壳式(11)/表观密度式(15)/空隙率式(17) 公式体 OCR 缺失，
  人批「修补落行+remark 记依据」；堆积密度 g/L ≡ kg/m³ 数值直等（2022 现行式(18)
  同形直出，×1000 印刷形仅当 G 以 kg 计）。**引擎函数库只增**：max 多实参
  （functions.ts + parser validateCall arity ≥2，TDD 红 17→18 绿；nextjs 引擎
  镜像同款同步——护栏全域 parse 撞 max 目击）。卡片面随批：sea-sand-chloride 卡
  v1（式(1) computed 五采集键）+ IP-0004→RN-103-1 作用域 link（IP-0577 双 link
  先例：全局 cement-chem-chloride 不动）。**Ruling①（已记录）**：12 行走 F2/F3
  手写种子+护栏先例，不走 calc-method:import CLI 门（ce 字典 formulaKey 空集，
  字典供货纪律「configField∈现行卡字段键集」前置不满足——forward 词禁倒挂）。
  **Ruling②**：494 进 judgment-link-snapshot `WHITELIST_DUAL_CHAIN_STANDARDS`
  （判定链快照锚 + 本批试验方法面 calc 12 行=真双链）。护栏
  R31-494-ref-expansion.test.ts 五用例（12 行钉值/公式串逐字+键集全等/回归锚
  ε=1e-9 兜浮点尾噪/remark 溯源/卡+link+字段键=idents）。随批改钉面（红先目击）：
  calc-method-formula 用例2b 90→102 + 用例3 R31 豁免（EXPECTED 撞 IP-0004 双行
  键不能并档，双面分护栏分管）+ 用例4 白名单经 import 生效；flat-card IP-0004
  双 link 断言；nextjs cement-176 护栏 ①650→655 ②930→949（**批R30 漏改遗留，
  本批撞出补钉**——shared 1c805da counts 771/655/949）+ ⑧IP-0004 双 link 豁免 +
  seed-counts.snapshot.json 整体对齐 rules 现行（677→771 tech-req 等全滞后）。
  验证链：三仓 seed+引擎组全绿（rules 449 / shared 3 / nextjs 46）→ seed:db
  --reset 双库 + seed:check clean → DB 探针 12 行逐值实读全对 → live evaluate
  探针 12/12 ALL-GREEN（**指纹二度命中：TaskStop 后 5214 孤儿 node 进程占端口，
  新 dev server 起服失败退旧代码应答——须 taskkill 孤儿后重启**）→ 双门 exit 0
  （rules/shared）。同步清单：shared（seeds 三文件 + calc-method-keys 90→102 +
  CHANGELOG）；nextjs（引擎镜像 max + 护栏钉面）；suite（HISTORY 批R31 段 +
  账 96 收口翻账 + 双 gitlink）。

- feat(standard-gen): **批R30——GB/T 51003-2014 遗留小项三项清偿（R28 挂账续；
  清单方式五度实跑 + 增量批管线首例）**——tech-req +10（std 761→771）：
  ①表4.1.7 沸石粉 4 参数×Ⅰ级/Ⅱ级 8 行（IP-0684 28天活性指数 ≥75/≥70、
  IP-0217 细度 sieve=「80μm方孔筛」≤4/≤10、IP-0219 需水量比 ≤125/≤120、
  IP-0685 吸铵值 ≥130/≥100 mmol/100g）——级别列序与需水量比归属全表用户口供
  定案（列1=Ⅰ级；Ⅰ≤125/Ⅱ≤120 原表如此非 OCR 换位，物理自洽=Ⅰ级多孔吸水
  限值放宽）。「扎筛」归一方孔筛（sieve 维复用 IP-0217，3183 先例不加新码）。
  ②IP-0442 亚甲蓝值×石灰石粉 ≤1.4 unit=g/kg（附录 E.0.5 语料单证，R28
  「全库无单位实证」撤行挂账收口）。③IP-0682 碱度系数×钢渣粉 ≥1.8 unit 空
  （真无量纲比值）——**比值豁免白名单扩入 IP-0682（人批）**，tech-req-pipeline.ts
  ratioParamAllowlist ["IP-0559","IP-0560","IP-0682"]。**增量批姿态全链 TDD
  落地（本批两处工具缺陷先红后绿）**：①manifest 新键 existingRowsOk（R30=首例，
  extract「现网零行」预检对增量批误红——引擎假设全新标）→
  tech-req-extract-manifest.ts 接口+validator+tech-req-extract-pipeline.ts
  预检分支；②techreq-guard-gen.ts 段2 增量批分支（total 改
  toBeGreaterThanOrEqual 批下限 + 全 OBJ 限 batchPicks 批行子面——整标既有行
  可能是别的 obj，批面真牙=逐行 pick），两测试组各加红测试先目击后转绿
  （21/21 + 11/11）。清单管线链：manifest（_work/r30-manifest.json）→
  tech-req:extract candidates=10 全 HIGH→import dry-run acceptedNew=10 零拒收
  零旗标→techreq:guard 生成 13 用例先红（11 failed 目击）→--write 落 shared
  seeds +292 行→护栏 13/13 绿→counts 快照 655/949/771/90。随批改钉面：
  R28-51003 整标 total 61→71、rebar-surface title 761→771/-348→-358（R29
  改钉先例）。**manifest unit 键禁空串**（validator 拒空串；IP-0682 行删 unit
  键、gate ratioExempt 只看 expression 形状 + 白名单）。**quote 块行界指纹
  （「||」变体）**：表4.1.7 为「>」前缀 quote 行内嵌 table——行间分隔符成
  「>」非「||」，两级别值粘连整串作共享锚（≥7570/≤4≤10/<125≤120/≥130≥100
  四组）。L4 首跑负载假红（隔离 vitest 复跑 789/789 绿=5214 dev server 在跑，
  复跑门绿）。验证链：seed:db --reset 双库（lab_dev+lab_test，禁带
  SAAS_TENANT_ID bash inline 纪律）+ seed:check clean → DB 探针 10 行逐值
  实读全对（std total 71/IP-0685 在册）→ 双门 exit 0。同步清单：shared
  （seeds 三文件 + CHANGELOG）；suite（HISTORY 批R30 段 + SKILL.md 两原则 +
  双 gitlink）。

- feat(standard-gen): **批R29——GB 8076-2008《混凝土外加剂》表2 匀质性指标 8 行导面
  （挂账 90 半收口；表1 主限值矩阵人裁「语料补给重跑」挂账续）**——表2 八参数
  ×OBJ-SP01-P6（混凝土外加剂，junction 23 码在册 + 本批手补 5：IP-0563 含固量/
  IP-0156 含水率/IP-0074 密度/IP-0217 细度/IP-0562 pH值，943→948）× string/eq
  人工判面（target=生产厂控制值相对段/范围语，GB 1499.2「D=5d」/55030「P8」
  先例族；autoVerdict string/eq 返回空转人工判）。八码全在册复用零新码（码选
  裁定：pH值=IP-0562 全等名非 IP-0207 带空格拌合用水码；含水率=IP-0156 全等名
  非 IP-0211「固体含量（或含水率）」复合名——8076 表2 含固量/含水率分立两行）。
  清单方式管线四度实跑：manifest→tech-req:extract 8 全 HIGH→import dry-run
  acceptedNew=8 零拒收零旗标→guard 生成 11 用例先红（9 failed 目击）→--write
  落 shared tech-req +216 行（8×27）→护栏 11/11 绿→counts 快照 tech-req
  753→761 / object_parameters 943→948。**表1 整面不导（excluded 留痕）**：
  13 列×~10 行主限值矩阵 OCR 列错散重超可证边界（列头读序互斥「标准型早强型…」
  vs「WR-S HPWR-A…」/行内列漂移 28d 行前缀 2 值/减水率行仅 7/13 值/含气量行
  11 值缺 2/N4.0=≤4.0/08 09≥ 倒序/—+号互换注3 明示语义相反），probe-r29-raw.ts
  逐字符取证——2026-11-27 人裁选「语料补给重跑」，待人侧干净语料重入库后另批
  （3-resources 无 8076 源文件，补给全用户侧）。OCR 归一：生产广→厂（氯离子行
  target）/D士0.03、D土0.02→±（密度行）/限值本体在表体续行（含固量/含水率/
  密度主行指标列空）组合目标串，依据入 normalize/remark。锚指纹：titleContains
  用「表 2匀质性指标」带空格避 pg2 目次残块双命中；行界 4 管道段「含水率/%|||
  密度/（g/cm²）」双向锚（指标列空行）。随批改：rebar surface total 钉
  753→761 + zero-drift 滤出 + rebarStds 跳过集加 GB 8076-2008。首跑 L4 负载
  假红（隔离复跑 8.03s 绿，gate-ops 总账指纹在册）。验证链：seed:db --reset
  双库 + seed:check clean 双库 → DB 探针 8 行逐字段（撤面零泄漏/junction 五码
  在/total 761）→ 双门 exit 0。同步清单：shared（seeds 两文件 + CHANGELOG）；
  suite（HISTORY 批R29 段 + 双 gitlink）。

- feat(standard-gen): **批R28——GB/T 51003-2014《矿物掺合料应用技术规范》掺合料族
  表4.1.1~4.1.8 八表 61 行导面（挂账 91 收口，2026-11-27 人批「8 表全导」）**——
  粉煤灰（IP-0403 F/C 类×2 行）+ 粒化高炉矿渣粉/硅灰/石灰石粉/钢渣粉/磷渣粉/
  沸石粉/复合矿物掺合料七品种 × OBJ-SP01-P7 × 21 参数码（17 复用 + 新码 4：
  IP-0681 碳酸钙含量/IP-0682 碱度系数/IP-0683 7 天活性指数/IP-0684 28 天活性
  指数，批前手补 shared params+junction 走「在册」分支，junction 931→943）。
  清单方式管线（批2 现役）：manifest→tech-req:extract 61 全 HIGH→import
  dry-run acceptedNew=61 零拒收零旗标（人裁③免看）→techreq:guard 生成 64 用例
  先红（62 failed 目击）→--write 落 shared seeds tech-req +1647 行（61×27）→
  护栏 64/64 绿。三裁定入 reportMeta：①**品种进 spec 维**——limitKey 八键无
  「品种」维，同 std 多品种表跨表同参数单值行同键互吞（dry-run 实测 24
  skipped），品种名逐表注入 spec 维（IP-0403 F/C 类先例族）；②IP-0442 亚甲蓝
  值/IP-0682 碱度系数两行撤出挂账续（numeric 空单位 SANITY_INVALID：单位语料
  未证禁补 vs 比值豁免白名单硬编码扩须人批）；③**行界双竖线锚指纹**——表格
  行间「|+换行+|」squash 后成 `||`，跨行锚一律 `||` 拼接、单 `|` 是同格三列行
  分隔（probe-r28-raw.ts 引擎原文取证实破）。表值归一：密度 g/cm²（OCR
  「gcm"」「m²kg」残迹）、需水量比 <125→≤125、玻璃体含量 ≥8()→≥80 等
  归一依据逐行入 remark。随批改：counts:snapshot tech-req 692→753 +
  parameters 650→654 + object_parameters 931→943；rebar surface total 钉
  692→753 + zero-drift 滤出 + rebarStds 跳过集加 GB/T 51003-2014；
  judgment-link-snapshot 零改动（P7×51003 JUDGMENT 已在位零补链）。挂账续：
  吸铵值 IP-0685 空留（表4.1.7 吸铵值行）；批2 deferred minors M1/M3/M4 不清
  偿不复活。同步清单：shared（seeds 三文件 + CHANGELOG）；suite（HISTORY
  批R28 段 + 双 gitlink）。

- feat(standard-gen): **批R27——GB 55030-2022 表4.2.3 明挖法防水混凝土最低抗渗等级
  3×3 矩阵 9 行导面（挂账 93 收口，2026-11-27 人批「导一行族」）**——IP-0190
  抗渗性能 ×OBJ-SP01-P5 ×一级/二级/三级 ×市政/建筑/装配式九行（P8/P8/P10 |
  P6/P8/P10 | P6/P6/P8，同格多列值拆行共享行锚、列归属由列头原读进 remark，
  三行锚全语料 grep=1）。行形状=「最低抗渗等级 P8」等级值本身为要求：
  value_type string + comparison eq + target P8（GB 1499.2「D=5d」文本 eq 先例族；
  autoVerdict 对 string/eq 返回空转人工判；**禁 P→MPa 换算建模**——本标原文无
  MPa 值，未证列不推断）。表4.2.4 设防措施/表4.3.1 防水做法两类矩阵面维持
  批R21 定性不导（通用规范面整体暂挂维持）。清单方式管线：manifest→extract
  9 HIGH→import dry-run 零拒收→--write +243 行（9×27）；P5×IP-0190 junction
  与 P5×GB 55030-2022 JUDGMENT link 历史缺挂随批补（shared seeds append 2 行）。
  随批改：counts:snapshot tech-req 683→692 + object_parameters 930→931；
  judgment-link-snapshot 锚 102→103 对 + total 钉 192→193；cement/rebar surface
  钉数+zero-drift 滤出+rebarStds 跳过集随批。同步清单：shared（seeds 三文件
  +270 行 + CHANGELOG）；suite（HISTORY 批R27 段 + gitlink）。

- feat(standard-gen): **批R26 首航批——JGJ 107-2016 表3.0.7 技术要求 6 行导面
  （批2 清单方式现役首例 live 实跑）**——IP-0154 残余变形 ×OBJ-SP01-P2 ×
  Ⅰ/Ⅱ/Ⅲ级 × d≤32/d>32 六行（≤0.10/0.14/0.14 | 0.14/0.16/0.16 mm，列序按
  等级单调性实证解码，OCR 粘连「IⅡ级|HI 级」；锚唯一性借管道符绕回显）。Agt/
  高应力/大变形/表3.0.5 四面定性不导（挂账 62/RA-107-1 续）。管线：
  tech-req:extract（预检红→修引擎→6 candidates 审计 22 项全绿）→ dry-run 全绿 →
  techreq:guard 生成 → --write 落 shared seeds +162 行 → 护栏 9/9 →
  counts:snapshot 677→683 + 两 surface 测试钉数随批改。首航咬出并修复生成器
  两缺陷（见下条）。同步清单：shared（seeds +162 + CHANGELOG）；suite（HISTORY
  批R26 段 + SKILL.md 首航标注 + gitlink）。
- fix(standard-gen): **首航批R26 咬出生成器两缺陷（TDD 修复）**——①护栏 pick
  缺 spec 键（批2 在册 minor M2 实咬）：四参 pick 对 spec 维度区分行撞键（d>32
  三个 it 落库后永久红），五参化（param/grade/spec/sieve/clause）+匹配行增
  `r["spec"] === spec`+单值标题 dims 双成员；②生成物 TS6133：params/objParams
  consts 与两 import 仅 newCodes 段消费而模板无条件发射——条件发射双侧（无新码
  批零引用）+双成员 import 单行形+describe 尾空行弹出（prettier 形状直出）。
  golden 重生成（fixture 含新码，条件发射不改 golden 全等面）；gen 测试 ③新增
  spec 键断言+旧区间/单值段断言改五参。同步清单：无（本仓内自洽）。
- feat(standard-gen): **批2 tech-req 抽取/护栏工具化（产线提速批 2）**——A 声明式
  清单驱动抽取引擎：manifest schema+校验（坏清单 fail-fast manifest: 前缀）→
  runExtract 行发射+三证锚（块唯一/块内唯一/全语料唯一，squash 只剥空白）+预检
  守门（JUDGMENT 唯一/变体单一/语料块数/现网零行/newCodes/junction/excluded 锚）
  → 人核报告八段 → hooks 逃生舱（extraRows(ctx) 同路审计）→ IO 壳 tech-req:extract
  （exactGate 等值过滤/红打印审计 exit 2/绿写 _work 候选+报告）；B 护栏生成器：
  genGuardTest 八段模板直出+缺席行 throw（accepted 缺行: limitKey 八段）+golden
  全等面+IO 壳 techreq:guard（文件已存在报阻 exit 1 禁覆盖手补段）。TDD 57 用例
  全绿（manifest 10/pipeline 38/report 5/guard-gen 9/guard-shell 5→实际 67 文件
  672 全绿）；spec §7 实现偏差回填；runbook Step 2 清单方式现役化（suite 仓）。
  首航=队列下一标准。同步清单：suite（SKILL/spec/HISTORY/CHANGELOG）。
- refactor(standard-gen): **批M 产线整体迁入（自 nextjs 纯搬家零行为变化；计划
  `docs/superpowers/plans/2026-11-27-standard-gen-migration-to-rules.md`）**——
  管线纯函数 19 件（src/lib/standard-gen/）+ 数据资产 4 件（src/data/：锚规则/
  语义字典/specimen manifest/param-code-registry）+ CLI 12 件（scripts/：tech-req/
  calc-method/interface-config/specimen-config 四导入 CLI + corpus:dump/counts:
  snapshot/probe:seeds/codes:check/changelog:draft/plan:dry-run/queue:run）+ 种子
  护栏测试 38 件（tests/seeds/）+ 库测试 13 件（tests/lib/standard-gen/）+
  seed-paths/shared-seeds 双仓并存复制件 + seed:db/seed:check 薄壳随迁——导入与
  灌库同仓收拢。守卫两件转正/正锚：rebar 快照自 `_work/`（gitignored）转正
  tests/fixtures/rebar-pre-hitchfix-snapshot.json（2026-11-27 人裁「过程件通用须
  转正」首例）；report-name-judgment-basis L5 正锚 M03.F02.I01→M06.F07.I07（原挂
  自出生即错挂，nextjs L5 不查 fnTest 数组从未暴露）。验证：tsc 绿 + vitest
  67 files/625 全绿 + 门 exit 0（L0-L5）。同步清单：nextjs（产线迁出 36+11+38
  deletions + formula-engine-check 适配件 + CHANGELOG）；suite（SKILL.md 示例仓
  改 rules + HISTORY 批M 段 + gitlink）。

- fix(technical-requirements): **minValue/maxValue 线格式 number 归一（2026-11-27
  用户实报「value.toFixed is not a function / 报告预览」崩溃收口）**——根因链：
  PG numeric 列 drizzle 默认回串（"4.0000"）→ toDto 原样透传打上线（契约
  minValue/maxValue 声明 number）→ nextjs 报告预览 mockResult ≥ 分支
  `rangeMin + …` 字符串拼接 → value.toFixed 崩。修在源头：toDto 对数值列
  Number 归一（calc-lookup.ts:102 同款先例），null 键剔除不变，全 5 端点
  （list/POST/3键 GET/PUT/DELETE）一处修全覆盖；消费端零兜底（fail-fast）。
  numeric 列全 schema 仅 min/max 一对，同类泄漏面随此修全闭。TDD：
  technical-requirements.test 新增 R2-NUMSHAPE 夹具（list typeof number +
  toBeCloseTo 1.5/20.25 + POST 0.003/44 同形 + 3键路径哨兵行同形）先红
  （'string' ≠ 'number'）后绿 8/8；CT 同 commit 补 derived-id 后新 it 钉
  线格式（CONTRACT_TARGETS=rules live 8/8 绿）。
  同步清单：contract-test（tests/technical-requirements.test.ts 断言增补，
  同 commit）。
- fix(test): **calc.test 自建数据链收口两处（lab_test 重浇后暴露）**——
  ① contractId "CONTRACT-001-sso" → "CONTRACT-001"（镜像 id 引用缺陷：规范
  lab_test 无 -sso 行，sample_receipts FK 断）② OBJ_A=OBJ-PG-T-CALC 对象行
  从无任何版本插入过，绿灯靠 lab_test 泄漏行撑、重浇冲掉后 calc_rule_object_fk
  断——改自建+清理（与 OBJ_B 同纪律，禁复用种子行防并行互撞）。27/27 绿，
  gate L0-L5 exit 0。

- feat(calc): **manual 直录分支（2026-11-25 人裁 A 批：直录参数 verdict 零
  产出路径——用户报「输入46，单项评定没有反应」）**——calc_methods 行在但
  formula 空（algorithm_type=manual）→ evaluate 与 records replay 跳过公式
  引擎：contexts 首个有限数值作 mean（直录卡单值约定，无公式即无键契约，
  不报 CONTEXT_KEY_MISSING；无数值 → mean null/verdict ""/零错误）；负值
  守卫/techReq 判定链不变；行不在 → 404 不变。多行直录表聚合面挂账另批。
  TDD：calc.test 夹具增 techReq OBJ_A+IP-0009 ≥5 行 + 新 3 evaluate 用例
  （46≥5 合格 / 4 不合格 / 无数值零错误）+ REC_3 replay 用例 404→200 翻转，
  先红（红证据 2026-11-25T22:39 落盘）后绿 27/27；gate L0-L5 全绿。

- fix(calc): **passesSampleFilter 样品键空串/缺键改严格比对（2026-11-25 人裁 B；
  三氧化硫「技术要求 — 但评定不合格」事故收口，人裁 B+C 组合的 B 侧）**——
  事故链：接样单判据 GB 175-2023 下 IP-0008 三氧化硫 8 条参照行全部按水泥品种
  门控（model=P·I~P·S·B），水泥试样种子 model 为空 ⇒ 前端 reqOptions 严格过滤
  全排除（技术要求「—」），服务端旧语义「sample 键空串=该维度不过滤（通配）」
  兜底选中排序首行 P·I ≤3.5 判不合格——2026-11-25 双标准解耦批注释声称「镜像
  前端 reqOptions 过滤语义」但只镜像了「行属性空=通配」半边。改法：sample 键
  缺失/空串一律按空串严格比对（行非空且 ≠ 空 ⇒ 排除；前端 compactSample 把
  空键剔除 ⇒ 服务端缺键与空串同形）；行属性空=通配不变；sample 缺省=零过滤
  不变（records replay 路径未接线 sample，保持存档判定复现语义）。TDD：
  calc-lookup.test 空串用例翻转 + PARAM_B 空集新用例先红（旧行为命中 sort 0
  行 min 1）后绿；routes/calc 24 用例全绿。live 验收：重开三氧化硫卡
  「—⇒——」闭环（碱含量卡同帧实证），氯离子回归无损。
  同步清单：shared（水泥试样种子补 model=P·O，人裁 C 侧）/ CT 零改动（现有
  pin 与严格语义兼容）/ nextjs 零改动（前端本就严格过滤）。

- feat(calc): **evaluate/records 双标准解耦（2026-11-25 人裁，氯离子公式卡
  「检测结果 -」事故收口；shared 契约同批改形）**——① evaluate：
  `judgmentStandardCode`（判定依据）**必填** 400 门
  （`parameterCode、judgmentStandardCode 与 contexts 必填`）；
  `testingStandardCode`（检测依据）**可空**——空时 selectCalcMethod 仅按参数
  过滤（obj 升序首个，calc-lookup.ts 单源）；techReq 一律按**判定依据**查
  （lookupTechReq 选行键改 judgment_standard_code，不再硬绑试验方法标准——
  方法标准名下通常零限值行，限值挂产品标准）。② records：记录
  standardCode=null（采集卡 2026-11-11 删依据下拉后常态）不再 404，方法按
  参数兜底选行；判定依据 = samples→sample_receipts join 取
  judgment_basis 首个非空元素 → 退 rec.standardCode（旧记录两职键）→ 仍无
  = 无判据（verdict ""）。③ TDD：tests/routes/calc.test.ts 重写夹具
  （自建接样单链 judgment_basis 两形态 + standardCode:null 记录），5 新用例
  先红后绿 24/24；全量 3 假红（health/auth/cors）隔离复跑全绿=并行负载
  假红在册指纹。live CT 16/16（CONTRACT_TARGETS=rules）。
  同步清单：shared（CalcEvaluateRequest 双键改形）/ nextjs（builder+hook+
  renderer+DataEntryPage 装配，gate 判据驱动）/ CT（请求体补键+两新 pin）。

- fix(auth): **LAB_JWT_SECRET 对齐家族统一 dev secret（2026-11-25，浏览器直连
  401 事故）**——根因：X18 init 自造 dev secret（"dev-only-secret-replace-in-prod-0123456789"，
  len=42）偏离家族六后端统一 dev secret（"dev-key-32-bytes-minimum-length!"，
  len=32，nextjs 等 .env.example 即带真值=家族惯例）；commit 8f56020 删 nextjs
  rules 路由后浏览器直连 5214，首次吃家族签发 token 即 HMAC 验签失败 401。
  修复：`.env`（gitignored）+ `.env.example` 双改对齐。验证：原 401 请求
  （GET /api/report-names 带家族 token）复放 200，匿名仍 401（验签门完好）。
  指纹：新仓 init 后 dev secret 必须对齐家族统一值——验证法=贴 token 用双
  secret 各自 HMAC 对拍。同步清单：无（其余仓 .env.example 本就带家族值）。

- feat(auth): **refresh 真路径落地（2026-11-24 refresh-token 链批 T1-T3，spec
  `xr-code-suite/docs/superpowers/specs/2026-11-24-refresh-token-chain-design.md`
  R1-R11）**——LabJwtSigner 增 `issueRefresh(userId, saasRefreshToken)`（HS256
  typ=refresh 内嵌 saas_refresh_token，TTL 604800）+ verify 加 expectedTyp 验签闸
  （access 当 RT / RT 当 access 双向拒）；login 响应带真 RT；POST /api/auth/refresh
  真路径（RT 验签 → saas grantType=refresh_token 轮换 → access 重签 currentTenant
  回读首租户 + RT 换发；garbage/缺字段/typ 错 401）。tests/routes/auth.test.ts
  +8 用例挂 @fn M01.F05.I04（TDD 全程红→绿，147/147）；树镜像登记 I04
  （tree_change --apply 免批，db25466）。门 L0-L5 exit 0。
  **同步清单**：nextjs 9737a97+b55c51d+48c64a3 / react efe7f04 / vue 1f8956d /
  CT 1842ed2+0e544be / shared 零改动（RT 语义走本仓 signer，契约 refresh op
  既有）。

### fix(dev): `npm run dev` 支持 `.env` 直读——dev script 挂 `--env-file-if-exists=.env`

- env-required.ts 报错文本承诺「Set via .env (dev)」但 tsx 不自动加载 .env——
  裸 `npm run dev` 恒炸 DATABASE_URL fail-fast，.env 路径是空头支票。dev script
  改 `tsx --env-file-if-exists=.env src/server.ts`（Node 22.9+/24 键；缺 .env
  不炸，fresh clone 仍走 inline env；**prod 零影响**——容器 CMD 直跑
  `tsx src/server.ts` 不经 npm script，env 由 deploy env-file 注入）。
- `.env` 自 `.env.example` 复制（已 gitignore；dev 值=家族值表 families/lab.md
  X18 槽）。

### evaluate 查找式改形（2026-11-24 人批，spec `xr-code-suite/docs/superpowers/specs/2026-11-24-calc-evaluate-lookup-design.md`）

- `src/db/schema.ts` inspectionCalculationMethods 删 `reportNameCode` 列声明 +
  `calc_rule_report_fk` FK 声明（report_name_code 列已随本批 V019 迁移退役；
  drizzle select 全列、声明残留 → live 42703 `column "report_name_code" does
not exist`——Task 2 漏改镜像，live floor 才暴露，gate vitest mock 层不触发）。
  report-names 三表（inspectionObjectReportNames / ReportNameStandards /
  ReportNameInterfaces / InterfaceLinks）的 report_name_code 合法保留不动。
- **终审修复（Important-1）**：tests/lib/calc-lookup.test.ts 夹具维度
  `IP-0009 → IP-0012`（IP-0009+GB 13788-2024 与 tests/routes/calc.test.ts
  beforeAll 夹具同 (param,std) 维度——selectCalcMethod 按 (param,std) 过滤
  obj 升序，routes 行 `OBJ-PG-T-CALC` < lookup 行 `OBJ-PG-T-LOOKUP-A`，
  vitest 并行两文件同跑时 routes 行存在即 lookup 6/8 假红；红证据
  `_work/t-final-fix-red.log` 探针行在场 6红 → 改维度后同探针在场 8/8 绿
  → 探针清除全套 134/134）。IP-0012 选型：种子真行（FK 必真）+ 种子零方法行
  - routes 仅 IP-0005/IP-0009 建方法行、IP-0010 被 records REC_2 钉
    「无方法行→404」不可用。
- **同步清单**：shared d3e9489（契约+迁移）/ nextjs 2a7cadb（查找式前端）/
  CT（calc.test.ts 查找式断言重写）/ springboot / aspnetcore / react+vue（Task 5-7）。
  **终审遗留人批候选**：rails/fastapi/django 仍映射已删 report_name_code 列
  （spec §4 半径表未列三仓，与 aspnetcore Task 6 同族——已断路径批前既有
  specimen_count 漂移在案），扩批待人裁。

### calc 负值物理有效性守卫（2026-11-24 人批「② +① 执行」，spec `xr-code-suite/docs/superpowers/specs/2026-11-24-calc-negative-guard-design.md`）

- **背景**：live 实锤——氯离子卡 V44/V43 填反 → 公式产出负质量分数 → evaluate 纯
  数学判定负值 ≤ 限值成立 → 判「合格」上屏。根因=判定链无物理有效性校验。
- `src/lib/calc-conditions.ts` 新增 `parseNonNegativeFlag`：解析 calc_methods 行
  `conditions` JSON 串 `{"resultNonNegative":true}`（只认 `=== true`；脏值宽读
  off 不抛错——records 路径红线，spec 裁定 4）。
- `src/routes/calc.ts` 双路径守卫：evaluate（请求体可选 `resultNonNegative`，
  shared 7046031 契约加宽）+ records（服务直读 method 行 conditions，不依赖请求）。
  守卫=true 且 mean<0 ⇒ wire errors 追加 `NEGATIVE_RESULT` + verdict 强制 `""`
  （守卫先于 autoVerdict；mean 照实返回不抹零）。守卫错误在路由层 wire 组装，
  **不进引擎 CalcErrorCode**（内核五文件 byte 等价纪律——引擎错误码面零改动）。
- 测试：calc.test.ts 8→14 用例（守卫主用例 2 红先行落 `_work/r2-neg-rules-red.log` +
  gate L4 红证据；非触发面 6 钉：mean=0 / CONTEXT_KEY_MISSING / 旗标缺省零行为
  变化 / records 脏值不 500）。全套 121/121，门 L0-L5 exit 0。
- **同步清单**：shared（契约加宽+种子 11 行 conditions 翻面）/ nextjs（旗标下传 +
  resultNonNegativeOf 镜像 helper + dom 测试）/ CT（calc.test.ts 负值断言）。
- **① eq 行销案（挂账收口注记）**：68 条 comparison=eq 行全 string 型、无 numeric
  等值比对消费对象——弯曲 D=d 族（IP-0152/0155）与外观「合格」族（IP-0552/0553/
  0002）是观察直映：verdict 由弯卡裂纹观察列产（rebarBend/weldingBend），eq 行只
  作试验条件描述落 requirement 文本，「autoVerdict 恒空」对它们是**正确语义**不是
  缺陷。IP-0001 复合行（初凝≥45 且终凝≤600）遵行内 remark 钉的既有计划归 JC/T 600
  迁移批（IP-0550/0551，shared open_questions 在册）——本批不动种子不拆行。判定
  内核 ≥/≤/range 三分支零改动。不做 eq 自动比对、不做表达式引擎（YAGNI，expression
  列继续空置）。

### LAB_JWT_SECRET 双源一致性发布前检查注记（2026-11-24，直连批终审修4）

- `deploy/lab-management-system-rules.sh` LAB_JWT_SECRET fail-fast 块下补注释：
  nextjs prod 的 LAB_JWT_SECRET（其 deploy 脚本缺键时 openssl rand -hex 32 现场
  生成、只写不覆盖）与本仓 rules.env 的值（GitHub secret LAB_JWT_SECRET 经 CI
  envs 转发自举）来源不同——两值不一致 = nextjs 签发 token rules 验签必败 =
  rules 域全站 401。**每次发布 nextjs prod 前**在 VPS 人工比对两处真值
  （grep 命令进注释），不一致以 GitHub secret 值为准修 nextjs 侧并滚动其容器。
  纯注释零行为改动；nextjs CHANGELOG 同步清单同步记一行。

### CORS 预检修复（2026-11-24，直连批 task8 live 冒烟实证）

- `src/app.ts` CORS 注册补 `credentials: true` + methods 全族
  （GET/HEAD/POST/PUT/PATCH/DELETE/OPTIONS）+ maxAge 86400——task8 浏览器级冒烟
  实证两指纹：lab-nextjs http-client 拦截器全局 `withCredentials=true`
  （aspnetcore/springboot SSO state cookie 依赖），跨源直连 credentials
  mode=include 而预检缺 `Access-Control-Allow-Credentials: true` 整段被浏览器拦
  （console 指纹：`The value of the 'Access-Control-Allow-Credentials' header in
the response is '' which must be 'true'`，API 探针/curl 级不可见）；
  `@fastify/cors` 缺省 methods=GET,HEAD,POST，DELETE/PUT CRUD 预检同被拒。
  与 nextjs `src/middleware.ts` 家族形状（GET,POST,PUT,PATCH,DELETE,OPTIONS +
  Allow-Credentials true + max-age 86400）对齐
- 新增 `tests/routes/cors.test.ts` 2 测（工程设施不挂 fn-ID）：预检回
  allow-credentials:true + PUT/DELETE/PATCH 放行；红→绿正门通道在案
- **发版前置增强**：现网 rules.env 已含 CORS origin 键（Task 7 核验），但现网
  运行的 v0.1.0-20261122 镜像同样缺本条 credentials/methods——浏览器直连在
  prod 生效前，本修复须随三件套 tag 一并进入重发版（发版顺序裁定不变：
  rules 先发、nextjs 后发）
- 同步清单：contract-test 无仓内改动（CORS 非端点/DTO 契约面）；e2e 无改动；
  nextjs 无改动（消费侧现状即 withCredentials=true，属家族既定形状）

### 检测参数/标准直连批（2026-11-23，REQ-2026-043 域直连）

- 新增 `src/routes/inspection.ts`：M06.F03 检测参数 / M06.F04 检测标准 CRUD +
  M06.F03.I05/I06/I08 标准↔参数 junction link（GET/POST/DELETE），逐语义镜像
  nextjs 同名路由（删前参照）：dup 400 文案（标准/参数编码已存在）、missing 404
  文案（Standard/Parameter not found）、standards DELETE 23503→409
  STANDARD_IN_USE（V018 同款）、links upsert 幂等 204 + standardCode 别名 +
  body/query 双通道、父码不存在由 DB 真 FK 23503 裸 500（nextjs live 同款）
- 列表语义按家族「lab 不切片」裁定（2026-11-23 直连批）：page/pageSize 仅回显、
  items 全量、ORDER BY (sort_order, code)——nextjs 参照件的 limit/offset 切片
  形状废弃不镜像；keyword=code/name strpos 字面子串、status/sourceType 直列等值
- 行→DTO：null 键剔除（契约 JSON 无 null 值）、列表项 id=code 补列、写路径不补
  （nextjs dictRowToDto patchId 语义）；`GET /{code}` 不实现（shared 契约无此 op，
  ADR-0029 同判）
- 树镜像登记（tree_change mirror 免批两令牌）：M06.F03 F 行 + I01-I06/I08、
  M06.F04.I01-I04（rules docs/functions/function-tree.md）
- 验证：inspection.test.ts 13 测全绿（lab_test 真库，rules3- 前缀自造行全清）+
  全套 113/113 + gate exit 0
- 兄弟仓同步清单：contract-test（三方 probes 已含 rules target，本批无 CT 改动）；
  nextjs（本批无改动，其 inspection 路由退役归 Task 6 另批）
- deploy 面 CORS 前置核验与发版顺序（2026-11-24，直连批 SDD Task 7）：deploy 五件套
  grep 核验——prod 自举值已含 `https://lab-nextjs.xiangru.uk`（`deploy/lab-management-system-rules.sh`
  bootstrap + reconcile append_if_missing 两处，R2 Task 3 b2ff5a2 随 deploy 链落地），
  本批零 diff；`.env.example` dev 值 `localhost:5201`、ci.yml 冒烟值同，均无需动。
  现网 rules.env 2026-11-22 首航自举即含该键值，reconcile 不触发，VPS env-file 无需
  人工扩键。**发版顺序（人批②，写进同步清单）：本仓须先重发版（携带 7400018 三件套
  端点——现网 v0.1.0-20261122 无三件套，浏览器直连 standards/parameters 面必 404），
  之后才可发 nextjs prod**；CORS 前置已在现网在位，不构成额外前置。同步清单：
  nextjs（prod 发版须待本仓三件套 tag 重发版后）；e2e（起服清单已同批加 rules 5214 行）；
  contract-test（无仓内改动，见其 CHANGELOG T2 条）。

### R1 骨架批（2026-11-22）

- 服务仓骨架（mold `node-service` profile init 正门产出：四门 L1-L4 + trace + common 资产 + docs 骨架）
- calc-engine 引擎内核搬入：`src/lib/calc-engine/{types,parser,functions,evaluate}.ts` + `tests/lib/calc-engine/engine.test.ts`——批 1/2/3a 产物 byte 级复制（`git diff --no-index` 全空），**复制非移动**：nextjs 本地内核与批 58 接线原地保留至 R3 判定切换批再退役
- 家族档案登记 X18=5214（`docs/families/lab.md` + `docs/conventions/multi-repo-family.md` §6 两处同 commit，spec 2026-11-22 人批落地）
- 依赖实装版（npmmirror，lock 入库钉版）：fastify 5.12.8 / typescript 6.0.3 / vitest 4.1.12 / eslint 9.39.4 / prettier 3.10.1 / tsx 4.23.15 / @types/node 22.20.5
- 骨架修（首批红回灌 mold 模板）：TS6 弃用 baseUrl 删除 / fnReporter.d.mts 类型声明 / fail-fast 输出改 process.stderr.write / eslint mjs node globals 定向补

### deploy 链（2026-11-22，用户指令翻转 spec 裁量 5）

- deploy 四件套（lab-go 先例形状适配 node-service）：`Dockerfile`（node:22-alpine 单段 + tsx 直跑 TS + HEALTHCHECK `wget -q -O /dev/null http://127.0.0.1:5214/healthz` 真拉 GET + EXPOSE 5214 + SERVER_PORT 禁镜像 ENV 兜底）/ `.github/workflows/ci.yml`（test=四门 `npx --no --` 同款 + 镜像装配冒烟 /healthz 200 + POST 405 守卫；deploy=tag 触发 latest+tag 双份 → VPS 脚本）/ `deploy/lab-management-system-rules.sh`（rules.env 自举 .env.example 全集 2 key，DATABASE_URL 由 PG_HOST/PG_PASSWORD 合成 lab_prod）/ `deploy/nginx-vps.conf.example`（lab-rules.xiangru.uk → 127.0.0.1:5214，老 listen 参数语法）
- 首航 tag `v0.1.0-20261122`；secrets 7 件（DOCKER_USERNAME/PASSWORD、VPS_HOST/USER/SSH_KEY、PG_HOST/PG_PASSWORD）；run 45014824821 全绿，`https://lab-rules.xiangru.uk/healthz` → `{"ok":true}` 200 + POST 404 live 实证
- 首航三指纹（三 run 实付）：CI test job 漏 `npm ci`（npx 无 node_modules 假红，run 45014385926）/ 冒烟容器漏 `-p 127.0.0.1:5214:5214` 端口发布（容器内 HEALTHCHECK 200 蒙混，宿主 curl 摸不进，run 45014475098）/ POST 守卫 405→404（Fastify 未匹配方法默认 404，405 是 go/net-http ServeMux 语义勿混抄，run 45014683832）
- 本机无 docker——装配冒烟由 CI test job 承担（lab-go 同款姿态）

### R2 五域段 + calc 段（2026-11-22，spec §5 R2 / REQ-2026-043）

- calc-engine 增补：ENGINE_FUNCTIONS 注册 `avg`（算术均值，spec §3.2 只增不改；
  brief 用例①公式形状 `avg(R1,R2,R3)` 逐字；空参 NaN 由求值器 non-finite→null 兜）
- calc 段（commit 1b8c5e6）：`POST /api/calc/evaluate`（引擎内核直通 + techReq 服务侧
  autoVerdict，nextjs cement-strength 语义镜像）+ `GET /api/calc/records/:recordId`
  （只读复现链：record tenant 收口 → method 行 param+std obj 升序首个 → ext 数值键
  单组复算 → techReq verified 优先 → verdict；不落库——R2 裁定）
- 五域段（Task 4-10）：auth / catalog 四族 / param-interfaces / report-names（+三
  links 族 Page envelope）/ report-name-interfaces / technical-requirements（8 键
  PK 哨兵寻址）/ calculation-methods（R6-1 升序首个）逐域 TDD 落地（各域独立 commit）
- CT live 收口（commit 4f03b92）：①app.ts 空 body + json content-type 宽容 parser
  （Fastify FST_ERR_CTP_EMPTY_JSON_BODY 与家族 springboot/aspnetcore/go 宽容语义
  分叉——rules 首个 Node/Fastify 后端实付指纹）；②report-names 三 links GET 补
  Page envelope 四字段（nextjs wrapLinks 镜像，空集 pageSize=0 禁 ||1 兜底）；
  ③calc.test.ts OBJ_B 换专属行（种子行与兄弟测试同三键 PK，vitest 并行互撞假红）
- 验证：rules 仓 100/100 双跑全绿 + gate exit 0；CT live 五域+calc 13 文件 138/138
  （CONTRACT_TARGETS=nextjs,rules 双打）；CT gate exit 0（trace mode=live
  executed_per_describe_min=2）
- 兄弟仓同步清单：contract-test（五域重定向+calc 用例+tr-write 净场+终审 I-2 断言
  收紧，照单回放✓）；shared（calc 契约 tsp 纯增段，待 I 行 --approve 后一并 commit）

### R2 终审修复（2026-11-22，fresh reviewer opus 全分支审：0 Critical / 2 Important）

- **I-1 五域 DELETE-on-missing 204→404**：technical-requirements /
  calculation-methods / param-interfaces / report-names / report-name-interfaces
  五域实体 DELETE 未命中行改回 404 `{code:"NOT_FOUND",message}`，message 逐字面
  镜像 nextjs（"TechnicalRequirement not found" 等）。plan 初稿「幂等 204」系对
  nextjs 语义误记（plan 自身全局约束「逐字面照抄」矛盾），终审裁定照 spec 修；
  CT 松 2xx 断言罩不住该分叉——属 wire 语义真分叉，R4 前端换源必咬。
- **I-2 两个 links POST 204 upsert→201+dup 400**：param-interfaces /links 与
  report-name-interfaces /links 弃幂等 upsert，改 201 带行 JSON + dup（2 键
  预查）→400「关联已存在」（镜像 nextjs createInterfaceLinkDb B1 Ruling）；
  report-names 三 links 族 nextjs 本就 204 upsert，rules 原样保留不动。
- 验证：先红后绿（7 断言翻红→修→100/100 双跑全绿）；CT live 13 文件 138/138
  重验 + trace 12 文件 mode=live floor=2 重生成 + CT/rules gate 双 exit 0；
  行为探针（自建 R2-PROBE-PI 行）live 实证 201/dup400/404 三形状。

### 挂账（禁顺手做，另批人批）

- 树落地回填批（阻塞用户三件）：①shared 第二次 `--approve`（I 行 M06.F10.I01/I02）
  → shared function-tree.md 补 I 行 → shared 全门 commit（连同 main.tsp/openapi.yaml/
  F 行）→ rules mirror `--apply` → rules calc.test.ts 补 fnTest 锚 + trace 重生成 +
  全门独立 commit；②`scripts/gate.py:115` ALL_TIER_UNIT_OVERRIDES 加 5214（hook 拦
  模型，人改）；③CT `.harness/stack.json` trace_env 加 `,rules`（同上人改）
- CT calc 用例 live trace 映射（随回填批）：calc 单目标 rules（nextjs 无 calc 面），
  live-floor executed_per_describe=1 结构性塌缩——回填时须与 nextjs calc 面（R3+）
  或 floor 豁免裁定一并解
- auth 域 live 分叉（Class C，R1 面 2026-11-22 live 首次暴露）：login normalize /
  auth-write refresh/sso-callback/switch-tenant/logout / auth-read permissions/menus/
  sso-authorize rules 面失败——另批
- rules 未实现域 CT 文件（Class A）：receipts/samples/dictionary/contracts/
  test-records 等打 rules 全 404——R3+ 收敛
- R3：四活前端录入页判定/求值切换（直调服务，result+verdict+formulaSnapshot 随保存）+ nextjs calc 面另批
- R4：四活前端维护页换数据源（CRUD 直调服务）+ react/vue/angular 运行时读切换
- R5：7 栈五域实现退役逐栈推进 + gen-shared marker 全家族刷新
