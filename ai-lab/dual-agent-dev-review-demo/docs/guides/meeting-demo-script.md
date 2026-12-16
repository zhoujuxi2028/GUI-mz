# 10-07 例会演示脚本：后端岗位的多任务协作（生产任务 + 检查任务自动化）

> **草稿：沿用外部素材（Qoder 环境），命令、路径与用例数量与本项目不一致，待第 5 阶段重写。**
> 待修正项：编排工具（Qoder → 本项目 Agent 工具）、路径（`demo/` → `src/todo/`、`src/user/`）、测试数量（17 → 以实际预跑为准）、启动命令与端口、双模型表述口径（见 `risks.md` RSK-DAR-002）。归档日期：2026-12-16。

总时长约 5 分钟。核心叙事：**Writer = 生产任务自动化，Reviewer = 检查任务自动化，Qoder 编排，人只负责 spec 和最终确认。**

## 1. 开场（30 秒）

> 我是后端开发。我的日常岗位流程是：领需求 → 编码 + 单测 → 提交代码评审 → 按意见修复 → 合并。
> 今天演示把其中两个环节交给两个**互相隔离**的 Agent：
> 「生产任务」= Writer 代理（编码 + 单测 + 提交），「检查任务」= Reviewer 代理（独立评审 + 复跑测试），
> 编排者（主会话）不判断代码好坏，只按机器可读报告做决策。

## 2. 素材清单（会前确认都在）

| 文件 | 用途 |
| --- | --- |
| `docs/agent-dev-review-workflow.md` | 规范：角色权限矩阵、流程、JSON schema、prompt 模板 |
| `demo/task-spec.md` | 编号化需求 R1–R8 + 验收标准（冻结 = 人与 Agent 的契约） |
| `demo/src/`、`demo/test/` | 代码与测试（17 个用例） |
| `demo/review-report.md` / `.json` | 真实预跑的双报告 |
| `git log --oneline` | 基线 → spec(R8) → 实现的完整流程轨迹 |

## 3. 时间轴

| 时间 | 动作 | 讲解要点 |
| --- | --- | --- |
| 0:30–1:00 | 打开 `demo/task-spec.md` | 需求编号化 + 每条有验收标准；spec 冻结，Writer/Reviewer 都不能改 |
| 1:00–2:00 | Writer 轮 | 展示规范第 8 节 Writer 模板 → 启动 Agent。强调：产出只有「文件清单 + commit」，**不写自我评价和测试摘要**，防止污染 Reviewer |
| 2:00–2:30 | git 越权校验 | `git status --porcelain` + `git diff --stat`：本轮只动了允许的两个文件——「权限隔离」不是口号，是可验证的 |
| 2:30–3:30 | Reviewer 轮 | 展示 Reviewer 模板：输入只有 spec + 代码 + 测试命令 + diff，**看不到 Writer 的任何汇报**；自己复跑 17 个测试；产出 md（人读）+ json（机器读）双报告 |
| 3:30–4:15 | 机械决策 | 现场打开 `demo/review-report.json`：conclusion=PASS、无 blocker、需求逐条标注、一致性自洽。强调：编排者只认 JSON，不被叙述性文字带偏 |
| 4:15–4:45 | 提炼机制 | 三个设计：① 两次独立 Agent 调用，**文件是唯一记忆介质**；② JSON 机械决策 + blocker 硬规则；③ 修复闭环 ≤3 轮，超限升级人工 |
| 4:45–5:00 | 收尾 | 重复一句话总结 + 演示口令：「对 Qoder 说：按 docs/agent-dev-review-workflow.md 的流程完成这个任务」 |

## 4. 现场实跑（可选加分项，约 2 分钟）

如果时间充裕且现场稳定：会前在 spec 预埋一条 R9（如 `clearCompleted()`），现场只跑 Writer + Reviewer 各一轮，观众看 git diff 和 JSON 实时产生。控制要点：

- 用预写好的 prompt 模板，现场只改路径和 diff 范围参数；
- 设好心理预期：一次 Agent 调用约 1–2 分钟，期间讲解规范不冷场。

## 5. 兜底方案

现场 Agent 调用失败 / 超时 / 网络异常时，直接切预跑产物讲解：

- `git log --oneline` 展示 6971686（基线）→ b36c4ee（spec R8）→ 003e897（实现）的流程轨迹；
- 打开 `demo/review-report.md` 与 `.json` 讲审查深度（R1–R8 逐条核对、17/17 测试独立复跑、diff 范围核查、安全性评估）。

## 6. 预跑结果备查（2026-10-06）

- round=3，conclusion=**PASS**；R1–R8 中 7 条 PASS，R4 标 FAIL（缺一行文档性注释，severity=minor，不阻塞）；另有 3 条 minor 改进建议。
- 测试由 Reviewer **独立复跑**：17 passed / 0 failed。
- 可能被问「R4 是 FAIL 为什么总体 PASS」：R4 的缺口是文档性验收分句、非本轮 diff 引入，Reviewer 判 minor 不阻塞，结论进入第 5 步人工确认——这正是人工兜底存在的意义；同时它也暴露了可收紧点（机械规则可改为「任一需求 FAIL 则整体不得 PASS」），可作为答辩亮点。
- 可能被问「为什么 Writer 和 Reviewer 用不同模型」：规范第 2 节规定 Writer 用智谱3、Reviewer 用 DeepSeek V4 Pro——双模型异构降低「同源偏见」，同一模型的相似盲区不会同时出现在生产侧和检查侧；模型写进规范、变更需 commit 留痕。注意表述分寸：当前 Qoder 子代理模型由平台配置决定，规范是声明与演进目标，可答「平台支持按调用指定模型后即按表执行」。
