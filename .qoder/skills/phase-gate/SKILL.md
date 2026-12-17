---
name: phase-gate
description: Run the 5-stage development process gate checks for the QA Portfolio repository (requirements, design, development, testing, closing) against docs/dev-process-checklist.md. Use when moving between stages, checking stage readiness, preparing for human review, or when the user says "phase gate", "stage gate", "stage check", "checklist", or "ready for review".
---

# Phase Gate — Stage Transition Checklist

Gate the repository's 5-stage process (`docs/dev-process-checklist.md`). Every stage ends with human review; **never auto-advance to the next stage**.

## Usage

```
/phase-gate <phase> [project-dir]
```

- `<phase>`: `1|requirements`, `2|design`, `3|development`, `4|testing`, `5|closing`
- `[project-dir]`: project path (e.g. `projects/platform/performance-testing-platform`); ask if ambiguous.

## Workflow

1. **Read `docs/dev-process-checklist.md` first** — it is the source of truth. If it differs from these tables, follow the checklist and report the difference.
2. Resolve the phase and project directory; ask the user when ambiguous.
3. Check **every** item for that phase:
   - **Auto-verify** with real commands/file checks (show command output).
   - **Manual-verify** items are flagged for user confirmation — never skip them.
4. Report a table:

| # | Item | Status | Evidence |
|---|------|--------|----------|
| 1 | ... | PASS/FAIL/MANUAL | command output or file path |

5. Gate decision:
   - ALL PASS → `Gate PASSED — ready for human review before Stage N+1`
   - ANY FAIL → `Gate BLOCKED — N item(s) need attention` + concrete fixes
   - MANUAL items → `Gate PENDING — N item(s) need user verification`
6. **Stop and wait for explicit user approval.** Do not start Stage N+1 automatically.

## Project command shortcuts

Detect project type from files:

- **Node.js** (`package.json`): `npm test`, `npm run lint`, `npm run test:coverage`, `npx prettier --check .`
- **Python** (`pytest.ini` / `requirements.txt`): `pytest tests/ -v`, `black --check src/ tests/`, `isort --check-only src/ tests/`, `flake8 src/ tests/ --max-line-length=120 --extend-ignore=E203`, `pytest --cov`
- **C** (`projects/quality/static-analysis-coverage-lab`): `bash scripts/gate.sh`, `bash scripts/verify-linux.sh`
- Otherwise use the commands in the project's `CLAUDE.md` / `README.md`.

## Stage 1 — Requirements

| # | Item | Verification |
|---|------|--------------|
| 1 | Issue read, objective clear | MANUAL |
| 2 | User stories / use cases defined | MANUAL |
| 3 | Scope confirmed (phases, boundaries) | MANUAL |
| 4 | Feasibility assessed; dependencies identified | MANUAL |
| 5 | Requirements numbered (e.g. `AUTH-01`) | `grep -E '[A-Z]+-[0-9]+' docs/project-management/requirements.md` |
| 6 | Requirements documented | `test -s docs/project-management/requirements.md` |
| 7 | Initial risks recorded | `test -s docs/project-management/risks.md` |
| 8 | New project: base doc scaffold | `test -f CLAUDE.md && test -f README.md && test -d docs/` |

## Stage 2 — Design

| # | Item | Verification |
|---|------|--------------|
| 1 | Implementation plan written | `find docs/project-management -name 'implementation-plan*'` |
| 2 | Plan reviewer executed; issues fixed | MANUAL — look for review/fix record in plan |
| 3 | Architecture doc updated | `find docs/architecture -maxdepth 1 -iname 'architecture*.md'` + content |
| 4 | Test strategy doc updated | `test -s docs/qa/test-plan.md` |
| 5 | Risk list with mitigations | `test -s docs/project-management/risks.md` |
| 6 | High-risk items (<70% confidence) PoC-validated | MANUAL (if applicable) |
| 7 | Migration items have per-file diff analysis | MANUAL (if applicable) |
| 8 | Consistent with existing project patterns | MANUAL spot-check (layout, config, naming) |

## Stage 3 — Development

