# Dual Agent Dev Review Demo — CLAUDE.md

Writer / Reviewer 双 Agent 开发-审查闭环演示（Node.js，零运行时依赖；仅本地执行 Agent，CI 不调 AI）。

## 约定

- **spec 冻结**：`spec.md` 编号需求由人编写，Writer 与 Reviewer 均不得修改；需求变更由人决策后重开一轮
- **权限**：Writer 只写 `src/ tests/`；Reviewer 对二者只读，仅可写 `review-report.md` / `review-report.json`；每轮编排者用 `git status --porcelain` + `git diff --stat` 校验越权，越权即中止该轮并回滚
- **隔离**：Writer 的变更说明、测试摘要、self-review 不得进入 Reviewer 上下文；传给 Reviewer 的 diff 剔除 commit message
- **一轮一 commit**，commit message 只写轮次与变更范围（subject ≤ 72，conventional commits）
- **报告**：md 与 json 结论必须一致；`conclusion` ∈ `PASS` / `PASS_WITH_NOTES` / `FAIL`，`issues[].severity` ∈ `blocker` / `major` / `minor`，`requirements[].status` ∈ `PASS` / `FAIL` / `UNCOVERED`
- **规则不可放宽**：修复循环 ≤ 3 轮，超限升级人工；不得为让 CI 变绿而弱化 schema 或结论一致性校验，禁止 `continue-on-error` / `|| true`
- **运行记录**：每轮结果写入 `docs/runs/`，可追溯
- 5 阶段流程，每阶段结束暂停评审（见根目录 `docs/dev-process-checklist.md`）

## 快速命令

> 随第 2 阶段实施计划确定后补齐。

```bash
npm test                 # 被测应用单元测试（node --test）
npm start                # 启动被测应用（默认端口 3035）
```

## 文档

| 文档 | 用途 |
|------|------|
| `docs/project-management/requirements.md` | REQ-DAR-001，DAR-01~DAR-14 |
| `docs/project-management/risks.md` | 风险登记册与范围外声明 |
| `docs/architecture/` | 工作流规范（角色矩阵、流程、JSON schema、prompt 模板） |
| `docs/qa/test-plan.md` | 测试策略与用例表 |
