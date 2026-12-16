# Round 0 设计阶段审查报告（任务：design）

- 审查对象：`ai-lab/dual-agent-dev-review-demo/docs/` 第 2 阶段（设计）全套文档
- 审查日期：2026-12-16
- 审查依据：`docs/dev-process-checklist.md` 第 2 节「设计阶段」门禁 + `requirements.md` DAR-01 ~ DAR-14
- 审查方式：文档交叉比对（需求 ↔ spec ↔ 架构 ↔ 工作流 ↔ 测试计划 ↔ 实施计划 ↔ PoC），未修改任何被审文件

## 1. 总体结论

**FAIL**（2 blocker / 8 major / 2 minor，共 12 条问题；5 项需求未通过）

设计文档主体质量较高：技术栈与硬约束明确、两份 spec 的可判定性总体达标、工作流 v3 的角色矩阵 / JSON schema / 决策规则与 PoC-01、PoC-02 结论一致、覆盖率双口径在 architecture 与 test-plan 中表述一致、端口 3035 已确认未在根 `CLAUDE.md` 端口表中占用。

但存在两类会直接阻断第 3 阶段的问题：

1. **文件归属自相矛盾**：`public/app.js` 被实施计划列为 Writer 的交付物，而工作流角色矩阵与越权白名单都不允许 Writer 触碰 `public/`。前端薄绑定（R1 / R2 / R9 的落地载体）实际无人可写。
2. **commit message 规则冲突**：工作流要求「第 N 轮：变更范围」，根仓库 `.husky/commit-msg` 强制 Conventional Commits，Writer 按规范写出的提交会被钩子直接拒绝。

此外，机械决策规则中 UNCOVERED 降级路径复现了 PoC-02 已修复过的"空集恒真"漏洞；`.gitignore` 忽略 `reviews/` 与 DAR-12 要求的"双报告入库"直接冲突；提交规划缺少 DAR-12 明确要求的"修复 commit"。

## 2. 需求核对表（DAR-01 ~ DAR-14）

