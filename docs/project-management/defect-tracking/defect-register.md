# Portfolio 缺陷登记主表（Defect & Waiver Register）

> **范围:** Portfolio 跨项目缺陷 + 仓库级（CI/CD、文档、流程）问题  
> **维护规则:** 每次 Issue 状态变化 24h 内同步；Closed 行保留历史，永不删除  
> **制度文档:** [README.md](README.md) | [waiver-policy.md](waiver-policy.md)  
> **项目级登记表:** 见末尾"项目级登记入口"

---

## 1. 严重度速查

| 级别 | Gate 影响 | 必须 RCA? | 可 Waiver? |
|------|-----------|-----------|------------|
| P0 / Critical | 立即 BLOCKED | ✅ | ❌ |
| P1 / High | Blocking 时 BLOCKED | ✅ | 仅非核心场景 |
| P2 / Medium | 不阻塞 | 可选 | ✅ |
| P3 / Low | 不阻塞 | 否 | ✅ |

定义详情见 [README.md §3](README.md#3-严重度定义portfolio-统一)。

---

## 2. 活跃缺陷登记表（Active Defects）

> 跨项目或仓库级问题。项目内缺陷优先登记在项目级表，重大或跨项目影响的同步登记本表。

| Defect ID | GitHub Issue | 标题摘要 | 项目 / 范围 | 严重度 | Blocking? | 发现日期 | 状态 | 关联 Waiver | 关联 RCA / Postmortem |
|-----------|--------------|----------|-------------|--------|-----------|----------|------|-------------|------------------------|
| _(暂无 Portfolio 级活跃缺陷)_ | | | | | | | | | |

> 已存在的项目级活跃缺陷请见对应项目登记表（见第 6 节"项目级登记入口"）。
>
> **2026-04-27 关注：** `performance-testing-platform/DEF-011`（PR #232 stage4 bats 硬编码路径）属于项目内缺陷，仅阻塞 PR #232 CI；未跨项目，按制度不入 Portfolio 活跃表，仅在此提示并由项目级登记表跟踪闭环。

---

## 3. Waiver 登记表（Active Waivers）

> 仅 P1 非核心 / P2 / P3 可申请 Waiver；P0 不得 Waiver。审批流程见 [waiver-policy.md](waiver-policy.md)。

| Waiver ID | 关联 Defect | 关联 Issue | 项目 / 范围 | 豁免理由 | 风险评估 | 审批人 | 审批日期 | 有效期 | 状态 |
|-----------|-------------|------------|-------------|----------|----------|--------|----------|--------|------|
| _(暂无 Portfolio 级 Waiver)_ | | | | | | | | | |

---

## 4. 已关闭缺陷历史（Closed Defects）

> Closed 行**永不删除**，供审计追溯。

| Defect ID | GitHub Issue | 标题摘要 | 项目 / 范围 | 严重度 | 关闭日期 | 关闭方式 | 关联 Commit / PR |
|-----------|--------------|----------|-------------|--------|----------|----------|-------------------|
| PDEF-001 | N/A | `defect-register.md` 指向 `performance-testing-platform/docs/qa/defect-register.md` 的 Markdown 链接断链（真实路径为 `docs/qa/defects/register.md`），导致 `Repository Meta CI / lint` 在 PR #248（run #26346106861）报红 | 仓库级 / docs 治理 | P2 | 2026-05-23 | 修正链接 + 补充 RCA | PR (本次) / [RCA](../postmortems/RCA-2026-05-23-PDEF-001-broken-markdown-link.md) |
| PDEF-002 | N/A | `cicd-demo-pr.yml` 的 `pr-gate` 汇总 job 继承 workflow 级 `defaults.run.working-directory: cicd-demo`，但该 job 不 checkout 仓库，导致 `An error occurred trying to start process '/usr/bin/bash' with working directory '.../cicd-demo'. No such file or directory`，在 PR #249（run #26346396345）`CICD Demo / PR Gate` 报红 | cicd-demo / CI | P2 | 2026-05-24 | 在 `pr-gate` job 内显式设置 `defaults.run.working-directory: .` 覆盖 workflow 级默认；补充 RCA | PR #249 / [RCA](../postmortems/RCA-2026-05-24-PDEF-002-cicd-pr-gate-working-dir.md) |
| PDEF-003 | N/A | PR #262（`copilot/feat-add-pr-pipeline`）head commit `8d3d124` subject `docs(readme): align workflow table with cicd-demo PR/Deploy pipelines (#242)` 长度 76 > 72，`Commit Guard / Conventional Commits (subject rules)` 在 run #26380345263 / job #77648244381 报红；Cloud Agent 经 `report_progress` 提交时绕过 Husky `pre-push`，原本部署的 `scripts/check-commit-guard.sh` 防线失效 | 仓库级 / CI + 流程 | P2 | 2026-05-25 | 在根 `CLAUDE.md` Git Workflow 章节固化 Agent commit subject ≤ 72 字符与字符数自查规则；附 RCA。修复 commit 自身需仓库维护者 squash-merge 或本地 force-push（Agent 受 report_progress patch-id 去重限制无法重写） | PR #262 / [RCA](../postmortems/RCA-2026-05-25-PDEF-003-commit-subject-length.md) |
| PDEF-004 | N/A | `docs/guides/label-strategy.md` 指向 `performance-testing-platform/docs/qa/reports/phase6-stage4-verification-report.md` 的 Markdown 链接断链（真实路径为 `docs/qa/reports/execution/phase6-stage4-verification-report.md`），导致 PR #269 在 `Repository Meta CI / lint`（run #26429424413，job #77799391938）报红 | 仓库级 / docs 治理 | P2 | 2026-05-26 | 修正链接到 `reports/execution` 实际路径；登记缺陷并补充 RCA | PR #269 / [RCA](../postmortems/RCA-2026-05-26-PDEF-004-label-strategy-broken-link.md) |
| PDEF-004 | N/A | PR #270（`copilot/optimize-cicd-demo`）`CICD Demo / Terraform CI` 在 run #26407541306 失败：`Terraform Security` 命中 `AVD-AWS-0132 (HIGH)`（`cicd-demo/terraform/main.tf` 两处 S3 SSE 使用 `AES256` 而非 CMK），导致 `Terraform Gate` 二次失败（同次 run 内 2 个失败 job） | cicd-demo / CI + Terraform 安全基线 | P2 | 2026-05-26 | 将两个 S3 加密策略统一升级为 `aws:kms` + `kms_master_key_id`，新增 `aws_kms_key`/`aws_kms_alias`；补充 RCA | PR #270（待 cherry-pick） / [RCA](../postmortems/RCA-2026-05-26-PDEF-004-pr270-terraform-kms-gate.md) |
| PDEF-005 | N/A | DEF-023 RCA 文件中 2 处相对路径多一层 `../`（5 层而非 4 层，指向 repo 外）；`defects/register.md` 中 RCA 反链少一层 `../`（1 层而非 2 层），导致 PR #276 `Repository Meta CI / lint`（run [#26445816667](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/actions/runs/26445816667) / job [#77851746079](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/actions/runs/26445816667/job/77851746079)）报红 3 处断链 | 仓库级 / docs 治理 | P2 | 2026-05-26 | 修正 3 处相对路径；登记 PDEF-005（Closed） | PR #276 / [RCA](../postmortems/RCA-2026-05-26-PDEF-005-rca-broken-links.md) |
| PDEF-006 | [#292](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/292) | `pre-push` hook 缺失 workflow-doc-sync 检查：开发者本地 push 新 workflow 文件时，`check-workflow-doc-sync.sh` 未被调用，导致新增 workflow 未登记文档也能通过本地门控，只在 CI `repo-meta-ci / lint` 才暴露 | 仓库级 / CI + 流程 | P2 | 2026-05-26 | 在 `pre-push` hook 末尾追加 workflow-doc-sync 调用（`git diff GUARD_BASE..GUARD_HEAD` 中的 `.github/workflows/*.yml` 变更时触发）；提交于 `dd7f164c`（PR #292） | PR #292 commit `dd7f164c` |
| PDEF-007 | N/A | `claude-code-review.yml` / `copilot-setup-steps.yml` 在加入仓库时未在 README.md / CLAUDE.md 登记；PDEF-006 修复的 pre-push 检查仅覆盖**当前 push 新改动的** workflow 文件，无法追溯历史遗漏。Dependabot PR #298（`actions/checkout v4→v6`）触碰这两个文件，CI `repo-meta-ci / lint`（run [#26551798570](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/actions/runs/26551798570) / job [#78215228958](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/actions/runs/26551798570/job/78215228958)）报红；本地无报错原因：本地 push 未改动任何 workflow 文件，hook 检测列表为空直接跳过 | 仓库级 / docs 治理 | P2 | 2026-05-28 | 在 README.md 补录 `claude-code-review.yml`、`copilot-setup-steps.yml`、`claude.yml`；CLAUDE.md 补录 `copilot-setup-steps.yml`；已合并至 main via PR #333（commit `c69199d1`） | PR #333 / [RCA](../postmortems/RCA-2026-05-28-PDEF-007-workflow-doc-historical-gap.md) |
| PDEF-008 | N/A | Dependabot PR #407（`@commitlint/cli 21.1.0→21.2.0`）：lockfile 由 npm 11 生成但与 CI npm 10 不兼容，`npm ci` 报 `conventional-commits-parser@6.4.0 Missing from lock file`；升级 `@commitlint/parse` 到 21.2.0 后，`conventional-commits-parser` 从 6.4.0→7.0.1，但 `git-raw-commits` 的 optional peer dep 仍引用 6.4.0，该版本从 lockfile 被移除，npm 11 未校验到但 npm 10 严格校验 | api-testing-demo / CI + Dependabot | P2 | 2026-07-12 | lockfile 用 npm 10 重新生成补回 `conventional-commits-parser@6.4.0`；CI node-version 18→22；engines.node >=18→>=22 | PR #407 commit `05d40c87`+`3ee5e0d1` |
| PDEF-009 | N/A | `robot-framework-demo` docker-compose 启动的 Selenium Grid 容器继承宿主机 `HTTP_PROXY=http://127.0.0.1:7890`，但容器内 `127.0.0.1` 指向容器自身而非宿主机，导致 Chrome/Firefox 访问 `https://example.com` 时 `ERR_PROXY_CONNECTION_FAILED`；9 tests 全红 | robot-framework-demo / 环境设计 | P2 | 2026-07-12 | 在 `docker-compose.yml` 各 service 中显式添加 `no_proxy` / `NO_PROXY` 覆盖，将 `example.com` 加入直连白名单 | `docker-compose.yml` |
| PDEF-010 | [#428](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/428) | README/CLAUDE.md 引用 3 个不存在的 workflow | 仓库级 / 文档 | P1 | 2026-07-16 | 删除 README 中 `playwright-tests.yml`/`microservice-ci.yml`/`claude.yml` 行；删除 CLAUDE.md 中 `claude.yml`/`claude-code-review.yml` 行 | 本 PR |
| PDEF-011 | [#429](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/429) | repo-meta-ci.yml 无 path filter，每次 PR 都跑 | 仓库级 / CI 规范 | P1 | 2026-07-16 | 添加 `paths:` 限制到 md/yml/json/sh/.github 文件类型 | 本 PR |
| PDEF-012 | [#430](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/430) | CLAUDE.md 分支状态表全部过期（9 分支已合并） | 仓库级 / 文档 | P2 | 2026-07-16 | 删除整个 Feature Branches 表格，替换为简短 summary | 本 PR |
| PDEF-013 | [#432](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/432) | codeql-analysis.yml 30min 超时 + 无缓存 | 仓库级 / 安全 | P1 | 2026-07-16 | 超时 30→15min；添加 paths-ignore（node_modules/venv/min.js/map/package-lock）；添加 pip 缓存 | 本 PR |
| PDEF-014 | [#434](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/434) | claude-code-review.yml 已禁用 3 个月（死代码） | 仓库级 / CI 维护 | P2 | 2026-07-16 | 删除 `.github/workflows/claude-code-review.yml` | 本 PR |
| PDEF-015 | [#431](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/431) | `commit-guard.yml` 无 path filter，所有 PR 均触发 Conventional Commits 检查 | 仓库级 / CI 规范 | P2 | 2026-07-16 | 添加 `paths:` 限制（.github/workflows/commit-guard.yml） | PR fix/batch-h1-h7-defects |
| PDEF-016 | [#433](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/433) | Dependabot 缺少 Python 生态覆盖，7 个 `requirements.txt` 未被监控 | 仓库级 / 依赖管理 | P1 | 2026-07-16 | 在 `dependabot.yml` 添加 7 个 pip ecosystem 配置 | PR fix/batch-h1-h7-defects |
| PDEF-017 | [#832](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/832) | `commit-guard.yml` 未豁免 dependabot[bot]，grouped-update subject 超 72 字符阻塞 CI | 仓库级 / CI 规范 | P2 | 2026-11-04 | 在校验循环中读取 author email，匹配 `*dependabot*` 则跳过 | PR #836 |
| PDEF-018 | [#831](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/831) | CI Python 版本硬编码且分散，依赖升级时版本冲突无法提前发现 | 仓库级 / CI 环境 | P2 | 2026-11-04 | 各平台引入 `.python-version` 文件；`setup-python-project` action 自动读取 | PR #834 |
| PDEF-019 | [#831](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/831) | PR #834 Copilot commit subject 长度 85 > 72（2 个），`Commit Guard` 报红；PDEF-003 / DEF-022 同模式第三次复发；根因：Copilot 推送路径绕过 Husky，文档层规则无法形成约束 | 仓库级 / CI + 流程 | P2 | 2026-11-04 | cherry-pick rebase + amend 重写两个 subject；CLAUDE.md 记录三次复发结论；待评估 GitHub Push Ruleset 服务端校验 | PR #834 / [RCA](../postmortems/RCA-2026-11-04-PDEF-019-copilot-commit-subject-length.md) |
| PDEF-020 | [#831](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/831) | PR #834 `robot-framework-demo` TC-NAV-002 smoke 测试断言 `example.com` 的 `xpath://h1`，在 Azure CI（westus3）CDN 返回不含 `<h1>` 的响应，导致 5 次 CI run 全部失败；`<title>` 存在（TC-NAV-001 通过）但 `<h1>` 缺失，`readyState == 'complete'` 亦通过，说明是 CDN 内容差异而非加载时机问题 | robot-framework-demo / 测试设计 | P2 | 2026-11-04 | 将 TC-NAV-002 由 `smoke/P0` 降级为 `regression/P1`；确立规范：CI smoke 不得断言第三方外部 URL 的 DOM 内部结构 | PR #834 commit `915e195c` / [RCA](../postmortems/RCA-2026-11-04-PDEF-020-robot-framework-external-url-smoke.md) |
| PDEF-021 | [#859](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/859) | `CICD Demo / Docker Nightly` 自 2026-09-29 起连续 44 次失败：example.com 改版移除 `<h1>`，`02-ui-tests.cy.js` 6/9 断言超时；nightly 失败 44 天无告警 | cicd-demo / 测试设计 + CI 监控 | P2 | 2026-11-11 | 新增自托管 `test-site`（nginx + healthcheck），UI spec 改用 `Cypress.env('siteUrl')`；后续 #861（nightly 告警）/ #862（robot example.com）/ #863（`wait \|\| true` 假绿） | PR [#860](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/pull/860) `47d1709f` / [RCA](../postmortems/RCA-2026-11-11-PDEF-021-docker-nightly-example-com.md) |
| PDEF-022 | [#869](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/869) | `codeql-analysis.yml` 自 2026-05-25（#135）起无效：`paths` + `paths-ignore` 同用（#442）、workflow 级 `concurrency` 引用 `matrix`；1244 次运行全部 0 job，从未上传 CodeQL 分析 | 仓库级 / CI + 安全扫描 | P1 | 2026-11-11 | `paths` 取反替代 `paths-ignore`；`concurrency` 移至 job 级；`repo-meta-ci` 新增 actionlint 语义检查；main 首次全量扫描成功：52 条 open 告警（critical 1 / high 18 / medium 33）待分诊 | PR [#870](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/pull/870) `c2f54240` / [RCA](../postmortems/RCA-2026-11-11-PDEF-022-codeql-workflow-invalid.md) |
| PDEF-023 | N/A | Dependabot 20/22 个 `directory:` 指向 #847 目录迁移前旧路径，子项目依赖更新自 2026-11-08 起静默停止；4 个新项目无条目（OPT-001/002） | 仓库级 / 依赖治理 | P2 | 2026-11-24 | 全部改为新路径并补 sql / ivi / diag / av pip 条目；已验证 26 个 `directory:` 均存在 | PR #903 `a8080b78` |
| PDEF-024 | N/A | CODEOWNERS 路径全部过期且缺新项目（OPT-003） | 仓库级 / 评审路由 | P3 | 2026-11-24 | 覆盖 13 个 `projects/`、2 个 `infra/`、2 个 `ai-lab/` 项目及 `.github/workflows` / `.github/actions`；已验证所有路径存在 | PR #903 `a8080b78` |
| PDEF-025 | N/A | `k8s-ci.yml` build-status 不因 unit-tests 失败/取消而失败，存在假绿（OPT-004） | k8s-auto-testing-platform / CI | P2 | 2026-11-24 | 任一 needs 非 success（failure/cancelled/skipped）即 `exit 1` | PR #903 `a8080b78` |
| PDEF-026 | N/A | `setup-node-project` composite `npm ci \|\| npm install` fallback 掩盖 lockfile 漂移（OPT-005） | 仓库级 / CI | P2 | 2026-11-24 | 移除 fallback，仅执行 `npm ci` | PR #903 `a8080b78` |
| PDEF-027 | [#972](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/972) | SID IAM 测试数在项目 README、portfolio 首页和历史报告间不一致；核算口径为 168 个 pytest case（OPT-009）；其他项目计数仍待单独核实 | SID IAM / 文档与测试计数 | P2 | 2026-12-01 | SID IAM 统一为 168 个 collected case（Auth 56 / Data 44 / AI 43 / Contract 25；P0 65），138 标为历史快照；本地 `pytest --collect-only` 复核一致 | PR #973 `663c8a24` + Batch E 收口 PR |
| PDEF-028 | [#972](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/972) | Playwright 三浏览器历史结果被描述为当前 CI 结果，当前 workflow 实际只运行 Chromium（OPT-053） | Playwright / CI 文档 | P2 | 2026-12-01 | README / DESIGN §7.1 / TEST_REPORT 改为「当前 CI 仅 Chromium，三浏览器为 2026-03-15 历史运行」，与 `playwright-ci.yml` 一致 | PR #973 `663c8a24` + Batch E 收口 PR |
| PDEF-029 | [#972](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/972) | SID IAM、Playwright 快速开始路径未反映 `projects/` 目录，根 README 使用占位路径（OPT-054） | 仓库级 / 快速开始文档 | P2 | 2026-12-01 | 快速开始改为 `projects/` 实际路径与锁文件安装；已核对 `cd` 路径均存在 | PR #973 `663c8a24` + Batch E 收口 PR |
| PDEF-030 | [#972](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/972) | QUALITY-METRICS 的历史数据被标记为当前状态，维护频率声明无对应自动化（OPT-055） | 仓库级 / 质量指标文档 | P2 | 2026-12-01 | 标注为截至 2026-05-25 的历史快照并撤销每周刷新声明；自动化另列 OPT-056 / #976 | PR #973 `663c8a24` + Batch E 收口 PR |
| PDEF-031 | [#981](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/981) | Copilot 平台自动 commit（`Initial plan` 等）使 PR #979 `Commit Guard` 报红；PR #980 docs-only 跳过校验，`Initial plan (#980)` 进入 main；PDEF-019 同模式第四次 | 仓库级 / CI + 仓库设置 | P2 | 2026-12-03 | Commit Guard 改校验 PR 标题（copilot/* 跳过逐 commit）、移除 paths-ignore；仓库仅允许 squash 且标题取 PR 标题 | Issue #981 / [RCA](../postmortems/RCA-2026-12-03-PDEF-031-copilot-platform-commits.md) |
| PDEF-032 | [#1001](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/1001) | PR #1000 标题长度 73 > 72，`Commit Guard` 报红；本地 `check-commit-guard.sh` 只校验 commit，`gh pr create` 无预检；改标题后 rerun 旧 run 沿用旧标题再次失败；同模式第五次 | 仓库级 / CI + 流程 | P2 | 2026-12-05 | `check-commit-guard.sh --title` + bats 7 条（repo-meta-ci 运行）；CLAUDE.md / checklist 规定开 PR 与改标题前预检、改标题后不 rerun 旧 run | Issue #1001 / [RCA](../postmortems/RCA-2026-12-05-PDEF-032-pr-title-length.md) |
| PDEF-033 | [#1010](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/1010) | pre-commit `*.py` 钩子在仓库根用根 venv ruff 0.15.6，项目 CI 用固定 0.17.6：默认规则不含 `I001` 漏检（#974 复现）；根目录运行还会误判第一方模块 | 仓库级 / 本地钩子 | P3 | 2026-12-05 | `scripts/lint-staged-ruff.sh`：按项目 venv ruff 在项目目录检查，无项目 ruff 时保持原行为；版本与 `ruff==` 不一致时警告；bats 13 条（repo-meta-ci 运行） | Issue #1010 / [计划](../../design/plans/2026-12-05-issue-1010-precommit-ruff.md) |
| PDEF-034 | [#1020](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/1020) | PR #1019 用网页 *Compare & pull request* 按钮创建，多 commit 时默认标题为分支名 `Feature/llm agent scheduled integration`，`Commit Guard` 报红；PDEF-032 的 `--title` 预检依赖人工执行，网页创建绕过所有本地检查；同模式第六次 | 仓库级 / CI + 流程 | P2 | 2026-12-07 | `scripts/create-pr.sh` 包装 `gh pr create`（预检标题，拒绝 `--fill` / `--web` / `--editor`）；Commit Guard 打开 PR 时把不合规标题自动改为合规的 commit subject（`suggest-pr-title.sh`）；bats 27 条（repo-meta-ci 运行） | Issue #1020 / [RCA](../postmortems/RCA-2026-12-07-PDEF-034-web-pr-title.md) |
| PDEF-035 | N/A | PR #1064（dependabot diag-lab routine-updates）升级 `scikit-learn 1.10.0`（`Requires-Python >=3.12`），`diag-log-triage-ci.yml` 仍硬编码 `["3.11", "3.12"]` matrix，`Unit Tests (3.11)` 在 `pip install` 阶段失败（`No matching distribution found for scikit-learn==1.10.0`）；同类问题第 3 次：① #736（2026-09-28 创建 / 09-30 关闭，sid-iam `networkx 3.7` 要求 `>=3.12`、CI 3.11，未入册）② #824 / DEF-002（2026-11-03，sid-iam 同包，CI 升 3.12 修复）③ 本次；根因：PDEF-018 的 `.python-version` 统一机制（#831 / #834）未被 diag-lab workflow 采用——项目 `.python-version`=3.13 却硬编码 matrix | diagnostics-log-triage-lab / CI + 依赖升级 | P2 | 2026-12-17 | 三个 job 改 `python-version-file` 读取 `.python-version`（3.13），移除硬编码 matrix；补记 #736 到缺陷台账；新增模式追踪 | PR #1092 / PR #1064 |
| PDEF-036 | N/A | Helm chart `qa-portfolio` 的 newman Job 将空的 `emptyDir` 卷 `postman-config` 以 `subPath: api-collection.json` 挂载，kubelet 把挂载点创建为目录，newman 报 `EISDIR`（`unable to read data from file "api-collection.json"`），真实 K3s 部署时 Job 必失败；2026-12-18 ECS 手工验证暴露（此前仅有 lint/template 校验，从未真实运行） | cicd-demo / Helm chart | P2 | 2026-12-18 | 新增 `qa-portfolio-postman-collection` ConfigMap（内嵌 `files/api-collection.json`），newman Job 改挂 ConfigMap；新增 `scripts/tests/helm-chart.test.js` 渲染回归测试并接入 `cicd-demo-pr.yml`；遗留原始清单 `k8s/job-newman.yaml` 已在 Issue #1102 清理（新增 `postman-collection` ConfigMap + Job 改挂 ConfigMap + `scripts/tests/k8s-manifests.test.js`） | PR #1101 / Issue #1102 |

---

## 5. 跨项目模式追踪（Pattern Tracking）

> 同类缺陷季度内 ≥ 3 次时，触发专项 Postmortem（见 [README.md §7](README.md#7-与-rca--postmortem-的联动)）。

| 模式 | 触发次数（本季度） | 季度 | 关联 Defect IDs | 关联 Postmortem | 状态 |
|------|--------------------|------|-----------------|-----------------|------|
| Markdown 断链（相对路径错误） | 3 | 2026-Q2 | PDEF-001、PDEF-004（label-strategy）、PDEF-005 | [RCA-PDEF-005](../postmortems/RCA-2026-05-26-PDEF-005-rca-broken-links.md)（含模式分析） | 🟡 AI-1/2 待落地（本地检查工具缺失） |
| Commit subject / PR 标题不合规（超长 / 平台自动 commit / 网页默认标题） | **6 次跨季度累计** | Q2–Q4 2026 | DEF-022、PDEF-003、PDEF-019、PDEF-031、PDEF-032、PDEF-034 | [RCA-PDEF-019](../postmortems/RCA-2026-11-04-PDEF-019-copilot-commit-subject-length.md)、[RCA-PDEF-031](../postmortems/RCA-2026-12-03-PDEF-031-copilot-platform-commits.md)、[RCA-PDEF-032](../postmortems/RCA-2026-12-05-PDEF-032-pr-title-length.md)、[RCA-PDEF-034](../postmortems/RCA-2026-12-07-PDEF-034-web-pr-title.md) | 🟡 CI 已根治（#981）；`create-pr.sh` 强制预检 + Commit Guard 打开 PR 时自动修正标题（#1020）；剩余缺口：手动改成不合规标题、commit subject 全部不合规 → 仍由 CI 报红 |
| CI 长期红灯无人感知（静默失败） | 2 | 2026-Q4 | PDEF-021（44 次）、PDEF-022（1244 次） | [RCA-PDEF-022](../postmortems/RCA-2026-11-11-PDEF-022-codeql-workflow-invalid.md) | 🟡 #861 告警仅覆盖 Docker Nightly；actionlint 已入 repo-meta-ci |
| E2E 断言第三方外部站点 DOM（example.com） | 2 | 2026-Q4 | PDEF-020、PDEF-021 | [RCA-PDEF-020](../postmortems/RCA-2026-11-04-PDEF-020-robot-framework-external-url-smoke.md)、[RCA-PDEF-021](../postmortems/RCA-2026-11-11-PDEF-021-docker-nightly-example-com.md) | 🟡 观察中（再发 1 次触发专项 Postmortem）；robot-framework 根治跟踪 #862 |
| CI Python 版本落后于依赖 `Requires-Python`（`pip install` 失败） | **3 次跨季度累计**（Q3 1 + Q4 2） | 2026-Q3–Q4 | PDEF-018、PDEF-035（DEF-002、#736） | — | 🟡 diag-lab workflow 已改读 `.python-version`（3.13）；其余仍用 3.11 的项目（ivi-integration-lab matrix 3.11/3.12；k8s / ai-testing / llm-agent / sql-testing / selenium 的 `.python-version`=3.11）未整改；Q4 内再发 1 次（已 2 次）触发专项 Postmortem |

---

## 6. 项目级登记入口

| 项目 | 登记表位置 | 当前活跃数 | 最近更新 |
|------|------------|-----------|---------|
| performance-testing-platform | [defects/register.md](../../../projects/platform/performance-testing-platform/docs/qa/defects/register.md) | 10（DEF-005、DEF-006、DEF-007、DEF-008、DEF-011、DEF-012、DEF-017、DEF-020、DEF-021、DEF-023） | 2026-05-26 |
| api-testing-demo | _(按需初始化，复制 [模板](defect-register-template.md))_ | — | — |
| playwright-demo | _(按需初始化)_ | — | — |
| selenium-demo | _(按需初始化)_ | — | — |
| iwsva-cypress-e2e | _(按需初始化)_ | — | — |
| security-testing-demo | [defect-register.md](../../../projects/security/security-testing-demo/docs/qa/defect-register.md) | 1（SEC-DEF-001） | 2026-05-17 |
| k8s-auto-testing-platform | _(按需初始化)_ | — | — |
| sid-iam-testing-platform | _(按需初始化)_ | — | — |
| microservice-testing-platform | _(按需初始化)_ | — | — |
| cicd-demo | _(按需初始化)_ | — | — |
| ai-testing-platform | _(按需初始化)_ | — | — |
| Cloud-Monitoring-Platform | [defect-register.md](https://github.com/zhoujuxi2028/Cloud-Monitoring-Platform/blob/main/docs/qa/defect-register.md) | 1（CMP-DEF-001） | 2026-07-09 |

> 初始化步骤详见 [README.md §11](README.md#11-当前在用的项目级登记表)。

---

## 7. 变更日志

| 日期 | 变更内容 | 操作人 |
|------|----------|--------|
| 2026-12-18 | 关闭 Issue #1102（PDEF-036 遗留项）：`k8s/job-newman.yaml` 的 `postman-config` 由 emptyDir 占位改为挂载 `postman-collection` ConfigMap（内嵌 `postman/api-collection.json`）；新增 `scripts/tests/k8s-manifests.test.js` 并接入 `cicd-demo-pr.yml` | QA |
| 2026-12-18 | 登记并关闭 PDEF-036：cicd-demo Helm chart newman Job 的 `postman-config` 使用 emptyDir 占位，真实 K3s 部署报 `api-collection.json` EISDIR；改为 ConfigMap 注入 chart 内嵌 collection，新增渲染回归测试并接入 PR 流水线（PR 待合并） | QA |
| 2026-12-17 | 登记并关闭 PDEF-035：PR #1064 `scikit-learn 1.10.0`（`Requires-Python >=3.12`）在 diag-lab CI 3.11 安装失败；同类第 3 次（补记 #736 2026-09-28 创建 / 09-30 关闭未入册、#824 DEF-002 2026-11-03）；diag-lab workflow 三个 job 改读 `.python-version`（3.13）；新增模式追踪「CI Python 版本落后于依赖 `Requires-Python`」 | QA |
| 2026-12-07 | 登记 PDEF-034（Issue #1020）：PR #1019 网页创建默认标题为分支名；新增 `create-pr.sh` 包装脚本 + Commit Guard 打开 PR 时自动修正标题 + bats 用例；更新模式追踪为 6 次 | QA |
| 2026-12-05 | 登记 PDEF-033（Issue #1010）：pre-commit ruff 与项目固定版本漂移；新增 `lint-staged-ruff.sh` 按项目检查 + bats 用例 | QA |
| 2026-12-05 | 登记 PDEF-032（Issue #1001）：PR #1000 标题超长；新增 `check-commit-guard.sh --title` + bats 用例 + repo-meta-ci 自测；更新模式追踪为 5 次 | QA |
| 2026-12-03 | 登记并关闭 PDEF-031（Issue #981）：Commit Guard 改校验 PR 标题、移除 paths-ignore，仓库仅允许 squash merge；更新 Copilot commit 模式追踪 | QA |
| 2026-12-02 | 核对 #973 修复并关闭 PDEF-027~030；PDEF-028 补改 Playwright README / DESIGN §7.1；Batch E 收口 | QA |
| 2026-12-01 | 新增 PDEF-027~030（Issue #972 / OPT-009、OPT-053~055）：SID IAM 测试数口径、Playwright 浏览器矩阵描述、快速开始路径、QUALITY-METRICS 快照标注 | QA |
| 2026-11-30 | 核对 #903 修复并关闭 PDEF-023~026（Dependabot 路径 / CODEOWNERS / k8s-ci 假绿 / npm ci fallback）；Batch A 台账收口 | QA |
| 2026-11-24 | 新增 PDEF-023~026（AUDIT-2026-11-24 / OPT-001~005）：Dependabot / CODEOWNERS 路径过期、k8s-ci 假绿、npm ci fallback；修复分支 `fix/automation-stale-paths` | QA |
| 2026-05-28 | 补录并关闭 `PDEF-006`：pre-push hook 缺失 workflow-doc-sync 检查；`dd7f164c`（PR #292）已修复 | QA |
| 2026-05-28 | PDEF-007 追踪：PR #298 二次 CI 报红（run #26556529998）—— 第一次 `@dependabot rebase` 发生在 PR #334 合并（04:28Z）**之前**，分支未获取 README 修复；已触发第二次 rebase，待分支更新后 CI 重跑 | QA |
| 2026-05-28 | 登记并关闭 `PDEF-007`：历史遗漏 workflow 文件未登记，Dependabot PR #298 触发 CI lint 报红；系统性修复：`check-workflow-doc-sync.sh` 新增 `--all` 全量审计；`repo-meta-ci.yml` 增加全量扫描步骤；补录 5 个 workflow 文档；附 RCA | QA |
| 2026-07-12 | 登记并关闭 `PDEF-008`：Dependabot PR #407 lockfile 由 npm 11 生成但与 CI npm 10 不兼容，`npm ci` 报 `conventional-commits-parser@6.4.0 Missing from lock file`；用 npm 10 重新生成 lockfile 修复 | QA |
| 2026-07-12 | 登记并关闭 `PDEF-009`：`robot-framework-demo` Selenium Grid 容器继承宿主机 HTTP_PROXY，`127.0.0.1:7890` 在容器内不可达导致浏览器 9 用例全红；在 `docker-compose.yml` 中添加 `no_proxy` 覆盖修复 | QA |
| 2026-07-15 | 新增 PDEF-010~014（从 req-register PREQ-009/010/011/013/015 迁移而来，对应 Issues #428/#429/#430/#432/#434）；状态：Triaged | QA |
| 2026-11-11 | 关闭 PDEF-022：PR #870 合并（`c2f54240`），#869 已关闭；迁入 Closed 历史区，活跃缺陷清零 | QA |
| 2026-11-11 | 新增 PDEF-022（#869，P1）：CodeQL workflow 自创建起无效，1244 次运行 0 成功；修复 PR #870 + repo-meta-ci 增加 actionlint；PDEF-021 后续 #861/#862/#863 已随 PR #865 关闭；新增模式「CI 长期红灯无人感知」 | QA |
| 2026-11-11 | 关闭 PDEF-021：PR #860 合并（`47d1709f`），#859 已关闭；迁入 Closed 历史区，活跃缺陷清零；开后续 Issue #861 / #862 / #863 | QA |
| 2026-11-11 | 新增 PDEF-021（#859）：Docker Nightly 因 example.com 移除 `<h1>` 连续 44 次失败；状态 Triaged；新增模式追踪「E2E 断言第三方外部站点 DOM」（Q4 第 2 次）；修复改为自托管 `test-site`（nginx），状态 Fix in review，附 RCA | QA |
| 2026-11-04 | 登记并关闭 PDEF-019 / PDEF-020；关闭 PDEF-017（PR #836 dependabot 豁免）/ PDEF-018（PR #834）；将 PDEF-015～018 从活跃表迁入 Closed 历史区；活跃缺陷清零 | QA |
| 2026-11-03 | 新增 PDEF-017（#832）：Commit Guard 未豁免 dependabot[bot]，grouped PR message 超 72 字符阻塞 CI；根治方案：Commit Guard 跳過 dependabot[bot] 作者 commit；新增 PDEF-018（#831）：CI Python 版本硬编码，依赖升级时版本冲突无法提前发现；根治方案：各平台引入 .python-version 统一声明 | QA |
| 2026-07-16 | 关闭 PDEF-010~014：修复批量 PR（fix/batch-h1-h7-defects）；新增 PDEF-015（#431 commit-guard.yml path filter）、PDEF-016（#433 Dependabot Python 覆盖）；状态：Fixed | QA |
| 2026-05-26 | 登记并关闭 `PDEF-005`：DEF-023 RCA 文件 2 处路径多 1 层 `../`（outside repo）；`defects/register.md` RCA 反链少 1 层；3 处断链导致 PR #276 `Repository Meta CI / lint`（run #26445816667）报红；修正路径后关闭 | QA |
| 2026-05-26 | 登记 `DEF-023`（[#278](https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio/issues/278)）：perf-platform `stage4-selftest-fast.bats:144` 分支白名单缺 `docs/`，PR #276 CI 红灯（run #26438598385 / job #77827370629）；Fix in review（PR #276）；pre-push 改进 PR #277；活跃数 9 → 10 | QA |
| 2026-05-26 | 登记并关闭 `PDEF-004`：`docs/guides/label-strategy.md` 指向 `phase6-stage4-verification-report.md` 的路径缺少 `execution/` 目录，导致 PR #269 的 `Repository Meta CI / lint`（run #26429424413，job #77799391938）失败；已修复链接并补充 RCA | QA |
| 2026-05-26 | 登记并关闭 `PDEF-004`：PR #270 的 `cicd-demo-terraform.yml` 安全门禁命中 `AVD-AWS-0132`，同次 run 触发 `Terraform Security` + `Terraform Gate` 双失败；修复为 S3 改用 CMK（`aws:kms` + `kms_master_key_id`）并补充 RCA | QA |
| 2026-05-25 | 同步 GitHub Issue #259（DEF-019 覆盖率回归）、#260（DEF-022 commit subject 违规）至 perf-platform 项目级登记表：均已通过 PR #257 merge 修复，按缺陷生命周期搬迁至 Closed 区并补齐 Issue 反链；perf-platform 活跃数 10 → 9 | QA |
| 2026-05-25 | 登记并关闭 `PDEF-003`（PR #262 head commit subject 长度 76 > 72，`Commit Guard` 在 run #26380345263 报红；Cloud Agent `report_progress` 路径绕过 Husky `pre-push`）；在根 `CLAUDE.md` Git Workflow 章节增加 Agent commit subject 长度自查规则，附 RCA | QA |
| 2026-05-24 | DEF-022 状态修订：Agent 已尝试 `git filter-branch` 重写违规 subject，但受 `report_progress` 自动 rebase（patch-id 去重）影响无法 force-push；建议仓库维护者改 PR #257 base → `feature/performance-testing`（1 步解锁），或本地 force-push 重写后的历史 | QA |
| 2026-05-24 | 同步 `performance-testing-platform`：登记 `DEF-019`（PR #255 覆盖率回归，P1 Blocking）、`DEF-020`（登记表断链，P2）、`DEF-021`（stage4 register 断链，P3）；活跃数更新为 9 | QA |
| 2026-05-24 | 同步 `performance-testing-platform`：登记并关闭 `DEF-013`（#252，JMeter user.home 解析异常创建 `?` 目录）；活跃数更新为 6（补录 DEF-012） | QA |
| 2026-05-24 | 登记并关闭 `PDEF-002`（`cicd-demo-pr.yml` 的 `pr-gate` job 继承 workflow 级 `working-directory: cicd-demo`，因不 checkout 仓库导致 bash 启动失败）；在 job 内显式覆盖 `working-directory: .`，附 RCA | QA |
| 2026-05-23 | 登记并关闭 `PDEF-001`（`defect-register.md` 指向 perf-platform 项目级登记表的链接断链，导致 PR #248 `Repository Meta CI` 失败）；修正链接为 `defects/register.md`，附 RCA | QA |
| 2026-05-17 | 初始化 `security-testing-demo` 项目级登记表；登记 `SEC-DEF-001`（dependency-scan job 失败） | QA |
| 2026-04-27 | 同步 `performance-testing-platform`：登记 `DEF-011`（PR #232 bats 硬编码路径），活跃数 4 → 5；附 RCA-2026-04-27 | QA |
| 2026-04-26 | 同步 `performance-testing-platform`：`DEF-009` 已关闭，活跃数调整为 4 | QA |
| 2026-04-26 | 将 `performance-testing-platform` 入口切换到 `docs/qa/defect-register.md`；同步活跃数至 5（含 `DEF-009`） | QA |
| 2026-04-25 | 初始建表；Portfolio 级跟踪系统 v1.0 落地；登记 11 个项目级入口 | QA |
