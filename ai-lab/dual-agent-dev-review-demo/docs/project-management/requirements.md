# Dual Agent Dev Review Demo — 需求文档

## REQ-DAR-001：Writer / Reviewer 双 Agent 开发-审查闭环演示

| 属性 | 内容 |
|------|------|
| **ID** | REQ-DAR-001 |
| **优先级** | High |
| **状态** | 需求已完成（2026-12-16 评审通过） |
| **提出日期** | 2026-12-16 |
| **关联 Issue** | #1070 |

### 背景

作品集已有两个 AI 相关项目，但都停留在"单 Agent 产出"：

- `ai-lab/llm-agent-tutorial` 讲 Prompt / Context / Harness / Loop 四件套，是**单 Agent 教学**；
- `ai-lab/vibe-testing-demo` 讲 AI 生成 E2E 用例 + 断言守卫，是**单 Agent 产出 + 测试侧复核**。

缺少的是**多代理协作的工程化示范**：把"生产任务"和"检查任务"拆给两个互相看不见的 Agent，用文件（spec / commit / diff / JSON 报告）作为唯一通信介质，编排者只按机器可读结论做机械决策。这正是 AI 辅助研发最需要证明的一环——**AI 的产出必须被独立验证才能进主干**，而不是靠 Agent 自己说"我做完了"。

素材来源：外部培训材料《双 Agent 开发-审查工作流 v2》（不在本仓库内，设计阶段转写为 `docs/architecture/` 下的工作流规范 v3）。

### 用户故事

- **作为** 质量工程师，**我希望**把编码与评审交给两个上下文隔离的 Agent，并能在每轮结束后用 `git` 证明权限没有越界，**以便**把"AI 产出可信"从口号变成可验证事实。
- **作为** 评审者，**我希望**审查结论固化成 JSON（需求逐条 PASS / FAIL / UNCOVERED + 分级 issue + 测试复跑结果），**以便**通过与否由规则判定，而不是读一段说辞。
- **作为** QA 负责人，**我希望**有一条能直接照搬的规范文档 + prompt 模板 + 决策脚本，**以便**在团队其他项目复用这套流程。

### 关键用例（Use Cases）

主流程用例（`task-user-spec.md` 为需求来源）：

| 用例 | 场景 | 主流程 | 预期结果 | 关联需求 |
|------|------|--------|---------|---------|
| UC-01 | 启用用户登录 | 输入手机号 + 密码 → 提交 | 登录成功，返回 token 与功能权限集合 | R6/R9 |
| UC-02 | 禁用或封存用户登录 | 用被禁用/封存账号登录 | 403，文案含"禁用"/"封存"，不签发 token | R6 |
| UC-03 | 列表分页 | 进入用户管理 → 翻页 / 改每页条数 | 按 id 升序，10/20/50 可选，越界回第 1 页 | R1 |
| UC-04 | 组合筛选 | 填姓名 + 角色 + 状态 → 点查询 | 条件变化不发请求；点击后 AND 过滤并回第 1 页；重置清空且不查询 | R2 |
| UC-05 | 新建用户 | 打开弹窗 → 填三项必填 → 提交 | 缺项逐项提示；手机号格式/唯一性拦截；成功后列表即时出现 | R3/R5 |
| UC-06 | 编辑用户 | 行内编辑 → 改手机号 → 保存 | 字段回显；重复手机号 409 且原值不变；成功后列表更新 | R4 |
| UC-07 | 禁用 / 启用 | 行内点击 → 二次确认 | 取消则无请求；确认后状态变更且按钮文案切换 | R1 |
| UC-08 | 封存 | 行内点击 → 二次确认 | 同上，封存后该账号无法登录 | R1/R6 |
| UC-09 | 重置密码 | 行内重置 → 用初始密码登录 → 改密 | 旧密码与旧 token 失效；`mustChangePassword: true`；未改密前其他接口 403 | R7 |
| UC-10 | 数据权限过滤 | 部门负责人查看列表 | 仅见本部门（DEPT）或本部门及下级（DEPT_AND_CHILD）；跨租户不可见 | R8 |
| UC-11 | 无权限访问 | 无 `user:list` 权限的用户访问接口 | 菜单不渲染，接口 403 | R9 |