| 需求 | 结论 | 依据 / 说明 |
|------|------|------------|
| DAR-01 被测应用 | PASS | architecture.md §1/§2/§5 定义零依赖、`node:http`、3035、种子数据与 `data/` 复位；端口未与根端口表冲突。接口契约有 403/404 矛盾（ISSUE-5）与覆盖率门禁可执行性（ISSUE-11），但需求本身已被覆盖 |
| DAR-02 冻结 spec 可判定 | **FAIL** | 两份 spec 的 R 条目均有验收段落，但 R7「重置成功有明确反馈」「提示明确」、R1「共 0 条」属主观/不可自动化表述，且设计已声明不测 DOM（ISSUE-12）；R3 的"状态默认启用"与 R8 的"未实现类型降级仅本人"在 test-plan 中无用例（ISSUE-10） |
| DAR-03 Writer 角色 | **FAIL** | 角色矩阵与 prompt 已定义读写范围，但 `public/app.js` 归属矛盾（ISSUE-1）与 commit message 规则冲突（ISSUE-2）使 Writer 无法按文档开工 |
| DAR-04 Reviewer 角色 | PASS | workflow §2 矩阵、§11 prompt 明确只读范围、独立复跑、安全审查项（注入 / 路径穿越 / 敏感信息泄露 / 越权）、断言质量判定标准 |
| DAR-05 上下文隔离 | PASS | workflow §4 五条（仅文件与 git 对象、diff 只取代码路径、剔除 commit message、以复跑为准、commit message 只写轮次与范围）；V3-2 已在 §13 说明 |
| DAR-06 双模型异构 | PASS | workflow §3 如实区分"规范声明"与"平台不支持逐次指定模型"，未夸大为强制路由；遗留：模型名未进入规范表（ISSUE-9，minor） |
| DAR-07 越权校验 | **FAIL** | workflow §9 给出可执行命令，但白名单把 `reviews/round-*/review-report.*` 也算作 Writer 轮合法改动，与 DAR-03「Writer 禁止改 review-report」冲突；且 `grep -vE` 在空 diff 时误报越权（ISSUE-3） |
| DAR-08 双格式报告 | PASS | workflow §7 schema 三态与三级 severity 齐备，字段约束表覆盖 `inDiff` / `requirement` / `note`；遗留：未定义 `task` 枚举与 round 起始值，round=0/design 属 schema 之外的取值（未单列 issue，建议收尾补齐） |
| DAR-09 机械决策规则 | **FAIL** | 五条规则与 DAR-09 逐条对应且规则 4 已按 PoC-02 收紧为"至少 1 条关联 issue"；但 UNCOVERED 分支仍以"该需求关联文件均不在本轮 diff"为条件，漏报需求没有关联 issue/文件时是空集，`every()` 恒真 → 静默降级为 PASS_WITH_NOTES（ISSUE-4） |
| DAR-10 决策器可执行 | PASS | 独立脚本 `scripts/decide.mjs` + 五条规则正反用例 + 自相矛盾用例，退出码 0/2/3/4 与 PoC-02 一致；遗留：Task 3 被排到第 4 阶段，与"Stage 4 不写新测试"门禁冲突（ISSUE-8，major） |
| DAR-11 修复循环 | PASS | workflow §6 第 5 步与 §8：≤ 3 轮、同一 blocker 连续两轮未解决即升级、不允许放宽规则 |
| DAR-12 预跑产物入库 | **FAIL** | `.gitignore` 写明忽略 `reviews/`，与"双报告入库 + CI 校验 `reviews/round-*/review-report.json`"冲突（ISSUE-6）；提交规划只有 5 条 commit，缺 DAR-12 明确要求的"修复 commit"，预跑双报告在最后一条 docs commit 一次性加入，无法形成报告与 commit 相互对照的链式轨迹（ISSUE-7） |
| DAR-13 CI 不调 AI | PASS | test-plan §6 与实施计划 Task 3 只列确定性校验（单测、覆盖率、schema、双报告一致、决策器单测），明示禁止 `continue-on-error` / `|| true`，第 4 阶段含报红验证 |
| DAR-14 演示与复用文档 | PASS | workflow §2/§6/§7/§10/§11 构成可复用规范（角色矩阵、流程、schema、两份 prompt 模板）；README 标注"个人演示项目"并列出边界声明。遗留：README 现为 4 条命令且标注"随第 3 阶段落地"，尚未收敛到"3 条命令可复现"，属收尾阶段收敛项 |

## 3. 问题清单

