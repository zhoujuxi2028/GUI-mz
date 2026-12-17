# Dual Agent Dev Review Demo — 测试计划

> 需求来源：[task-spec.md](../project-management/task-spec.md)、[task-user-spec.md](../project-management/task-user-spec.md)
> 技术约束：[architecture.md](../architecture/architecture.md)（零依赖、`node --test`、纯函数边界）
> 本文件只定义**测试策略与用例设计**；用例实现在第 3 阶段由 Writer 完成。

## 1. 测试策略

| 层级 | 范围 | 工具 | 判定 |
|------|------|------|------|
| 单元测试 | `src/shared/`、`src/todo/`、`src/user/` 服务与权限、`src/user/ui/` 纯函数 | `node --test` + `node:assert/strict` | 断言具体值，不以"不抛错"作为边界唯一断言 |
| 集成测试 | HTTP 接口：`createApp({service}).listen(0)` 取随机端口，覆盖登录、列表、写操作、状态、重置密码 | `node:test` + 内置 `fetch` | 断言状态码 + 响应体关键字段 + 持久化结果 |
| 契约测试 | `review-report.json` schema、md/json 结论一致、`scripts/decide.mjs` 五条规则 | `node --test` | 正反用例各一条以上 |
| 守卫（人工） | 断言强度、测试是否被削弱、diff 范围 | Reviewer 人工审查 | 发现削弱即 blocker |

**覆盖率门禁（双口径）**：只看全局会被单文件稀释——参照实现实测全局 89.68% 通过，而 `user-store.js` 单文件仅 59.14%。因此：

| 口径 | 门槛 | 校验方式 |
|------|------|---------|
| 全局 `all files` | lines ≥ 80 / branches ≥ 70 / functions ≥ 75 | `node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-branches=70 --test-coverage-functions=75 tests/` |
| 关键模块单文件 | 同上门槛，逐文件 | `scripts/check-coverage.mjs` 解析覆盖率表格；解析函数单独单测 |

运行时要求 **Node ≥ 22.8**（阈值参数起点）；本机 v26.14.0 已实测。关键模块文件尚未实现时脚本输出 `skipped: <file>` 并跳过，文件一旦存在即按单文件门槛校验。

关键模块：`shared/json-store.js`、`shared/token.js`、`shared/password.js`、`user/user-service.js`、`user/permissions.js`、`user/ui/*.js`、`todo/todo-store.js`。

**测试数据**：文件类用例统一用 `mkdtemp` 建临时目录，禁止写入 `data/`；HTTP 用例使用内存态 service，不落盘。

## 2. 用例设计（Todo 任务）

| 用例 | 覆盖需求 | 断言要点 |
|------|---------|---------|
| TC-TODO-01 | R1 | 合法路径返回对象且含 `add/list/complete/remove/stats`；`''`/`123`/`null`/`undefined` 抛 `Error` |
| TC-TODO-02 | R2 | 连续 add 的 id 为 1、2、3（严格递增）；空/空白/非字符串抛错且文件内容不变 |
| TC-TODO-03 | R2 | 删除末尾条目后再 add，id 大于历史最大值（不复用） |
| TC-TODO-04 | R3 | `list()` 按 id 升序；修改返回值后再次 `list()` 不受影响（逐字段比对） |
| TC-TODO-05 | R4 | complete 后 `list()` 中该条 `completed === true`；不存在的 id 抛 `Error` |
| TC-TODO-06 | R4 | 重复 complete 不抛错，返回值 `completed === true`，文件内容逐字节不变 |
| TC-TODO-07 | R5 | remove 后 `list()` 不含该 id；不存在的 id 抛 `Error` |
| TC-TODO-08 | R6 | 新实例加载同一文件数据不丢；父目录不存在时自动创建 |
| TC-TODO-09 | R6 | 手工写入非法 JSON 后创建实例抛 `Error`，message 同时含文件路径与 "JSON" |
| TC-TODO-10 | R8 | 空 store 返回 `{0,0,0}`；add/complete 后三个数字正确；修改返回对象不影响下次调用 |
| TC-TODO-11 | R8 | `stats()` 前后文件 mtime 与内容不变（不触发写入） |
| TC-TODO-12 | R7 | 三类边界（空列表、操作不存在 id、持久化恢复）各至少 1 条具体值断言 |

## 3. 用例设计（用户管理任务 · 后端）

