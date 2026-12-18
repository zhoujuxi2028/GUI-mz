# CLAUDE.md - QA Portfolio

Michael Zhou's QA Portfolio - Test automation & DevOps demos.

## Claude Code Guidelines

- **Be concise**: Keep responses and file content brief and to the point
- **No fluff**: Avoid unnecessary explanations, verbose comments, or filler text
- **Tables over prose**: Use tables/lists instead of paragraphs when possible

## ⚠️ Branch Discipline

**CRITICAL: Never work on `main` branch for development, testing, or verification.**

| Phase | 工作内容 | 分支要求 |
|-------|---------|----------|
| 1-5 (需求→收尾) | 代码编写、测试、验证 | ✅ 使用 `feature/*` 分支 |
| 收尾 (PR 合并后) | 文档同步、Wiki 更新 | ✅ main 已合并，可直接更新 |

**Rule**: 
- Stage 3 (开发) → Stage 4 (测试) → Stage 5 (收尾 PR) 都必须在 feature 分支上
- Main 分支仅用于：(1) 接收 PR merge，(2) 生产部署
- 误操作示例：在 main 上 run tests, commit fixes, git merge —abort ❌

**历史教训**: 2026-04-15 在 main 上触发 merge，导致需要回滚到 feature/performance-testing 重新开始 Stage 4 verification

## Worktree Convention

- 默认 worktree 位置：`~/.config/superpowers/worktrees/<repo-name>/`
- 本仓库推荐路径：`~/.config/superpowers/worktrees/michael-zhou-qa-portfolio/`
- 需要隔离开发、测试、设计验证时，优先使用全局 worktree，而不是在仓库内新建 `.worktrees/`

## Development Process（开发流程）

每个新功能/项目遵循 5 阶段流程，**每阶段结束必须暂停等待人工评审**，通过后才能进入下一阶段。

| 阶段 | 活动 | 交付物 | 评审要点 |
|------|------|--------|----------|
| 1. 需求 | Issue 分析、scope 确认、可行性评估 | 需求描述 + 可行性评估 | scope 是否合理、本机环境是否支持 |
| 2. 设计 | 实施计划、架构设计、Plan Review | 实施计划文档 | 架构合理、任务拆分清晰、reviewer 问题已修复 |
| 3. 开发 | TDD 编码、逐步提交 | 代码 + 单元测试 | 代码质量、测试覆盖、commit 规范 |
| 4. 测试 | 本地自测、lint、CI 验证 | 全部测试通过 | lint 通过、所有测试 PASS、CI 绿灯 |
| 5. 收尾 | PR 创建、文档更新、root 注册 | PR merged + 文档同步 | README/CLAUDE.md 更新、Wiki 同步 |

**规则：**
- **每阶段开始时，先对照 checklist 列出本阶段所有交付物**，再逐项完成
- Claude 在每个阶段完成后必须**报告状态并等待确认**，不得自行跳到下一阶段
- 如果评审发现问题，在当前阶段修复后重新评审
- 阶段可根据任务规模简化（小 bugfix 可合并阶段），但需用户同意
- 详见 [Development Process Checklist](docs/dev-process-checklist.md)

## Projects (by Testing Category)