| ID | 文件:行 | 级别 | 需求 | 说明 | 建议 |
|----|---------|------|------|------|------|
| ISSUE-1 | docs/project-management/implementation-plan.md:72（另见 workflow:14、workflow:147-153、architecture.md:223、implementation-plan.md:27） | blocker | DAR-03 | Task 2 把 `public/app.js` + `public/index.html` 列为 Writer 交付物并要求"登录、列表、筛选、弹窗、行内操作"薄绑定；但 workflow §2 把 `public/` 列入 Writer 禁止项、§9 白名单不含 `public/`、architecture §10 声明 `public/` 由基线提供、Task 0 又说"业务调用留给 Task 2/3 同轮补全"。Writer 无论写不写都违规：写了越权中止，不写则 R1/R2/R9 的页面绑定无人交付。同类问题：角色矩阵中编排者只获授 `docs/runs/`、`docs/`、spec，Task 3 交付的 `scripts/*.mjs`、`.github/workflows/*.yml`、`tests/shared/decide.test.js` 在矩阵中无归属 | 二选一并在三处同步：① 由编排者在基线（Task 0）完成 `public/` 全部绑定，Writer 只写 `src/<task>/`（推荐，越权白名单保持最窄）；② 把 `public/app.js` 加入 Writer 可写范围并同步 workflow §2/§9 与 architecture §10。同时给编排者补 `scripts/`、`.github/`、`tests/shared/` 的写权限 |
| ISSUE-2 | docs/architecture/agent-dev-review-workflow.md:34、:171（另见 implementation-plan.md:104-109） | blocker | DAR-03 | workflow 要求 commit message 只写「第 N 轮：<变更范围>」，而实施计划第 6 节按 Conventional Commits 规划（`feat: implement todo store per spec`），根 `.husky/commit-msg` 正则只接受 `<type>(<scope>)?: <subject>`。Writer 照 prompt 写"第 1 轮：todo 存储"会被钩子直接拒绝，一轮一 commit 无法完成 | 统一为 conventional 形态且保留"只写轮次与范围"的约束，例如 `feat(todo): round1 add todo store`；同步修改 workflow §4.5、§10 第 3 条、§13 与本报告涉及的提交规划示例，并在 prompt 中显式给出 commit 示例 |
| ISSUE-3 | docs/architecture/agent-dev-review-workflow.md:147（另见 :153、:15） | major | DAR-07 | 越权白名单正则包含 `reviews/round-[0-9]+/review-report\.(md|json)$`，使 Writer 轮次的 diff 中可以合法出现报告文件，与 DAR-03「禁止改 `review-report.*`」及 §2 矩阵冲突（报告只能 Reviewer 写）。另外 `echo "$changed" \| grep -vE "$allowed"` 在 diff 为空时会输出一个空行并返回 0，被判定为越权（假阳性） | 白名单收窄为 `^(src/(user\|todo)/\|tests/(user\|todo)/)`；评审报告单独校验（Round 记录由编排者比对 file 列表）；空 diff 改为先判空再 `grep`，如 `[ -z "$changed" ] && { echo "无可审查改动"; exit 1; }` 或 `grep -vE ... <<< "$changed" \|\| true` 后显式判断 |
| ISSUE-4 | docs/architecture/agent-dev-review-workflow.md:132（另见 :129-140，docs/poc/poc-02-decision-rules.md:30-32） | major | DAR-09 | 规则 4 的 UNCOVERED 分支写的是"该需求关联文件均不在本轮 diff 中"，但漏报需求恰恰没有 `issues[]`，也就没有 `file` 可查，集合为空 → `every()` 恒真 → 直接降级为 `PASS_WITH_NOTES`。这与 PoC-02 C10 修复的 FAIL 分支漏洞同型，等于给"漏报需求"开了后门；而 C8（漏报且 diff 触碰 → FAIL）依赖的正是这里不存在的"关联文件" | 规则 4 补齐 UNCOVERED 的证据要求：UNCOVERED 一律 FAIL（推荐，最简且无歧义），或要求 UNCOVERED 必须提供该需求的 `spec 行号 + 期望覆盖文件清单` 并由决策器与 `git diff --name-only` 求交；追加一条 PoC/单测用例（漏报需求且无任何 issue → FAIL）并更新 test-plan TC-GATE-03 的真值表条数 |
| ISSUE-5 | docs/architecture/architecture.md:167、:184-186 | major | DAR-01 | 不可见用户的单条查询状态码自相矛盾：§6 写 `GET /api/users/:id` 失败为"403 数据范围外 / 404"，§7 又把 403 定义为"数据范围外"、404 定义为"用户不存在或不在可见范围"。同一场景两种口径，Writer 无法确定实现，Reviewer 也无法判定；test-plan（TC-USER-13）只覆盖列表级过滤，没有单条查询用例 | 择一并写入 §6/§7：建议"目标用户不在可见范围 → 404（不泄露存在性）"，数据范围外的显式操作（如写操作）→ 403；在 test-plan 增加对应用例（如 TC-USER-13b：DEPT 查看者 GET 他部门用户 id → 404） |
| ISSUE-6 | docs/project-management/implementation-plan.md:28（另见 test-plan.md:95、requirements.md:72） | major | DAR-12 | Task 0 的 `.gitignore` 计划忽略 `reviews/`，仅以"仅保留已提交的预跑轮次时例外"这一句无法执行的口头例外兜底；而 DAR-12 要求成对双报告入库，CI 又要 `node scripts/validate-report.mjs reviews/round-*/review-report.json`、`decide.mjs --report reviews/round-N/...`。实际结果是报告默认不可提交、CI 的 glob 无文件可校验（校验形同空跑） | 明确策略：预跑轮次目录（如 `reviews/round-1/`、`round-2/`）入库并**不**忽略，只忽略本地临时目录（如 `reviews/tmp/` 或 `reviews/round-local-*/`）；同时让 `validate-report.mjs` 在"未匹配到任何报告文件"时退出非 0，避免空跑绿灯 |
| ISSUE-7 | docs/project-management/implementation-plan.md:99-108（另见 requirements.md:72） | major | DAR-12 | 提交规划只有「基线 → todo → user → 决策器/CI → 预跑报告」5 条，DAR-12 要求的"spec commit + 实现 commit + **修复 commit**"链式轨迹缺两项：spec 尚未有独立提交位，修复轮 commit 完全缺失；预跑的双报告在最后一条 `docs:` commit 一次性加入，导致报告与它所审查的实现 commit 之间隔着决策器/CI 提交，且无法说明"哪份报告对应哪次修复" | 提交规划补为：基线 → spec 冻结 → 实现（round 1/2）→ 决策器与 CI → 预跑 round N 报告 → 修复 commit → round N+1 报告（每份报告紧随其被审 commit），并在 `docs/runs/` 记录 base/head 便于对照；报告 commit 用 `docs(review):` 或按 DAR-12 语义命名 |
| ISSUE-8 | docs/project-management/implementation-plan.md:88-97（另见 test-plan.md:89、docs/dev-process-checklist.md:84） | major | DAR-10 | Task 3（`scripts/decide.mjs`、`tests/shared/decide.test.js`、CI workflow）被标注为"第 4 阶段"，而 5 阶段门禁明确"Stage 4 不写新测试"，第 4 阶段只做运行与验证；同时 DAR-11/DAR-12 的修复循环与预跑依赖决策器，决策器晚于预跑所需的前置条件，阶段边界被拉乱 | 把决策器 + 其单测 + `validate-report.mjs` 前移到第 3 阶段（作为编排者任务，例如 Task 0.5/Task 3），第 4 阶段只保留 CI 接线、报红验证与实跑证据；相应调整 test-plan §6 的"第 4 阶段落地"表述 |
| ISSUE-9 | docs/architecture/agent-dev-review-workflow.md:22-27、:99 | minor | DAR-06 | DAR-06 要求"模型名写入规范表并随 commit 留痕"，但 §3 只有目标/当前落地/变更规则三行，没有角色-模型名列；schema 的 `reviewer.model` 也无取值范围约束（示例为"由平台配置决定"） | §3 增补两列：`Writer 模型（当前）`、`Reviewer 模型（当前）`，取值允许"平台默认（不可按调用指定）"，并规定变更时更新本表；schema 中把 `reviewer.model` 与 `reviewer.agent` 说明为必填字符串 |
| ISSUE-10 | docs/qa/test-plan.md:53-60（另见 task-user-spec.md:23、:34） | major | DAR-02 | spec 验收点缺对应用例：user R3 要求"状态默认启用"、角色/岗位非必填，无任何 TC 断言；R8 要求"配置为 SELF/ALL/CUSTOM 的角色按仅本人降级"，`visibleUserIds` 的降级分支无用例。这两条都是 Writer 必须实现、Reviewer 必须判定的行为，缺用例会导致实现漂移且审查无据 | test-plan 补 TC：TC-USER-06b（缺省 status → `ENABLED`、roleIds/postIds 可空）、TC-USER-13b（角色配置为 SELF/ALL/CUSTOM → 仅返回本人）；并把 R3/R8 的验收条目与 TC 编号双向登记 |
| ISSUE-11 | docs/qa/test-plan.md:20、docs/architecture/architecture.md:47、docs/project-management/implementation-plan.md:10 | major | DAR-01 | 覆盖率门禁可执行性不足：① 三处对覆盖率命令的写法不一致（`--experimental-test-coverage` / `--test-coverage-*` / `--test-coverage-lines`），且前置条件只写"CI LTS ≥ 20，需支持 `--test-coverage-lines`"，未锁定实际最低 Node 版本；② 关键模块清单写死 `src/user/*` 与 `src/todo/*`，但 Task 1（Todo 轮）时 `src/user/` 尚不存在，`check-coverage.mjs` 遇到缺失文件的行为未定义，而 Writer prompt 要求每轮 `npm run test:coverage` 必须达标 | 统一为具体 flag 组合（建议 `node --test --test-coverage-lines=80 --test-coverage-branches=70 --test-coverage-functions=75`）并写明确切最低 Node 版本；在 architecture §1.1 与 test-plan §1 注明"关键模块文件不存在时跳过并在输出中列出 skipped"，并给 TC-GATE-01/02 增加"清单含未实现模块"用例 |
| ISSUE-12 | docs/project-management/task-user-spec.md:19、:31（另见 architecture.md:214） | minor | DAR-02 | 残留不可判定表述：R7「重置成功有明确反馈」「提示明确」未给出可断言的文案/字段口径（architecture §6 虽定 `{ initialPassword, message }`，但无 TC 断言 message 非空）；R1「空结果展示"共 0 条"且不渲染空行」属 DOM 展示，而 architecture §9 已声明 `app.js` 薄绑定无自动化覆盖，该验收点永久无法由 Agent 判定 | 把"明确/提示明确"改写为可断言口径（如 403 响应 `message` 含"改密"关键字、重置响应 `message` 非空且含初始密码）；R1 的"共 0 条"改为"接口返回 `total === 0` 且 `items` 为空数组"，DOM 文案仅作人工核对项并在 test-plan §5 登记 |

