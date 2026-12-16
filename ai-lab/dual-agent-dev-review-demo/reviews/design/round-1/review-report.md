# Round 1 设计阶段复审报告（任务：design）

- 复审对象：round-0 报告 12 条 issue 的修复结果（编排者 commit fc149574）
- 复审方式：独立重读 `docs/architecture/`、`docs/project-management/`、`docs/qa/`、`docs/poc/`、两份 spec、README、CLAUDE.md，逐条核对而非采信修改说明；对越权校验脚本做了实际路径输入验证
- 审查日期：2026-12-16

## 1. 总体结论

**FAIL**（1 blocker / 1 major / 5 minor，共 7 条剩余问题；2 项需求未通过）

12 条 round-0 问题中有 10 条已实质修好并可复核，1 条（ISSUE-3 越权白名单）修复引入回归，1 条（ISSUE-7 提交链）部分修好。

最关键的新问题是：workflow §9 把白名单正则改成 `^(src/(user|todo)/|tests/(user|todo)/)$`，`$` 锚定使**任何真实文件路径都不会命中**，导致每一轮的所有改动都被判为越权、`exit 1`。已用实际路径验证：

```bash
printf '%s\n' "src/todo/todo-store.js" "src/user/ui/can.js" "tests/user/user.test.js" "public/app.js" \
  | grep -vE '^(src/(user|todo)/|tests/(user|todo)/)$'   # 4 行全部被输出 → 全部判越权
```

即按现行文档，Writer 第 1 轮就会在越权校验处被中止，流程无法启动。

## 2. round-0 问题复核结果

| round-0 | 结论 | 复核依据 |
|---------|------|---------|
| ISSUE-1 public/ 归属 | ✅ 已修 | implementation-plan.md:27 改为 Task 0 交付 public 全量绑定、:59-72 移除 public 行；workflow.md:16 编排者获得 `public/`、`package.json`、`scripts/`、`tests/shared/`、`.github/`；architecture.md:227 明确 public 由基线提供、Writer 只读 |
| ISSUE-2 commit 规范 | ✅ 已修 | workflow.md:36/177 统一为 `<type>(<task>): round <N> <范围>`，implementation-plan.md:109-116 示例全部可被根 `.husky/commit-msg` 正则匹配（已核对 `feat(todo): round 1 add todo store`、`feat(scripts): ...`、`fix(user): ...` 均 ≤ 72 且格式合法） |
| ISSUE-3 越权白名单 | ❌ 未修（回归） | 见 ISSUE-1（本轮） |
| ISSUE-4 UNCOVERED 降级 | ✅ 已修 | workflow.md:136/111/225（规则 4「UNCOVERED 一律不可降级」+ schema 说明 + V3-6）、poc-02:17/36-40（C7 期望改 FAIL，10/10）、risks.md:28、implementation-plan.md:93/95；规则文本与 PoC 用例、单测清单三处一致 |
| ISSUE-5 403/404 | ✅ 已修 | architecture.md:171（读统一 404）、:188-189（403 含"对不可见目标的写操作"、404 含"读操作统一 404"）、test-plan.md:65（TC-USER-13c） |
| ISSUE-6 reviews 入库 | ✅ 已修 | implementation-plan.md:28（只忽略 `reviews/tmp/`，`reviews/round-*/` 入库）、:94（validate-report 无匹配退非 0）、test-plan.md:88/105 |
| ISSUE-7 提交链 | 🟡 部分修 | 修复 commit（implementation-plan.md:114-115）已补，但轮次编号与报告目录仍冲突，见 ISSUE-2（本轮） |
| ISSUE-8 决策器阶段 | ✅ 已修 | implementation-plan.md:87-95（Task 3 第 3 阶段）、:97-103（Task 4 仅 CI 接线）、test-plan.md:97-99；但 README/CLAUDE.md 未同步，见 ISSUE-3（本轮） |
| ISSUE-9 模型表 | ✅ 已修 | workflow.md:22-28（Writer/Reviewer 两列 + 变更规则）、:110（task/round 取值）、:116（`reviewer.agent`/`model` 必填） |
| ISSUE-10 用例缺口 | ✅ 已修 | test-plan.md:56（TC-USER-06b 默认 `ENABLED`、roleIds/postIds 可空）、:64（TC-USER-13b 降级仅本人） |
| ISSUE-11 覆盖率口径 | 🟡 部分修 | flag 组合在 architecture.md:47 与 test-plan.md:20 已完全一致，Node ≥ 22.8 三处一致，skipped 语义与 TC-GATE-05（test-plan.md:89）已补；残留 architecture.md:10 的"CI 用 LTS ≥ 20"，见 ISSUE-4（本轮） |
| ISSUE-12 不可判定表述 | ✅ 已修 | task-user-spec.md:19（R1 改为 `total === 0` / `items` 空，DOM 文案转人工核对）、:31（R7 改为 `message` 非空且含初始密码、403 文案含"改密"）、变更记录 v4；test-plan.md:95 增人工核对清单且与 TC-USER-03/04、TC-UI-02 建立对应 |

