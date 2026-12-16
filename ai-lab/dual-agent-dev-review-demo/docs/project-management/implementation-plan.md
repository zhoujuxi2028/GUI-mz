# Dual Agent Dev Review Demo — 实施计划

> 设计依据：[architecture.md](../architecture/architecture.md)、[agent-dev-review-workflow.md](../architecture/agent-dev-review-workflow.md)、[test-plan.md](../qa/test-plan.md)
> 执行方式：第 3 阶段由 Writer 代理按轮实现，每轮走「越权校验 → Reviewer → 机械决策」；本文定义文件清单与任务拆分。

## 1. 前置条件

| 项 | 检查命令 | 期望 |
|----|---------|------|
| Node.js | `node -v` | v26.14.0（CI 用 LTS）；项目要求 **≥ 22.8**（`--test-coverage-*` 阈值参数起点） |
| 端口空闲 | `lsof -i :3035` | 无输出 |
| 工作区干净 | `git status --porcelain` | 空（基线准备好后） |
| Agent 可用 | 本仓库 Agent 工具 | Writer / Reviewer 子代理可启动 |

## 2. Task 0：基线（编排者执行，不计入 Writer 轮次）

基线只提供**共享能力与骨架**，不含任何业务实现，避免越权校验失真。

| 文件 | 内容 |
|------|------|
| `package.json` | `"type": "module"`；scripts：`start` / `test` / `test:coverage` / `check` |
| `src/shared/api-error.js` | `ApiError(status, message, fieldErrors?)` |
| `src/shared/json-store.js` | 读（缺失→空、非法 JSON→抛含路径与 "JSON" 的错误）、原子写（临时文件 + rename）、自动建目录 |
| `src/shared/http-server.js` | 路由注册、`/api/*` 分发、静态文件（防目录穿越）、1 MiB body 限制、ApiError 映射、500 不泄露堆栈 |
| `src/shared/password.js` | scrypt 哈希与校验（`timingSafeEqual`） |
| `src/shared/token.js` | HMAC-SHA256 签发/校验，payload 含 `userId` / `tenantId` / `ver` |
| `public/index.html`、`public/app.js` | **完整的薄绑定**：登录、列表、筛选、弹窗、行内操作、二次确认；按 architecture.md 第 8 节的函数签名调用 `src/user/ui/*`，不实现业务判断。由编排者交付，Writer 只读（避免"页面绑定归属"与越权白名单冲突） |
| `.gitignore` | `data/`、`node_modules/`、`reviews/tmp/`；**`reviews/<task>/round-*/` 必须入库**（DAR-12 要求成对报告与 commit 可对照） |
| `tests/shared/*.test.js` | 共享层用例：原子写、损坏检测、静态文件穿越、token 签发与版本失效（PoC-01 结论）、强制改密拦截 |
| `scripts/check-coverage.mjs` | 双口径覆盖率门禁：全局 + 关键模块单文件（见 architecture.md 1.1） |
| `tests/shared/coverage-parser.test.js` | TC-GATE-01 / 02：解析器与判定逻辑单测 |

```json
{
  "name": "dual-agent-dev-review-demo",
  "private": true,
  "type": "module",
  "scripts": {
    "start": "node src/user/main.js",
    "test": "node --test tests/",
    "test:coverage": "node scripts/check-coverage.mjs",
    "check": "node --check src/shared/*.js"
  }
}
```

**验收**：`npm test` 全绿；`npm run test:coverage` 达标；`git log` 记录基线 commit hash 作为后续轮的 base。

## 3. Task 1（Writer · todo 任务第 1 轮）：Todo 存储

| 文件 | 说明 |
|------|------|
| `src/todo/todo-store.js` | `createStore(filePath)`：`add` / `list` / `complete` / `remove` / `stats`；nextId 持久化，id 不复用；`complete` 幂等 |
| `src/todo/index.js` | 对外导出 |
| `tests/todo/todo-store.test.js` | TC-TODO-01 ~ 12 |

**验收**：`node --test tests/todo/` 全绿；spec R1–R8 每条至少一条用例；非法 JSON 错误 message 含路径与 "JSON"。

## 4. Task 2（Writer · user 任务第 1 轮）：用户管理（后端 + 纯函数）

spec 是整份冻结契约，一轮内完成 R1–R9，避免出现大面积 UNCOVERED。页面绑定已在 Task 0 交付，本轮只实现被绑定的纯函数与服务。

