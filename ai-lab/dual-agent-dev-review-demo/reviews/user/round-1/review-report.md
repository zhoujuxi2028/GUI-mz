# Review Report · user · Round 1（全项目首轮审查）

> conclusion: FAIL

## 总体结论

静态审查发现 1 条 blocker：禁用/封存用户的既有 token 在状态变更后仍然有效（`authenticate` 不校验 `status`，且 `seal`/`setStatus` 不 bump `tokenVersion`），封存语义可被旧会话绕过。R6 判 FAIL，整体结论 FAIL，需进入修复轮。另有 1 条 major（login 跨租户同号歧义）与 3 条 minor。

Reviewer 独立复跑 82 用例全通过、覆盖率门禁通过——但测试全绿不代表无缺陷：blocker 恰好落在测试盲区（ISSUE-5）。

- base：8610cde8；head：6b8fec9c（PR #1073，基线与 Writer 实现合并 commit）
- diff 范围：整个项目代码（首轮全项目审查）

## 需求核对表

| 需求 | 结论 | 依据 |
|------|------|------|
| R1 | PASS | 分页/越界/pageSize 白名单/二次确认均有测试 |
| R2 | PASS | AND 组合、包含匹配、不自动查询可断言请求次数 |
| R3 | PASS | fieldErrors、格式、同租户 409、默认 ENABLED |
| R4 | PASS | 回显、手机号可改、409 保持原值 |
| R5 | PASS | orgId 必填/不存在 400（编辑清空子项缺显式用例） |
| R6 | **FAIL** | blocker ISSUE-1：禁用/封存后既有 token 仍可用全部接口 |
| R7 | PASS | 重置→tokenVersion+1→强制改密→改密清除均有断言（口径见 ISSUE-3） |
| R8 | PASS | 数据范围/跨租户不可见/404 vs 403 有测试（login 歧义见 ISSUE-2） |
| R9 | PASS | 权限交集、can/menuVisible、403、按钮不渲染 |

## 问题清单

| 文件:行号 | 级别 | 需求 | inDiff | 说明 | 建议 |
|-----------|------|------|--------|------|------|
| src/user/routes.js:15 | **blocker** | R6 | 是 | authenticate 不校验 status；seal/setStatus 不 bump tokenVersion → 禁用/封存后旧 token 仍可用 | authenticate 增加 status 校验或状态变更时 bump tokenVersion，并补回归用例 |
| src/user/user-service.js:97 | major | R8 | 是 | login 仅按 phone 查找，忽略 tenantId，跨租户同号歧义；种子全 tenant-1 无覆盖 | 登录携带租户上下文或按 tenantId 过滤，补跨租户用例 |
| src/user/user-service.js:178 | minor | R7 | 是 | 新建用户 mustChangePassword: false，初始密码不强制改密 | 确认口径，必要时置 true 并补用例 |
| src/shared/http-server.js:26 | minor | R6 | 是 | 畸形 % URI 抛 URIError → 500，应为 400 | 捕获 URIError → ApiError(400) |
| tests/user/routes.test.js:141 | minor | R6 | 是 | 只断言禁用前 session 200，未断言禁用后旧 token 失效（恰漏 blocker） | 随 ISSUE-1 补 401/403 断言 |

## 测试复跑结果

- 命令：`node --test tests/` → 82 tests / 82 passed / 0 failed（Reviewer 2026-12-16 独立复跑）
- 覆盖率：`npm run test:coverage` → 全局 lines 89.38% / branches 91.67% / functions 95.33%，门禁通过
- 注意：测试全绿不代表无缺陷，ISSUE-1 属测试盲区（ISSUE-5）