## 3. 剩余问题清单

| ID | 文件:行 | 级别 | 需求 | 说明 | 建议 |
|----|---------|------|------|------|------|
| ISSUE-1 | docs/architecture/agent-dev-review-workflow.md:152 | blocker | DAR-07 | 白名单 `^(src/(user|todo)/|tests/(user|todo)/)$` 的 `$` 锚定要求整行以任务目录结尾，真实文件路径（如 `src/todo/todo-store.js`）一律不命中 → `grep -vE` 输出全部文件 → 每轮都被判越权并 `exit 1`，Writer 第 1 轮即被中止；round-0 的原始正则未加 `$`（只有 reviews 分支锚定），本次修复为收紧而引入回归 | 去掉行尾锚定、保留前缀语义：`allowed='^(src/(user|todo)/|tests/(user|todo)/)'`；并在文档中附一条自检样例（`src/todo/x.js` 通过、`public/app.js` 与 `reviews/round-1/review-report.json` 被拒），建议把该脚本固化为 `scripts/check-scope.sh` 并加 3 条单测，避免再次改坏 |
| ISSUE-2 | docs/project-management/implementation-plan.md:111（另见 :59、:113-115、workflow.md:51、:205-206） | major | DAR-12 | 「轮次」语义未闭合：:59 标题写「Task 2（Writer 第 2 轮）」，:111 提交却写 `feat(user): round 1 add user management`，两处直接矛盾；且报告目录 `reviews/round-<N>/review-report.<md\|json>` 不含 task 维度，而 todo 与 user 同为 round 1 → 两份报告落到同一路径互相覆盖，`validate-report.mjs reviews/round-*/review-report.json` 与 `decide.mjs --report reviews/round-2/...` 也只能看到一个任务，DAR-12 要求的"报告与 commit 可相互对照"无法机械成立。另 :118 声称「报告 commit 与实现 commit 相邻」，但表中 todo 实现（#2）与其报告（#5）之间还夹着 user 实现（#3）与决策器（#4） | 明确「轮次按 task 独立计数」，报告路径改为 `reviews/<task>/round-<N>/`（或 `reviews/round-<N>-<task>/`），同步 workflow §6/§7/§11、impl-plan 提交规划与 decide/validate 命令示例；:59 与 :111 统一为同一编号；:118 的"相邻"表述按实际表调整或重排提交顺序 |
| ISSUE-3 | README.md:32、CLAUDE.md:25 | minor | DAR-10 | 决策器已前移到第 3 阶段（implementation-plan.md:87），但 README 与项目 CLAUDE.md 的快速命令注释仍写「机械决策器（第 4 阶段落地）」，会误导阶段门禁判断 | 两处改为「第 3 阶段交付」，与 implementation-plan Task 3 对齐 |
| ISSUE-4 | docs/architecture/architecture.md:10 | minor | DAR-01 | §1 技术栈表仍写「CI 用 LTS ≥ 20」，与本文件 §1.1（:49）及 implementation-plan.md:10、test-plan.md:23 要求的 **Node ≥ 22.8**（覆盖率阈值参数起点）不一致；若按 §1 用 Node 20 接 CI，`--test-coverage-*` 门槛不可用 | 统一改为「CI 用 LTS ≥ 22.8」（或写明「Node ≥ 22.8，CI 固定 22.x/24.x LTS」），消除同一文档内的两套口径 |
| ISSUE-5 | docs/architecture/agent-dev-review-workflow.md:14（另见 implementation-plan.md:71） | minor | DAR-03 | Writer 的"读"范围不含 `public/`，但 implementation-plan:71 要求 `src/user/ui/*` 的「导出名必须与 Task 0 的 `public/app.js` 调用一致」——Writer 无法读到该文件，只能靠 architecture §8 的函数名推断模块归属（§8 未给"函数 → 文件"映射） | 二选一：把 `public/`（只读）加入 Writer 读范围；或在 architecture §8 补一列"所属文件"，与 implementation-plan:71 的文件清单一一对应，删除"与 app.js 一致"这类需要跨权限核对的表述 |
| ISSUE-6 | docs/project-management/requirements.md:69 | minor | DAR-09 | 规范已把 UNCOVERED 收紧为"一律不可降级"，但 DAR-09 正文仍只写 5 条（⑤ 仅"缺项按 UNCOVERED 处理"），且 :76-83 的"相对 v2 增量"表未登记 V3-6（UNCOVERED 不可降级）与 V3-7（commit 规范对齐钩子），需求与规范的追溯链落后于本轮修复 | DAR-09 ⑤ 补一句"缺项判 UNCOVERED 且不可降级（→ FAIL）"，增量表补 V3-6/V3-7 两行，保持 requirements 为规范的上位依据 |
| ISSUE-7 | docs/architecture/architecture.md:171 | minor | DAR-01 | `GET /api/users/:id` 的失败列只写 404，未写"无 `user:list` 权限 → 403"，与 §7（:188 403 含无功能权限）及 R9「无权限访问接口返回 403」不一致，接口契约对权限失败仍不完整 | 该行失败列补「401 / 403 无 `user:list` / 404 不存在或不可见」，与同表其他行的写法保持一致 |

