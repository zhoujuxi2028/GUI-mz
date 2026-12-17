# Dual Agent Dev Review Demo — 架构设计

> 本文是技术栈与约束的**唯一来源**；Writer 的实现、测试与 Reviewer 的审查均以此为准。
> 需求来源：[requirements.md](../project-management/requirements.md)；任务契约：[task-spec.md](../project-management/task-spec.md)（Todo）、[task-user-spec.md](../project-management/task-user-spec.md)（用户管理）。

## 1. 技术栈与约束

| 项 | 选择 | 说明 |
|----|------|------|
| 语言 / 运行时 | Node.js（本机 v26.14.0；CI 用 LTS，项目要求 **≥ 22.8**） | ESM（`"type": "module"`），无构建步骤 |
| 框架 | **无** | `node:http` 自建极简路由，不使用 Express / Koa / Fastify |
| 运行时依赖 | **0 个** | 仅内置模块：`node:http` `node:fs` `node:path` `node:crypto` `node:url` `node:test` `node:assert/strict` |
| 存储 | JSON 文件 `data/user-data.json` | 单进程单实例；原子写（临时文件 + `rename`）；`data/` 加入 `.gitignore` |
| 密码 | `crypto.scryptSync` + 16 字节随机盐 | 存储格式 `scrypt$N$r$p$salt$hash`；校验用 `timingSafeEqual` |
| 令牌 | HMAC-SHA256 自签 | `base64url(payload).base64url(sig)`；payload 含 `userId`、`tenantId`、`ver`（token 版本号） |
| 前端 | 原生 HTML + 原生 ESM，无框架无构建 | `public/index.html` 只做薄绑定，交互逻辑在 `src/user/ui/` 纯函数 |
| 测试 | `node --test` | 全局覆盖率 lines ≥ 80 / branches ≥ 70 / functions ≥ 75；**关键模块还须单文件达标**（见 1.1），由 `scripts/check-coverage.mjs` 校验 |
| 端口 | **3035** | 根 `CLAUDE.md` 端口表在收尾阶段登记 |
| 代码规范 | 不引入 ESLint / Prettier（保持零依赖） | 2 空格缩进、语句结尾分号；中文注释解释"为什么"；提交前 `node --check` |
| 编码 / 输出 | UTF-8；JSON 2 空格缩进 | 错误响应统一 `{ message, fieldErrors? }` |

**硬约束（Writer 必须遵守，Reviewer 逐条核对）**

1. 不得新增任何运行时或开发依赖；`package.json` 的 `dependencies` 与 `devDependencies` 保持为空。
2. 只可写本轮任务目录 `src/<task>/`、`tests/<task>/`；`src/shared/` 只读。
3. 不得修改 spec、`review-report.md`、`review-report.json`、根配置与 CI 文件。
4. 不得为让测试通过而削弱断言、跳过用例或改动测试控制流。
5. 单进程单实例；不实现文件锁、限流、CSRF、HTTPS、多租户隔离之外的部署能力。
6. 不得引入 `continue-on-error`、`|| true`、`--test-only` 等掩盖失败的手段。

### 1.1 覆盖率口径（全局 + 关键模块单文件）

只设全局门槛会被单文件稀释：参照实现实测全局 89.68% 通过，但 `user-store.js` 单文件仅 59.14%。因此双口径：

| 口径 | 门槛 |
|------|------|
| 全局（`all files`） | lines ≥ 80 / branches ≥ 70 / functions ≥ 75 |
| 关键模块**单文件** | 同上门槛，逐文件校验 |

关键模块清单（新增关键模块须同步本表与 `scripts/check-coverage.mjs` 的常量）：

- `src/shared/json-store.js`、`src/shared/token.js`、`src/shared/password.js`
- `src/user/user-service.js`、`src/user/permissions.js`、`src/user/auth.js`、`src/user/validators.js`
- `src/user/ui/*.js`（逐文件）
- `src/todo/todo-store.js`

实现方式：`npm run test:coverage` 调用 `scripts/check-coverage.mjs`，内部执行 `node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-branches=70 --test-coverage-functions=75 tests/`，再解析覆盖率表格做双重校验；解析函数单独单测（喂固定文本 fixture）。