| Category | Project | Key Tech | CLAUDE.md |
|----------|---------|----------|-----------|
| 功能测试 | `projects/functional/iwsva-cypress-e2e/` — IWSVA E2E (116 automated tests, generated per component; 77 documented cases) | Cypress, Page Objects | `iwsva-cypress-e2e/CLAUDE.md` |
| Infra | `infra/cicd-demo/` — DevOps Infrastructure Platform | Terraform, K8S, ArgoCD, Prometheus | `cicd-demo/CLAUDE.md` |
| 功能测试 | `projects/functional/api-testing-demo/` — API testing (316 assertions) | Newman, Postman, json-server | `api-testing-demo/CLAUDE.md` |
| 功能测试 | `projects/functional/playwright-demo/` — Cross-browser E2E (38 tests) | Playwright, TypeScript, axe-core | `playwright-demo/CLAUDE.md` |
| 功能测试 | `projects/functional/selenium-demo/` — Browser automation | Selenium, Python, Allure | `selenium-demo/CLAUDE.md` |
| 功能测试 | `projects/functional/robot-framework-demo/` — Pabot + Selenium Grid + Rebot (9 tests) | Robot Framework, Pabot, Selenium Grid | `robot-framework-demo/CLAUDE.md` |
| 安全测试 | `projects/security/security-testing-demo/` — Security (~185 tests, OWASP Top 10) | Pytest, OWASP ZAP, Nessus, SQLMap | `security-testing-demo/CLAUDE.md` |
| 数据库测试 | `projects/database/sql-testing-demo/` — SQL & PL/pgSQL (32 tests: CRUD + queries + constraints + procedures + transactions) | PostgreSQL, psycopg3, testcontainers, pytest | — |
| 平台测试 | `projects/platform/sid-iam-testing-platform/` — IAM + Data + AI Agent (168 source-counted pytest cases: 143 domain + 25 contract) | Python, Pytest, FastAPI, networkx | `sid-iam-testing-platform/CLAUDE.md` |
| 平台测试 | `projects/platform/microservice-testing-platform/` — Microservice (138 tests, 5 layers) | Node.js, Express, Jest, Redis, k6 | `microservice-testing-platform/CLAUDE.md` |
| 性能测试 | `projects/platform/performance-testing-platform/` — k6 + JMeter dual-engine (358 unit + 71 integration + 13 k6 / 5 JMeter scripts) | k6, JMeter, Express, Grafana, InfluxDB | `performance-testing-platform/CLAUDE.md` |
| 稳定性测试 | `infra/k8s-auto-testing-platform/` — K8S HPA + Chaos (42 tests) | Python, Pytest, Chaos Mesh | `k8s-auto-testing-platform/CLAUDE.md` |
| **AI 测试** | `ai-lab/ai-testing-platform/` — AI-Powered Testing Platform (248 tests) | Python, Pytest, Rule Engine | `ai-testing-platform/CLAUDE.md` |
| AI 测试 | `ai-lab/vibe-testing-demo/` — Vibe Testing：意图 → AI 生成 + 自愈 E2E（7 生成 + 7 自愈，AST 守卫 + 7 组精确变异门禁） | Playwright, TypeScript, Copilot CLI, Playwright MCP | `vibe-testing-demo/CLAUDE.md` |
| AI 测试 | `ai-lab/dual-agent-dev-review-demo/` — Writer/Reviewer 双 Agent 开发-审查闭环：独立复审 + JSON 机械决策 + 强约束实测（82 用例，零依赖，CI 不调 AI） | Node.js ESM, `node:test`, zero deps | `dual-agent-dev-review-demo/CLAUDE.md` |
| AI 测试 | `ai-lab/llm-agent-tutorial/` — LLM Agent Engineering Tutorial (42 offline + 2 integration) | Python, OpenAI-compatible API | `llm-agent-tutorial/CLAUDE.md` |
| 集成测试 | `projects/automotive/ivi-integration-lab/` — IVI 车载集成验证实验室 (65 tests: unit + smoke + integration + regression) | Python, pytest, python-can, cantools | `ivi-integration-lab/CLAUDE.md` |
| 集成测试 | `projects/automotive/diagnostics-log-triage-lab/` — 汽车诊断与 AI 日志分流实验室 (167 tests: 163 unit + 4 integration) | Python, pytest, scikit-learn, FastAPI | `diagnostics-log-triage-lab/CLAUDE.md` |
| **多媒体测试** | `projects/multimedia/av-testing-demo/` — 音视频规格断言 + 音频ASDR + PSNR/SSIM + 多编码对比 + 帧diff可视化 (19 tests) | Python, pytest, ffmpeg (imageio-ffmpeg) | `av-testing-demo/CLAUDE.md` |
| **代码级质量** | `projects/quality/static-analysis-coverage-lab/` — 静态分析闭环（基线/豁免/增量门禁）+ 语句/分支/MC-DC 覆盖率（21 用例，full 100% / partial 缺口）+ 增量覆盖率 / 变异测试 / SARIF | C, clang, llvm-cov, cppcheck | — |