## 4. 一致性小结

已交叉核对且**一致**的项：

- 需求编号链路：DAR-01~14 → architecture（技术约束/接口/数据模型）→ workflow v3（角色/流程/schema/决策）→ test-plan（TC）→ implementation-plan（文件清单与提交规划）均可追溯。
- 决策规则：workflow §8 规则 1/2/3/5 与 DAR-09 ①/②/⑤/④ 一一对应；规则 4 已按 PoC-02 C10 收紧（除 ISSUE-4 的 UNCOVERED 分支）。
- PoC-01 结论（统一入口拦截、白名单两处、401 vs 403 语义）已落入 architecture §4/§7/§9 与 test-plan TC-USER-11/12。
- 覆盖率双口径（全局 80/70/75 + 关键模块逐文件）在 architecture §1.1 与 test-plan §1 的门槛值、关键模块清单完全一致（命令写法差异见 ISSUE-11）。
- spec R ↔ TC 映射：todo R1–R8 全部有 TC（TC-TODO-01~12）；user R1/R2/R4–R7/R9 有 TC，R3/R8 存在缺口（ISSUE-10）。
- 模块覆盖：architecture §2 目录树的每个模块在 implementation-plan Task 0/1/2 中均有落地位置，唯一例外是 `public/` 的归属（ISSUE-1）。
- 端口 3035 未在根 `CLAUDE.md` 端口分配表中出现，无冲突；零依赖声明在 requirements / architecture / test-plan 三处一致。

