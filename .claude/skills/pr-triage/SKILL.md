---
name: pr-triage
description: 诊断并处理本仓库（QA Portfolio）PR 的 CI 失败：拉取失败检查与日志、按失败模式决策表归类根因、查缺陷台账同类历史，实施或建议修复并重跑 CI。当用户说「PR 为什么失败」「帮我看看 #1234 红了」「CI 挂了」「triage PR」「处理 PR 失败」「重跑 Dependabot」，或贴出失败的 PR 链接时使用。
user-invocable: true
argument-hint: <PR 号|URL> [--diagnose-only]
allowed-tools: Read, Grep, Glob, Bash, Agent, Write, Edit, TaskCreate, TaskUpdate
---

# PR Triage — PR CI 失败诊断与处理

诊断本仓库（`zhoujuxi2028/michael-zhou-qa-portfolio`）PR 的 CI 失败，按决策表定位根因，给出或实施修复，触发重跑并验证。失败模式决策表 SSOT：[failure-patterns.md](../../../.qoder/skills/pr-triage/references/failure-patterns.md)（位于 `.qoder/skills/pr-triage/references/`）。

## Usage

```
/pr-triage 1064                       # 诊断 + 修复 + 验证
/pr-triage <PR URL> --diagnose-only   # 只诊断：不改文件、不评论、不合并
```

## 流程

1. **收集失败检查**（仓库根执行）：

   ```bash
   gh pr view <N> --json title,headRefOid,mergeable,state,statusCheckRollup
   gh pr checks <N> --json name,state,link
   ```

   只把**当前 head**（`headRefOid`）对应的最新 run 当作本次失败；同名检查的旧 run 失败是重跑前的残留，先排除。若失败检查全部来自旧 head，或 base 已合并 workflow 改动而新检查未出现，直接走第 7 步重跑，不要误诊。

2. **读失败日志**：
   - 单个 job、报错明显：`gh run view <run-id> --log-failed`，只保留报错行（`ERROR|Error:|FAIL|No matching|Requires-Python|fatal:|AssertionError`）与上下文。
   - 多个 job 或日志 > ~100 行：用 `Agent` 工具调用 `pr-ci-triage` 子 agent（定义在 `.claude/agents/pr-ci-triage.md`）；主会话只接收诊断表，不整段读日志。

3. **归类根因**：对照 [failure-patterns.md](../../../.qoder/skills/pr-triage/references/failure-patterns.md) 的 F1–F10 判定。无匹配就如实写「未命中已知模式」并列出日志证据，不要硬套。

4. **查同类历史**（回答「第几次出现」）：
   - `docs/project-management/defect-tracking/defect-register.md`（§4 Closed Defects、§5 跨项目模式追踪）
   - 个人 notes 仓（本机可访问时）：`/Users/michaelzhou/Documents/github/notes/06-programmar/cicd-defects-log.md`
   - `gh search prs --repo zhoujuxi2028/michael-zhou-qa-portfolio "<关键词>"`、`gh issue list --repo zhoujuxi2028/michael-zhou-qa-portfolio --state all --search "<关键词>"`

5. **修复**（`--diagnose-only` 时跳过）：
   - 永远在新分支（`fix/*`、`docs/*` 等），不在 `main`；改动最小，不做顺手重构。
   - 改 workflow 时同步检查根 `README.md` / `CLAUDE.md` 登记与项目文档描述；改文档时同步运行本地门禁（命令见决策表「本地验证」列）。
   - 提交遵循 Conventional Commits（subject ≤ 72、无结尾句号）；PR 用 `bash scripts/create-pr.sh --title "<title>" --body-file <body.md>` 创建，禁止 `--fill`/`--web`/`--editor`。
   - 涉及 `ai-lab/dual-agent-dev-review-demo/` 时改用 `/dual-agent-workflow`，遵守 `.qoder/rules/dual-agent-demo.md` 的角色边界。

6. **补记台账**（仅当属于缺陷或跨 PR 复发模式，见决策表「台账」列）：
   - portfolio：`defect-register.md` §4 追加 `PDEF-NNN` 行，跨项目模式更新 §5，并追加 §7 变更日志。
   - notes：`06-programmar/cicd-defects-log.md` 追加 `DEF-NNN`；两处互相引用编号（PDEF ↔ DEF）。notes 仓 `main` 有保护，走分支 + PR，只 `git add` 目标文件。
   - 一次性基础设施抖动不记台账，在 PR 说明中写清依据。

7. **重跑与验证**：
   - Dependabot PR：先评论 `@dependabot rebase`；约 2 分钟无响应或需立即重跑 → `gh pr update-branch <N>`（PR #1064 已验证有效）。base 合并 workflow 改动后，必须 update-branch 触发 synchronize 才会用新 workflow。
   - 等待检查：`gh pr checks <N> --watch --interval 10`；全部通过后给出 run 链接。

8. **合并**（默认先征求用户确认）：仅 squash merge（`gh pr merge <N> --squash`）。用户已明确授权「处理完」时按其范围执行；合并后可选 `git switch main && git pull --ff-only`。

## 输出格式

诊断结论用表格给出，结论必须附证据链接（run/job URL）：

| 项 | 内容 |
|----|------|
| PR | #N、标题、当前 head |
| 失败检查 | 检查名 + run 链接 + 关键报错行 |
| 模式 / 根因 | F# + 根因（1–2 句） |
| 同类历史 | 第几次 + PDEF/DEF 编号 + 上次修复 PR |
| 处理 | 已做的改动 / 待用户确认的动作 |
| 验证 | 重跑后的检查结果与 run 链接 |

## 硬规则

1. **禁止掩盖失败**：不写 `|| true`、`continue-on-error`，不跳过用例、不削弱断言、不以 `--collect-only` 作为最终测试命令。
2. **读操作可直接做；共享状态写操作先确认**：评论（`@dependabot rebase`）、`gh pr edit`、force push（`--force-with-lease`）、合并等，除非用户已明确授权该 PR 的完整处理，否则先说明再执行。
3. **只信当前 head 的证据**：区分「当前 head 的失败」与「旧 run 残留」；不凭猜测给结论。
4. **台账双写互链**：PDEF 与 DEF 编号互引；notes 仓只暂存目标文件，不带上无关未提交改动。

## Resources

- [failure-patterns.md](../../../.qoder/skills/pr-triage/references/failure-patterns.md) — F1–F10 失败模式决策表、重跑策略、台账判定
- `.claude/agents/pr-ci-triage.md` — 只读诊断子 agent 定义
