# Review Report · user · Round 3（修复轮复审）

> conclusion: PASS_WITH_NOTES

## 基本信息

- 任务：`user`，第 3 轮（修复轮）
- base：`a5a28e80`；head：`05453708`
- 本轮修复目标：round-2 ISSUE-2（login 未按租户过滤，issue #1083）与 spec v5 R6（租户上下文登录 + 公开接口 `GET /api/tenants`）；round-2 的其它 issue（ISSUE-3、ISSUE-6）不在本轮修复范围
- 本轮变更文件（`git diff a5a28e80..05453708 -- ai-lab/dual-agent-dev-review-demo/`，共 6 个，全部在任务白名单 `src/user/`、`tests/user/` 内）：
  - `src/user/README.md`、`src/user/auth.js`、`src/user/routes.js`、`src/user/user-service.js`
  - `tests/user/routes.test.js`、`tests/user/user-service.test.js`
- 越权校验：通过（无 `src/shared/`、`public/`、`scripts/`、`package.json`、`docs/` 改动）

## 总体结论

**PASS_WITH_NOTES**。spec v5 的 R1–R9 全部 PASS；本轮 diff 精准对应 R6 / round-2 ISSUE-2，未夹带无关改动，未削弱任何既有断言，回归全绿（全量 91/91）。

- round-2 唯一 major（ISSUE-2：login 未按租户过滤）已关闭：登录改为按 `tenantId + phone` 定位，租户/用户不存在与密码错误统一 401「手机号或密码错误」，跨租户同号可分别登录；新增公开接口 `GET /api/tenants`（仅 `id`、`name`）。
- round-2 ISSUE-4（shared 畸形 `%` 编码 → 500）已由上游 #1095 修复，本机独立探测 `/api/users/%zz` 返回 400「非法路径参数」，确认关闭。
- 无 blocker、无 major。仍存在 3 条 **minor**（均 `inDiff=false`，不在本轮修复范围或属既有行为的新观察）待人工拍板，故结论为 `PASS_WITH_NOTES` 而非 `PASS`；修复轮次已达 3 轮上限，这 3 条不阻塞本轮验收。

## 本轮关闭项

| 编号 | 上轮级别 | 位置（当前代码） | 关闭依据 |
|------|----------|------------------|----------|
| ISSUE-2（round-2） | major | `src/user/auth.js:21-29` | `login` 入参改为 `{ tenantId, phone, password }`，按 `item.tenantId === tenantId && item.phone === phone` 定位；缺失任一字段 400；未知租户/未知用户/密码错误统一 401「手机号或密码错误」；跨租户同号双向错配均 401。HTTP 与 service 双层新增用例覆盖 |
| ISSUE-4（round-2） | minor | `src/shared/http-server.js:26-30` | 上游 #1095 已在 `matchPath` 解码处捕获异常并抛 `ApiError(400, '非法路径参数')`；Reviewer 独立探测 `/api/users/%zz`（带 admin token）返回 `400 { message: '非法路径参数' }` |

## 本轮 diff 审查

1. **范围**：`auth.js` 增加租户过滤与 `listTenants`；`routes.js` 注册公开路由 `GET /api/tenants`（在 `authed` 包装之外，天然公开）；`user-service.js` 透传 `listTenants`；`README.md` 同步说明。均为 R6 直接所需，无夹带。
2. **既有断言**：diff 对旧登录调用点的改动均为「补传 `tenantId: 'tenant-1'`」的适配，未删除/放宽任何断言；`routes.test.js` 的 `login` 辅助函数默认 `tenantId='tenant-1'`，其余用例语义不变。
3. **公开面**：`GET /api/tenants` 仅经 `listTenants()` 投影 `{ id, name }`，`packageId` 等内部字段不外泄；即使携带无效 `Authorization` 头也正常返回 200（公开、不参与鉴权），符合 spec v5。
4. **错误语义**：`POST /api/login` 的 body 为 `null`/字符串/数组/空对象均返回 400（本机探测确认，无 500）；禁用用户密码错误时仍返回 401（不提前泄露状态），密码正确才 403 且文案含「禁用」/「封存」。
5. **前端一致性（只读核对）**：`public/index.html` 增加 `#login-tenant` 下拉，`public/app.js:76-109` 从 `/api/tenants` 拉取租户选项并随登录发送 `tenantId`，与后端契约一致（`public/` 属基线资产，本轮未改）。

## 需求核对表（R1–R9 全集）

