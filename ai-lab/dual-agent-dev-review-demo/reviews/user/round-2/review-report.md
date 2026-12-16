# Review Report · user · Round 2（修复轮复审）

> conclusion: PASS_WITH_NOTES

## 总体结论

上一轮 blocker（ISSUE-1：禁用/封存用户的既有 token 仍可访问全部接口）已修复，测试盲区（ISSUE-5）已补齐。本轮 diff 仅改动 `src/user/routes.js` 与 `tests/user/routes.test.js`，未夹带无关改动，回归全绿。

结论给 `PASS_WITH_NOTES` 而非 `PASS` 的原因：**上一轮遗留 1 条 major（ISSUE-2，login 未按租户过滤）本轮未修复**，按规范 `PASS` 不得与 major 并存。`PASS_WITH_NOTES` **不表示该 major 可忽略**，需人工排期修复。

- base：6b8fec9c；head：8301b8c7
- diff 范围（脱敏，仅代码路径）：`-- src/user/ tests/user/`

## 本轮关闭项

| 编号 | 上轮级别 | 位置 | 关闭依据 |
|------|----------|------|----------|
| ISSUE-1 | blocker | src/user/routes.js:15 | `authenticate` 新增 status 校验：DISABLED / SEALED → 403，且保留 401（版本失效）与 403（状态受限）的语义区分 |
| ISSUE-5 | minor | tests/user/routes.test.js:141 | 补断言：禁用后旧 token 请求 `/api/session` 与 `/api/users` 均 403；封存场景同样补齐 |

修复方式为「在鉴权入口校验状态」，未采用「状态变更时 bump tokenVersion」。两种路径均能阻断禁用期间的越权访问，选择前者属合理的最小改动；其副作用见新增 ISSUE-6。

## 需求核对表

| 需求 | 结论 | 依据 |
|------|------|------|
| R1 | PASS | 本轮未触碰；二次确认断言保持 |
| R2 | PASS | 本轮未触碰；请求次数断言保持 |
| R3 | PASS | 本轮未触碰；必填/格式/409 断言保持 |
| R4 | PASS | 本轮未触碰；回显与保持原值断言保持 |
| R5 | PASS | orgId 必填 400 覆盖（编辑清空组织缺显式用例，不阻塞） |
| R6 | **PASS** | blocker 已关闭：`routes.js:20-22` 状态校验 + 旧 token 403 强断言 |
| R7 | PASS | 重置失效/强制改密/改密清除断言保持；新建用户口径见 ISSUE-3 |
| R8 | PASS | 数据范围与跨租户不可见断言保持；登录租户歧义见 ISSUE-2（major） |
| R9 | PASS | 权限交集与按钮渲染断言保持 |

## 问题清单（现存）

| 文件:行号 | 级别 | 需求 | inDiff | 说明 | 建议 |
|-----------|------|------|--------|------|------|
| src/user/user-service.js:97 | **major** | R8 | 否 | 遗留：login 仅按 phone 全局查找，跨租户同号时密码不符即 401，用户无法登录（可用性缺陷，不构成越权） | 登录携带租户上下文或强制 phone 全局唯一，补跨租户用例；需人工排期 |
| src/user/user-service.js:178 | minor | R7 | 否 | 遗留：新建用户 mustChangePassword: false | 确认口径，必要时置 true |
| src/shared/http-server.js:26 | minor | R6 | 否 | 遗留：畸形 `%` 抛 URIError → 500；属基线资产未获授权 | 捕获 URIError → ApiError(400)；需显式授权 |
| src/user/user-service.js:201 | minor | R6 | 否 | **新增**：setStatus 改回 ENABLED 不 bump tokenVersion，旧 token 自动恢复可用（会话复活）；禁用期间访问已被阻断，非 blocker | 如需「状态变更即终止会话」则 bump tokenVersion；否则明确记录为设计选择 |

## 测试断言质量

- 新增断言为强断言：精确状态码（`assert.equal(..., 403)`）+ 文案正则（`assert.match(..., /禁用/)`），并同时覆盖 `/api/session` 与 `/api/users` 两个不同鉴权入口，避免单点覆盖。
- 封存用例先断言封存前 200、再断言封存后 403，构成「前→后」对照，可判别是状态变更导致失效而非 token 本身无效。
- 未出现「只断言不抛错」式弱断言。

## 测试复跑结果

- `node --test tests/user/` → 35 passed / 0 failed
- `node --test tests/` → 82 passed / 0 failed
- `npm run test:coverage` → lines 89.38% / branches 91.67% / functions 95.33%，门禁通过

## 人工决策建议

1. 接受本轮修复，blocker 视为关闭；
2. ISSUE-2（major）单独排期开 round 3 修复——这是当前唯一影响多租户正确性的遗留项；
3. ISSUE-6 建议明确为设计选择并写入架构文档「关键设计决策」，避免后续被重复审查；
4. ISSUE-3 / ISSUE-4 由人决定是否随 round 3 一并处理（ISSUE-4 需先授权改 `src/shared/`）。
