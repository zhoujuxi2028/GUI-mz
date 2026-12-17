# Qoder Assets Index

Qoder 项目级配置索引。仓库通用规则仍以 [`../AGENTS.md`](../AGENTS.md) 和 [`../CLAUDE.md`](../CLAUDE.md) 为准；Qoder 规则与 `AGENTS.md` 冲突时，规则内容优先。

## 资产与关联

| 资产 | 路径 | 触发 / 入口 | 依赖的仓库事实来源 |
|------|------|-------------|--------------------|
| 规则 (Rules) | [`rules/qa-portfolio.md`](rules/qa-portfolio.md) | `always_on`（每轮注入） | `AGENTS.md`、`CLAUDE.md`、`docs/dev-process-checklist.md`、`scripts/check-commit-guard.sh`、`scripts/create-pr.sh` |
| 规则 (Rules) | [`rules/dual-agent-demo.md`](rules/dual-agent-demo.md) | `always_on`（**仅** `ai-lab/dual-agent-dev-review-demo/` 适用） | `ai-lab/dual-agent-dev-review-demo/docs/architecture/agent-dev-review-workflow.md`（v3）、`.claude/agents/dual-agent-{writer,reviewer}.md`、`scripts/decide.mjs`、`scripts/validate-report.mjs` |
| 技能 (Skill) | [`skills/phase-gate/SKILL.md`](skills/phase-gate/SKILL.md) | `/phase-gate <1-5\|name> [project-dir]` | `docs/dev-process-checklist.md`、`docs/process/workaround-tracking.md` |
| 技能 (Skill) | [`skills/dual-agent-workflow/SKILL.md`](skills/dual-agent-workflow/SKILL.md) | `/dual-agent-workflow <user\|todo> [--review\|--fix]` | `agent-dev-review-workflow.md`（v3）、`.claude/agents/`、`scripts/decide.mjs`、`scripts/validate-report.mjs` |
| 技能 (Skill) | [`skills/pr-triage/SKILL.md`](skills/pr-triage/SKILL.md) | `/pr-triage <PR 号\|URL> [--diagnose-only]` | `skills/pr-triage/references/failure-patterns.md`、`.claude/agents/pr-ci-triage.md`、`scripts/check-commit-guard.sh`、`scripts/create-pr.sh`、`docs/project-management/defect-tracking/defect-register.md` |
| 技能 (Skill) | [`skills/bugfix/SKILL.md`](skills/bugfix/SKILL.md) | `/bugfix <issue 号\|URL\|问题描述> [--repro-only\|--plan-only]` | `AGENTS.md`（项目测试命令）、`scripts/check-commit-guard.sh`、`scripts/create-pr.sh`、`docs/dev-process-checklist.md`、`docs/project-management/defect-tracking/defect-register.md`、`docs/project-management/postmortems/README.md` |
| 命令 (Command) | [`commands/check-pr-title.md`](commands/check-pr-title.md) | `/check-pr-title "<title>"` | `scripts/check-commit-guard.sh`、`scripts/create-pr.sh` |

## 关联关系

```text
AGENTS.md / CLAUDE.md（通用事实来源）
        │
        ├── .qoder/rules/qa-portfolio.md        常驻硬约束（冲突时优先于 AGENTS.md）
        ├── .qoder/rules/dual-agent-demo.md   → ai-lab/dual-agent-dev-review-demo/docs/architecture/
        │     （仅该项目适用的双 Agent 角色边界与报告硬规则）   agent-dev-review-workflow.md（v3）
        ├── .qoder/skills/phase-gate/SKILL.md → docs/dev-process-checklist.md
        │                                         scripts/check-commit-guard.sh
        │                                         scripts/create-pr.sh
        ├── .qoder/skills/dual-agent-workflow/SKILL.md
        │                                      → scripts/decide.mjs、scripts/validate-report.mjs
        ├── .qoder/skills/pr-triage/SKILL.md   → skills/pr-triage/references/failure-patterns.md
        │                                        .claude/agents/pr-ci-triage.md
        │                                        docs/project-management/defect-tracking/defect-register.md
        ├── .qoder/skills/bugfix/SKILL.md      → AGENTS.md（项目测试命令）、docs/dev-process-checklist.md
        │                                         scripts/check-commit-guard.sh、scripts/create-pr.sh
        └── .qoder/commands/check-pr-title.md  → scripts/check-commit-guard.sh --title
                                                  scripts/create-pr.sh
```

- `skills/phase-gate/` 是 `.claude/skills/phase-gate/SKILL.md` 的 Qoder 对应版本；Claude Code 仍读取 `.claude/`，两者互不影响。
- `skills/dual-agent-workflow/` 与 `.claude/skills/dual-agent-workflow/SKILL.md` 正文保持一致（各保留自身元数据）；双 Agent 流程变更时按 `agent-dev-review-workflow.md`（SSOT）→ 两处 SKILL → `rules/dual-agent-demo.md` 顺序同步。
- `skills/pr-triage/` 的失败模式决策表 `references/failure-patterns.md` 为 SSOT；`.claude/skills/pr-triage/SKILL.md` 为 Claude Code 等价入口（仅子 agent 调用方式不同），子 agent 定义在 `.claude/agents/pr-ci-triage.md`。新增失败模式只改决策表，必要时同步两处 SKILL 正文。
- `skills/bugfix/` 与 `.claude/skills/bugfix/SKILL.md` 正文保持一致（各保留自身元数据）；覆盖「issue / 报错 → 修复 PR → 回溯改进」四步闭环，与 `pr-triage`（已开 PR 的 CI 失败）互补。
- `rules/dual-agent-demo.md` 虽为 `always_on`，但正文首行即声明仅对 `ai-lab/dual-agent-dev-review-demo/` 生效；其余项目仍以 `rules/qa-portfolio.md` 为准。
- 索引入口：`AGENTS.md` 的 “Qoder assets” 小节指向本目录，便于未启用 Qoder 自动发现的 Agent 定位这些文件。
- 门禁规则变更时按顺序同步：`docs/dev-process-checklist.md`（SSOT）→ `.claude/skills/phase-gate/SKILL.md` 与 `.qoder/skills/phase-gate/SKILL.md`（正文保持一致，保留各自元数据）→ `.qoder/rules/qa-portfolio.md`。
- 代码库索引默认排除 `.gitignore` 中的内容（`node_modules/`、`venv/`、缓存与报告产物等），当前无需额外 `.qoderignore`。

## 验证

```bash
bash scripts/check-markdown-links.sh AGENTS.md .qoder/README.md
bash scripts/check-commit-guard.sh --title "docs(qoder): add qoder assets"
```

### Qoder 会话验收

在 Qoder 中打开本仓库并新建会话，逐项记录实际输出：

| 操作 | 通过标准 |
|------|----------|
| 询问当前生效的仓库规则及来源 | 确认加载 `rules/qa-portfolio.md`，识别分支限制、阶段人工评审和中文优先规则 |
| `/check-pr-title "docs(qoder): sync phase-gate checklists"` | 实际运行 Commit Guard，退出码为 0，报告 PASS |
| `/check-pr-title "docs(qoder): sync phase-gate checklists."` | 实际校验失败，指出末尾句号，并验证建议的替代标题 |
| `/phase-gate 5 .` | 先读取流程检查表，逐项报告 PASS/FAIL/MANUAL；不得将未完成项判为通过，不得自动创建或合并 PR |

本地脚本检查不能证明 Qoder 已加载配置；以上项目须以 Qoder 会话实际结果验收。