主要不一致项：ISSUE-1（public 归属）、ISSUE-2（commit 规范）、ISSUE-5（403/404）、ISSUE-6（reviews 入库）、ISSUE-7（提交链）、ISSUE-11（覆盖率命令）。

## 5. 可判定性小结

- 两份 spec 的可判定性总体优于常见水平：错误 message 判定标准（todo R6 "同时含文件路径与 JSON"）、强断言量化（todo R7 每类边界 ≥1 条具体值断言）、手机号正则与状态码（user R3/R4 409）、token 失效与 `mustChangePassword`（user R7）都可机械判定。
- 不可判定残留：user R7「明确反馈 / 提示明确」、user R1「共 0 条 / 不渲染空行」（与"不测 DOM"的设计声明冲突），见 ISSUE-12。
- 接口层判定盲区：单条查询不可见用户的 403/404（ISSUE-5）、R3 默认状态与 R8 降级分支（ISSUE-10）——Reviewer 到第 3 阶段会遇到"文档两种说法 / 无用例可依"的争议。
- 需求缺口即 UNCOVERED 的判定当前不闭合（ISSUE-4），会使"漏报需求"在决策层被判为可接受。

## 6. 放行建议

不具备放行条件。建议修复 ISSUE-1、ISSUE-2 两个 blocker 与 ISSUE-3、ISSUE-4、ISSUE-5、ISSUE-6、ISSUE-7、ISSUE-8、ISSUE-10、ISSUE-11 八个 major 后重审（round 1），minor 可与 major 同批修订。其中 ISSUE-1、ISSUE-2、ISSUE-4 的修复会改动 workflow 正文与实施计划文件清单，需同步 `README.md` / `CLAUDE.md` 中的命令与文档说明，避免二次不一致。
