# AGENTS.md

This file provides guidance to Lingma (lingma.aliyun.com) when working with code in this repository.

Michael Zhou's QA portfolio: 19 **independent** test-automation projects (Node.js, Python, TypeScript, C) in one repo, plus shared CI and docs governance. No npm workspaces / no monorepo tooling — each project has its own `package.json` or `venv`, install and test separately. Root `package.json` exists only for Husky, lint-staged, and commitlint.

Full conventions live in `CLAUDE.md` (root) and each project's `CLAUDE.md` / `README.md`. This file is the fast entry point.

## Architecture (big picture)

- **Project grouping** — `projects/functional/`, `projects/platform/`, `projects/security/`, `projects/database/`, `projects/automotive/`, `projects/multimedia/`, `projects/quality/`, `ai-lab/` (AI testing), `infra/` (cicd-demo, k8s-auto-testing-platform). Full project table with paths: root `CLAUDE.md`.
- **Self-contained projects** — each project owns its dependencies, config (`pytest.ini` / `jest.config.js` / `playwright.config.ts`), tests, and standard `docs/` layout (`docs/architecture/`, `docs/qa/` with test-plan/RTM/reports, `docs/project-management/` with requirements/risks).
- **Root shared assets** — `scripts/` holds gates used by hooks and CI (`check-commit-guard.sh`, `check-markdown-links.sh`, `check-workflow-doc-sync.sh`, `create-pr.sh`, `lint-staged-ruff.sh`). All workflows live in root `.github/workflows/` (GitHub ignores workflows in subdirectories).
- **Docs governance** — `docs/ARCHITECTURE.md` is the SSOT for doc ownership: one fact in one place, `docs/` root only holds governance docs, archives go to subdirectories. Portfolio defect/waiver register: `docs/project-management/defect-tracking/`.
- **CI** — one workflow per project (`<project>-ci.yml`), plus repo-wide `commit-guard.yml`, `repo-meta-ci.yml`, `codeql-analysis.yml`. Naming: workflow `<Project> CI`, test job id `unit-tests`, display name `<Project> / <Stage>`. Any change under `.github/workflows/*.yml` must register the exact filename in **both** `README.md` and `CLAUDE.md` (`scripts/check-workflow-doc-sync.sh`).
- **Merge flow** — squash merge only; the PR title becomes the squash commit subject. `Commit Guard` validates the PR title (format, ≤ 72 chars, no trailing period). Create PRs with `bash scripts/create-pr.sh --title "<PR 标题>" ...` (rejects `--fill`/`--web`/`--editor`); never use the web *Compare & pull request* button. Before `gh pr edit --title`, run `bash scripts/check-commit-guard.sh --title "<PR 标题>"`; after editing, rerun the new `edited` run instead of rerunning the old run.

## Critical rules

- **Never work on `main`.** Use `feature/*`, `fix/*`, `docs/*`, `copilot/*`, or `hotfix/*`. `.husky/pre-push` rejects direct pushes to `main`/`master`/`release/*` (admin escape: `ALLOW_DIRECT_PUSH=1`). Adding a branch prefix requires updating the whitelist in `projects/platform/performance-testing-platform/tests/unit/scripts/stage4-selftest-fast.bats`.
- **5-stage process** (requirements → design → development → testing → closing). Pause for human review after each stage; never auto-advance. Checklist: `docs/dev-process-checklist.md`; gate automation: `phase-gate` skill. Stage 4 does not write new tests.
- **Conventional Commits**, subject ≤ 72 chars, no trailing period. Types: `feat|fix|docs|style|refactor|test|chore|ci|perf|build|revert`. Enforced by `.husky/commit-msg` + CI `commit-guard.yml`.
- Cloud Agent `report_progress` commits **bypass Husky** — CI `commit-guard.yml` still blocks; keep subjects short.
- **Never mask failures**: no `|| true`, no `continue-on-error`, no `--collect-only` as the final test command. Verify CI goes red on a real failure.
- **中文优先** — replies, docs, and new comments/test descriptions in Chinese; keep technical terms and identifiers in English (see `.github/copilot-instructions.md`).

## Hooks (auto-run; require root `npm install`)

| Hook | Does |
|------|------|
| `pre-commit` | Secret scan on staged diff (allowlist `.secretsallow`) + lint-staged: `ruff` for `*.py` (per project via `scripts/lint-staged-ruff.sh`: project venv ruff from the project dir, else root fallback), `eslint` for `microservice-testing-platform` / `playwright-demo` JS/TS |
| `pre-push` | Commit Guard + markdown link check (changed `.md`) + workflow-doc sync + perf quality gates when `projects/platform/performance-testing-platform/` changed (lint, format, unit tests, BATS fast) |

