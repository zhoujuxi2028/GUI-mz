# Dual Agent Dev Review Demo

## 项目说明

用 **Writer** 与 **Reviewer** 两个上下文隔离的 Agent 完成「写 → 提交 → 审 → 修 → 复审」闭环：Writer 按冻结 spec 实现代码与测试，Reviewer 独立复跑测试并产出 md（人读）+ json（机器读）双报告，编排者只按 JSON 做机械决策。个人演示项目（#1070）。

**要证明的事**：AI 的产出必须被独立验证才能进主干——权限隔离可用 `git` 复查，审查结论可用规则判定，而不是听 Agent 自述。

## Phase 规划

| 阶段 | 内容 | 状态 |
|------|------|------|
| 1 需求 | 需求、可行性、初始风险 | ✅ Done（#1070） |
| 2 设计 | 技术栈、架构、测试计划、实施计划 | ✅ Done（独立审查 round-3 PASS） |
| 3 开发 | 被测应用、工作流规范、决策器、预跑 | ✅ Done（#1073，82 用例） |
| 4 测试 | 单元测试、schema 校验、CI、报红验证 | ✅ Done（CI #1079；报红验证见 [docs/runs/2026-12-16-stage4-red-verification.md](docs/runs/2026-12-16-stage4-red-verification.md)） |
| 5 收尾 | 复用文档、root 注册、Wiki | ✅ Done（root README/CLAUDE 注册、端口 3035、演示脚本、skill/rule） |

## 技术栈

Node.js（ESM）· **零运行时依赖** · `node:http` 自建路由 · JSON 文件原子写 · `node:test` · 端口 3035。
完整技术栈与硬约束见 [architecture.md](docs/architecture/architecture.md)。

## 本地验证

> 全部命令已可用（零依赖，需 Node ≥ 22.8）。

```bash
npm start                 # 启动被测应用（默认端口 3035）
npm test                  # 全量测试（node --test）
npm run test:coverage     # 覆盖率：全局 + 关键模块单文件（lines 80 / branches 70 / funcs 75）
node scripts/decide.mjs   # 机械决策器（第 3 阶段落地）
```

## 边界声明

- CI **不调用任何模型**，只跑确定性校验：业务测试、`review-report.json` schema、双报告结论一致性、决策器单测（DAR-13）。
- 权限隔离靠子代理工具授权 + 每轮 `git status --porcelain` / `git diff --stat` 事后校验，属"可发现"而非进程级强制；仓库外访问不在范围内（见 [RSK-DAR-001](docs/project-management/risks.md)）。
- 双模型异构按"规范声明 + 平台实际能力"如实表述，不宣称强制路由（[RSK-DAR-002](docs/project-management/risks.md)）。
- 预跑产物（commit 链 + 成对报告）入库，演示默认讲预跑结果；现场实跑为可选加分项。
- 未实现能力（数据范围 SELF / ALL / CUSTOM、密码短信/邮件通知、组织与角色维护等）在 spec 的 Limitations 中逐条列出，演示时不宣称已实现。

## 文档

| 文档 | 路径 |
|------|------|
| 需求 | [docs/project-management/requirements.md](docs/project-management/requirements.md) |
| 风险 | [docs/project-management/risks.md](docs/project-management/risks.md) |
| 演示任务 spec（冻结） | [task-spec.md](docs/project-management/task-spec.md)、[task-user-spec.md](docs/project-management/task-user-spec.md) |
| 技术栈与架构 | [docs/architecture/architecture.md](docs/architecture/architecture.md) |
| 工作流 v3（现行规范） | [docs/architecture/agent-dev-review-workflow.md](docs/architecture/agent-dev-review-workflow.md)（取代 [v2 存档](docs/reference/workflow-v2.md)） |
| 测试计划 | [docs/qa/test-plan.md](docs/qa/test-plan.md) |
| 实施计划 | [docs/project-management/implementation-plan.md](docs/project-management/implementation-plan.md) |
| PoC 记录 | [token 失效链路](docs/poc/poc-01-token-version.md)、[决策规则真值表](docs/poc/poc-02-decision-rules.md) |
| 设计阶段审查报告 | `reviews/design/round-0`~`round-3`（round-0 FAIL → round-3 PASS） |
| 例会演示稿（草稿） | [docs/guides/meeting-demo-script.md](docs/guides/meeting-demo-script.md) |