流程异常用例（编排层，`task-spec.md` / `task-user-spec.md` 的冻结契约保障）：

| 用例 | 触发 | 预期处理 |
|------|------|---------|
| EX-01 | Writer 改动 spec 或 `src/shared/` | 编排者按路径前缀判定越权，中止该轮、回滚并记录 |
| EX-02 | 报告 `conclusion=PASS` 但含 blocker | 按 FAIL 处理，要求 Reviewer 重审 |
| EX-03 | 需求 FAIL 但对应问题均为 minor 且不在本轮 diff | 允许 `PASS_WITH_NOTES`，并进入人工确认 |
| EX-04 | 修复 3 轮仍未 PASS | 停止自动循环，升级人工 |

### 详细需求

| 需求 ID | 描述 | 验收标准 |
|---------|------|---------|
| DAR-01 | 被测应用 | 本地用户管理应用（登录 + 用户 CRUD + 角色/岗位/状态 + RBAC 数据范围），零运行时依赖（`node:http` + 单页 `public/index.html`）；默认端口 **3035**（根 `CLAUDE.md` 端口表当前未占用，收尾阶段登记）；首次启动自动写入种子数据到项目内 `data/`，可删除复位 |
| DAR-02 | 冻结 spec | 演示任务的 spec 由人编写，需求编号 R1…Rn 且**每条都有可判定的验收标准**，本阶段已冻结两份：[task-spec.md](task-spec.md)（Todo JSON 存储 R1–R8）、[task-user-spec.md](task-user-spec.md)（用户管理 R1–R9）；spec 冻结后 Writer 与 Reviewer 均不得修改，需求变更只能由人决策后开启新一轮并记录版本 |
| DAR-03 | Writer 角色 | 读写范围限定为**本轮任务目录** `src/<task>/`、`tests/<task>/`（`src/shared/` 共享层只读，改动须人工授权）；允许运行测试；禁止改 spec 与 `review-report.*`；一轮一个 commit，commit message 只写"第 N 轮 + 变更范围"，**不写自我评价与测试摘要** |
| DAR-04 | Reviewer 角色 | 对 `src/`、`tests/` 只读，仅允许写 `review-report.md` 与 `review-report.json`；必须独立复跑测试命令并以其自身结果为准；审查边界条件、错误处理、安全性（注入 / 路径穿越 / 敏感信息泄露）与断言质量 |
| DAR-05 | 上下文隔离 | Reviewer 的输入被限定为 spec + 代码 + 测试 + 测试命令 + 本轮 diff；**Writer 的变更说明、测试摘要、self-review 结论一律不得进入 Reviewer 上下文**；传递物只有文件与 git 对象 |
| DAR-06 | 双模型异构 | Writer 与 Reviewer 使用不同模型，模型名写入规范表并随 commit 留痕；文档必须区分"规范声明"与"平台实际支持的按调用指定模型"，不得声称平台能力之外的强制路由 |
| DAR-07 | 越权校验 | 每轮结束后编排者执行 `git status --porcelain` + `git diff --stat`，按**路径前缀**比对（仅允许 `src/<task>/**`、`tests/<task>/**`），发现越权即中止该轮、回滚并记录到 `docs/runs/`，本轮不得进入决策 |
| DAR-08 | 双格式报告 | Reviewer 产出 `review-report.md`（人读）与 `review-report.json`（机器读），两者结论必须一致；JSON 必须满足 schema：`conclusion` ∈ PASS / PASS_WITH_NOTES / FAIL，`requirements[].status` ∈ PASS / FAIL / UNCOVERED，`issues[].severity` ∈ blocker / major / minor |
| DAR-09 | 机械决策规则 | 决策器实现并可单测，规则按序判定：① 任一 issue 为 blocker → FAIL；② `testResult.passed == false` → FAIL；③ 任一需求 FAIL 时，仅当该需求所有关联 issue 为 minor 且其文件不在本轮 diff 内才允许 PASS_WITH_NOTES，否则 FAIL；④ `conclusion == PASS` 时不得存在 blocker / major；⑤ requirements 未覆盖 spec 全集时缺项按 UNCOVERED 处理，且 **UNCOVERED 一律不可降级** |
| DAR-10 | 决策器可执行 | 决策逻辑实现为独立脚本（如 `scripts/decide.mjs`），输入 `review-report.json` + spec 需求清单 + 本轮 diff 文件列表，输出 `PASS` / `PASS_WITH_NOTES` / `FAIL` 与人类可读理由；单测覆盖 DAR-09 五条规则的正反用例，含"报告自相矛盾"（有 blocker 却写 PASS） |
| DAR-11 | 修复循环 | 最多 3 轮；每轮 Writer 只修报告指出的问题，Reviewer 重点审查 diff 范围与回归测试；超限或连续两轮同一 blocker 未解决则升级人工，不允许自动放宽规则 |
| DAR-12 | 预跑产物入库 | 至少完成一轮真实预跑并将产物提交：基线 commit → spec commit → 实现 commit → 修复 commit 的链式轨迹、成对双报告、`docs/runs/` 运行记录；报告与 commit 必须可相互对照 |
| DAR-13 | CI 不调 AI | CI 只做确定性校验：业务单元测试、`review-report.json` schema 校验、双报告结论一致性、决策器单测；任何环节不得调用模型；不得使用 `continue-on-error` 或 `|| true` 掩盖失败 |
| DAR-14 | 演示与复用文档 | `README.md` 给出 3 条命令内可复现的路径；`docs/architecture/` 下产出可复用的工作流规范（角色权限矩阵、流程、JSON schema、Writer/Reviewer prompt 模板）；明确标注"个人演示项目"，不宣称团队生产落地经验 |