> **Quick Commands**: 各项目的安装、运行、测试命令详见对应子项目 `CLAUDE.md`。

## Standard docs/ Template

```
docs/
├── architecture/           # ARCHITECTURE.md, design decisions, API specs
├── qa/                     # test-plan, test-cases/, rtm, reports/
├── project-management/     # WBS.md, ISSUES.md, requirements, defects
└── guides/                 # FAQ, troubleshooting, learning guides (optional)
```

## Virtual Environment (Python Projects)

```bash
python3 -m venv venv && source venv/bin/activate
```

## Port Allocation

避免跨项目端口冲突，所有项目端口统一分配如下：

| 端口 | 项目 | 服务 |
|------|------|------|
| 3000 | performance-testing-platform | Target API |
| 3001 | api-testing-demo | json-server |
| 3002 | api-testing-demo (staging) | json-server |
| 3003-3005 | microservice-testing-platform | Order / Inventory / Payment |
| 3010 | performance-testing-platform | Grafana |
| 3020 | k8s-auto-testing-platform | Grafana (K8S) |
| 3030 | diagnostics-log-triage-lab | Triage API（`make serve`） |
| 3035 | dual-agent-dev-review-demo | 用户管理演示（`npm start`） |
| 6379 | microservice-testing-platform | Redis |
| 8080 | k8s-auto-testing-platform | Test App |
| 8086 | performance-testing-platform | InfluxDB |
| 3100 | security-testing-demo | Juice Shop |
| 8090 | security-testing-demo | OWASP ZAP |
| 8443 | selenium-demo / iwsva-cypress-e2e | IWSVA |
| 9090 | cicd-demo / k8s | Prometheus |
| 9390-9392 | security-testing-demo | OpenVAS |

## Git Workflow

- **Default branch**: `main`
- **Commit Convention**: 详见 [GIT-COMMIT-CONVENTION.md](docs/GIT-COMMIT-CONVENTION.md) - 格式统一、issue 关联、Copilot 署名
- **Conventional Commits Format**: `<type>(<scope>): <subject> [#issue]`

### ⚠️ Commit Subject 长度硬上限：72 字符（Cloud Agent 必读）

**合并策略（PDEF-031 / #981）**：仓库**仅允许 squash merge**，squash commit 标题 = **PR 标题**。`Commit Guard` 对所有 PR 校验 PR 标题（格式 / ≤ 72 / 无句号）；`copilot/*` 分支跳过逐 commit 校验（`Initial plan` 等平台自动 commit 不再阻塞），其他分支仍逐 commit 校验。**Copilot PR 标题不合规时，直接改 PR 标题即可重跑，无需 force-push。**

**创建 PR（PDEF-034 / #1020）**：一律用 `bash scripts/create-pr.sh --title "<PR 标题>" ...`（参数与 `gh pr create` 相同；先预检标题，拒绝 `--fill` / `--web` / `--editor` 和缺少标题），**不要用网页 *Compare & pull request* 按钮**（多 commit 时默认标题是分支名）。如果已在网页创建，Commit Guard 会在打开 PR 时从 commit subject 中选一个合规的自动改为标题并留言；没有合规 subject 时仍报红，需手动改。

**改 PR 标题（PDEF-032 / #1001）**：`gh pr edit --title` 前**必须**先跑 `bash scripts/check-commit-guard.sh --title "<PR 标题>"`，通过后再修改。改标题后重跑由 `edited` 事件触发的 run；**不要 rerun 旧 run**——rerun 沿用旧事件里的旧标题，会再次失败，并因 concurrency 取消新 run。

`Commit Guard` workflow 强制校验 subject ≤ 72 字符，违规直接 PR 红灯阻塞合并。

| 提交路径 | 是否触发 Husky 客户端防线 | 兜底 |
|----------|---------------------------|------|
| 本地 `git push` | ✅ `.husky/pre-push` 自动跑 `scripts/check-commit-guard.sh` | CI |
| `bash scripts/create-pr.sh` | ✅ 创建前自动预检标题（#1020） | CI |
| 网页创建 PR | ❌ 无本地检查 | CI：打开时自动修正标题（#1020），无合规 subject 时报红 |
| 改 PR 标题（`gh pr edit --title` / 网页） | ❌ 无钩子，须手动跑 `scripts/check-commit-guard.sh --title` | CI |
| **Cloud Agent `report_progress`** | ❌ **不经过 Husky，客户端防线全部失效** | 仅 CI 事后拦截 |

