# src/shared — 共享基线模块

## 为什么存在

`todo` 与 `user` 两个任务都需要「JSON 原子写」和「HTTP 路由」，若各自实现会出现两份语义漂移的读写逻辑。因此共享层由**基线 commit 提供**，两个任务都只读复用。

## 不可违反的约束

- **Writer 只读**：`src/shared/` 不属于任何任务的可写范围；确需改动必须由人开新一轮显式授权（见根 `risks.md` RSK-DAR-011）。
- **零依赖**：只允许 `node:http`、`node:fs`、`node:path`、`node:crypto`、`node:url`。
- **错误响应统一** `{ message, fieldErrors? }`，由 `api-error.js` 的 `ApiError` 承载。

## 文件入口

| 文件 | 职责 |
|------|------|
| `http-server.js` | 极简路由、静态文件（含路径穿越防护）、JSON body 解析、异常→状态码映射 |
| `json-store.js` | `readJson`（非法 JSON 抛出含路径与 "JSON" 的错误）、`writeJsonAtomic`（临时文件 + rename，自动建父目录） |
| `password.js` | `scrypt` + 随机盐，`timingSafeEqual` 校验 |
| `token.js` | HMAC-SHA256 自签 token，payload 含 `uid` / `tenantId` / `ver` |
| `api-error.js` | 带 `status` 与可选 `fieldErrors` 的错误类型 |

## 关联需求

服务 `todo` 的 R6（持久化与损坏报错）与 `user` 的 R6/R7（状态码、强制改密、token 失效）都依赖本层语义。