- **运行时要求**：Node ≥ 22.8（`--test-coverage-lines/branches/functions` 自该版本可用）；本机 v26.14.0 已实测通过，CI 使用 LTS。
- **关键模块尚未实现时**：脚本跳过并在输出中标记 `skipped: <file>`，退出码仍为 0；关键模块一旦存在即按单文件门槛校验，不允许"存在但低覆盖"。
- 门禁脚本本身归入 Task 0 基线（不是第 4 阶段），避免"先写代码后补门禁"。

### 1.2 明确放弃项：静态类型全覆盖

「AI 友好代码库」实践建议 100% 类型覆盖以降低幻觉，本项目**明确不采用**，属有意取舍而非遗漏：

| 项 | 内容 |
|----|------|
| 放弃项 | TypeScript / 全量类型标注与类型检查 |
| 原因 | 零运行时依赖与无构建步骤是更高优先级约束（第 1 节硬约束 1）；引入 `tsc` 或 JSDoc 类型检查会打破「clone 即可运行」 |
| 补偿措施 | 82 个 `node:test` 用例（强断言）+ 覆盖率双口径门禁（全局与关键模块单文件）+ Reviewer 读代码审查 + `node --check` 语法校验 |
| 后果 | 类型相关缺陷（如 `String(null)` 静默转为 `"null"`）只能靠测试与人工审查发现，已登记 `risks.md` RSK-DAR-013 |
| 重新评估条件 | 若未来允许构建步骤或开发期依赖，则重新评估类型方案 |

如实表述：本项目**未实现**静态类型覆盖，不以「注释齐全」替代该结论。

## 2. 目录结构

```text
ai-lab/dual-agent-dev-review-demo/
├── package.json                  # type: module；scripts: start / test / test:coverage / check
├── public/                       # 浏览器 ESM，无构建步骤
│   ├── index.html                # 薄绑定：模板与 DOM 事件
│   ├── app.js                    # 入口：页面状态、会话、查询、事件绑定
│   ├── api.js                    # 请求层：注入 token、JSON 解析、错误映射
│   ├── dom.js                    # 视图通用：选择器、状态文案、转义、视图切换、toast
│   ├── render.js                 # 渲染：下拉/表格/分页/筛选回填
│   └── user-modal.js             # 行内动作与新建/编辑弹窗
├── src/
│   ├── shared/                   # 基线 commit 提供，Writer 只读
│   │   ├── api-error.js          # ApiError(status, message, fieldErrors?)
│   │   ├── http-server.js        # 路由注册、静态文件、body 解析、错误映射
│   │   ├── json-store.js         # 原子读写、目录创建、损坏检测
│   │   ├── password.js           # scrypt 哈希 / 校验
│   │   └── token.js              # HMAC 签发 / 校验
│   ├── user/
│   │   ├── main.js               # 启动入口（端口 3035）
│   │   ├── routes.js             # 路由表 → service，注入 shared/http-server
│   │   ├── user-service.js       # 业务用例编排：增删改查、状态、封存、重置密码、meta
│   │   ├── auth.js               # 会话用例：登录、当前会话、改密、publicUser
│   │   ├── validators.js         # 入参校验：必填/格式/唯一/枚举，常量与 fieldErrors
│   │   ├── user-store.js         # 状态读写（租户/套餐/角色/组织/岗位/用户）
│   │   ├── permissions.js        # effectiveFeatures / visibleUserIds
│   │   ├── seed.js               # 种子数据（2 租户、6 用户、组织树、角色、套餐）
│   │   └── ui/
│   │       ├── can.js            # 功能权限判断（纯函数）
│   │       ├── actions.js        # 行内按钮清单与文案（纯函数）
│   │       ├── filters.js        # 筛选状态与"是否发起查询"（纯函数）
│   │       ├── pagination.js     # 分页计算与页码收敛（纯函数）
│   │       └── confirm.js        # 二次确认包装（confirm 由参数注入）
│   └── todo/
│       ├── todo-store.js         # createStore(filePath)：add/list/complete/remove/stats
│       └── index.js              # 对外导出
├── tests/
│   ├── shared/*.test.js
│   ├── user/*.test.js
│   └── todo/*.test.js
├── data/                         # 运行时生成（git 忽略）
└── docs/
```

**为什么 `src/shared/` 由基线提供**：两个任务共用 HTTP 与存储能力，若交给某一轮 Writer 编写，会让"越权校验"的路径前缀规则失效（任务 A 的 diff 里出现任务 B 也依赖的代码）。因此共享层在启动 Writer 前由编排者提交基线和测试，Writer 只能读、只能调用。

## 3. 模块职责与依赖方向