**Cloud Agent 提交规则（防 PDEF-003 / DEF-022 复发）**：

1. **拟稿即心算字符数**：`<type>(<scope>): <subject> (#issue)` 中 type+scope+`(#NNN)` 通常占 18-22 字符；**描述空间 ≤ 50 字符**
2. **超长信号词**：subject 含 "align / update / refactor + 多个名词列表 + (#issue)" 时几乎必超 72，必须缩写
3. **常用安全模板**：
   - `docs(<scope>): sync workflow names (#NNN)`（≤ 45）
   - `fix(<scope>): <动词> <对象> (#NNN)`（≤ 50）
   - 避免在 subject 罗列 ≥ 2 个工作流/文件名，搬到 body 描述
4. **本地校验等价命令**（Agent 在 bash 中可直接验证拟稿 subject）：
   ```bash
   SUBJECT="docs(readme): sync workflow table (#242)"
   echo "len=${#SUBJECT}"   # 必须 ≤ 72
   ```
5. **失败后**：受 `report_progress` patch-id 去重限制，Agent **无法**通过 filter-branch + push 重写已推送的违规 commit；必须由仓库维护者 squash-merge 或本地 force-push。预防优先于补救。

参考：[PDEF-003 RCA](docs/project-management/postmortems/RCA-2026-05-25-PDEF-003-commit-subject-length.md)、[PDEF-032 RCA](docs/project-management/postmortems/RCA-2026-12-05-PDEF-032-pr-title-length.md)、[DEF-022](projects/platform/performance-testing-platform/docs/qa/defects/register.md)、[`scripts/check-commit-guard.sh`](scripts/check-commit-guard.sh)

### Branch Prefix Convention

已用合法前缀（**新增前缀须同步更新 `projects/platform/performance-testing-platform/tests/unit/scripts/stage4-selftest-fast.bats` 白名单**，参见 DEF-023 RCA）：

| 前缀 | 用途 |
|------|------|
| `feature/` | 新功能 |
| `fix/` | Bug 修复 |
| `docs/` | 文档更新 |
| `copilot/` | Cloud Agent / Copilot 自动分支 |
| `hotfix/` | 紧急修复 |

### Feature Branches

所有已合并分支均已从 `main` 发出并合回，当前无活跃 feature 分支。

### Dependabot PR 处理规则（防 PDEF-007 复发）

Dependabot PR CI 报红时，按以下流程排查，**不要直接关闭**：

| 步骤 | 操作 |
|------|------|
| 1. 判断报错类型 | breaking change（ESLint major 等）→ 关闭并备注；lockfile 同步错误 → 进入步骤 1a；文档/检查缺口 → 修复后继续 |
| 1a. 修复 lockfile | `npm ci` 报 `Missing from lock file`（PDEF-008）→ 在 Dependabot 分支上运行 `npm install --package-lock-only` 重新生成 lockfile，commit 并 push |
| 2. 触发 rebase | PR 评论 `@dependabot rebase`，等待分支更新（通常 1-5 分钟） |
| 3. **确认 rebase 包含最新 main** | `git log origin/<dependabot-branch> -1` 的父提交应晚于你的修复合并时间 |
| 4. 若 rebase 早于修复 | 再次评论 `@dependabot rebase`（时间竞态，见 PDEF-007 RCA） |
| 5. CI 全绿后合并 | `gh pr merge <N> --squash` |

> ⚠️ `@dependabot rebase` 是**异步**操作，完成时间不可控。修复合并后若 PR 仍报错，先检查分支父提交时间戳，再决定是否需要二次 rebase。

### Native 依赖升级额外检查（防 DEF-024 复发）

含 native 二进制的包（`better-sqlite3`、`canvas`、`bcrypt`、`sharp` 等）在 macOS 本地测试通过 ≠ Linux CI 安全。