| 需求 | 结论 | 依据 |
|------|------|------|
| R1 用户列表 | PASS | 本轮未触碰；默认 id 升序/每页 10、空结果 `total===0` 且 `items=[]`、页码越界回第 1 页、pageSize 只接受 10/20/50 断言保持；`rowActions` 禁用/启用文案切换、`isSensitive`、`confirmThen` 确认桩拒绝不执行/接受才执行断言保持 |
| R2 查询筛选 | PASS | 本轮未触碰；多条件 AND、姓名/手机号包含匹配（姓名大小写不敏感）、条件变化 `requestInitiated=false`、重置回第 1 页且不查询、点击查询 `requestInitiated=true` 断言保持 |
| R3 新建用户 | PASS | 本轮未触碰；必填 400 带 `fieldErrors`（姓名/手机号/组织）、大陆 11 位正则、同租户手机号重复 409 且不写入、状态默认 ENABLED、角色/岗位非必填断言保持 |
| R4 编辑用户 | PASS | 本轮未触碰；回显、手机号可改、与他人重复 409 且保持原值断言保持 |
| R5 归属组织约束 | PASS | orgId 必填与组织不存在 400 覆盖；Reviewer 本机探测编辑清空 orgId → 400（行为满足）；编辑清空组织的显式测试用例仍缺（不阻塞，round-1/2 同口径） |
| R6 租户上下文登录与状态联动 | **PASS** | spec v5 验收逐项通过：① 入参 `{tenantId, phone, password}` 任一缺失（含空串、body 非对象）→ 400；② 跨租户同号用户分别用各自租户与密码登录到各自账号（HTTP + service 双层用例，并断言 session 的 tenantId；错配租户/密码均 401）；③ 租户不存在、用户不存在、密码错误统一 401「手机号或密码错误」（service 断言 `error.message` 全等，HTTP 断言精确文案）；④ 禁用/封存 403 且文案含「禁用」「封存」，重新启用后可正常登录；⑤ `GET /api/tenants` 公开返回 `[{id,name}]`（`deepEqual` 精确数组 + `Object.keys` 全等 `['id','name']`）。round-2 ISSUE-2 / ISSUE-4 均已关闭 |
| R7 重置密码 | PASS | 重置返回初始密码且 message 含密码、旧 token 401、强制改密 403 文案含「改密」、改密清除标记后新密码可登录断言保持；新建用户 `mustChangePassword:false` 口径仍待人工确认（本轮 ISSUE-1） |
| R8 列表数据权限 | PASS | DEPT / DEPT_AND_CHILD、跨租户不可见（`isVisible` 恒 false）、SELF/ALL 降级、读不可见 404 / 写不可见 403 断言保持；round-2 ISSUE-2 修复后登录按租户定位，多租户登录歧义消除 |
| R9 功能权限控制 | PASS | 六项功能点、有效权限 = 角色并集 ∩ 租户套餐、`can`/`menuVisible` 纯函数、无权限 403、按钮不渲染断言保持；本轮新观察 ISSUE-3（PUT 可改 status 的权限边界口径，待人工确认，不构成验收失败） |

## 问题清单（现存）

| 编号 | 文件:行号 | 级别 | 需求 | inDiff | 说明 | 建议 |
|------|-----------|------|------|--------|------|------|
| ISSUE-1 | `src/user/user-service.js:88` | minor | R7 | 否 | round-2 ISSUE-3 遗留（不在本轮修复范围）：`create` 新用户 `mustChangePassword: false`，管理员以固定初始密码创建的用户首次登录不强制改密 | 与项目所有者确认口径；若需强制改密则置 `true` 并补用例 |
| ISSUE-2 | `src/user/user-service.js:116` | minor | R6 | 否 | round-2 ISSUE-6 遗留（不在本轮修复范围）：`setStatus` 由 DISABLED 改回 ENABLED 未 bump `tokenVersion`，禁用前签发的旧 token 在重新启用后自动恢复可用（会话复活）；禁用期间访问已被 `authenticate` 状态校验阻断，非 blocker | 若要求状态变更即终止会话，在 `setStatus` 变更状态时 bump `tokenVersion` 并补回归用例；否则在架构文档明确记录为设计选择 |
| ISSUE-3 | `src/user/user-service.js:106` | minor | R9 | 否 | **本轮新发现**（既有行为，不在本轮 diff）：`PUT /api/users/:id` 接受 `status` 字段并整体 `Object.assign`。本机探测确认：① 仅持 `user:edit` 的账号（seed 用户 4）调 `setStatus` 被 403 拦截，但经 PUT 改自身 `status=DISABLED` 成功，绕开 `user:disable` 功能点；② 已封存（SEALED）用户可被 PUT 改回 `ENABLED`，与 `setStatus` 对 SEALED 返回 409 的守卫不一致。spec R3/R4 将「状态」列为新建/编辑弹窗字段，功能权限边界口径未明示，故列 minor 待人工确认 | 人工确认口径：若状态变更应受 `user:disable` 保护，则 `update` 中校验 viewer 具 `user:disable` 才允许改 `status`（或无权时剔除该字段），且 SEALED 目标禁止经 PUT 变更状态（409）；若属有意设计，在 README / 架构文档记录 |

