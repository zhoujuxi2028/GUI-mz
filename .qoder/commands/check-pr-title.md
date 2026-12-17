---
description: Validate a PR or commit title against Commit Guard rules (Conventional Commits, ≤ 72 chars, no trailing period) before creating a PR or editing a PR title.
---

Validate this candidate PR/commit title: `$ARGUMENTS`

1. If the title is empty, ask the user for it. If they refer to an existing PR, read it with `gh pr view <N> --json title -q .title` and note the current branch with `git branch --show-current`.
2. From the repo root, run the repo validator and report its exit code and full output (never append `|| true`):

   ```bash
   bash scripts/check-commit-guard.sh --title "<candidate title>"
   ```

3. If it fails, explain which rule broke and propose 1-3 compliant alternatives that preserve the intent. Prefer short templates such as `fix(<scope>): <verb> <object> (#NNN)` or `docs(<scope>): sync workflow names (#NNN)`; keep total length ≤ 72 (type + scope + optional `(#NNN)` usually consume 18-22 chars). Validate every alternative with the same script.
4. If it passes, report PASS with the character count and remind the user:
   - Create the PR with `bash scripts/create-pr.sh --title "<title>" ...`; never use `--fill`, `--web`, `--editor`, or the web Compare & pull request button.
   - To rename an existing PR: validate first, run `gh pr edit <N> --title "<title>"`, then wait for the new `edited` workflow run — do not rerun the old run.
5. Rules: types `feat|fix|docs|style|refactor|test|chore|ci|perf|build|revert`; format `<type>(<scope>)?!?: <subject>` with scope `[a-z0-9._/-]+`; subject ≤ 72 chars; no trailing `.` or `。`; English subject, imperative mood.
