# PR CI 失败模式决策表（F1–F10）

按「失败检查名 + 日志关键词」定位模式；多模式同时命中时按 F1 → F10 顺序先处理根因。检查名以当前 `.github/workflows/*.yml` 为准。

| ID | 失败检查 / 日志特征 | 常见根因 | 修复动作 | 本地验证 | 台账参考 |
|----|--------------------|----------|----------|----------|----------|
| F1 Python 依赖 `Requires-Python` 冲突 | `pip install` 阶段日志：`ERROR: ... Requires-Python >=3.x` 或 `No matching distribution found for <pkg>` | workflow 硬编码 `python-version`（含 matrix）低于依赖最低要求；项目已有 `.python-version` 但 workflow 未读取 | workflow 各 job（lint / unit / integration）统一改为 `python-version-file: <project>/.python-version`，删除硬编码 matrix；若依赖要求高于 `.python-version` 则同步升级 `.python-version` 与相关文档（根 `README.md` / `CLAUDE.md` / `AGENTS.md`、项目 `CLAUDE.md`、requirements / risks / test-plan） | `actionlint .github/workflows/<wf>.yml`；workflow 改动后 `bash scripts/check-workflow-doc-sync.sh`；本地按项目命令跑通（见 AGENTS.md 项目表） | PDEF-035、PDEF-018；notes DEF-002 / DEF-003；决策表示例见文末 |
| F2 Commit Guard（PR 标题 / commit subject） | `Conventional Commits (subject rules)` 或 `Commit Guard` 失败 | subject >72 字符、结尾 `.` / `。`、type/scope 不合规；Dependabot 自动生成 message 常 75–80 字符 | PR 标题：`bash scripts/check-commit-guard.sh --title "<新标题>"` 通过后 `gh pr edit <N> --title "<新标题>"`，等新的 `edited` run（**不要重跑旧 run**）。Dependabot 分支 commit 超长：checkout 分支 → `git reset --soft` 压成短 message 重新提交 → `--force-with-lease`（先确认）；预防：`.github/dependabot.yml` 配 `commit-message.prefix` | `bash scripts/check-commit-guard.sh --title "<title>"` 退出码 0 | notes DEF-001 |
| F3 Markdown 链接 | link check 报 broken link / 相对链接不存在 | 相对路径写错、文件移动后未改引用、锚点不匹配 | 修正相对路径或锚点 | `bash scripts/check-markdown-links.sh <changed .md...>` | — |
| F4 workflow-doc 同步 | workflow-doc sync 失败：`.github/workflows/<name>.yml` 未注册 | 新增 / 重命名 workflow 未登记，或只登记了一处 | 在根 `README.md` **和** `CLAUDE.md` 同时登记 exact filename | `git diff --name-only origin/main...HEAD > /tmp/changed-files.txt && bash scripts/check-workflow-doc-sync.sh /tmp/changed-files.txt` | — |
| F5 Secret Scan (PR diff) | `Secret Scan (PR diff)` 命中 | diff 中出现密钥 / 令牌；或占位符未进 allowlist | 真实密钥：移除并提示用户轮换；确认无害的占位符：加入 `.secretsallow`（先确认） | 审阅 `git diff origin/main...HEAD`，本地重跑 pre-commit secret scan | — |
| F6 YAML / workflow 语法 | `Husky Hooks Syntax` 失败、actionlint 报错、`Invalid workflow file` | YAML 缩进、`${{ }}` 表达式错误；移除 matrix 后仍残留 `matrix.*` 引用 | 修正语法与失效引用 | `actionlint .github/workflows/<wf>.yml` | — |
| F7 单测 / 集成 / 覆盖率真实失败 | 项目测试 job `FAILED`、断言失败、coverage gate 不达标 | 代码或依赖升级导致回归（Dependabot bump 常见） | 读首个失败用例与堆栈，按根 `CLAUDE.md` / `AGENTS.md` 项目命令本地复现；修代码或测试（不得削弱断言）；依赖升级不兼容且无法修 → 结合 F1 处理或如实报告阻塞 | 项目测试命令（`make test`、`pytest tests/ -v`、`npm test` 等） | 复发模式才记 |
| F8 SKIPPED / 缺少新检查 | `Integration` 等显示 SKIPPED，或新 workflow 检查未出现 | ① `needs:` 上游 job 失败被跳过；② base 已合并 workflow 改动但 PR 未同步，旧 run 残留 | ① 先按上游失败模式处理；② `gh pr update-branch <N>` 触发 synchronize，让 PR 使用 base 的新 workflow | `gh pr checks <N>` 确认新 run 来自当前 head | — |
| F9 原生依赖 / 平台差异 | Linux runner 上 `better-sqlite3`、`bcrypt`、`sharp`、`canvas` 构建 / 加载失败，macOS 本地正常 | 原生依赖版本未精确锁定（用了 `^`）或平台二进制不兼容 | 改为精确版本；按根 `CLAUDE.md` 的 Dependabot 分流流程处理 | `bash projects/platform/performance-testing-platform/scripts/test-linux.sh` | — |
| F10 Flaky / 基础设施 | runner 超时、网络拉取失败、5xx、checkout 中断 | 临时基础设施问题或高频不稳定 | 先确认是否同 job 重跑可过：`gh run rerun <run-id> --failed`（一次为准）；重复出现按真实问题排查并记台账 | 重跑后的 run 链接 | 复发才记 |

## 重跑策略

- **base 合并了 workflow 改动**：PR 必须 `gh pr update-branch <N>` 触发 synchronize，新 workflow 才会生效（PR #1064 已验证）。
- **Dependabot PR**：先评论 `@dependabot rebase`；约 2 分钟无响应或需立即重跑 → 直接 `gh pr update-branch <N>`。
- **改了 PR 标题**：等待新的 `edited` run，不重跑旧 run。
- **同一失败重跑一次仍失败**：停止盲目重跑，按 F1–F10 定位根因。

## 台账判定

| 情况 | 动作 |
|------|------|
| 跨项目 / 跨季度复发（同类第 N 次） | portfolio `defect-register.md` 记 `PDEF-NNN`（§4）+ 更新 §5 模式追踪 + §7 变更日志；notes `cicd-defects-log.md` 记 `DEF-NNN`，两处互引编号 |
| 单项目一次性缺陷，但有预防动作 | 至少记 portfolio PDEF；notes 视是否个人长期跟踪决定 |
| runner 抖动、网络超时等一次性事件 | 不记台账，在 PR 说明或诊断结论中写明依据 |

## 决策表示例（PR #1064，2026-12-17）

1. 失败检查：`Diagnostics Log Triage / Unit Tests (3.11)` → `pip install` 日志 `Requires-Python >=3.12` / `No matching distribution found for scikit-learn==1.10.0` → 命中 **F1**。
2. 同类历史：`defect-register.md` §5「CI Python 版本落后于依赖 `Requires-Python`」已 2 次（#736、#824/DEF-002），本次第 3 次 → 记 **PDEF-035** + **DEF-003**，补记 #736 到 DEF-002。
3. 修复：`diag-log-triage-ci.yml` 三个 job 改读 `python-version-file: projects/automotive/diagnostics-log-triage-lab/.python-version`（3.13）→ PR #1092 合并。
4. 重跑：`gh pr update-branch 1064` → `Code Quality` / `Unit Tests` / `Integration` 全通过 → squash 合并。