```text
public/index.html ──► public/app.js ──► public/{api,render,dom,user-modal}.js
                             └──► src/user/ui/*（纯函数，可 node --test 直测）
                                              │
src/user/routes.js ──► user-service.js ──► user-store.js ──► shared/json-store.js
        │                │      │               │
        │                │      └──► auth.js / validators.js
        └──► shared/http-server.js               └──► src/user/permissions.js
        └──► shared/token.js / password.js
```

| 模块 | 职责 | 不做什么 |
|------|------|---------|
| `shared/http-server.js` | 路由匹配、`/api/*` 分发、静态文件、1 MiB body 限制、ApiError → HTTP 映射 | 不含业务规则 |
| `shared/json-store.js` | 读（不存在视为空、非法 JSON 抛含路径与 "JSON" 的错误）、原子写 | 不校验业务结构 |
| `shared/token.js` / `password.js` | 签发/校验令牌、哈希/校验密码 | 不查库、不做权限判断 |
| `user-store.js` | 内存态 + 落盘；提供 `snapshot()` 与 `save()` | 不做校验、不做权限 |
| `permissions.js` | 功能权限（角色并集 ∩ 租户套餐）、数据范围可见集合 | 不读文件、不发响应 |
| `user-service.js` | 用例编排：权限、状态机、CRUD、重置密码、meta | 不处理 HTTP 细节、不写校验规则 |
| `auth.js` | 登录/会话/改密用例与 `publicUser` 视图投影 | 不做字段校验、不发响应 |
| `validators.js` | `createValidator(data)`：必填/格式/唯一/枚举校验与 `fieldErrors` | 不判断权限、不写库 |
| `ui/*` | 纯函数：能看什么、能点什么、查询何时发、页码怎么收敛 | 不碰 DOM、不发请求 |
| `public/app.js` | 页面状态、会话、查询编排与事件绑定 | 不含业务判断 |
| `public/api.js` | 请求层：注入 token、JSON 解析、非 2xx 映射为 `status`/`fieldErrors` | 不感知页面状态 |
| `public/render.js` / `dom.js` | DOM 渲染与视图通用工具（选择器、转义、文案、toast） | 不含业务判断 |
| `public/user-modal.js` | 行内动作（启停/封存/重置）与新建/编辑弹窗 | 不含权限规则（复用 `ui/*`） |

## 4. 数据流

**登录**：`POST /api/login`（入参 `{ tenantId, phone, password }`，任一缺失 400）→ 找用户（按 `tenantId + phone`；租户/用户不存在或密码错误统一 401）→ `password.verify` → 状态检查（DISABLED / SEALED → 403）→ 签发 token（带 `ver`）→ 返回 `{ token, user, features, mustChangePassword }`。登录页租户选项来自公开接口 `GET /api/tenants`（仅 `id`、`name`）。

**列表**：`GET /api/users` → token 校验（401）→ `effectiveFeatures` 含 `user:list`（否则 403）→ `visibleUserIds` 求可见集合 → 过滤（姓名/手机号包含、角色、岗位、状态 AND）→ 按 id 升序分页 → 返回 `{ items, total, page, pageSize }`。

**写操作**：`POST/PUT /api/users` → 权限校验 → 字段校验（必填、手机号正则、组织必选且属本租户、手机号同租户唯一 → 409）→ 写入并原子落盘 → 返回最新对象。

**重置密码**：`POST /api/users/:id/reset-password` → 置 `passwordHash = hash(固定初始密码)`、`mustChangePassword = true`、`tokenVersion += 1`（旧 token 全部失效）→ 返回一次性提示。

**强制改密**：任意 `/api/*`（除 `/api/login`、`/api/change-password`）在 `mustChangePassword = true` 时返回 403；`POST /api/change-password` 校验旧密码后更新哈希、清标记、`tokenVersion += 1` 并返回新 token。

## 5. 数据模型

`data/user-data.json` 顶层结构：

