---
name: bugfix
description: 在本仓库（QA Portfolio）按「理解与重现 → 方案设计 → 验证 → 回溯改进」闭环修复缺陷。用于处理 issue、报错或失败用例：先写失败测试复现，再定位根因并给出最小修复方案，跑回归与本地门禁并创建 PR，最后回溯漏出阶段并给出可落地的改进。当用户说「修这个 bug」「处理这个 issue」「复现一下这个问题」「#1234 修复一下」，或贴出 issue 链接、报错日志、失败用例时使用。
user-invocable: true
argument-hint: <issue 号|URL|问题描述> [--repro-only|--plan-only]
allowed-tools: Read, Grep, Glob, Bash, Write, Edit, Agent
---

# Bugfix — 缺陷修复四步闭环

处理本仓库（`zhoujuxi2028/michael-zhou-qa-portfolio`）的缺陷与 bug。与 `/pr-triage` 分工：本 skill 管「issue / 报错 → 修复 PR → 回溯改进」；已开 PR 的 CI 失败交给 `/pr-triage`。

## Usage

```
/bugfix 1084                        # 全流程：理解与重现 → 方案设计 → 验证 → 回溯改进
/bugfix <issue URL> --repro-only    # 只做第 1 步：理解与重现
/bugfix "登录接口 500" --plan-only   # 做到第 2 步：给出方案，不改代码
```

## 第 1 步：理解问题，重现问题

1. **收集事实**：
   - issue：`gh issue view <N> --json title,body,labels,comments`；其他来源取原文与上下文。
   - 读相关代码与历史：`git log -S "<符号>"`、`gh search prs`、`docs/project-management/defect-tracking/defect-register.md`（§4 Closed Defects、§5 跨项目模式追踪，看是否同型复发）。
   - 明确三件事：报错位置（file:line）、触发条件、预期行为；区分「用户描述」与「已验证事实」。
2. **先复现再动手**：
   - 可测代码：先写/改一条最小回归测试，确认它**因该 bug 失败**（red），记录命令与关键报错行。
   - 不便单测：用最小脚本 / curl / CLI 复现，记录输入、实际输出、预期输出。
   - 任务代码例外（`ai-lab/dual-agent-dev-review-demo` 的 `src/<task>/`、`tests/<task>/`）：编排者不写任务测试，用临时脚本（`node --input-type=module -e` / curl，不改仓库文件）复现并记录输入、实际输出、预期输出；回归用例交给 Writer 在对应轮次补。
   - 无法复现：列出尝试过的环境与步骤，向用户要缺失信息（版本、步骤、日志）；**不得凭猜测改代码**。
3. **定位根因**：沿调用链确认真正出错的位置（不是报错表象），一句话写清「根因 + 证据（file:line）」。

## 第 2 步：寻找解决方案，设计方案

1. **找同类做法**：仓库内相同模式的实现、历史修复 PR、缺陷台账，避免重复造法与重复缺陷；方案与仓库现有约定保持一致。
2. **给出最小方案**：
   - 改动点（file:line）与改法（1–3 句）；
   - 为什么修根因而不是症状；
   - 备选方案与取舍（如有多个方向）；
   - 回归测试计划：新增/修改哪些用例（含边界输入）。
3. **风险与边界检查**（命中先停下问用户）：
   - 目标是 `ai-lab/dual-agent-dev-review-demo/` 的任务代码（`src/<task>/`、`tests/<task>/`）→ 改用 `/dual-agent-workflow`，按 handoff 清单执行（编排者不改 `src/<task>/`、`tests/<task>/`，不替 Reviewer 下结论）：
     1. **定方向并授权**：修复方向、spec 变更（vN → vN+1）与共享资产改动（`public/`、`src/shared/` 等）由项目所有者拍板；spec 冻结，两个 Agent 都不得自行修改。
     2. **基线 PR**：把获授权的 spec、架构文档与共享资产改动合并为基线（`feat(<task>): round N baseline ...`）。
     3. **Writer 轮**：按 `.claude/agents/dual-agent-writer.md` 启动 Writer，只改 `src/<task>/`、`tests/<task>/`；一轮一个 squash commit，越权校验以本轮 commit 范围为界。
     4. **Reviewer 轮与运行记录**：Reviewer 只写 `reviews/<task>/round-<N>/review-report.{md,json}` 并独立复跑测试；编排者写 `docs/runs/<YYYY-MM-DD>-<task>-round-<N>.md`，跑 `validate-report.mjs` 与 `decide.mjs`。决策器已知空隙：需求全 PASS 且仅 minor 时 `decide.mjs` 输出 PASS，而报告可从严标 `PASS_WITH_NOTES`（待人工拍板），差异须写入运行记录，编排者不替 Reviewer 改判。
     5. **一次授权合并**：由用户一次列清合并范围（基线 PR、Writer PR、报告 PR），每个 PR CI 全绿再 squash 合并；合并后核对 issue 是否自动关闭、本地 `main` 是否同步。
   - `src/shared/`、`public/`、`scripts/`、`docs/` 属共享/基线资产，改动需人工显式授权（`.qoder/rules/dual-agent-demo.md`）。
   - 需要新增依赖、改公共行为或影响其他项目时，先说明影响面。
   - 属于缺陷或跨项目复发 → 第 4 步补记台账。
4. `--plan-only` 在此停止并输出方案；方案较大或有多个可选方向时，先经用户确认再改代码。

## 第 3 步：验证方案

