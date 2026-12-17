# Round 2 设计阶段复审报告（任务：design）

- 复审对象：round-1 报告 7 条问题的修复（编排者 commit 945a15ed）
- 复审方式：重读 workflow §2/§6/§9/§11/§12、implementation-plan Task 1/2/提交表、test-plan §6、architecture §1/§6、requirements DAR-09 与增量表、README / 项目 CLAUDE.md 命令注释；越权正则与 commit 格式均做实际命令验证
- 审查日期：2026-12-16

## 1. 总体结论

**FAIL**（0 blocker / 1 major / 2 minor，共 3 条剩余问题；14 项需求中 DAR-04 未通过）

round-1 的 1 blocker + 6 条 minor 中，除"报告目录迁移"外全部闭环且可复核：

- 越权白名单已改为前缀匹配并实测有效：`src/todo/todo-store.js`、`src/user/ui/can.js`、`tests/user/user.test.js` 通过；`public/app.js`、`reviews/user/round-1/review-report.json` 被拒（`grep -vE` 实测输出恰为这两条）。
- 轮次改为按任务独立计数，implementation-plan:49/59 标题与 :112-119 提交表一致（todo round 1 → 报告 → user round 1 → 报告 → 决策器 → user round 2 → 修复报告 → CI），"报告紧随被审 commit"的表述与表一致。
- test-plan:105 的 glob 已改为 `reviews/*/round-*/review-report.json`，带 task 维度。
- architecture:10 改为「CI 用 LTS，项目要求 ≥ 22.8」，与 §1.1、implementation-plan:10、test-plan:23 一致；architecture:171 补「403 无 `user:list`」。
- workflow:15 Writer 读列已加 `public/`（只读，用于对齐导出名）。
- requirements:69 DAR-09 ⑤ 补「UNCOVERED 一律不可降级」，:84-85 增量表补 V3-5/V3-6（:83 的 V3-4 也已改写）。
- README:32、CLAUDE.md:25 均改为「第 3 阶段」。

remaining 的 major 是同一轮"报告目录迁移"没有做全：workflow 的第 2、6、9 节仍是旧路径，其中 §2 是 Reviewer 的**写授权**本身。

## 2. 剩余问题清单

| ID | 文件:行 | 级别 | 需求 | 说明 | 建议 |
|----|---------|------|------|------|------|
| ISSUE-1 | docs/architecture/agent-dev-review-workflow.md:15（另见 :67、:161、implementation-plan.md:28） | major | DAR-04 | 报告目录迁移未全量完成，四处仍是旧路径：① §2 Reviewer 写授权写「仅 `reviews/round-<N>/review-report.md` 与 `.json`」，而 §11（:206-207）与 §6（:51）要求写到 `reviews/<task>/round-<N>/` —— Reviewer 按 §2 落盘则报告落到 `reviews/round-1/`，test-plan:105 的 glob `reviews/*/round-*/review-report.json` 匹配不到，`validate-report.mjs` 因无匹配退非 0 → CI 变红或报告漏审；② §6（:67）的决策命令仍是 `--report reviews/round-2/review-report.json`，按新目录该文件不存在，命令直接失败；③ §9（:161）越权处理仍写 `docs/runs/<date>-round-<N>.md`，§12（:215）已改为 `docs/runs/<日期>-<task>-round-<N>.md`；④ implementation-plan:28 的 `.gitignore` 说明仍写「`reviews/round-*/` 必须入库」，按新目录该 glob 不匹配任何报告，入库约束形同虚设 | 四处统一为 `<task>` 维度：§2 Reviewer 写列改 `reviews/<task>/round-<N>/review-report.{md,json}`；§6 命令改 `--report reviews/user/round-2/review-report.json`；§9 运行记录路径与 §12 对齐；implementation-plan:28 改 `reviews/*/round-*/`（或 `reviews/<task>/round-*/`） |
| ISSUE-2 | docs/project-management/implementation-plan.md:116 | minor | DAR-10 | 提交表把决策器（#6）排在 todo round 1（#2/#3）与 user round 1（#4/#5）之后，而 workflow §6 的标准流程是每轮「越权校验 → Reviewer → 机械决策」，round 1 的两次决策发生时 `decide.mjs` 尚未实现/提交；章节顺序（Task 1 → Task 2 → Task 3）也强化了这种误读 | 在提交表或 §5 明确执行顺序「决策器先于首轮决策落地」，或将 `feat(scripts): add review decision gate` 前移到第一条报告 commit 之前，提交序号重排后同步 :121 的说明 |
| ISSUE-3 | docs/architecture/agent-dev-review-workflow.md:51（另见 :110、:206-207） | minor | DAR-08 | 新目录规范只覆盖 `user`/`todo`：`reviews/<task>/round-<N>/` 与 `round` 按任务独立计数都未定义 `task=design` 的落盘位置（§7 允许 `task=design`、`round` 从 0 开始，但 §11 prompt 的输出路径只写了 `<task>` ∈ user/todo）。实际后果是本次设计阶段三轮审查只能沿用旧路径 `reviews/round-N/`，与 §2/§6/§11 的规则不一致，后续也无法用同一条 glob 校验设计阶段报告 | 在 §7 或 §11 补一句设计阶段约定（如 `reviews/design/round-0|1|2/`，或明确「设计阶段报告不入 reviews/，只在 docs/runs/ 记录」），并让 test-plan:105 的 glob 与之一致 |

## 3. 一致性与可判定性小结

- 已交叉核对且一致：越权白名单与真实路径（实测）、commit 格式与根 `.husky/commit-msg`、报告目录在 workflow §6/§11/§12 + implementation-plan + test-plan glob 四处的新写法（§12 与 test-plan 均带 task 维度）、覆盖率 flag 组合与 Node ≥ 22.8 三处口径、读 404 / 写 403 三处、UNCOVERED 不可降级在 workflow §7/§8/§13 + PoC-02 + risks + requirements 五处、轮次编号在 Task 标题与提交表两处、决策器阶段归属在 implementation-plan / test-plan / README / CLAUDE.md 四处。
- 可判定性：本轮无新增不可判定表述；两份 spec 的验收点均可由 Agent 依据接口字段、状态码或纯函数返回值判定，DOM 文案已全部转入 test-plan §5 人工核对清单。
- 风险登记册无需新增条目：ISSUE-1 属文档迁移遗漏，由 round-2 审查发现即可闭环；RSK-DAR-001/003/014 的缓解措施与现行文档仍对应。

## 4. 放行建议

ISSUE-1 修完后（3 行级改动）即可放行第 3 阶段：其后果不是"文档不美"，而是 Reviewer 按矩阵落盘会被 CI 判为无报告或报告漏审，属于必须在开工前闭合的路径契约。ISSUE-2 建议同批处理，避免第 3 阶段执行顺序再起争议。修复后可直接进入开发，无需再开一轮完整设计审查（仅需确认三处路径已统一）。
