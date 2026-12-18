# Michael Zhou - QA Portfolio | QA 作品集

**Senior QA Engineer | 高级QA工程师**

Test automation, performance testing, and DevOps demonstration projects.
测试自动化、性能测试与 DevOps 示范项目。

> **Performance Testing:** k6 + JMeter 双引擎负载测试 | 容量测试二分法定位 ~6000 VUs 拐点 | JWT 认证高并发压测 | 限流/熔断/崩溃点测试 | 自动摘要报告 | Grafana + InfluxDB 可观测

---

## Table of Contents | 目录

- [Projects | 项目](#projects--项目)
- [Featured Projects | 精选项目](#featured-projects--精选项目)
- [Skills Demonstrated | 技能展示](#skills-demonstrated--技能展示)
- [CI/CD Workflows | 持续集成](#cicd-workflows--持续集成)
- [Prerequisites | 运行环境要求](#prerequisites--运行环境要求)
- [Quick Start | 快速开始](#quick-start--快速开始)
- [Wiki | 文档](#wiki--文档)
- [Known Issues | 已知问题](#known-issues--已知问题)
- [Contact | 联系方式](#contact--联系方式)

---

## Projects | 项目

### Featured Projects | 精选项目

| 项目 | 展示内容 | 证据与复现 |
|------|----------|------------|
| [performance-testing-platform](./projects/platform/performance-testing-platform/) | k6 + JMeter 容量测试、瓶颈定位和观测 | [容量报告](./projects/platform/performance-testing-platform/docs/qa/reports/capacity/capacity-report.md) · `cd projects/platform/performance-testing-platform && npm ci && npm run capacity:test` |
| [playwright-demo](./projects/functional/playwright-demo/) | 38 个 UI/API/视觉/无障碍测试；配置含 3 个桌面引擎和 2 个移动项目 | [测试报告说明](./projects/functional/playwright-demo/docs/qa/test-cases/TEST_REPORT.md) · [当前 CI](./.github/workflows/playwright-ci.yml) |
| [diagnostics-log-triage-lab](./projects/automotive/diagnostics-log-triage-lab/) | 汽车诊断日志的异常识别、聚类和分诊 | [项目入口与验证命令](./projects/automotive/diagnostics-log-triage-lab/README.md) |
| [static-analysis-coverage-lab](./projects/quality/static-analysis-coverage-lab/) | 静态分析闭环（基线/豁免/增量门禁）+ 语句/分支/MC-DC 覆盖率 + 变异测试 / SARIF | [报告](./projects/quality/static-analysis-coverage-lab/docs/qa/reports/static-coverage-report.md) · `bash scripts/gate.sh` |

下方分类表保留完整项目目录；以上摘要不替代各项目报告和限制说明。

### 性能测试 (Performance Testing)

| Project | Description | Tech Stack |
|---------|-------------|------------|
| [performance-testing-platform](./projects/platform/performance-testing-platform/) | k6 + JMeter 双引擎 (358 unit + 71 integration + 13 k6 / 5 JMeter scripts) — 容量测试 + JWT 认证压测 + Soak 稳定性 + 基础设施 helpers + 限流熔断 + 崩溃测试 | k6, JMeter, Express, Grafana, InfluxDB |

### 自动化测试 (Test Automation)

| Project | Description | Tech Stack |
|---------|-------------|------------|
| [playwright-demo](./projects/functional/playwright-demo/) | Cross-Browser E2E Testing (38 tests) | Playwright, TypeScript, axe-core |
| [selenium-demo](./projects/functional/selenium-demo/) | Browser Automation | Selenium, Python, Allure |
| [robot-framework-demo](./projects/functional/robot-framework-demo/) | Parallel Testing (9 tests) | Robot Framework, Pabot, Selenium Grid, Rebot |
| [iwsva-cypress-e2e](./projects/functional/iwsva-cypress-e2e/) | IWSVA E2E Testing (116 automated tests; 77 documented cases) | Cypress, JavaScript |
| [api-testing-demo](./projects/functional/api-testing-demo/) | API Testing (316 assertions) | Newman, Postman, json-server |

### 系统测试 (System Testing)

| Project | Description | Tech Stack |
|---------|-------------|------------|
| [security-testing-demo](./projects/security/security-testing-demo/) | DAST Security Testing (~185 tests, OWASP Top 10) | OWASP ZAP, Nessus, SQLMap, Pytest |
| [k8s-auto-testing-platform](./infra/k8s-auto-testing-platform/) | K8S HPA + Chaos Engineering (42 tests) | Python, Pytest, Chaos Mesh |
| [sql-testing-demo](./projects/database/sql-testing-demo/) | SQL & PL/pgSQL Testing — FastWare WMS scenario (32 tests: CRUD + queries + constraints + procedures + transactions) | PostgreSQL, psycopg3, testcontainers, pytest |
| [ivi-integration-lab](./projects/automotive/ivi-integration-lab/) | IVI 车载集成验证实验室 — CAN bus 3节点仿真 + ECU 刷写 + 质量门禁 (65 tests: unit + smoke + integration + regression) | Python, pytest, python-can, cantools |
| [diagnostics-log-triage-lab](./projects/automotive/diagnostics-log-triage-lab/) | 汽车诊断与 AI 日志分流实验室 — CAN/CAN FD + UDS 合成日志 → 异常识别 → 聚类 → P1/P2 分流 → pytest 回归模板 (167 tests: 163 unit + 4 integration) | Python, pytest, scikit-learn, FastAPI |

### 代码级质量 (Code-level Quality)

| Project | Description | Tech Stack |
|---------|-------------|------------|
| [static-analysis-coverage-lab](./projects/quality/static-analysis-coverage-lab/) | 静态分析闭环（规则集 → 基线 → 新增拦截 → 误报豁免）+ 结构覆盖率（语句/分支/MC-DC；21 用例，full 100% / partial 缺口对照）+ 增量覆盖率、变异测试（杀伤率 100%）、SARIF 导出 | C, clang, llvm-cov, cppcheck |

### 平台测试 (Platform Testing)

| Project | Description | Tech Stack |
|---------|-------------|------------|
| [sid-iam-testing-platform](./projects/platform/sid-iam-testing-platform/) | IAM + Data + AI Agent Testing (168 source-counted pytest cases: 143 domain + 25 contract) | Python, Pytest, FastAPI, networkx |
| [microservice-testing-platform](./projects/platform/microservice-testing-platform/) | Microservice Testing (138 tests, 5 layers) | Node.js, Express, Jest, Redis, k6 |

### AI 测试 (AI Testing)

| Project | Description | Tech Stack |
|---------|-------------|------------|
| [ai-testing-platform](./ai-lab/ai-testing-platform/) | AI-Powered Testing Platform — 智能测试用例生成 + 缺陷预测 + 脚本生成 + 代码扫描 + RAG 全链路 + 图像识别/知识图谱测试 (248 tests) | Python, Pytest, Rule Engine |
| [vibe-testing-demo](./ai-lab/vibe-testing-demo/) | Vibe Testing — natural-language intents → Copilot CLI + Playwright MCP generate and self-heal E2E cases, guarded by AST assertion check + exact mutation gate (7 generated + 7 healed) | Playwright, TypeScript, Copilot CLI, MCP |
| [dual-agent-dev-review-demo](./ai-lab/dual-agent-dev-review-demo/) | Dual Agent Dev Review — Writer implements against a frozen spec; Reviewer independently re-runs tests and emits md + json reports; orchestrator decides mechanically by JSON (82 tests, zero deps, CI never calls AI) | Node.js ESM, `node:test` |
| [llm-agent-tutorial](./ai-lab/llm-agent-tutorial/) | LLM Agent Engineering Tutorial — Prompt/Context/Harness/Loop 四件套 + function-calling + Reflexion (single-file, zero runtime dependency; 42 offline + 2 integration tests) | Python, OpenAI-compatible API |

### 多媒体测试 (Multimedia Testing)

| Project | Description | Tech Stack |
|---------|-------------|------------|
| [av-testing-demo](./projects/multimedia/av-testing-demo/) | Audio/Video (AV) automated testing — spec assertions (resolution/duration/fps/codec/bitrate/audio layout) + audio ASDR + PSNR/SSIM + multi-codec comparison + frame-diff visualization (19 tests) | Python, pytest, ffmpeg (imageio-ffmpeg) |

### DevOps

| Project | Description | Tech Stack |
|---------|-------------|------------|
| [cicd-demo](./infra/cicd-demo/) | DevOps Infrastructure Platform (IaC + GitOps + Monitoring) | Terraform, K8S, ArgoCD, Prometheus |

---

## Performance Testing Highlights | 性能测试亮点

### [performance-testing-platform](./projects/platform/performance-testing-platform/) — Capacity Test

> k6 + JMeter 双引擎 | Express Cluster (多核) | Grafana + InfluxDB 可观测

**旗舰案例：容量边界与瓶颈定位**

| 要素 | 内容 |
|------|------|
| 问题 | 确认本机部署的 API 在给定延迟/错误率 SLA 下的安全并发边界，并区分应用、数据库和硬件瓶颈。 |
| 方法 | 在 MacBook Pro Intel i5-1038NG7 (4C8T, 16GB) 上进行 28 轮 k6 阶梯/二分测试；清洁数据库后复测，用 0% 写入对照组及 CPU、event-loop 指标交叉判断。 |
| 结果 | 6000 VUs 测得 p95=490ms、错误率 0%、约 6,796 req/s；6125 VUs 未达 SLA。 |
| 限制 | 结果仅适用于上述单机、8-worker、SQLite 环境；早期污染轮次已作废，临界区存在波动，不能作为其他硬件或生产环境容量承诺。 |
| 复现 | `cd projects/platform/performance-testing-platform && npm ci && npm run capacity:test` 可运行当前单轮场景；重做历史 28 轮需逐轮清理数据库并遵循[容量测试报告](./projects/platform/performance-testing-platform/docs/qa/reports/capacity/capacity-report.md)。依赖 k6 和本机可用资源。默认 `CAPACITY_TARGET_VUS=5000` 高于报告结论的安全容量（3000 VUs），阈值失败（退出非 0）属预期；可用环境变量调整目标 VUs。 |

| 指标 | 值 |
|------|-----|
| 最大安全并发 | **~6000 VUs** (p95=490ms ✅, error=0%) |
| 吞吐量天花板 | **~6,800 req/s** |
| 拐点 | 6000~6125 VUs |
| 主要瓶颈 | **Node.js event loop (CPU-bound)** |

**瓶颈定位过程 (3层证据):**
- CPU 持续 99.9~100%；内存 avg 61%、磁盘 avg 9 MB/s（远低于 SSD 上限 ~2,200 MB/s）
- Event loop lag p95 随 VUs 线性增长：197ms@3000 → 324ms@6000 → 433ms@6125
- R20 对照组 (0% 写操作) p95 与混合流量相近 → 排除 SQLite 写锁为瓶颈

> 完整逐轮数据 → [performance-testing-platform/docs/qa/rtm.md](./projects/platform/performance-testing-platform/docs/qa/rtm.md)

---

## Skills Demonstrated | 技能展示

- **Test Automation | 测试自动化**: Cypress, Playwright, Selenium, Pytest
- **API Testing | API测试**: Postman, Newman
- **Security Testing | 安全测试**: OWASP ZAP, Nessus, DAST, OWASP Top 10 2021
- **Static Analysis | 静态分析**: clang 严格告警, cppcheck, 基线/豁免/增量门禁
- **Structural Coverage | 结构覆盖率**: 语句 / 分支 / MC-DC（llvm-cov）
- **Performance Testing | 性能测试**: k6, JMeter, Load/Stress/Spike Testing
- **CI/CD**: GitHub Actions, Docker
- **Cloud/K8S | 云原生**: Kubernetes, HPA, Chaos Mesh
- **Monitoring | 监控**: Prometheus, Grafana, InfluxDB

---

## CI/CD Workflows | 持续集成

| Workflow | Project | Trigger | Purpose |
|----------|---------|---------|---------|
| `cicd-demo-pr.yml` | cicd-demo | PR to main (`cicd-demo/**`) | **PR Pipeline**: lint + unit/contract tests + Docker build + quick security scan + `pr-gate` 聚合 (< 5 min) |
| `cicd-demo-deploy.yml` | cicd-demo | Push to main (`cicd-demo/**`), manual | **Deploy Pipeline**: Helm package + SBOM + Newman image push to ACR → staging (auto) → smoke test → production (manual approval) |
| `cicd-demo-terraform.yml` | cicd-demo | PR to main (`cicd-demo/terraform/**`) | **Terraform CI**: fmt-check + validate + Trivy IaC security scan + tf-gate |
| `docker-tests.yml` | cicd-demo | Nightly, manual | Docker regression tests |
| `security-scan.yml` | cicd-demo | Push/PR, daily, manual | Trivy + npm audit → SARIF |
| `security-tests.yml` | security-testing-demo | Push/PR, weekly, manual | DVWA + Juice Shop + ZAP + dependency scan |
| `k8s-ci.yml` | k8s-auto-testing-platform | Push/PR, manual | Code quality + unit tests + K8S integration |
| `robot-framework-ci.yml` | robot-framework-demo | Push/PR | Pabot parallel + Selenium Grid + Rebot merge (9 tests) |
| `sid-iam-ci.yml` | sid-iam-testing-platform | Push/PR, manual | Code quality + unit tests + integration (168 source-counted cases; CI output is runtime evidence) |
| `performance-ci.yml` | performance-testing-platform | Push/PR | Lint → unit + integration tests → k6 + JMeter smoke gate |
| `nightly-soak.yml` | performance-testing-platform | Nightly / weekly, manual | Performance / Nightly: soak-short daily + capacity weekly |
| `ai-testing-ci.yml` | ai-testing-platform | Push/PR, manual | AI Testing CI: code quality + unit tests (223 run, 25 LLM deselected) + coverage gates (total ≥ 85%, RAG/Vision ≥ 80%) |
| `setup-labels.yml` | repository | Manual (`workflow_dispatch`) | 一键创建/更新 18 个 `proj:xxx` labels |
| `repo-meta-ci.yml` | repository root | Push/PR, manual | docs/workflow/JSON/shell/Markdown links 轻量校验 + actionlint workflow 语义检查 + workflow 文档同步检查 |
| `sql-testing-demo-ci.yml` | sql-testing-demo | Push/PR | SQL Testing Demo CI: code quality (ruff) → unit tests (CRUD/queries/constraints/procedures) → integration tests (transactions/performance/reports) |
| `ivi-integration-ci.yml` | ivi-integration-lab | Push/PR | IVI Integration Lab CI: lint → unit tests → smoke → integration → regression (65 tests, Python 3.11/3.12 matrix) |
| `diag-log-triage-ci.yml` | diagnostics-log-triage-lab | Push/PR | Diagnostics Log Triage CI: code quality ∥ unit tests → integration → demo (167 tests, Python via .python-version) |
| `av-testing-ci.yml` | av-testing-demo | Push/PR | AV Testing Demo CI: unit tests (19, bundled ffmpeg) |
| `llm-agent-tutorial-ci.yml` | llm-agent-tutorial | Push/PR | LLM Agent Tutorial CI: ruff → offline unit tests (42, coverage ≥ 80%), no secrets |
| `llm-agent-integration.yml` | llm-agent-tutorial | Weekly, manual | Real-LLM integration tests (2), environment secret (main only), failure → auto Issue |
| `static-analysis-ci.yml` | static-analysis-coverage-lab | Push/PR | Static Analysis & Coverage CI: 严格告警 + 基线/豁免门禁 + 行/分支/MC-DC + 增量覆盖率（clang/llvm 18 固定版本）+ 变异测试 + SARIF → Code Scanning |
| `vibe-testing-ci.yml` | vibe-testing-demo | Push/PR | Vibe Testing CI：基线 + 覆盖率 + 生成用例 v1 (7) + 7 组精确变异 + 断言守卫 + 自愈 v2 (7)，不调用 AI |
| `dual-agent-dev-review-demo-ci.yml` | dual-agent-dev-review-demo | Push/PR | Dual Agent Dev Review Demo CI: 全量单元测试 (82) + 覆盖率双口径 + 审查报告 schema/一致性 + 机械决策（零依赖，不调用 AI） |
| `playwright-ci.yml` | playwright-demo | Push/PR | Playwright Demo CI: Chromium E2E/API/visual/a11y (38 tests) |
| `api-testing-ci.yml` | api-testing-demo | Push/PR | Validate Postman collections → Newman tests (316 assertions) |
| `microservice-ci.yml` | microservice-testing-platform | Push/PR, manual | Microservice Testing CI: code quality + unit/contract/integration/e2e/observability tests (138 tests) |
| `codeql-analysis.yml` | repository (JS+Python) | Push/PR, weekly | CodeQL 代码语义漏洞扫描 (XSS, SQLi, path traversal) |
| `commit-guard.yml` | repository | PR opened/updated | Commit Guard: Conventional Commits 格式校验 + secret 泄漏扫描 CI 兜底 |

| `copilot-setup-steps.yml` | repository | Push/PR to workflow file, manual | 预热 Node.js/Python 依赖缓存供 Copilot 使用 |

> **PR → Merge → Deploy 端到端流程**：`cicd-demo` 演示了完整的 CI/CD 闭环 — PR 触发并行的 lint/unit-tests/build/security-scan 四个 job 经 `pr-gate` 聚合，合并到 `main` 后自动触发 `build-and-package` → `deploy-staging`（自动）→ `deploy-production`（手动审批）。详见 [cicd-demo/README.md#pr--merge--deploy-流程](./infra/cicd-demo/README.md#pr--merge--deploy-流程) 的 ASCII / Mermaid 流程图与 Branch Protection 配置说明。

---

## Prerequisites | 运行环境要求

### 通用

| 软件 | 最低版本 | 验证命令 | 安装方式 |
|------|----------|----------|----------|
| Git | 2.x | `git --version` | git-scm.com |
| Node.js | 18+ | `node -v` | nodejs.org |
| npm | 9+ | `npm -v` | 随 Node.js |
| Python | 3.10+ | `python3 --version` | python.org |
| Docker | 20+ | `docker -v` | docker.com |
| Docker Compose | v2+ | `docker compose version` | 随 Docker Desktop |

### 各项目额外依赖

| 项目 | 额外依赖 | 安装方式 |
|------|----------|----------|
| playwright-demo | Playwright browsers | `npx playwright install` |
| security-testing-demo | OWASP ZAP, Docker | `docker compose up` 自动拉取 |
| k8s-auto-testing-platform | kubectl, Kubernetes cluster | docker.com/kubernetes |
| performance-testing-platform | k6, JMeter | `brew install k6 jmeter` (macOS) |
| microservice-testing-platform | Redis (Docker) | `docker compose up` 自动拉取 |
| static-analysis-coverage-lab | clang 18 / llvm-cov / cppcheck（可选） | macOS: `xcode-select --install`；Ubuntu: `apt install clang-18 llvm-18 libclang-rt-18-dev cppcheck` |

### 端口占用

以下端口需确保未被占用（按项目）：

| 端口 | 项目 | 服务 |
|------|------|------|
| 3000 | performance-testing-platform | Target API |
| 3001-3002 | api-testing-demo | json-server |
| 3003-3005 | microservice-testing-platform | Order / Inventory / Payment |
| 3010 | performance-testing-platform | Grafana |
| 3020 | k8s-auto-testing-platform | Grafana |
| 3100 | security-testing-demo | Juice Shop |
| 6379 | microservice-testing-platform | Redis |
| 8080 | k8s-auto-testing-platform | Test App |
| 8086 | performance-testing-platform | InfluxDB |
| 8090 | security-testing-demo | OWASP ZAP |
| 9090 | cicd-demo / k8s | Prometheus |

### 一键验证

```bash
git clone https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio.git
cd michael-zhou-qa-portfolio/projects/functional/playwright-demo
npm ci
npx playwright install chromium
npm test -- --project=chromium
```

### SID IAM Python 子项目

```bash
git clone https://github.com/zhoujuxi2028/michael-zhou-qa-portfolio.git
cd michael-zhou-qa-portfolio/projects/platform/sid-iam-testing-platform
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
pytest tests/ -v
```

## 根目录文件说明

| 文件 | 用途 |
|---|---|
| `package.json` / `package-lock.json` | 根目录 Husky 与少量跨项目脚本 |
| `.gitignore` | 忽略虚拟环境、coverage、worktree、临时产物 |
| `docs/guides/label-strategy.md` | GitHub Issue Label 使用规范 |
| `CLAUDE.md` | 仓库级简明协作规则 |

## GitHub Actions

仓库 workflow 文件统一放在 `.github/workflows/`，请直接以该目录为准。

## 参考文档
- 根目录规范：[`CLAUDE.md`](./CLAUDE.md)
- 架构与过程文档：[`docs/`](./docs/)
- 各子项目说明：对应目录下 `README.md` / `CLAUDE.md`
