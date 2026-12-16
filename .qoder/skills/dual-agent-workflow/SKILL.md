---
name: dual-agent-workflow
description: 在 ai-lab/dual-agent-dev-review-demo 上跑 Writer/Reviewer 双 Agent 闭环。当用户说「跑一轮双 Agent」「Writer 轮」「Reviewer 轮」「复审」「越权校验」「机械决策」，或要求按工作流 v3 实现/审查该项目时使用。
user-invocable: true
allowed-tools: Read, Grep, Glob, Bash, Write, TaskCreate, TaskUpdate
---

# Dual Agent Workflow — Writer / Reviewer 闭环

编排 `ai-lab/dual-agent-dev-review-demo` 的双 Agent 流程。规范 SSOT：`docs/architecture/agent-dev-review-workflow.md`（v3）；本 skill 只做操作编排，规范冲突时以 SSOT 为准并报告差异。

**编排者不判断代码好坏**，只依据 Reviewer 的 JSON 做机械决策；`<task>` ∈ {`user`, `todo`}。

## Usage

```
/dual-agent-workflow <user|todo>            # 跑完整一轮（Writer → 校验 → Reviewer → 决策 → 记录）
/dual-agent-workflow <user|todo> --review   # 只跑 Reviewer 轮（代码已就绪）
/dual-agent-workflow <user|todo> --fix      # 修复轮：按上轮 issues 修 + 复审
```

## 角色边界

| 角色 | 可写 | 只读 | 禁止 |
|------|------|------|------|
| Writer | `src/<task>/`、`tests/<task>/` | spec、`src/shared/`、`public/` | 改 spec / shared / public / `package.json` / `docs/` / `reviews/` / `scripts/` / `.github/`；评审自己的代码 |
| Reviewer | 仅 `reviews/<task>/round-<N>/review-report.{md,json}` | spec、代码、测试、架构文档、脱敏 diff | 改任何源码/测试/配置；读 Writer 的说明、总结或 commit message |
| 编排者 | `docs/runs/`、`scripts/`、`tests/shared/` | 全部 + git 状态 | 改任务业务代码；替 Reviewer 下结论 |

## 流程

1. **确定 base/head**：`base` = 上轮审查的 head（首轮为基线 commit），`head` = 本轮 squash commit。
2. **Writer 轮**（或跳过）：按 `.claude/agents/dual-agent-writer.md` 执行。提交格式 `<type>(<task>): round <N> <范围>`，一轮一个 commit，输出只有文件清单 + hash。
3. **越权校验**（每轮必做）：

```bash
changed=$(git diff --name-only "$base".."$head")
[ -z "$changed" ] && { echo "无改动，本轮无效"; exit 1; }
printf '%s\n' "$changed" | grep -vE '^ai-lab/dual-agent-dev-review-demo/(src/(user|todo)/|tests/(user|todo)/)' && { echo "↑ 越权文件"; exit 1; }
git status --porcelain   # 必须为空
```

> 校验范围必须精确到**本轮 squash commit**（如 `HEAD^..HEAD`）；跨多个 PR 的区间会把他人合并与编排者产物误判为越权。

4. **Reviewer 轮**：按 `.claude/agents/dual-agent-reviewer.md` 执行——复跑测试与覆盖率、读测试代码判断言质量、产出 md + json 双报告，结论必须一致。
5. **机械决策**：

```bash
node scripts/decide.mjs --report reviews/<task>/round-<N>/review-report.json --task <task>
```

| 退出码 | 含义 |
|--------|------|
| 0 | PASS |
| 2 | FAIL |
| 3 | PASS_WITH_NOTES |
| 4 | INVALID（参数/schema 错误） |

6. **落盘运行记录** `docs/runs/<YYYY-MM-DD>-<task>-round-<N>.md`：base/head、越权校验结果、Reviewer 结论、决策器实际输出、人工决定。

## 报告格式要点

顶层字段：`round`、`task`、`base`、`head`、`conclusion`、`requirements`、`issues`、`testResult`、`reviewer`。

- `conclusion` ∈ `PASS` / `PASS_WITH_NOTES` / `FAIL`；`requirements[].status` ∈ `PASS` / `FAIL` / `UNCOVERED`；`issues[].severity` ∈ `blocker` / `major` / `minor`
- `issues[]` 每项必填 `id`、`file`、`line`、`severity`、`inDiff`、`requirement`、`message`、`suggestion`
- `testResult` 必含 `command`、`passed`；`reviewer` 必含 `agent`、`model`

```bash
node scripts/validate-report.mjs reviews/<task>/round-<N>/review-report.json
```

## 硬规则

1. `issues` 中只要有 `blocker` → `conclusion` 必须 `FAIL`。
2. 存在需求 `FAIL` → `conclusion` 不得为 `PASS`；每个非 PASS 需求必须有关联 issue 与 note。
3. `UNCOVERED` 不可降级；`requirements` 必须覆盖 spec 全集（todo R1–R8 / user R1–R9）。
4. `conclusion = PASS` 时不得存在 major/blocker issue。
5. 测试以 **Reviewer 独立复跑**为准，Writer 汇报不构成证据。
6. 修复轮只改报告指出的问题，不得夹带无关改动；修复循环 ≤3 轮，超限或同一 blocker 连续两轮未解决 → 升级人工。
7. 需要改动 `src/shared/`、`public/`、`scripts/` 时停止并请求人工授权。
8. 不得掩盖失败：禁止 `|| true`、`continue-on-error`、跳过用例、削弱断言。

## 已知空隙（如实告知用户）

- 「需求全 PASS + 存在 major」时 `decide.mjs` 会输出 `PASS` 而不拦截 major（规则 5 仅在报告自评 `PASS` 时生效）。此时以报告为准，并提示人工决策。
- 决策器退出码与 v3 第 8 节文档文字不一致，以实现为准。