| 文件 | 说明 |
|------|------|
| `src/user/seed.js` | 2 租户、组织树、5 角色、6 用户、套餐；初始密码 `Demo@2026` |
| `src/user/user-store.js` | 状态读写、`nextUserId`、原子落盘 |
| `src/user/permissions.js` | `effectiveFeatures`（角色并集 ∩ 套餐）、`visibleUserIds`（DEPT / DEPT_AND_CHILD + 租户隔离，其他降级仅本人） |
| `src/user/user-service.js` | 登录与状态校验、增改查、状态切换、封存、重置密码（`mustChangePassword` + `tokenVersion += 1`）、改密 |
| `src/user/routes.js` | 接口表（architecture.md 第 6 节） |
| `src/user/main.js` | 监听 3035，首次启动写种子 |
| `src/user/ui/can.js`、`actions.js`、`filters.js`、`pagination.js`、`confirm.js` | 纯函数，签名见 architecture.md 第 8 节；导出名必须与 Task 0 的 `public/app.js` 调用一致 |
| `tests/user/*.test.js` | TC-USER-01 ~ 15、TC-UI-01 ~ 07 |

关键函数示例（约束形态，非最终实现）：

```js
// src/user/ui/confirm.js —— confirm 由参数注入，禁止直接调用 window.confirm
export function confirmThen(confirmFn, message, action) {
  if (!confirmFn(message)) return false;
  action();
  return true;
}
```

**验收**：`node --test tests/user/` 全绿；`npm start` 后 3035 可登录并看到种子数据；R9 的 403 与菜单渲染由纯函数用例覆盖。

## 5. Task 3（第 3 阶段 · 编排者）：决策器与报告校验

决策器属于**开发阶段**（第 3 阶段）交付物——第 4 阶段只运行与验证，不写新测试。

| 文件 | 说明 |
|------|------|
| `scripts/decide.mjs` | 五条规则（workflow 第 8 节）；UNCOVERED 不可降级；输出结论与理由；退出码 0/2/3/4 |
| `scripts/validate-report.mjs` | schema 校验 + md/json 结论一致性；**未匹配到任何报告时退出非 0**（避免空跑绿灯） |
| `tests/shared/decide.test.js` | 五条规则正反用例 + 报告自相矛盾用例 + 漏报需求不可降级用例 |

## 5.1 Task 4（第 4 阶段）：CI 接线与报红验证

| 文件 | 说明 |
|------|------|
| `.github/workflows/dual-agent-dev-review-demo-ci.yml` | `npm test`、覆盖率、schema、决策器单测；job id `unit-tests` |

**验收**：CI 绿灯；故意改坏一条断言 → CI 变红 → 还原（报红验证）；workflow 文件名同步注册到根 `README.md` 与 `CLAUDE.md`。

## 6. 提交规划

> 轮次按任务独立计数：todo 与 user 各自从 round 1 开始；报告放 `reviews/<task>/round-<N>/`，避免两个任务同号互相覆盖。

| 顺序 | 提交内容 | 说明 |
|------|---------|------|
| 1 | `chore: add dual agent demo baseline` | Task 0：package.json、shared、public 全量绑定、门禁脚本、共享层测试 |
| 2 | `feat(scripts): add review decision gate` | Task 3，第 3 阶段编排者；必须先于任何轮次落地，否则 round 1 无法决策 |
| 3 | `feat(todo): round 1 add todo store` | Task 1，todo 任务第 1 轮 |
| 4 | `docs: add todo round 1 review reports` | 紧随被审 commit（`reviews/todo/round-1/`），`docs/runs/` 记 base/head |
| 5 | `feat(user): round 1 add user management` | Task 2，user 任务第 1 轮 |
| 6 | `docs: add user round 1 review reports` | 紧随被审 commit（`reviews/user/round-1/`） |
| 7 | `fix(user): round 2 address review issues` | 仅当 user round 1 为 FAIL 时存在 |
| 8 | `docs: add user round 2 review reports` | 复审报告紧随修复 commit |
| 9 | `ci: add dual agent demo workflow` | 第 4 阶段 CI 接线 |

每轮 commit 的 subject 含轮次与范围、不含评价性内容，且必须通过根 `commit-msg` 钩子（Conventional Commits，≤ 72 字符）。报告 commit 紧邻其被审的实现 commit，保证"报告 ↔ 代码"可对照（DAR-12）。

## 7. 风险与回滚

| 风险 | 应对 |
|------|------|
| Writer 越界改 `src/shared/` | 路径前缀校验即中止本轮；`git reset --hard <base>` 回滚 |
| 一轮 diff 过大导致审查质量下降 | 按任务拆轮（todo / user）；单轮不超过约 8 个源文件 |
| 纯函数边界设计不足，页面逻辑回流 `app.js` | Reviewer 以 architecture.md 第 8 节函数表逐项核对，缺失即 major |
| 覆盖率门槛导致无意义补测 | 以 TC 表为准，禁止为凑覆盖率新增无断言价值的用例 |
| 预跑与现场演示不一致 | 演示以预跑产物为准，现场实跑标注为可选 |
