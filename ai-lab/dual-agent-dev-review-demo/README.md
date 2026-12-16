# Dual Agent Dev Review Demo

## 项目说明

用 **Writer** 与 **Reviewer** 两个上下文隔离的 Agent 完成「写 → 提交 → 审 → 修 → 复审」闭环：Writer 按冻结 spec 实现代码与测试，Reviewer 独立复跑测试并产出 md（人读）+ json（机器读）双报告，编排者只按 JSON 做机械决策。个人演示项目（#1070）。

**要证明的事**：AI 的产出必须被独立验证才能进主干——权限隔离可用 `git` 复查，审查结论可用规则判定，而不是听 Agent 自述。

## Phase 规划

| 阶段 | 内容 | 状态 |
|------|------|------|
| 1 需求 | 需求、可行性、初始风险 | ✅ Done（#1070） |
| 2 设计 | 架构、测试计划、实施计划 | 未开始 |
| 3 开发 | 被测应用、工作流规范、决策器、预跑 | 未开始 |
| 4 测试 | 单元测试、schema 校验、CI、报红验证 | 未开始 |
| 5 收尾 | 复用文档、root 注册、Wiki | 未开始 |

## 本地验证

> 命令随第 2 阶段实施计划确定后补齐；被测应用计划使用 Node.js 内置模块，零运行时依赖。

```bash
npm test                 # 被测应用单元测试（node --test）
npm start                # 启动被测应用（默认端口 3035）
node scripts/decide.mjs  # 决策器（计划）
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
| 架构（待设计） | `docs/architecture/`（v3 规范将取代 [v2 存档](docs/reference/workflow-v2.md)） |
| 测试计划（待设计） | `docs/qa/test-plan.md` |
| 例会演示稿（草稿） | [docs/guides/meeting-demo-script.md](docs/guides/meeting-demo-script.md) |