### 相对素材 v2 的增量（本项目的独立价值）

| 增量 | 内容 | 解决的问题 |
|------|------|-----------|
| V3-1 结论三态 | 引入 `PASS_WITH_NOTES`，并规定"需求 FAIL 不得直接 PASS"的判定条件（DAR-09 ③） | v2 只约束 blocker，出现"需求 FAIL 但整体 PASS"时只能靠人工解释，规则不对称 |
| V3-2 diff 脱敏 | 传入 Reviewer 的 diff 剔除 commit message，只保留代码变更 | v2 要求修复轮 commit 引用 issue，等于把 Writer 的自我叙述经 commit message 泄回 Reviewer，破坏隔离 |
| V3-3 决策器代码化 | 决策规则从文档伪代码变成可执行脚本 + 单测（DAR-10） | v2 的"机械决策"依赖编排者自觉读 JSON，没有回归保护 |
| V3-4 缺项即 UNCOVERED 且不可降级 | requirements 必须覆盖 spec 全集，漏报需求按 UNCOVERED 处理并**一律不得降级**（DAR-09 ⑤） | v2 未规定漏报行为；初版降级条件依赖空集恒真（round-0 审查 ISSUE-4） |
| V3-5 commit 规范对齐钩子 | commit 统一为 `<type>(<task>): round <N> <范围>` | 初版"第 N 轮：范围"会被根 commit-msg 拒绝（round-0 审查 ISSUE-2） |
| V3-6 报告按任务分目录 | 报告放 `reviews/<task>/round-<N>/`，轮次按任务独立计数 | 两任务同号会互相覆盖，报告无法与 commit 对照（round-1 审查） |

### Scope

- ✅ 新目录 `ai-lab/dual-agent-dev-review-demo/`、新 CI workflow、决策器脚本与单测、预跑产物入库
- ❌ 自研多代理调度框架、把 Agent 调用搬进 CI、真实生产系统接入、移动端适配、多租户