| 用例 | 覆盖需求 | 断言要点 |
|------|---------|---------|
| TC-USER-01 | R6 | 启用用户登录返回 200，含 token 与 features；错误密码 401 |
| TC-USER-02 | R6 | 禁用用户 403 且 message 含"禁用"；封存用户 403 且含"封存"；启用后可登录 |
| TC-USER-03 | R1 | 默认 pageSize=10；`pageSize=20/50` 生效；非法 pageSize 回落 10；越界 page 收敛为 1 |
| TC-USER-04 | R1 | 空结果 `total === 0` 且 `items` 为空数组 |
| TC-USER-05 | R2 | 姓名/手机号包含匹配；多条件 AND；角色、岗位、状态精确匹配 |
| TC-USER-06 | R3 | 必填缺失 400 且 `fieldErrors` 逐项含 `name`/`phone`/`orgId` |
| TC-USER-06b | R3 | 不传 `status` 时新建用户状态为 `ENABLED`；`roleIds`/`postIds` 缺省为空数组且不报错 |
| TC-USER-07 | R3 | 手机号非法格式 400；合法格式 201 |
| TC-USER-08 | R3 | 同租户重复手机号 409 且不新增用户；不同租户相同手机号允许 |
| TC-USER-09 | R4 | 编辑回显字段一致；改为他人手机号 409 且原值不变；保存后列表更新 |
| TC-USER-10 | R5 | 组织为空 400；组织不属于本租户 400；成功创建后 `orgId` 非空 |
| TC-USER-11 | R7 | 重置后初始密码可登录、旧密码 401；旧 token 401；登录响应 `mustChangePassword === true` |
| TC-USER-12 | R7 | 未改密前访问 `/api/users` 403；`/api/change-password` 成功后可访问；改密后旧密码 401 |
| TC-USER-13 | R8 | DEPT 查看者只见本部门；DEPT_AND_CHILD 含下级；跨租户不可见 |
| TC-USER-13b | R8 | 角色 `dataScope` 配为 `SELF`/`ALL`/`CUSTOM` 时按"仅本人"降级（`visibleUserIds` 只含自己） |
| TC-USER-13c | R1/R8 | DEPT 查看者 `GET /api/users/:id` 查他部门用户 → 404（不泄露存在性）；对其写操作 → 403 |
| TC-USER-14 | R9 | 无 `user:list` 访问 `/api/users` 403；无 `user:create` 访问 POST 403；`/api/meta` 只返回本租户角色与组织 |
| TC-USER-15 | 安全 | 静态文件目录穿越（`/../package.json`）返回 404；错误响应不含堆栈 |

## 4. 用例设计（用户管理任务 · 前端纯函数）

| 用例 | 覆盖需求 | 断言要点 |
|------|---------|---------|
| TC-UI-01 | R9 | `can(['user:list'], 'user:list') === true`；`menuVisible([]) === false` |
| TC-UI-02 | R9 | `rowActions` 在缺少 `user:seal` 时不含封存；`ENABLED` 时文案"禁用"，`DISABLED` 时"启用" |
| TC-UI-03 | R2 | `applyFilterChange` 返回 `requestInitiated === false`；`applyQuery` 为 `true` 且 `page === 1` |
| TC-UI-04 | R2 | `applyReset` 清空五条件、`page === 1`、`requestInitiated === false` |
| TC-UI-05 | R2 | `buildQuery` 忽略空值；`pageSize` 只允许 10/20/50，非法值回落 10 |
| TC-UI-06 | R1 | `paginate(0, 1, 10)` → `pages === 1`；`paginate(25, 99, 10).page === 1`；`hasNext` 正确 |
| TC-UI-07 | R1 | `confirmThen` 注入返回 `false` 的桩时 action 不被调用且返回 `false`；返回 `true` 时调用一次 |

## 4.1 门禁脚本用例

| 用例 | 对象 | 断言要点 |
|------|------|---------|
| TC-GATE-01 | `check-coverage.mjs` 解析器 | 喂固定覆盖率表格文本，正确解析出每文件 lines/branches/functions |
| TC-GATE-02 | `check-coverage.mjs` 判定 | 关键模块单文件 59% 但全局 89% → 退出码非 0 并指出违规文件 |
| TC-GATE-03 | `decide.mjs` | 10 条真值表（[PoC-02](../poc/poc-02-decision-rules.md) C1–C10）全部复现，含"FAIL 无关联 issue 不得降级" |
| TC-GATE-04 | `validate-report.mjs` | schema 缺字段、`conclusion` 非三态、md 与 json 结论不一致均报错；**未匹配到任何报告时退出非 0** |
| TC-GATE-05 | `check-coverage.mjs` | 关键模块清单含未实现文件时输出 `skipped` 且不失败；文件存在但覆盖 79% → 失败并指出文件 |

## 5. 不在测试范围（含人工核对项）

不自动化：浏览器 DOM 级 E2E、并发与文件锁、性能/负载、安全扫描工具集成、跨浏览器兼容。

**人工核对清单**（无法由 Agent 断言，Reviewer 只核对是否登记，判定交给演示前自查）：空结果文案「共 0 条」、二次确认弹窗文案、`禁用/启用` 按钮文案切换、菜单与按钮的实际渲染结果。数据层对应断言见 TC-USER-03/04（`total === 0`、`items` 空数组）与 TC-UI-02（按钮清单与文案）。

## 6. CI 计划（第 4 阶段只做接线与验证）

决策器与报告校验脚本属于第 3 阶段交付物（见 implementation-plan Task 3）；第 4 阶段只把下面这些接进 workflow，并做报红验证。

| 步骤 | 命令 | 失败即红灯 |
|------|------|-----------|
| 全量单元 + 集成 | `npm test` | 是 |
| 覆盖率门槛 | `npm run test:coverage` | 是 |
| 报告 schema | `node scripts/validate-report.mjs reviews/*/round-*/review-report.json`（无匹配文件时退出非 0） | 是 |
| 双报告一致 | md 结论行与 json `conclusion` 比对 | 是 |
| 决策器单测 | `node --test tests/shared/decide.test.js` | 是 |
| 报红验证（一次性） | 故意改坏一条断言，确认 CI 变红后还原 | 是 |

CI 不调用任何模型；禁止 `continue-on-error`、`|| true`。
