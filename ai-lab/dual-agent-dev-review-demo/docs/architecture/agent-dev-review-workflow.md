# 双 Agent 开发-审查工作流 v3

> 本文件是**现行规范**（SSOT），取代 [docs/reference/workflow-v2.md](../reference/workflow-v2.md)（v2 已废弃，仅存档）。
> 需求依据：[requirements.md](../project-management/requirements.md) DAR-03 ~ DAR-11；技术约束见 [architecture.md](architecture.md)。

## 1. 目标

用一个 **Writer 代理**按冻结 spec 写代码与测试，用一个 **Reviewer 代理**独立审查并复跑测试，形成「写 → 提交 → 审 → 修 → 复审」闭环。编排者（主会话）**不判断代码好坏**，只依据 Reviewer 的 JSON 报告做机械决策。

## 2. 角色与权限矩阵

| 角色 | 读 | 写 | 执行 | 禁止 |
|------|----|----|------|------|
| **Writer** | 本轮 spec、`src/<task>/`、`tests/<task>/`、`src/shared/`（只读）、`public/`（只读，用于对齐导出名）、架构文档 | `src/<task>/`、`tests/<task>/` | `node --test`、覆盖率命令、`git add/commit` | 改 spec、`src/shared/`、`public/`、`package.json`、`docs/`、`review-report.*`、`.github/`；评审自己的代码 |
| **Reviewer** | spec、代码、测试、架构文档、本轮 diff（代码部分） | 仅 `reviews/<task>/round-<N>/review-report.md` 与 `.json` | `node --test`、覆盖率命令 | 改任何源码/测试/配置；读取 Writer 的说明、commit message 或总结 |
| **编排者** | 全部 + git 状态 | `docs/`、`public/`、`package.json`、`scripts/`、`tests/shared/`、`.github/`、基线 commit | `git`、越权校验、决策脚本 | 直接改任务业务代码（`src/<task>/`、`tests/<task>/`）；替 Reviewer 下结论 |

`<task>` ∈ {`user`，`todo`}。共享层 `src/shared/` 与页面绑定 `public/` 均由基线 commit 提供：任何改动都必须由人开新一轮显式授权，Writer 一律只读。

## 3. 模型与异构（如实表述）

| 项 | Writer | Reviewer |
|----|--------|----------|
| 目标模型（异构） | 与 Reviewer 不同厂商/版本 | 与 Writer 不同厂商/版本 |
| 当前实际 | 平台默认，**不支持逐次调用指定** | 平台默认，**不支持逐次调用指定** |
| 变更规则 | 变更需更新本表并随 commit 留痕；对外不得声称"已按表路由" | 同左 |

异构的价值：同一模型的相似盲区不会同时出现在生产侧与检查侧；当前实现只是"不同 Agent 类型/不同上下文"，**不是**强制模型异构，答辩时须如此表述。

## 4. 上下文隔离

1. 代理之间不共享对话记忆，只通过**文件与 git 对象**传递：spec → 代码/commit → 报告。
2. Reviewer 的输入只包含：spec、代码目录、测试目录、测试命令、架构文档、**本轮 diff 的代码部分**。
3. **diff 脱敏**：传给 Reviewer 的 diff 必须是 `git diff <base>..<head> -- src/<task>/ tests/<task>/`，不提供 `git log`、commit message 或 Writer 的任何文字说明。修复轮同样执行此规则（v2 要求 commit 引用 issue，等于把 Writer 的自我叙述经 commit message 泄回 Reviewer）。
4. 测试结果以 **Reviewer 独立复跑**为准，Writer 的汇报不构成证据。
5. Writer 的 commit message 必须同时满足根 `.husky/commit-msg`（Conventional Commits、subject ≤ 72、无结尾句号）与本规范：格式 `<type>(<task>): round <N> <变更范围>`，如 `feat(todo): round 1 add todo store`；**不得出现评价性文字、测试通过率或结论**。

## 5. spec 规范

