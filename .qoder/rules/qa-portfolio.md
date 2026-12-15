---
trigger: always_on
---

# QA Portfolio — Qoder Rules

Repository: Michael Zhou's QA portfolio. Each project is self-contained (own `package.json` or `venv`); there are no workspaces. Full conventions: root `CLAUDE.md`, `AGENTS.md`, and each project's `CLAUDE.md` / `README.md`.

## Git & PR

- Never work on `main`. Use `feature/*`, `fix/*`, `docs/*`, `copilot/*`, or `hotfix/*`. Direct pushes to `main` / `master` / `release/*` are blocked by `.husky/pre-push` (admin escape: `ALLOW_DIRECT_PUSH=1`).
- Commits follow Conventional Commits: `<type>(<scope>)?!?: <subject>`, subject ≤ 72 chars, no trailing `.` or `。`. Types: `feat|fix|docs|style|refactor|test|chore|ci|perf|build|revert`; scope `[a-z0-9._/-]+`. Validate with `bash scripts/check-commit-guard.sh`; validate a candidate PR title with `--title`.
- Squash merge only: the PR title becomes the commit subject on `main`. Create PRs with `bash scripts/create-pr.sh --title "<PR 标题>" ...`; never use `--fill`, `--web`, `--editor`, or the web Compare button. Before `gh pr edit --title`, run `check-commit-guard.sh --title`, then wait for the new `edited` run (do not rerun the old run).
- Cloud Agent `report_progress` commits bypass Husky — CI `commit-guard.yml` still validates.

## Process & Quality

- Follow the 5-stage process (`docs/dev-process-checklist.md`): requirements → design → development → testing → closing. Pause for human review after each stage; never auto-advance. Stage 4 does not write new tests.
- Never mask failures: no `|| true`, no `continue-on-error`, no `--collect-only` as the final test command. Confirm CI turns red on a real failure.
- Any workaround must be tracked per `docs/process/workaround-tracking.md`.
- New pytest markers must be declared in `pytest.ini`; new dependencies must be added to `package.json` / `requirements.txt`.
- Native dependencies (`better-sqlite3`, `bcrypt`, `sharp`, `canvas`, ...) use exact versions and must be validated on Linux via `projects/platform/performance-testing-platform/scripts/test-linux.sh` before merge.

## CI & Docs

- All workflows live in root `.github/workflows/`. Any workflow change must register the exact filename in both root `README.md` and `CLAUDE.md`; run `bash scripts/check-workflow-doc-sync.sh <changed-files>`.
- Run `bash scripts/check-markdown-links.sh <changed .md files>` for Markdown changes.
- `docs/ARCHITECTURE.md` is the SSOT for doc ownership: keep one fact in one place, root `docs/` holds governance only, archives go to subdirectories; update related navigation when adding docs.
- Coverage targets: statements ≥ 80%, branches ≥ 70%, functions ≥ 75% (project configs may enforce stricter gates).

## Environment & Conventions

- Run project commands from inside the project directory; activate its venv (`.venv` in `av-testing-demo`) or use its own `node_modules`.
- Ports are pre-allocated across projects (table in root `CLAUDE.md`): 3000 perf API, 3001-3002 api json-server, 3003-3005 microservices, 3010/8086 perf Grafana/InfluxDB, 3020/8080 k8s, 3030 diagnostics API, 3100/8090 security, 4444 Selenium Grid, 6379 Redis, 8443 IWSVA, 9090 Prometheus. Do not reassign ports.
- Worktrees go to `~/.config/superpowers/worktrees/michael-zhou-qa-portfolio/`, not `.worktrees/` in the repo.
- Reply and write docs/comments in Chinese (`中文优先`); keep technical terms, library names, and identifiers in English. Be concise; prefer tables/lists over prose.
- k6 setup requests must be tagged (`tags: {name: 'setup'}`) so thresholds are not polluted; run `npm run jmeter:dryrun` before full JMeter tests.
- CI jobs that write files must `mkdir -p` first.