## 4. 一致性与可判定性小结

- 已交叉核对且**一致**的项：决策规则 4（UNCOVERED 不可降级）在 workflow §7/§8/§13、PoC-02 C7 与补记、risks RSK-DAR-014、implementation-plan Task 3、test-plan TC-GATE-03 五处口径统一；覆盖率 flag 组合（`--test-coverage-lines=80 --test-coverage-branches=70 --test-coverage-functions=75`）在 architecture §1.1 与 test-plan §1 字面完全一致，Node ≥ 22.8 与 `skipped` 语义亦一致；commit 格式在 workflow §4.5/§10/§13、impl-plan §6 与根 `.husky/commit-msg` 三方兼容；接口读 404 / 写 403 在 architecture §6/§7 与 TC-USER-13c 一致。
- 主要不一致项：ISSUE-1（越权正则与真实路径）、ISSUE-2（轮次编号与报告目录）、ISSUE-4（Node 版本口径）。
- 可判定性：本轮已无"明确提示""共 0 条"类断言之争，user R1/R7 均已改为可断言的接口字段或关键字口径，DOM 项明确转入人工核对清单（test-plan §5）且与数据层断言建立了对应关系；剩余可判定性风险集中在报告/轮次的路径归属（ISSUE-2），属于流程判定而非需求判定。

## 5. 放行建议

不具备放行条件：ISSUE-1 会让第 3 阶段第一轮就卡在越权校验，ISSUE-2 会让首批报告落盘即冲突。建议修复这两条后重审（round 2）；5 条 minor 可同批修订。ISSUE-1 建议顺带把校验脚本固化并加单测，避免"文档里能跑、实际路径跑不过"再次出现。