| # | Item | Verification |
|---|------|--------------|
| 1 | Prerequisites verified | `which <tool>` / `<tool> --version` |
| 2 | TDD followed (RED → GREEN → REFACTOR) | MANUAL — check git history |
| 3 | Source code in `src/` | `ls src/` |
| 4 | Unit tests in `tests/unit/` | `ls tests/unit/` |
| 5 | Integration tests implemented now (not Stage 4) | `ls tests/integration/` or `scripts/integration-test.sh` |
| 6 | Config files updated | `package.json` / `requirements.txt`, `pytest.ini` / `jest.config.js` etc. |
| 7 | Independent commit per task | `git log --oneline <base>..HEAD` |
| 8 | Commit subjects pass Commit Guard | `bash scripts/check-commit-guard.sh` (repo root) |
| 9 | Lint passes | project lint command |
| 10 | New dependencies in manifest | cross-check imports vs `package.json` / `requirements.txt` |
| 11 | No hardcoded paths, secrets, credentials | inspect `src/` for hardcoded paths and `password\|secret\|api_key\|credential`; review matches |
| 12 | Self-test evidence exists | MANUAL — ask for actual command output, not file existence |
| 13 | Risk list updated | `docs/project-management/risks.md` |
| 14 | Config file format follows project conventions | inspect `.properties`, `.env`, `config/*.json` naming, format, and comments |

## Stage 4 — Testing

> Stage 4 does **not** write new tests. Needing new tests means Stage 3 DoD was not met — go back and redo.

| # | Item | Verification |
|---|------|--------------|
| 1 | All unit tests PASS | `npm test` or `pytest tests/ -v` |
| 2 | Lint passes | project lint command |
| 3 | Format passes | `npx prettier --check .` or `isort --check-only src/ tests/` |
| 4 | Coverage meets threshold; incremental coverage not decreased | `npm test -- --coverage` or `pytest --cov`; compare against latest green baseline |
| 5 | Integration / E2E tests PASS | project integration command |
| 6 | Test reports produced | `coverage/` etc. (if applicable) |
| 7 | CI pipeline green | `gh run list --limit 3` / `gh pr checks` |
| 8 | No workaround masking failures | verify absence of `|| true`, `continue-on-error`, `skip` in CI |
| 9 | CI red verification done | MANUAL — intentionally fail a test once, confirm CI turns red, then revert |
| 10 | Failures classified; flaky cases triaged P0/P1/P2 and registered | MANUAL |
| 11 | JMeter dry-run passed (if applicable) | `npm run jmeter:dryrun` |
| 12 | Local pre-commit checklist passed | cross-reference root `CLAUDE.md` |
| 13 | Risks exposed by testing assessed | `docs/project-management/risks.md` |

## Stage 5 — Closing

| # | Item | Verification |
|---|------|--------------|
| 1 | On a feature branch, never `main` | `git branch --show-current` |
| 2 | PR created via `scripts/create-pr.sh --title "..."` | `gh pr list --head $(git branch --show-current)` |
| 3 | PR title passes Commit Guard | `bash scripts/check-commit-guard.sh --title "<PR title>"` |
| 4 | Project `README.md` finalized | `test -s README.md` + content check |
| 5 | Project `CLAUDE.md` finalized | `test -s CLAUDE.md` + content check |
| 6 | Root `CLAUDE.md` registered (Projects, Quick Commands, GitHub Actions) | grep root `CLAUDE.md` for project name |
| 7 | Root `README.md` registered | grep root `README.md` for project name |
| 8 | Workflow docs synced (if `.github/workflows/*.yml` changed) | `bash scripts/check-workflow-doc-sync.sh <changed-files>` |
| 9 | Wiki synced (if needed) | MANUAL |
| 10 | Final risks confirmed; leftovers recorded as Issues | `docs/project-management/risks.md` |
| 11 | PR merged (squash) and Issue closed | `gh pr view --json state`, `gh issue view <N> --json state` |

## Rules

1. Read `docs/dev-process-checklist.md` before gating — never rely on memory alone.
2. Run real commands for auto-verifiable items; never assume or guess.
3. Show actual command output as evidence for PASS/FAIL.
4. Never skip MANUAL items — flag them explicitly for user review.
5. Never proceed to the next stage without explicit user approval.
6. On failure, explain the issue and suggest the concrete fix.
7. Any workaround must be tracked per `docs/process/workaround-tracking.md`.
8. Reply in the user's language (Chinese when the user writes Chinese).