1. **实现**：在新分支（`fix/*`，禁止在 `main` 上改）做最小改动，不做顺手重构；确认 red → green。
2. **回归**：按 `AGENTS.md` 中对应项目的测试命令跑受影响项目的全量测试与覆盖率门禁；补边界用例。
3. **本地门禁**：改文档跑 `bash scripts/check-markdown-links.sh <changed .md>`；改 workflow 跑 `bash scripts/check-workflow-doc-sync.sh` 并同步根 `README.md` / `CLAUDE.md` 登记；提交前 `bash scripts/check-commit-guard.sh --title "<PR 标题>"`。
4. **提交与 PR**：Conventional Commits（subject ≤ 72、无结尾句号）；`bash scripts/create-pr.sh --title "<PR 标题>" --body-file <body.md>`（禁止 `--fill`/`--web`/`--editor`）。若报 TLS handshake timeout 等瞬时错误：先 `gh pr list --head <branch>` 确认 PR 未创建再重试，并确认 body 文件仍存在（`/tmp` 可能被清理）。
5. **CI 与收尾**：刚建 PR 立刻 `gh pr checks <N> --watch` 可能报 "no checks reported"，先轮询 `gh pr view <N> --json statusCheckRollup --jq '.statusCheckRollup|length'` 直到 >0 再 watch；docs-only PR 触发的检查项较少（如无 CodeQL）属正常。CI 失败转 `/pr-triage`；评论、force push、`--squash` 合并等共享写操作先经用户确认。属于缺陷或跨项目复发模式时，补记 `defect-register.md`（PDEF）与 notes 的 `cicd-defects-log.md`（DEF），编号互引。
6. 修复循环 ≤ 3 轮；同一问题连续 2 轮未解决或范围失控 → 停下升级人工。

## 第 4 步：回溯与改进（为什么没有更早暴露）

修复验证通过后必做，回答三个问题：**漏在哪一阶段、为什么漏、以后怎么防**。

1. **逐阶段回溯**（对照 `docs/dev-process-checklist.md`）：
   - **需求 / 设计**：spec、设计文档、测试用例设计是否缺了这条约束（输入校验、错误映射、边界输入）？评审为什么没发现？
   - **开发**：实现是否偏离设计？编码时本可发现吗（约定、静态检查、复用已有工具函数）？
   - **测试**：为什么测试没拦住——没有用例 / 缺边界用例 / 断言不足 / 被跳过或未执行 / 覆盖率门槛没覆盖到该文件？
   - 结论必须写到「阶段 + 具体缺口 + 证据」（如「测试阶段：`tests/shared/http-server.test.js` 无畸形 `%` 用例」），不写「测试不够」这类空话。
2. **改进动作（每条都要有落点，不接受「以后注意」）**：
   - 测试缺口 → 本次已补回归用例，并 grep 同模式调用点举一反三。
   - 需求 / 设计缺口 → 补 spec、设计文档、测试用例设计或项目 `risks.md`。
   - 流程 / 门禁缺口 → 更新 `docs/dev-process-checklist.md`（SSOT），按顺序同步 `.claude/skills/phase-gate/SKILL.md`、`.qoder/skills/phase-gate/SKILL.md`、`.qoder/rules/qa-portfolio.md`；**流程文件改动先经用户确认，不顺手改**。
   - 跨项目复发或季度内同型 ≥3 次 → `defect-register.md` §4/§5 登记（PDEF）与 notes `cicd-defects-log.md`（DEF），编号互引；P0/P1 或模式触发时按 `docs/project-management/postmortems/README.md` 写 RCA / postmortem；权宜方案按 `docs/process/workaround-tracking.md` 登记。
3. **复用现有资产，不另造流程**：`/phase-gate`（5 阶段门禁）、`/pr-triage`（CI 失败 F1–F10 与台账判定）、`/dual-agent-workflow`（Reviewer 独立复跑）、`docs/project-management/defect-tracking/`（严重度→RCA、模式追踪）、`docs/project-management/postmortems/`（季度复盘 / 专项 RCA / 问题闭环）。暂无专门的复盘 skill——回溯由本步骤固化；流程级改动走人工评审。
4. 小 bug 可精简，但「漏出阶段 + 至少 1 条可执行改进 + 是否需记台账」三项必答；没有流程级缺口时写明「无需流程改动」及理由。

## 输出格式

结论用表格给出，结论必须附证据（命令输出 / file:line / PR 链接）：

| 项 | 内容 |
|----|------|
| 问题 | 来源（issue/报错）+ 触发条件 + 预期行为 |
| 复现 | 失败测试或复现命令 + 实际 vs 预期 |
| 根因 | file:line + 1–2 句 |
| 方案 | 改动点 + 取舍 + 测试计划 |
| 验证 | red → green、回归与门禁结果、PR 链接 |
| 回溯 | 漏出阶段（设计/开发/测试）+ 原因 + 改进落点（文件 / issue） |
| 待确认 | 需用户拍板的动作 |

## 硬规则

1. **先复现再修**：没有失败的复现证据不改代码；不能复现就停在第 1 步要信息。
2. **禁止掩盖失败**：不写 `|| true`、`continue-on-error`，不跳过用例、不削弱断言、不以 `--collect-only` 作为最终测试命令。
3. **最小改动**：只修本问题，不夹带重构或无关改动；结论只信实际命令输出。
4. **授权边界**：共享/基线资产与跨范围改动先停下问用户；`ai-lab/dual-agent-dev-review-demo/` 另遵守 `.qoder/rules/dual-agent-demo.md`。
5. **共享写操作先确认**：评论、force push、合并等，除非用户已明确授权处理完该 issue。
6. **回溯要落地**：不写「以后注意」；每条改进有明确落点（用例 / 文档 / 检查表 / 台账），涉及流程 SSOT 或共享资产先经用户确认。