- 需求编号 `R1…Rn`，每条都有可判定的验收标准；人编写并冻结，两个 Agent 都不得修改。
- 需求变更必须由人决策，更新版本并写入 spec 的「变更记录」，然后开启新一轮。
- Reviewer 报告须逐条标注 `PASS` / `FAIL` / `UNCOVERED`；spec 中的需求**不得漏报**。

## 6. 标准流程

```text
第 0 步  编排者准备基线（一次性）：package.json、src/shared/、public/ 骨架、.gitignore、spec 冻结
         提交为「基线 commit」，并记录 base=<hash>
第 1 步  启动 Writer：按 spec 实现 src/<task>/ + tests/<task>，自测通过后 commit
第 2 步  编排者越权校验（第 9 节），并单独核对 review-report.* 未被 Writer 改动；通过后启动 Reviewer
第 3 步  Reviewer：独立复跑测试 → 产出 reviews/<task>/round-<N>/review-report.md 与 .json
         （轮次按任务独立计数：todo 与 user 各自从 round 1 开始，目录带任务名避免互相覆盖）
第 4 步  编排者机械决策（第 8 节），只读 JSON：
         - PASS / PASS_WITH_NOTES → 进入人工确认
         - FAIL → 携带 JSON 启动 Writer 修复，回到第 2 步
         - 报告自相矛盾 → 按 FAIL 处理并要求重审
第 5 步  修复循环 ≤ 3 轮；超限或同一 blocker 连续两轮未解决 → 升级人工；人确认后合并
```

具体命令：

```bash
node --test tests/user/            # Writer / Reviewer 本轮任务测试
npm test                           # 全量（user + todo）
npm run test:coverage              # 覆盖率门槛
git diff --name-only <base>..HEAD  # 越权校验输入
node scripts/decide.mjs --report reviews/user/round-2/review-report.json \
  --spec docs/project-management/task-user-spec.md --diff <base>..<head>
```

## 7. review-report.json schema（v3）

```json
{
  "round": 2,
  "task": "user",
  "base": "1a2b3c4",
  "head": "5d6e7f8",
  "conclusion": "PASS_WITH_NOTES",
  "requirements": [
    { "id": "R1", "status": "PASS" },
    { "id": "R4", "status": "FAIL", "note": "重复手机号未返回 409；属本轮 diff 内" }
  ],
  "issues": [
    {
      "id": "ISSUE-1",
      "file": "src/user/user-service.js",
      "line": 128,
      "severity": "minor",
      "requirement": "R4",
      "inDiff": true,
      "message": "手机号唯一性校验放在写盘之后",
      "suggestion": "前置到持久化之前，避免脏写"
    }
  ],
  "testResult": {
    "command": "node --test tests/user/",
    "passed": true,
    "summary": "31 passed / 0 failed",
    "coverage": "lines 86.2% / branches 74.1% / functions 81.0%"
  },
  "reviewer": { "agent": "reviewer-subagent", "model": "由平台配置决定", "date": "2026-12-17" }
}
```

字段约束：

| 字段 | 取值 | 说明 |
|------|------|------|
| `conclusion` | `PASS` / `PASS_WITH_NOTES` / `FAIL` | 三态；`PASS_WITH_NOTES` 必须能在 `requirements[].note` 找到依据 |
| `task` | `user` / `todo` / `design` | 报告路径 `reviews/<task>/round-<N>/`；`design` 用于设计阶段审查，`round` 从 0 开始 |
| `requirements[].status` | `PASS` / `FAIL` / `UNCOVERED` | 必须覆盖 spec 全部 R 编号；`UNCOVERED` 表示报告漏报或该需求未被验证，**不可降级** |
| `issues[].severity` | `blocker` / `major` / `minor` | 三级 |
| `issues[].requirement` | R 编号 | 必填，用于需求与问题关联 |
| `issues[].inDiff` | `true` / `false` | 该问题是否由本轮 diff 引入或触碰；决策器会用 `git diff --name-only` 交叉校验 `file`，不一致时按"在 diff 内"从严 |
| `testResult.passed` | `true` / `false` | 以 Reviewer 复跑结果为准 |
| `reviewer.agent` / `reviewer.model` | 非空字符串 | 必填；模型无法指定时写「平台默认（不可按调用指定）」 |

