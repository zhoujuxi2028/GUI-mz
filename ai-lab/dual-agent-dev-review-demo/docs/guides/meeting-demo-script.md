# 例会演示脚本：后端岗位的多任务协作（生产任务 + 检查任务自动化）

> 总时长约 5 分钟。全部路径、数字与 commit 已于 2026-12-16 按本项目实际产物校正（替代原 10-07 外部素材草稿，差异见文末附录）。
> 项目根：`ai-lab/dual-agent-dev-review-demo`；规范 SSOT：`docs/architecture/agent-dev-review-workflow.md`（v3）。

核心叙事：**Writer = 生产任务自动化，Reviewer = 检查任务自动化，编排者只按机器可读 JSON 做机械决策，人只负责 spec 与最终确认。**

## 1. 开场（30 秒）

> 我是后端开发。日常岗位流程是：领需求 → 编码 + 单测 → 提交评审 → 按意见修复 → 合并。
> 今天把其中两个环节交给两个**互相隔离**的 Agent：
> 「生产任务」= Writer 代理（编码 + 单测 + 提交），「检查任务」= Reviewer 代理（独立评审 + 复跑测试）。
> 编排者不判断代码好坏——它只读 Reviewer 产出的 JSON。

## 2. 素材清单（会前确认都在）

| 文件 | 用途 |
|------|------|
| `.claude/agents/dual-agent-writer.md` | Writer 代理定义（可写范围、提交规范、越界上报） |
| `.claude/agents/dual-agent-reviewer.md` | Reviewer 代理定义（只写两份报告、禁看 Writer 叙述） |
| `docs/architecture/agent-dev-review-workflow.md` | 规范 v3：角色矩阵、6 步流程、JSON schema、prompt 模板 |
| `docs/project-management/task-user-spec.md` | 用户管理需求 R1–R9（冻结 = 人与 Agent 的契约） |
| `docs/project-management/task-spec.md` | Todo 存储需求 R1–R8（冻结） |
| `src/`、`tests/` | 实现与测试（**82 个用例**） |
| `reviews/user/round-1`、`round-2`、`reviews/todo/round-1` | 真实预跑的双报告（md + json） |
| `docs/runs/2026-12-16-*.md` | 每轮运行记录：base/head、越权校验、结论、决策器输出 |
| `scripts/decide.mjs`、`validate-report.mjs`、`check-coverage.mjs` | 机械决策、报告校验、覆盖率双口径门禁 |
| `git log --oneline` | 阶段 1 → 设计 → 实现 → 审查 → 修复 → 复审 的完整轨迹 |

可选：`cd ai-lab/dual-agent-dev-review-demo && npm start`（`:3035`，账号 `13800000001 / Demo@2026`）用于现场展示 UI。

## 3. 时间轴

| 时间 | 动作 | 讲解要点 |
|------|------|----------|
| 0:30–1:00 | 打开 `docs/project-management/task-user-spec.md` | 需求编号化 R1–R9，每条有可判定验收标准；spec 冻结，Writer / Reviewer 都不能改，变更须人决策后开新一轮 |
| 1:00–2:00 | Writer 轮 | 展示 `.claude/agents/dual-agent-writer.md`：可写范围仅 `src/<task>/` 与 `tests/<task>/`，一轮一个 commit，**输出只有「文件清单 + commit hash」**，不写自我评价与测试摘要——防止污染 Reviewer |
| 2:00–2:30 | git 越权校验 | `git diff --name-only <base>..<head>` 对白名单前缀匹配：「权限隔离」不是口号，是可执行的脚本校验 |
| 2:30–3:30 | Reviewer 轮 | 展示 `.claude/agents/dual-agent-reviewer.md`：输入只有 spec + 代码 + 测试命令 + 脱敏 diff，**禁止 `git log` / `git show`**；自己复跑 **82 个用例** + 覆盖率；产出 md（人读）+ json（机器读） |
| 3:30–4:15 | 机械决策 | 现场跑 `decide.mjs`。**重点讲一个真 blocker**：user round-1 判 FAIL（规则 1），修复后 round-2 关闭 |
| 4:15–4:45 | 提炼机制 | ① 两次独立调用，**文件是唯一记忆介质**；② JSON 机械决策 + blocker 硬规则；③ 修复闭环 ≤3 轮，超限升级人工 |
| 4:45–5:00 | 收尾 | 一句话总结 + 口令（见第 8 节） |

## 4. 现场可跑的三条命令（各 20 秒）

```bash
cd ai-lab/dual-agent-dev-review-demo

node --test tests/                 # 82 passed / 0 failed
npm run test:coverage              # lines 89.38 / branches 91.67 / functions 95.33，双口径门禁通过

node scripts/decide.mjs --report reviews/user/round-1/review-report.json --task user
#   结论：FAIL     ← 规则1：存在 1 条 blocker（退出码 2）

node scripts/decide.mjs --report reviews/user/round-2/review-report.json --task user
#   结论：PASS     ← blocker 已关闭（退出码 0；报告自评为 PASS_WITH_NOTES，见第 6 节问答）
```

## 5. 核心叙事：一个真 blocker 的完整闭环

这条线是本项目最有说服力的素材——**测试全绿，但仍然有安全缺陷**。