| 步骤 | 操作 |
|------|------|
| 识别 native 依赖 | 检查 `package.json` 中是否含 `.node` binding 或 `node-pre-gyp` |
| 本地 Linux 验证 | 运行 `bash scripts/test-linux.sh`（Docker + Ubuntu 24.04 + Node.js 18） |
| 版本固定 | native 依赖使用精确版本（无 `^`），例：`"better-sqlite3": "12.11.1"` |
| CI 全绿才合并 | Dependabot native 包 PR 必须 **Performance Testing / Unit Tests** 全绿才能合并 |

> **DEF-024 教训**：PR #561 将 `better-sqlite3` 从 v12 升至 v13，Linux 二进制在 Ubuntu 24.04 触发 SIGSEGV，macOS 本地无法复现。修复：降回 v12 并精确锁定；`scripts/test-linux.sh` 用于本地预验证。

## GitHub Actions

All workflows are in root `.github/workflows/` (GitHub ignores subdirectory workflows).

| Workflow | Project | Purpose |
|----------|---------|---------|
| `ai-testing-ci.yml` | ai-testing-platform | AI Testing CI: code quality + unit tests (223 run, 25 LLM deselected) + coverage gates (total ≥ 85%, RAG/Vision ≥ 80%) |
| `api-testing-ci.yml` | api-testing-demo | Validate collections → Newman tests (316 assertions) |
| `microservice-ci.yml` | microservice-testing-platform | Microservice Testing CI: code quality + unit/contract/integration/e2e/observability tests (138 tests) |
| `robot-framework-ci.yml` | robot-framework-demo | Robot Framework / Pabot parallel + Selenium Grid + Rebot merge (9 tests) |
| `cicd-demo-pr.yml` | cicd-demo | PR Gate: lint + unit/contract tests + Docker build + quick security scan |
| `cicd-demo-deploy.yml` | cicd-demo | Deploy Pipeline: Helm package + SBOM + Newman image push to ACR → staging (auto) → smoke test → production (manual approval) |
| `cicd-demo-terraform.yml` | cicd-demo | Terraform CI: fmt-check + validate + Trivy IaC security scan + tf-gate |
| `k8s-ci.yml` | k8s-auto-testing-platform | K8S Testing CI: code quality, unit tests, integration |
| `performance-ci.yml` | performance-testing-platform | Performance Testing CI: lint → unit + integration tests → k6 + JMeter smoke gate |
| `nightly-soak.yml` | performance-testing-platform | Performance / Nightly: soak-short daily + capacity weekly, artifact retention 30 days |
| `security-tests.yml` | security-testing-demo | Security / Tests: DVWA, Juice Shop, ZAP, OWASP Top 10 |
| `sid-iam-ci.yml` | sid-iam-testing-platform | SID IAM CI: code quality, unit tests, integration |
| `sql-testing-demo-ci.yml` | sql-testing-demo | SQL Testing Demo CI: ruff format → unit tests → integration tests (32 tests) |
| `ivi-integration-ci.yml` | ivi-integration-lab | IVI Integration Lab CI: lint → unit tests (43) → smoke → integration → regression (65 tests total, Python 3.11/3.12 matrix) |
| `diag-log-triage-ci.yml` | diagnostics-log-triage-lab | Diagnostics Log Triage CI: code quality ∥ unit tests (163, coverage ≥ 85%) → integration (eval thresholds + adversarial) → demo (Python via .python-version) |
| `av-testing-ci.yml` | av-testing-demo | AV Testing Demo CI: unit tests (19, bundled ffmpeg via imageio-ffmpeg) |
| `llm-agent-tutorial-ci.yml` | llm-agent-tutorial | LLM Agent Tutorial CI: ruff → offline unit tests (42, coverage ≥ 80%), integration deselected, no secrets |
| `llm-agent-integration.yml` | llm-agent-tutorial | LLM Agent Tutorial / Weekly Integration: real-LLM integration tests (2) weekly + manual, environment `llm-integration` (main only), failure → auto Issue |
| `static-analysis-ci.yml` | static-analysis-coverage-lab | Static Analysis & Coverage CI: 严格告警 + 基线/豁免门禁 + 行/分支/MC-DC + 增量覆盖率（clang/llvm 18 固定版本），变异测试 + SARIF 上传 Code Scanning，partial 缺口守护，门禁自测（6 场景注入）、规则映射（CWE / CERT / MISRA）、版本回归（releases/ 基线比对） |
| `vibe-testing-ci.yml` | vibe-testing-demo | Vibe Testing CI：基线 + 覆盖率 + 生成用例 v1 (7) + 7 组精确变异 + 断言守卫 + 自愈 v2 (7)，不调用 AI |
| `dual-agent-dev-review-demo-ci.yml` | dual-agent-dev-review-demo | Dual Agent Dev Review Demo CI: 全量单元测试 (82) + 覆盖率双口径门禁 + 审查报告 schema/一致性校验 + 机械决策（零依赖，不调用 AI） |
| `playwright-ci.yml` | playwright-demo | Playwright Demo CI: E2E/API/visual/a11y on Chromium (38 tests) |
| `docker-tests.yml` | cicd-demo | CICD Demo / Docker Nightly: Cypress + Newman in containers |
| `codeql-analysis.yml` | repository (JS+Python) | CodeQL Analysis: 代码语义漏洞扫描 (XSS, SQLi, path traversal) |
| `security-scan.yml` | cicd-demo | Security / Scan: Trivy fs + Docker + IaC + npm audit → SARIF |
| `repo-meta-ci.yml` | repository root | PR 级轻量 lint（docs / workflow / JSON / shell / Markdown links）+ actionlint 语义检查 |
| `commit-guard.yml` | repository | PR 标题 + Conventional Commits 格式校验（`copilot/*` 仅校验标题；打开 PR 时不合规标题自动改为合规的 commit subject）+ secret scan CI 兜底 |
| `setup-labels.yml` | repository | 手动触发：一键创建/更新 18 个 `proj:xxx` labels |
| `copilot-setup-steps.yml` | repository | 预热 Node.js/Python 依赖缓存供 Copilot 使用 |