## Commands

Root setup: `npm install` (Husky + lint-staged + commitlint). Python setup: `python3 -m venv venv && source venv/bin/activate && pip install -r requirements.txt` (use `requirements-dev.txt` in `llm-agent-tutorial`, `.venv` in `av-testing-demo`).

Node.js projects (run inside the project dir):

| Project (path) | Test / verify |
|----------------|---------------|
| `projects/platform/performance-testing-platform` | `npm test` (unit) · `npm run test:coverage` · `npm run lint` · `npm run k6:smoke` · `npm run jmeter:smoke` · `bash scripts/integration-test.sh` (mutex lock; stale: `rm -rf /tmp/integration-test.lock`) · `npm run capacity:test` (default target 5000 VUs > safe 3000, threshold failure expected) |
| `projects/functional/playwright-demo` | `npx playwright install` once, then `npx playwright test` (`--project=chromium\|firefox\|webkit`, `npm run test:a11y`, `npm run test:visual`, `npm run test:api`) |
| `projects/functional/api-testing-demo` | start `npm run server` (json-server :3001) then `npm test`; `npm run validate` (collection/env schema); root shortcuts `npm run test:api`, `npm run validate:api` |
| `projects/platform/microservice-testing-platform` | `npm run test:unit\|contract\|integration\|e2e\|observability`; integration needs `docker compose up -d` (Redis :6379) |
| `projects/functional/iwsva-cypress-e2e` | `npm test` (single spec) · `npm run test:all`; needs IWSVA at :8443 |
| `ai-lab/vibe-testing-demo` | `npm ci && npx playwright install chromium`; `npm run lint && npm run typecheck && npm run test:coverage`; `npm test` (7 generated) · `npm run test:mutant`; `node scripts/check-assertions.mjs tests/generated/v1 tests/generated/v2` |
| `infra/cicd-demo` | Terraform / Helm / ArgoCD — see `infra/cicd-demo/CLAUDE.md` |

Python projects (run inside the project dir, venv activated):

| Project (path) | Test / verify |
|----------------|---------------|
| `ai-lab/ai-testing-platform` | `pytest tests/ -v -m "not llm and not integration"` (LLM tests need `OPENAI_API_KEY`; coverage gates: total ≥ 85%, RAG/Vision ≥ 80%) |
| `ai-lab/llm-agent-tutorial` | `python -m pytest` (42 offline, integration excluded by default) · `python -m pytest -m integration` (2 real-LLM) · `python -m pytest --cov=mini_agent --cov-fail-under=80` · `ruff format --check mini_agent.py tests && ruff check .` |
| `infra/k8s-auto-testing-platform` | `pytest tests/ -v -m "not integration"` for unit |
| `projects/security/security-testing-demo` | black/isort/flake8 + `pytest tests/ -v`; Docker brings up Juice Shop (:3100) / ZAP (:8090) |
| `projects/database/sql-testing-demo` | `pytest tests/ -v`; needs Docker/OrbStack running (testcontainers PostgreSQL 16) |
| `projects/automotive/ivi-integration-lab` | `make ci` (all) · `pytest tests/ -v -m smoke\|integration\|regression` · `pytest --cov=src` |
| `projects/automotive/diagnostics-log-triage-lab` | `make lint` · `make test` (unit + coverage gate 85%) · `make integration` · `make demo` · `make serve` (:3030); local venv Python 3.13, CI reads .python-version (3.13) |
| `projects/multimedia/av-testing-demo` | `pytest -v` (19 tests; bundled ffmpeg via `imageio-ffmpeg`) |
| `projects/quality/static-analysis-coverage-lab` | `bash scripts/gate.sh [--level A]` · `bash scripts/analyze.sh` · `bash scripts/cover.sh full\|partial` · `bash scripts/verify-linux.sh` (CI-equivalent) · `python3 -m unittest discover -s tests -p 'test_*.py'` |
| `projects/platform/sid-iam-testing-platform` | `pytest tests/ -v` (mock services, no real SID env) |
| `projects/functional/selenium-demo` | `pytest tests/ -v`; black/flake8; needs browser + IWSVA env |
| `projects/functional/robot-framework-demo` | `docker-compose up -d` (Selenium Grid :4444), then `bash scripts/run_pabot.sh`; Rebot merges reports |

Single test:

- pytest: `pytest tests/path/test_file.py::test_name -v` (or `-k "expr"`)
- Jest: `npm test -- <path> -t "name"`
- Playwright: `npx playwright test <spec> -g "title"`
- Cypress: `npx cypress run --spec <spec>`

Lint / quality tooling differs by project: Python uses `black` + `isort` + `flake8 --max-line-length=120 --extend-ignore=E203` (newer projects such as `llm-agent-tutorial`, `sql-testing-demo`, `diagnostics-log-triage-lab` use `ruff`; pre-commit runs `ruff` on staged `.py`); Node uses `eslint` + `prettier`. Default coverage targets: statements ≥ 80%, branches ≥ 70%, functions ≥ 75% (some projects enforce stricter gates — check project `CLAUDE.md`).

Local gate commands before pushing:

```bash
bash scripts/check-commit-guard.sh --title "<PR 标题>"     # validate a PR/commit subject
bash scripts/check-markdown-links.sh <changed .md files>   # markdown relative links
git diff --name-only origin/main...HEAD > /tmp/changed-files.txt
bash scripts/check-workflow-doc-sync.sh /tmp/changed-files.txt   # when workflows changed
```

## Gotchas

- **Ports are pre-allocated** to avoid cross-project conflicts; full table in `CLAUDE.md`. Common: 3000 perf API, 3001–3002 api json-server, 3003–3005 microservices, 3010/8086 perf Grafana/InfluxDB, 3020/8080 k8s Grafana/Test App, 3030 diagnostics triage API, 3100/8090 security, 4444 Selenium Grid, 6379 Redis, 8443 IWSVA, 9090 Prometheus.
- New pytest markers must be declared in `pytest.ini` (strict markers) or CI fails.
- New deps must be added to `package.json` / `requirements.txt`; CI writes files — ensure dirs exist (`mkdir -p`).
- k6 setup requests pollute thresholds — tag them (`tags: {name: 'setup'}`). Run `npm run jmeter:dryrun` before full JMeter tests.
- Native deps (`better-sqlite3`, `bcrypt`, `sharp`, `canvas`): pin exact versions (no `^`); macOS green ≠ Linux safe — pre-validate with `bash projects/platform/performance-testing-platform/scripts/test-linux.sh`. Dependabot PR triage flow is in `CLAUDE.md`.
- Worktrees go to `~/.config/superpowers/worktrees/michael-zhou-qa-portfolio/`, not `.worktrees/` in-repo.

## Qoder assets

Project-level Qoder configuration lives in `.qoder/` (index: `.qoder/README.md`). Qoder rules override `AGENTS.md` on conflict.

| Asset | Path | Entry point |
|-------|------|-------------|
| Rules (`always_on`) | `.qoder/rules/qa-portfolio.md` | auto-injected every request |
| Rules (`always_on`) | `.qoder/rules/dual-agent-demo.md` | 仅 `ai-lab/dual-agent-dev-review-demo/` 适用 |
| Skill | `.qoder/skills/phase-gate/SKILL.md` | `/phase-gate <phase> [project-dir]` |
| Skill | `.qoder/skills/dual-agent-workflow/SKILL.md` | `/dual-agent-workflow <user\|todo>` |
| Skill | `.qoder/skills/pr-triage/SKILL.md` | `/pr-triage <PR 号\|URL> [--diagnose-only]` |
| Subagent | `.claude/agents/pr-ci-triage.md` | pr-triage 的只读日志诊断子 agent |
| Skill | `.qoder/skills/bugfix/SKILL.md` | `/bugfix <issue 号\|URL\|问题描述> [--repro-only\|--plan-only]` |
| Custom command | `.qoder/commands/check-pr-title.md` | `/check-pr-title "<title>"` |

Qoder equivalent of `.claude/skills/phase-gate/SKILL.md`; keep both in sync when the 5-stage process changes.

## References

- `CLAUDE.md` — root source of truth: full project table, port allocation, workflow table, commit/branch rules, Dependabot/native-dep procedures.
- `.github/copilot-instructions.md` — language preference and Copilot-specific conventions.
- `docs/ARCHITECTURE.md` — documentation responsibility matrix (SSOT rules).
- `docs/dev-process-checklist.md` — 5-stage gate items.
- `docs/process/workaround-tracking.md` — required tracking for any workaround.
- `docs/process/label-strategy.md` — GitHub label strategy.
- `docs/GIT-COMMIT-CONVENTION.md` — commit format details.
- `docs/process/ci-workflow-verification-checklist.md` — CI change verification.