### 依赖

| 依赖 | 版本 | 说明 |
|------|------|------|
| Node.js | 本机 v26.14.0（CI 用 LTS） | 运行应用、`node --test`、决策器脚本 |
| 运行时第三方包 | 无 | 应用与测试均用 Node 内置模块，避免 CI 安装成本与供应链风险 |
| Agent 运行时 | 本仓库 Agent 工具 | 仅本地执行 Writer / Reviewer，不进 CI；模型由调用方指定，见 DAR-06 |

### 可行性

| 项 | 结论 |
|----|------|
| 本机环境 | `node v26.14.0` 可用；原素材 demo（用户管理应用）已在本地实际启动并验证登录、列表、RBAC 权限渲染，业务复杂度足以承载审查深度 |
| 端口 | 3035 未出现在根 `CLAUDE.md` 端口分配表中，无冲突 |
| 主要不确定性 | ① 子代理能否严格只改允许文件——靠事后 git 校验兜底，属"可发现"而非"不可能"；② 双模型强制路由受平台能力限制，需在文档中如实描述（DAR-06）；③ 同一任务多轮 Agent 调用耗时不可控，预跑需限定轮次 |
| 不做的验证 | 进程级 sandbox 与网络隔离不在本项目范围，残余风险写入 `risks.md` |

### 两份演示 spec 的可行性评估（2026-12-16）

| Spec | 实测结论 | 剩余风险 |
|------|---------|---------|
| [task-spec.md](task-spec.md)（Todo JSON 存储） | ✅ 可实现：参照实现 17/17 用例通过，R1–R8 全部有对应实现与测试 | v3 已补齐 id 不复用、`stats` 返回值清单、错误 message 判定标准、并发范围外；无残留歧义 |
| [task-user-spec.md](task-user-spec.md)（用户管理） | 🟡 可实现：参照实现 39/39 用例通过，后端与权限（R3–R9）齐备，前端交互（R1/R2/R9）需按纯函数口径重构后才可自动化 | 前端交互此前无自动化验证，属新增设计约束，见 DAR-01 与 `docs/qa/test-plan.md`（第 2 阶段产出）；未实现的数据范围与外部通道已记入 spec 的 Limitations |

已落定的决策（均记入各 spec 的变更记录）：

| 决策 | 结论 |
|------|------|
| 目录结构 | 共用一套 `src/`，按任务隔离子目录：`src/user/`、`src/todo/`；`src/shared/` 由基线提供且只读；越权按路径前缀判定 |
| 重置密码（user R7） | 固定初始密码 + 首次登录强制改密；既有 token 全部失效 |
| 重复 complete（todo R4） | 幂等，返回当前对象，持久化内容不变 |
| 手机号（user R3/R4） | 大陆 11 位 `^1[3-9]\d{9}$`；同租户唯一；允许修改但需重新校验（409） |
| 强断言（todo R7） | 每类边界 ≥1 条具体值断言，禁止仅用 `assert.throws` |
| id 语义（todo R2） | 单调递增、不复用（持久化 nextId 或等价机制） |
| 数据范围（user R8） | 仅实现 DEPT / DEPT_AND_CHILD + 租户隔离；SELF/ALL/CUSTOM 未实现，按"仅本人"降级并记入 Limitations |
| 分页口径（user R1/R2） | id 升序；10/20/50；筛选与重置后回第 1 页；重置不自动查询；新建默认状态"启用" |
| 功能点（user R9） | `user:list/create/edit/disable/reset-password/seal` 六项，与租户套餐取交集 |

前端交互验收方案：`src/user/ui/` 以纯函数 + 依赖注入实现（`confirm`、请求函数均由参数传入），`public/index.html` 只做薄绑定；不引入 DOM 测试库、不使用 Playwright，保持零依赖与 CI 稳定。
