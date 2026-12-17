# 双 Agent 开发-审查工作流（Writer + Reviewer）v2

> **历史素材，已被 v3 取代，不得作为规范执行。**
> 本文是外部培训材料原文存档，仅用于溯源与差异对照；现行规范见 `docs/architecture/agent-dev-review-workflow.md`（v3，第 2 阶段产出），差异见 v3 文档的「相对 v2 的变更」章节。归档日期：2026-12-16。

> v2 变更要点：Reviewer 独立复跑测试（而非只读测试代码）；报告增加机器可读 JSON；Reviewer 输入与 Writer 自我总结完全隔离；每轮基于 git commit/diff 审查；权限在环境层强制隔离并可用 git 校验；spec 编号化且每条带验收标准。

## 1. 目标

用一个 **Writer 代理**写代码，用一个 **Reviewer 代理**独立审查，形成「写 → 提交 → 审 → 修 → 复审」闭环。编排者（主会话）不判断代码好坏，只根据 Reviewer 的 JSON 报告做机械决策。

## 2. 角色与权限矩阵（环境层强制，不只靠 Prompt）

| 角色 | 模型 | 读 | 写 | 执行 | 禁止 |
| --- | --- | --- | --- | --- | --- |
| Writer | 智谱3 | spec.md、src/、test/ | src/、test/ | 运行测试 | 改 spec.md、review-report.*；评审自己的代码 |
| Reviewer | DeepSeek V4 Pro | spec.md、src/、test/、diff | 仅 review-report.md 与 review-report.json | 运行测试与覆盖率命令 | 改任何业务代码与测试 |
| 编排者 | 主会话默认模型 | spec.md、review-report.*、git 状态 | spec.md | git 命令 | 不直接改业务代码 |

### 模型配置

- **双模型异构**：Writer 与 Reviewer 故意使用不同厂商/版本的模型（智谱3 / DeepSeek V4 Pro），降低「同源偏见」——同一模型的相似盲区不会同时出现在生产侧和检查侧，审查独立性多一层保障。
- **模型是规范的一部分**：变更任一角色的模型必须更新本表并 git commit 留痕，保持可追溯、可复现。
- **落地现状**：当前 Qoder 的 Agent 工具调用暂不支持逐次指定模型，子代理实际模型由代理类型定义/平台配置决定。本表为规范声明；平台支持按调用指定模型或自定义代理类型固定模型后，按本表执行。演示表述建议用「规范规定 + 平台落地路径」，不要声称当前调用已实际路由到指定模型。

落地方式：

- 在 Qoder 中启动子代理时按角色限定权限范围（Writer 只放行 src/test 写权限；Reviewer 对 src/test 只读、仅放行报告文件写权限）。
- **每轮结束后编排者用 `git status --porcelain` 与 `git diff` 校验有无越权改动**；发现越权即中止该轮、回滚改动并记录。

## 3. 上下文隔离规则

1. 代理之间不共享对话记忆，只通过文件与 git 传递：spec → 代码/commit → 报告。
2. **Reviewer 的输入只包含**：spec.md、代码目录、测试目录、测试命令、本轮 diff（`git diff <base>..HEAD`）。不得包含 Writer 的变更说明或测试摘要，避免先入为主。
3. **测试结果以 Reviewer 独立复跑为准**，不信任 Writer 的汇报。

## 4. 需求文档规范（spec.md）

- 需求拆成编号条目（R1、R2…），每条都有可判定的验收标准。
- spec 由人编写并**冻结**：Writer 与 Reviewer 均不得修改；需求变更由人决策后重开新一轮。
- Reviewer 报告须逐条标注每条需求的状态：`PASS` / `FAIL` / `UNCOVERED`。

## 5. 标准流程

```text
第 0 步  人编写 spec.md（编号需求 + 验收标准）；任务目录 git init 并做基线 commit
第 1 步  启动 Writer：按 spec 实现代码 + 测试，自测通过后 git commit（一轮一个 commit）
第 2 步  启动 Reviewer：输入 = spec + 代码 + 测试 + 测试命令 + diff；
         独立复跑测试；输出 review-report.md（人读）与 review-report.json（机器读）
第 3 步  编排者机械决策（只读 JSON，不看 md 叙述）：
         - conclusion == "PASS" → 进第 5 步
         - 否则 → 携带 JSON 报告启动 Writer 修复，回到第 2 步复审
         - 一致性校验：issues 中含 blocker 而 conclusion == "PASS" 时，
           按 FAIL 处理，并视为 Reviewer 输出异常，要求重审
第 4 步  修复循环最多 3 轮，仍 FAIL 则升级给人；
         每轮 Writer 只改报告指出的问题，Reviewer 重点审查 diff 与回归测试
第 5 步  人工最终确认后合并
```