## 测试断言质量

- 新增 R6 用例均为强断言：精确状态码（`assert.equal(result.status, 400/401/200)`）、精确文案（`assert.equal(result.data.message, '手机号或密码错误')`、`isApiError(403, '禁用')`）、精确数据（`deepEqual` 精确数组、`Object.keys` 白名单）、精确归属（用户 id、tenantId、name、session 的 tenantId）。
- 边界覆盖完整：缺失字段 4 组（含空 body）、空字符串 3 组、租户不存在/租户存在但用户不归属该租户/用户不存在/密码错误 4 组统一 401；跨租户同号正向双向登录 + 反向双向错配 401；`/api/tenants` 匿名可访问 + 无效 token 仍可访问（Reviewer 探测）。
- 未发现「只断言不抛错」或弱断言；旧用例仅做入参适配，无断言删减或放宽。

## 安全性核查

- **租户隔离**：登录按 `tenantId + phone` 定位；列表/详情/写操作沿用 `visibleUsers`/`isVisible` 跨租户一律不可见；`meta` 按 viewer 租户过滤。跨租户同号错配登录返回 401，无串号。
- **账号存在性泄露**：未知租户/未知用户/密码错误统一 401 且文案完全一致；禁用账号仅在密码正确时才暴露 403 状态。观察项（不单列 issue）：`!user || !verifyPassword(...)` 短路使「用户不存在」比「密码错误」响应更快，存在理论时序侧信道，演示范围内可接受。
- **越权**：无权限访问接口 403；读不可见 404、写不可见 403；`GET /api/tenants` 不鉴权但仅暴露 `id`/`name`；功能权限边界观察见 ISSUE-3。
- **手机号唯一性**：同租户内唯一（create/update 均校验，update 排除自身），重复 409 带 `fieldErrors.phone` 且不写入；跨租户同号允许（与 R6 租户上下文登录自洽）。
- **注入**：路由参数 `id` 经 `Number` 化；查询条件仅用于字符串比较；`public/render.js` 输出统一 `escapeHtml`；JSON 持久化无 SQL/模板注入面。
- **敏感信息泄露**：`publicUser` 剔除 `passwordHash`/`tokenVersion`；`/api/tenants` 投影剔除 `packageId`；错误体仅 `{ message, fieldErrors? }`，500 不返回堆栈。

## 测试复跑结果（Reviewer 独立执行，2026-12-17）

- `node --test tests/user/` → **43 passed / 0 failed**
- `node --test tests/` → **91 passed / 0 failed**
- `npm run test:coverage` → 全局 **lines 89.27% / branches 91.92% / functions 94.87%**；关键模块单文件全部达标（`auth.js` 100/100/100、`user-service.js` 99.42/93.10/100、`routes.js` 99.07/85.71/94.44、`validators.js` 96.23/97.62/100、`permissions.js` 100/91.89/100、`ui/*` 全部 100/≥94.44/100）；**覆盖率门禁通过**
- 额外独立探测（临时目录起服务，不写入仓库）：`/api/tenants` 无 token / 坏 token 均 200 且仅 `id,name`；`/api/login` body 为 `null`/字符串/数组 → 400；未知租户/未知用户/密码错误/租户不匹配 → 401「手机号或密码错误」；禁用 + 错密码 → 401，禁用 + 正密码 → 403 含「禁用」；`/api/users/%zz` → 400「非法路径参数」；编辑清空 `orgId` → 400；PUT 改 status / SEALED 复活行为见 ISSUE-3

## 自检命令与输出

（执行于 `ai-lab/dual-agent-dev-review-demo`，2026-12-17）

- `node scripts/validate-report.mjs reviews/user/round-3/review-report.json`
  - 输出：`✓ reviews/user/round-3/review-report.json（PASS_WITH_NOTES）`，exit 0
- `node scripts/decide.mjs --report reviews/user/round-3/review-report.json --task user`
  - 输出：`结论：PASS`（无拦截原因），exit 0

> 说明：决策器实现为「全部需求 PASS 且无 blocker/major 时输出 PASS（exit 0）」；本报告结论 `PASS_WITH_NOTES` 的依据是 3 条 minor（均 `inDiff=false`）仍需人工拍板，与决策器 exit 0（通过）不矛盾。
