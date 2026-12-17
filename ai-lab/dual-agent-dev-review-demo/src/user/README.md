# src/user — 用户管理（RBAC + 多租户 + 数据权限）

## 为什么存在

验证真实业务里最容易出事的三件事：**权限判定**、**越权边界**、**会话失效**。三者都属于「测试全绿仍可能存在缺陷」的区域，因此作为 Reviewer 审查深度的主战场（spec R1–R9）。

## 不可违反的约束

- **有效权限 = 角色功能并集 ∩ 租户套餐**：套餐不含的功能，即使角色有也不生效（R9）。
- **读写语义分离**：读不可见统一 **404**（不泄露存在性），写不可见 **403**（R8）。
- **数据范围**：`DEPT` / `DEPT_AND_CHILD` 按组织边界过滤；跨租户一律不可见；未实现类型（SELF/ALL/CUSTOM）按「仅本人」降级（R8）。
- **会话失效链路**：`tokenVersion` 自增即让所有历史 token 失效；重置密码会置 `mustChangePassword`（R7）。
- **强制改密统一拦截**：仅放行 `POST /api/login`、`POST /api/change-password` 与公开的 `GET /api/tenants`（R6/R7）。
- **登录携带租户上下文**：按 `tenantId + phone` 定位用户；租户/用户不存在与密码错误统一 401，不泄露账号存在性（R6）。
- **状态必须校验**：`authenticate` 除比对版本外还要校验 `status`，否则禁用/封存用户的旧 token 可绕过状态限制（round-1 blocker 的教训）。

## 文件入口

| 文件 | 职责 |
|------|------|
| `routes.js` | 路由表、鉴权、强制改密拦截（`authenticate` 的状态校验在此） |
| `user-service.js` | 用例编排：CRUD、状态与封存、重置密码、meta |
| `auth.js` | 登录（租户上下文）、租户选项 `listTenants`、当前会话、改密与 `publicUser` 视图投影 |
| `validators.js` | `createValidator(data)`：必填/格式/唯一/枚举校验与 `fieldErrors` |
| `permissions.js` | `effectiveFeatures`、`visibleOrgIds`、`isVisible` 纯函数 |
| `ui/` | 前端可测纯函数：`can` / `menuVisible` / `rowActions` / `filters` / `pagination` / `confirmThen` |
| `seed.js` | 种子数据：2 租户、5 角色、6 组织、3 岗位、6 用户（全部 tenant-1） |
| `main.js` | 启动入口（端口 3035，`PORT` / `DATA_FILE` / `TOKEN_SECRET` 可覆盖） |

## 关联需求

`docs/project-management/task-user-spec.md` R1–R9（已冻结 v5）。Issue #1083（登录未按租户过滤）已按 round 3 决策修复。