无法使用 git 时的替代：Writer 每轮输出 unified diff 文件（如 `rounds/round-2.diff`），Reviewer 审查该文件，编排者用文件校验越权改动。

## 6. review-report.json 格式（机械决策的唯一依据）

```json
{
  "round": 2,
  "conclusion": "PASS",
  "requirements": [
    { "id": "R1", "status": "PASS" },
    { "id": "R2", "status": "FAIL", "note": "title 未校验" }
  ],
  "issues": [
    {
      "file": "demo/src/todo-store.js",
      "line": 97,
      "severity": "blocker",
      "message": "未校验用户输入，存在注入风险",
      "suggestion": "使用参数化查询"
    }
  ],
  "testResult": {
    "command": "node --test demo/test/",
    "passed": true,
    "summary": "12 passed / 0 failed"
  }
}
```

字段约束：

- `conclusion` 只能是 `PASS` 或 `FAIL`。
- `issues[].severity` 只能是 `blocker` / `major` / `minor`。
- `requirements[].status` 只能是 `PASS` / `FAIL` / `UNCOVERED`。
- **一致性硬规则**：任一 issue 的 `severity == "blocker"` 时，`conclusion` 必须为 `FAIL`。

## 7. 严重级别与决策规则

| 级别 | 含义 | 决策 |
| --- | --- | --- |
| blocker | 安全、数据错误、需求不满足 | 必须修复，任一存在即 FAIL |
| major | 明显缺陷或健壮性问题 | 默认进入修复循环 |
| minor | 风格、可读性、优化建议 | 由人决定是否修复 |

编排者的机械规则：

```text
if json.conclusion == "PASS": 通过，进入人工确认
elif 存在 blocker 但 conclusion == "PASS": 按 FAIL 处理并要求 Reviewer 重审
else: 携带 json 启动 Writer 修复（第 4 步，≤3 轮）
```

## 8. Prompt 模板

### Writer 模板

```text
你是 Writer 代理，负责按需求实现代码。
需求文档：<spec 路径>（已冻结，不得修改）
要求：
1. 代码写在 <目标目录>，技术栈 <语言/框架/约束>
2. 必须附带单元测试（<测试框架>），并实际运行 <测试命令> 全部通过
3. 完成后 git commit，commit message 说明本轮改动（修复轮须引用 issue）
4. 输出仅包含：变更文件清单 + commit hash。不要评价代码质量，不要输出测试摘要。
约束：不得修改 spec.md 与 review-report.*；修复轮只改报告指出的问题。
```

### Reviewer 模板

```text
你是 Reviewer 代理，独立审查代码。禁止修改 src/ 与 test/ 下任何文件。
你的输入只有以下这些，不要去寻找 Writer 的说明或总结：
- 需求文档：<spec 路径>
- 代码目录：<...>；测试目录：<...>
- 测试命令：<...>
- 本轮变更：git diff <base>..HEAD（首轮为基线后的全部改动）
任务：
1. 逐条核对 spec 的编号需求，标注 PASS / FAIL / UNCOVERED
2. 审查边界条件、错误处理、安全性（注入、路径穿越、敏感信息泄露）
3. 审查测试断言质量：必须读测试代码判断是否覆盖边界，不允许依据任何汇报
4. 自行运行测试命令（及覆盖率命令，如有），以你的复跑结果为准
5. 修复轮：重点审查 diff 是否只改了报告指出的问题、回归测试是否通过
输出（两个文件，结论必须一致）：
- <报告路径>.md：人读报告（总体结论、需求核对表、问题清单含 文件:行号/级别/说明/建议、测试运行结果）
- <报告路径>.json：机器可读报告，严格遵循工作流文档第 6 节格式；
  硬规则：issues 中只要有 blocker，conclusion 必须为 FAIL
```

## 9. 日常使用

1. 把新任务写成编号化 spec 文件，任务目录 `git init`。
2. 对编排代理说一句：`按 docs/agent-dev-review-workflow.md 的流程完成这个任务`。
3. 编排代理会自动：启动 Writer → 校验 git 状态 → 启动 Reviewer → 读取 review-report.json 做机械决策 → 必要时进入修复循环（≤3 轮）→ 升级给人确认。
4. 本仓库 `demo/` 已按 v2 流程完成一次完整预跑（迭代需求 R8，round=3），产出成对的 `review-report.md` 与 `review-report.json`，commit 链即流程轨迹；例会演示脚本见 `docs/meeting-demo-script.md`。
