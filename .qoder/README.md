# Qoder Assets Index

Qoder 项目级配置索引。仓库通用规则仍以 [`../AGENTS.md`](../AGENTS.md) 和 [`../CLAUDE.md`](../CLAUDE.md) 为准；Qoder 规则与 `AGENTS.md` 冲突时，规则内容优先。

## 资产与关联

| 资产 | 路径 | 触发 / 入口 | 依赖的仓库事实来源 |
|------|------|-------------|--------------------|
| 规则 (Rules) | [`rules/qa-portfolio.md`](rules/qa-portfolio.md) | `always_on`（每轮注入） | `AGENTS.md`、`CLAUDE.md`、`docs/dev-process-checklist.md`、`scripts/check-commit-guard.sh`、`scripts/create-pr.sh` |
| 技能 (Skill) | [`skills/phase-gate/SKILL.md`](skills/phase-gate/SKILL.md) | `/phase-gate <1-5\|name> [project-dir]` | `docs/dev-process-checklist.md`、`docs/process/workaround-tracking.md` |
| 命令 (Command) | [`commands/check-pr-title.md`](commands/check-pr-title.md) | `/check-pr-title "<title>"` | `scripts/check-commit-guard.sh`、`scripts/create-pr.sh` |

## 关联关系

```text
AGENTS.md / CLAUDE.md（通用事实来源）
        │
        ├── .qoder/rules/qa-portfolio.md        常驻硬约束（冲突时优先于 AGENTS.md）
        ├── .qoder/skills/phase-gate/SKILL.md → docs/dev-process-checklist.md
        │                                         scripts/check-commit-guard.sh
        │                                         scripts/create-pr.sh
        └── .qoder/commands/check-pr-title.md  → scripts/check-commit-guard.sh --title
                                                  scripts/create-pr.sh
```

- `skills/phase-gate/` 是 `.claude/skills/phase-gate/SKILL.md` 的 Qoder 对应版本；Claude Code 仍读取 `.claude/`，两者互不影响。
- 索引入口：`AGENTS.md` 的 “Qoder assets” 小节指向本目录，便于未启用 Qoder 自动发现的 Agent 定位这些文件。
- 门禁规则变更时按顺序同步：`docs/dev-process-checklist.md`（SSOT）→ `.qoder/skills/phase-gate/SKILL.md` → `.qoder/rules/qa-portfolio.md`。
- 代码库索引默认排除 `.gitignore` 中的内容（`node_modules/`、`venv/`、缓存与报告产物等），当前无需额外 `.qoderignore`。

## 验证

```bash
bash scripts/check-markdown-links.sh AGENTS.md .qoder/README.md
bash scripts/check-commit-guard.sh --title "docs(qoder): add qoder assets"
```