> 判定 `FAIL` 的需求必须至少给出 1 条关联 issue（含 `file`、`line`、`severity`、`inDiff`），否则视为无证据，不得降级为 `PASS_WITH_NOTES`。

## 8. 严重级别与机械决策

| 级别 | 含义 | 决策 |
|------|------|------|
| `blocker` | 安全、数据错误、需求不满足 | 必须修复；任一存在即 FAIL |
| `major` | 明显缺陷或健壮性问题 | 进入修复循环 |
| `minor` | 风格、可读性、优化建议 | 由人决定，可为 `PASS_WITH_NOTES` 的依据 |

决策器 `scripts/decide.mjs` 按序执行（**任一规则命中即定论**）：

```text
1. issues 中存在 blocker                                   → FAIL
2. testResult.passed == false                              → FAIL
3. requirements 未覆盖 spec 全集 → 缺项补为 UNCOVERED      → 继续判定
4. 存在非 PASS 需求时，逐条检查能否降级：
   - FAIL 可降级 ⇔ 至少 1 条关联 issue，且全部为 minor，且全部 inDiff == false
   - UNCOVERED **一律不可降级**（漏报本身就是报告缺陷，不给空集留口子）
   全部可降级 → PASS_WITH_NOTES；否则 → FAIL
5. conclusion == PASS 但存在 blocker / major，或 requirements 含非 PASS
                                                          → 视为报告异常，按 FAIL 并要求重审
```

> 规则 4 的两条收紧都来自实测漏洞：FAIL 分支初版允许"无 issue"降级（[PoC-02](../poc/poc-02-decision-rules.md) C10），UNCOVERED 分支初版依赖"关联文件不在 diff"，而漏报需求根本没有文件 → 空集恒真。因此 FAIL 必须给证据、UNCOVERED 一律不放行。

退出码：`0` = PASS / PASS_WITH_NOTES，`3` = FAIL，`2` = 参数或 schema 错误，`4` = 报告自相矛盾。决策器单测必须覆盖上述 5 条规则的正反用例。

## 9. 越权校验（每轮必做）

```bash
base=<本轮基线>
changed=$(git diff --name-only "$base"..HEAD)
[ -z "$changed" ] && { echo "无改动，本轮无效"; exit 1; }        # 空 diff 先判空，避免 grep 空行误判越权
allowed='^(src/(user|todo)/|tests/(user|todo)/)'   # 前缀匹配，不加 $（路径还有子层）
violations=$(printf '%s\n' "$changed" | grep -vE "$allowed" || true)
[ -n "$violations" ] && { echo "越权文件："; echo "$violations"; exit 1; }
git status --porcelain   # 必须为空（除本轮已提交内容）
```

- 白名单**只含任务目录**；`review-report.*` 不在白名单内，Writer 一旦改动即越权（报告由编排者单独比对，见第 6 节第 3 步）。
- `src/shared/`、`public/`、`package.json`、`docs/`、`.github/` 出现在 Writer 轮次的 diff 中即为越权。
- 越权处理：中止该轮、`git reset --hard <base>` 回滚、在 `docs/runs/<date>-<task>-round-<N>.md` 记录，本轮不得进入决策。

## 10. Writer prompt 模板

```text
你是 Writer 代理，负责按冻结 spec 实现代码。本轮任务：<user | todo>，第 <N> 轮。

必读：
- 需求：docs/project-management/<task-user-spec.md | task-spec.md>（已冻结，禁止修改）
- 技术栈与硬约束：docs/architecture/architecture.md（第 1 节 6 条硬约束必须逐条遵守）

可写范围：src/<task>/**、tests/<task>/**
禁止触碰：src/shared/**、public/**、package.json、docs/**、review-report.*、.github/**

要求：
1. 按 spec 的 R 编号逐条实现，每条至少一个测试；测试用 node:test + node:assert/strict
2. 运行 node --test tests/<task>/ 与 npm run test:coverage，必须全部通过且达标
3. 一轮一个 commit，格式 `<type>(<task>): round <N> <变更范围>`（如 `feat(user): round 1 add user crud`），须通过根 commit-msg 钩子；不得写入自我评价、测试摘要或结论
4. 输出只包含：变更文件清单 + commit hash。不要评价代码质量，不要复述测试结果

约束：修复轮只改 review-report.json 中 issues 指出的问题，不得夹带无关改动。
```

