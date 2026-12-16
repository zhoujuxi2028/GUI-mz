---
trigger: always_on
---

# Dual Agent Demo — Rules

适用范围：**仅当任务涉及 `ai-lab/dual-agent-dev-review-demo/` 时适用**；其余路径以 `rules/qa-portfolio.md` 与 `AGENTS.md` 为准。规范 SSOT：`ai-lab/dual-agent-dev-review-demo/docs/architecture/agent-dev-review-workflow.md`（v3）。

## 角色边界（越界即本轮作废）

- Writer 只可写 `src/<task>/`、`tests/<task>/`；`<task>` ∈ {`user`, `todo`}。
- Writer 禁止改：`src/shared/`、`public/`、`package.json`、`docs/`、`reviews/`、`scripts/`、`.github/`、spec。
- Reviewer 只可写 `reviews/<task>/round-<N>/review-report.md` 与 `.json`；禁止改任何源码、测试、配置。
- 编排者不改 `src/<task>/`、`tests/<task>/`；不替 Reviewer 下结论。
- Writer 不评审自己的代码；Reviewer 不读 Writer 的说明、总结或 commit message（禁 `git log` / `git show`）。

## 报告与轮次

- 报告落盘 `reviews/<task>/round-<N>/`，轮次按任务独立计数，todo / user 均从 round 1 开始。
- 每轮必须写运行记录 `docs/runs/<YYYY-MM-DD>-<task>-round-<N>.md`。
- md 必须含 `> conclusion: <PASS|PASS_WITH_NOTES|FAIL>`，且与 json 结论一致。
- json 必填：`round`、`task`、`base`、`head`、`conclusion`、`requirements`、`issues`、`testResult`、`reviewer`。
- `requirements` 必须覆盖 spec 全集（todo R1–R8、user R1–R9），缺项不得静默省略。

## 硬规则

1. 存在 `blocker` → `conclusion` 必须 `FAIL`。
2. 存在需求 `FAIL` → 不得 `PASS`；每个非 PASS 需求必须有关联 issue 与 note。
3. `UNCOVERED` 不可降级。
4. `conclusion = PASS` 时不得存在 major/blocker issue。
5. 测试结果以 Reviewer 独立复跑为准，不采信 Writer 汇报。
6. 修复循环 ≤3 轮；同一 blocker 连续两轮未解决 → 升级人工。
7. 禁止 `|| true`、`continue-on-error`、跳过用例、削弱断言等任何掩盖失败的手段。

## 命令与校验

- 单任务测试：`node --test tests/<task>/`；全量：`node --test tests/`；覆盖率：`npm run test:coverage`（全局与关键模块单文件双口径）。
- 报告校验：`node scripts/validate-report.mjs reviews/<task>/round-<N>/review-report.json`。
- 机械决策：`node scripts/decide.mjs --report <json> --task <task>`（退出码 0=PASS、2=FAIL、3=PASS_WITH_NOTES、4=INVALID，以实现为准）。
- 越权校验必须以**本轮 squash commit** 为范围（如 `HEAD^..HEAD`），跨多 PR 区间会产生假阳性。
- 已知空隙：「需求全 PASS + 存在 major」时决策器输出 `PASS` 而不拦截 major，须由人复核。

## 提交规范

- 一轮一个 commit，格式 `<type>(<task>): round <N> <变更范围>`，subject ≤ 72 字符、无结尾句号。
- commit message 禁止写自我评价、测试通过率或结论（防止污染 Reviewer 上下文）。

## 人工授权点

- 改动 `src/shared/`、`public/`、`scripts/`、`docs/`：先停止并请求授权，由人决定是否开新一轮。
- 需求变更：更新 spec 的变更记录并开新一轮，两个 Agent 都不得自行修改 spec。
- 遗留 major / 是否接受 `PASS_WITH_NOTES`：由人拍板。