```json
{
  "nextUserId": 7,
  "tenants":  [{ "id": "tenant-1", "name": "云杉科技", "packageId": "pkg-enterprise" }],
  "packages": [{ "id": "pkg-enterprise", "name": "企业版", "features": ["user:list", "user:create"] }],
  "roles":    [{ "id": "role-admin", "tenantId": "tenant-1", "name": "系统管理员",
                 "features": ["user:list"], "dataScope": "DEPT_AND_CHILD", "customDeptIds": [] }],
  "orgs":     [{ "id": "org-1", "tenantId": "tenant-1", "parentId": null, "name": "云杉科技总部" }],
  "posts":    [{ "id": "post-fe", "name": "前端工程师" }],
  "users":    [{ "id": 1, "tenantId": "tenant-1", "name": "管理员", "phone": "13800000001",
                 "orgId": "org-1", "roleIds": ["role-admin"], "postIds": [],
                 "status": "ENABLED", "passwordHash": "scrypt$...", "mustChangePassword": false,
                 "tokenVersion": 0, "createdAt": "2026-12-16T00:00:00.000Z",
                 "updatedAt": "2026-12-16T00:00:00.000Z" }]
}
```

| 字段 | 取值 | 约束 |
|------|------|------|
| `users[].status` | `ENABLED` / `DISABLED` / `SEALED` | 新建默认 `ENABLED`；`SEALED` 只能由封存操作产生 |
| `roles[].dataScope` | `DEPT` / `DEPT_AND_CHILD`（已实现）；其他值按 `SELF` 降级 | 见 spec Limitations |
| `users[].phone` | `^1[3-9]\d{9}$` | 同租户唯一 |
| `users[].orgId` | 必须指向本租户存在的组织 | 不允许为空 |
| `nextUserId` | 正整数 | 只增不减，删除用户后不复用 |

**种子数据**：2 个租户（tenant-1 云杉科技 / tenant-2 远山集团）、组织树（总部 → 研发部（前端组、后端组）、市场部、财务部）、5 个角色、6 个用户（`13800000001` 管理员全部权限；`13800000002` 部门及下级；`13800000003/04/05` 普通与查看角色；`13800000006` 无任何功能权限，用于演示 403）。初始密码统一 `Demo@2026`。

## 6. HTTP 接口契约

除 `POST /api/login` 与 `GET /api/tenants` 外均需 `Authorization: Bearer <token>`。

| 方法 | 路径 | 权限 | 成功 | 主要失败 |
|------|------|------|------|---------|
| GET | `/api/tenants` | 公开 | 200 `[{ id, name }]` | — |
| POST | `/api/login` | 公开 | 200 `{ token, user, features, mustChangePassword }` | 400 参数缺失（含 `tenantId`）/ 401 凭证错误 / 403 禁用、封存 |
| POST | `/api/change-password` | 已登录 | 200 `{ token }` | 400 新密码不合规 / 401 旧密码错误 |
| GET | `/api/session` | 已登录 | 200 `{ user, features, mustChangePassword }` | 401 |
| GET | `/api/meta` | `user:list` | 200 `{ roles, orgs, posts, statuses, features }` | 401 / 403 |
| GET | `/api/users` | `user:list` | 200 `{ items, total, page, pageSize }` | 401 / 403 |
| POST | `/api/users` | `user:create` | 201 `user` | 400 字段错误 / 403 / 409 手机号重复 |
| GET | `/api/users/:id` | `user:list` | 200 `user` | 403 无 `user:list`；404（不存在与不可见统一 404，不泄露存在性） |
| PUT | `/api/users/:id` | `user:edit` | 200 `user` | 400 / 403 / 404 / 409 |
| POST | `/api/users/:id/status` | `user:disable` | 200 `user` | 400 非法状态 / 403 / 404 / 409 已封存 |
| POST | `/api/users/:id/seal` | `user:seal` | 200 `user` | 403 / 404 / 409 已封存 |
| POST | `/api/users/:id/reset-password` | `user:reset-password` | 200 `{ initialPassword, message }` | 403 / 404 |

查询参数：`name`、`phone`（包含匹配，大小写不敏感）、`roleId`、`postId`、`status`、`page`（默认 1）、`pageSize`（默认 10，可选 10/20/50）。筛选条件之间为 AND；`page` 越界时收敛到第 1 页。

**响应约定**：错误体 `{ "message": "中文可读文案", "fieldErrors": { "phone": "..." } }`（`fieldErrors` 仅字段级错误出现）。禁用/封存登录失败的 `message` 必须分别含"禁用""封存"关键字。

## 7. 状态码语义