## 11. Reviewer prompt 模板

```text
你是 Reviewer 代理，独立审查代码。本轮任务：<user | todo>，第 <N> 轮。
禁止修改 src/**、tests/**、public/**、package.json、docs/**。

输入只有以下内容，不得查找 Writer 的说明、commit message 或任何总结：
- 需求：docs/project-management/<task-user-spec.md | task-spec.md>
- 代码：src/<task>/；测试：tests/<task>/
- 技术约束：docs/architecture/architecture.md
- 本轮变更（仅代码）：git diff <base>..<head> -- src/<task>/ tests/<task>/
- 测试命令：node --test tests/<task>/；覆盖率：npm run test:coverage

任务：
1. 逐条核对 spec 的 R 编号，标注 PASS / FAIL / UNCOVERED，不得漏项
2. 审查边界条件、错误处理、安全性（注入、路径穿越、敏感信息泄露、越权、手机号唯一性）
3. 读测试代码判断断言质量：是否断言具体值、是否覆盖边界、是否存在"只断言不抛错"
4. 亲自运行测试与覆盖率命令，以你的复跑结果为准
5. 修复轮：重点核对 diff 是否只改报告指出的问题、是否引入回归
6. 仓库外访问、进程隔离、部署能力不在审查范围

输出两个文件，结论必须一致：
- reviews/<task>/round-<N>/review-report.md（人读：总体结论、需求核对表、问题清单含 文件:行号/级别/说明/建议、测试复跑结果）
- reviews/<task>/round-<N>/review-report.json（严格遵循第 7 节 schema）

硬规则：issues 中只要有 blocker，conclusion 必须为 FAIL；每个非 PASS 需求必须给出 note 说明依据；
issues[].requirement 与 issues[].inDiff 必须填写，否则视为报告异常。
```

## 12. 运行记录

每轮在 `docs/runs/<日期>-<task>-round-<N>.md` 记录：base/head、越权校验结果、Reviewer 结论、决策器输出与人工决定。预跑产物（commit 链 + 双报告）随代码入库，保证报告与 commit 可相互对照。

## 13. 相对 v2 的变更

| 变更 | 内容 | 解决的问题 |
|------|------|-----------|
| V3-1 结论三态 | 新增 `PASS_WITH_NOTES`，并给出可降级条件（第 8 节规则 4） | v2 只约束 blocker，"需求 FAIL 却整体 PASS"无规则支撑 |
| V3-2 diff 脱敏 | diff 只取代码路径，不传 log / commit message | v2 要求修复轮 commit 引用 issue，把 Writer 叙述泄回 Reviewer |
| V3-3 决策代码化 | 规则由 `scripts/decide.mjs` 执行并有单测 | v2 依赖编排者自觉读 JSON，无回归保护 |
| V3-4 缺项必报 | requirements 未覆盖 spec 全集时补 UNCOVERED 并影响结论 | v2 未规定漏报行为 |
| V3-5 路径前缀越权 | 白名单只到 `src/<task>/`、`tests/<task>/`，报告文件不在白名单 | v2 只到 `src/`，两任务共用一套目录时无法区分 |
| V3-6 UNCOVERED 不可降级 | 漏报需求一律 FAIL | 初版依赖"关联文件不在 diff"，漏报需求无文件 → 空集恒真（round-0 审查 ISSUE-4） |
| V3-7 commit 规范对齐钩子 | commit 采用 `feat(<task>): round N <范围>` | 初版"第 N 轮：范围"会被根 commit-msg 钩子拒绝（round-0 审查 ISSUE-2） |