### CI Job Naming Convention

- workflow 名使用 `<Project> CI`
- job id 使用稳定 kebab-case，测试 job 统一为 `unit-tests`
- job 显示名使用 `<Project> / <Stage>`，例如 `Performance Testing / Unit Tests`
- 修改 check 名称后，需同步清理 branch protection / rulesets 中的历史 required checks（如 `Unit-Tests`、`unit-test`）

## Pre-commit Checklist

### 通用（含 Markdown 文件变更时）

```bash
bash scripts/check-markdown-links.sh   # 检查变更的 .md 文件相对路径
```

### 变更 `.github/workflows/*.yml` 时

```bash
git diff --name-only origin/main...HEAD > /tmp/changed-files.txt
bash scripts/check-workflow-doc-sync.sh /tmp/changed-files.txt
rm /tmp/changed-files.txt
```

> pre-push hook 已自动执行此检查（PDEF-006 修复后）。手动运行用于本地提前验证。

### Python Projects

```bash
source venv/bin/activate && cd <project-dir>
black --check src/ tests/
isort --check-only src/ tests/
flake8 src/ tests/ --max-line-length=120 --extend-ignore=E203
pytest tests/ -v -m "not integration"
```

### Node.js Projects

```bash
cd <project-dir>
npx eslint . || true
npx prettier --check 'src/**/*.js' 'tests/**/*.js' 'scripts/**/*.js'
npm test
```

### Python 项目
```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pytest tests/ -v
```

## 文档与约定
- 项目说明看各子项目 `README.md` / `CLAUDE.md`
- 文档索引见 `docs/README.md`
- 标签策略见 `docs/guides/label-strategy.md`
- 详细复盘见 `docs/project-management/postmortems/`
- workaround 规则见 `docs/guides/workaround-tracking.md`
- 常见坑：新增依赖要同步依赖文件；新增 marker 要更新 `pytest.ini`；CI 写文件前先 `mkdir -p`
- 修改 CI 时先本地验证，避免 `|| true` 或 `continue-on-error` 掩盖失败