| 状态码 | 语义 |
|--------|------|
| 200 / 201 | 成功 / 创建成功 |
| 400 | 参数缺失、格式非法、状态值非法 |
| 401 | 未带 token、token 无效或已失效（含重置密码后旧 token） |
| 403 | 无功能权限、账号禁用/封存、未完成强制改密、对不可见目标的**写**操作 |
| 404 | 目标不存在或不在可见范围（读操作统一 404，不泄露存在性） |
| 409 | 手机号重复、对已封存用户重复操作 |
| 413 | 请求体超过 1 MiB |
| 500 | 未预期异常（不返回堆栈） |

## 8. 前端分层与纯函数契约

`public/index.html` + `public/app.js` 只负责"取值 → 调纯函数 → 画 DOM → 发请求"。可测逻辑一律沉到 `src/user/ui/`，**不引入 DOM 测试库**。

| 函数 | 签名 | 行为 |
|------|------|------|
| `can` | `can(features: string[], feature: string) → boolean` | 判断功能点是否在权限集合内 |
| `rowActions` | `rowActions(user, features) → { key, label }[]` | 按权限产出按钮；`ENABLED` 时文案为"禁用"，否则为"启用" |
| `menuVisible` | `menuVisible(features) → boolean` | 无 `user:list` 时返回 `false`（菜单不渲染） |
| `EMPTY_FILTERS` | `{ name, phone, roleId, postId, status, page: 1, pageSize: 10 }` | 初始筛选状态 |
| `applyFilterChange` | `(state, patch) → { state, requestInitiated: false }` | 条件变化不触发查询 |
| `applyQuery` | `(state) → { state, requestInitiated: true }` | 点击查询才触发，并回到第 1 页 |
| `applyReset` | `(state) → { state, requestInitiated: false }` | 清空条件、回第 1 页、不查询 |
| `buildQuery` | `(state) → string` | 组装查询串，忽略空值，`pageSize` 只允许 10/20/50 |
| `paginate` | `(total, page, pageSize) → { page, pages, hasPrev, hasNext, offset }` | `total = 0` 时 `pages = 1`；页码越界回到 1 |
| `confirmThen` | `(confirmFn, message, action) → boolean` | `confirmFn` 返回 `false` 时不执行 `action` 并返回 `false` |

浏览器层的非纯逻辑（`fetch`、`window.confirm`）集中在 `public/api.js` 与 `public/user-modal.js`，参数注入保持可测。

## 9. 关键设计决策

| 决策 | 理由 | 代价 / 边界 |
|------|------|------------|
| 不用框架、零依赖 | 演示重点在"审查与决策"，框架会稀释可审计性；CI 无安装成本 | 路由、静态服务、body 解析需自写（已归入共享层基线） |
| 交互逻辑抽纯函数 | R1/R2/R9 的核心验收点在浏览器侧，纯函数让它们能在 `node --test` 中判定 | `public/*.js` 的浏览器绑定无自动化覆盖，靠人工核对与冒烟 |
| JSON 文件 + 原子写 | 无数据库依赖；`rename` 保证不出现半写文件 | 不支持并发与大数据量 |
| 自签 HMAC token + `tokenVersion` | 重置密码后旧会话必须失效（R7），版本号是最小实现 | 无刷新令牌、无过期时间（演示范围外） |
| 强制改密在路由前统一拦截 | 只在入口判断一次，避免每个接口重复写；仅放行 `POST /api/login`、`POST /api/change-password`（[PoC-01](../poc/poc-01-token-version.md)） | 新增接口须登记白名单 |
| 数据范围只做两种 | 真实业务主场景是部门与部门及下级；其余在 spec Limitations 标注 | 配成 SELF/ALL/CUSTOM 的角色按"仅本人"降级 |
| 共享层由基线提供 | 保证路径前缀越权校验有意义 | 共享层改动需人工开新一轮授权 |

## 10. 与工作流的关系

- Writer 一轮只改 `src/<task>/` 与 `tests/<task>/`；`src/shared/`、`public/`（**全量绑定，非骨架**）、`package.json`、`scripts/`、`tests/shared/` 均由基线 commit 提供，Writer 只读。
- 编排者每轮用 `git diff --name-only` + 路径前缀校验越权，规则见 [agent-dev-review-workflow.md](agent-dev-review-workflow.md) 第 9 节。
- Reviewer 的独立验证命令：`npm test`（全部）、`node --test tests/<task>/`（本轮）、覆盖率命令。

## 11. 明确不做

浏览器端 DOM 级自动化、多实例并发、文件锁、限流、CSRF、HTTPS、审计日志、用户删除、批量导入导出、组织与角色维护（详见两份 spec 的 Limitations）。