| 轮次 | 结论 | 依据 |
|------|------|------|
| user round-1 | **FAIL** | `src/user/routes.js:15` 的 `authenticate` 只比对 `tokenVersion`，不校验 `status`；`seal`/`setStatus` 也不 bump 版本 → 用户被禁用或封存后，**其既有 token 仍可访问全部接口**，封存语义被会话绕过 |
| 为什么测试没抓到 | — | `tests/user/routes.test.js:141` 只断言「禁用**前** session 返回 200」，从未断言「禁用**后**旧 token 失效」——恰好漏掉该 blocker |
| 修复 | — | `authenticate` 增加状态校验（DISABLED / SEALED → 403，文案含「禁用」「封存」），测试补旧 token 断言 |
| user round-2 | **PASS_WITH_NOTES** | blocker 关闭；遗留 1 条 major（login 未按租户过滤）未修，故不宣称 PASS |

讲法提示：这一段正好回答「Reviewer 有什么价值」——**它不是复述测试结果，而是读代码判断测试是否漏了边界**。

## 6. 可能被问的问题（预案）

| 问题 | 回答要点 |
|------|----------|
| round-1 是 FAIL，是不是说明流程失败？ | 恰恰相反：FAIL 是机制生效的证据。若 Reviewer 只看「82 个用例全绿」就给 PASS，这个越权漏洞会直接进主干 |
| round-2 为什么是 PASS_WITH_NOTES 不是 PASS？ | 还有 1 条 major（login 未按租户过滤）没修。按 v3 规则 5，`PASS` 不得与 major 并存，所以报告自评不会写成 PASS |
| 为什么决策器输出 PASS，报告却写 PASS_WITH_NOTES？ | 决策器的降级逻辑只在存在 **FAIL 需求** 时触发；本轮需求全 PASS、存在 major 时它未拦截——这是已登记的**决策器空隙**（见 `docs/runs/2026-12-16-user-round-2.md`），已列为后续改进项。当前报告比决策器更严格 |
| Writer / Reviewer 是不同模型吗？ | 规范目标是异构，但**当前平台不支持按调用指定模型**，两者都是平台默认，差异来自「不同 Agent 类型 + 不同上下文」。如实表述，不声称已按表路由（同 `risks.md` RSK-DAR-002） |
| 两个任务（todo / user）为什么分开报告？ | `decide.mjs` 的 `TASK_REQUIREMENTS` 按任务分列需求编号，轮次也按任务独立计数（v3 DAR-12），目录 `reviews/<task>/round-<N>/` 避免互相覆盖 |
| 人在这里还做什么？ | 三件事：写并冻结 spec、决定是否接受遗留项、越权/超限时叫停。不判断代码好坏，也不替 Reviewer 下结论 |

## 7. 兜底方案

现场 Agent 调用失败 / 超时 / 网络异常时，直接切预跑产物讲解：

- `git log --oneline` 展示真实轨迹：
  `ea91a84a`（阶段 1 需求）→ `8610cde8`（设计 + 审查门禁）→ `6b8fec9c`（实现，PR #1073）→ `80c08544`（Reviewer 轮报告，PR #1074）→ `8301b8c7`（修 blocker，PR #1075）→ `d9e94b32`（round-2 复审，PR #1076）→ `ca02320b`（Writer agent 定义，PR #1077）
- 打开 `reviews/user/round-1/review-report.md` 讲审查深度：R1–R9 逐条核对、1 blocker + 1 major + 3 minor、diff 范围核查、安全性评估；
- 打开 `docs/runs/2026-12-16-user-round-1.md` 讲机械决策与人工决定如何留痕。

## 8. 收尾（15 秒）

> 一句话总结：**把「写」和「检查」拆成两个互不共享记忆的 Agent，用冻结 spec 当契约、用 JSON 当决策依据，人的角色从「审代码」变成「定 spec + 拍板」。**

演示口令：

```text
按 .claude/agents/dual-agent-writer.md 与 .claude/agents/dual-agent-reviewer.md
跑一轮 <user|todo>：Writer 实现 → 越权校验 → Reviewer 独立复审 → decide.mjs 决策 → 写入 docs/runs/
```

等价斜杠命令（见 `.claude/skills/dual-agent-workflow/SKILL.md`）：`/dual-agent-workflow <user|todo>`

## 附录：相对原 10-07 外部素材的修正

| 原稿 | 现状 |
|------|------|
| `demo/task-spec.md`、`demo/src/`、`demo/test/` | `docs/project-management/task-spec.md`、`src/`、`tests/` |
| 「17 个用例」 | **82 个** |
| commit `6971686 → b36c4ee → 003e897` | 本仓库不存在；真实链见第 7 节 |
| 预跑 round=3、conclusion=PASS、R4 FAIL(minor) | 实为 user round-1 **FAIL / blocker**，round-2 **PASS_WITH_NOTES** |
| 单份 `demo/review-report.json` | 按任务与轮次分目录，共 7 份报告 |
| `docs/agent-dev-review-workflow.md` | `docs/architecture/agent-dev-review-workflow.md` |
| Writer 用智谱3、Reviewer 用 DeepSeek V4 Pro | 平台默认、不可按调用指定（`risks.md` RSK-DAR-002） |
| 编排工具「Qoder」 | 本项目 Agent 工具（`.claude/agents/`） |
