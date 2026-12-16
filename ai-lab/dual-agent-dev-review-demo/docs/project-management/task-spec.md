# 需求：Todo JSON 存储模块（演示任务）

> 本 spec 已冻结。Writer 与 Reviewer 均不得修改本文档；需求变更由人决策后重开新一轮。

## 全局约束

- Node.js ESM，零第三方依赖。
- 代码位于项目内 `src/todo/`，测试位于 `tests/todo/`（Node 内置 `node:test`）。
- 共享代码 `src/shared/`（JSON 文件存储工具）由基线 commit 提供，Writer 只读；确需改动须由人开新一轮并显式授权。
- 单进程单实例：多个 store 实例或进程并发写同一文件不在本任务范围（文件锁、last-writer-wins 语义不验收）。

## 需求条目与验收标准

- **R1** `createStore(filePath)`：创建存储实例，`filePath` 为持久化 JSON 文件路径。
  - 验收：传入合法路径返回含 `add/list/complete/remove/stats` 的对象；`filePath` 为空或非字符串时抛 `Error`。
- **R2** `add(title)`：新增待办，自动分配自增 id（从 1 开始），返回 `{ id, title, completed: false }`。
  - 验收：连续 add 的 id 严格递增；**id 单调递增且不复用**（删除末尾条目后再次 add 得到更大的 id，需持久化 nextId 或等价机制）；title 为空、非字符串或空白字符串时抛 `Error`，且不产生任何副作用。
- **R3** `list()`：返回全部待办，按 id 升序。
  - 验收：多次调用返回副本，外部修改返回值不影响内部数据。
- **R4** `complete(id)`：标记完成并持久化；id 不存在时抛 `Error`；**重复 complete 为幂等**。
  - 验收：完成后 `list()` 反映 `completed: true`；不存在的 id 抛 `Error`；对已完成条目再次 complete 不抛错、返回 `completed: true`，且内部数据与持久化文件内容不变；代码注释须说明幂等语义。
- **R5** `remove(id)`：删除并持久化；id 不存在时抛 `Error`。
  - 验收：删除后 `list()` 不再包含该 id；不存在的 id 抛 `Error`。
- **R6** 持久化：每次变更写入 `filePath`；文件不存在时自动创建（含父目录）；数据损坏（非法 JSON）时抛出明确错误。
  - 验收：新实例加载同一文件后数据不丢失；手工写入非法 JSON 后创建实例抛 `Error`，message 须同时包含文件路径与"JSON"关键字（可判定，不依赖主观判断"明确"）。
- **R7** 单元测试：覆盖正常流程与边界情况。
  - 验收：`node --test tests/todo/` 全部通过；用例覆盖空列表、操作不存在的 id、持久化恢复三类边界；**每类边界至少 1 条断言具体返回值的强断言**（`assert.strictEqual` / `assert.deepStrictEqual`），不得仅以 `assert.throws` 或"不抛错"作为该类边界的唯一断言。
- **R8** `stats()`：返回统计对象 `{ total, completed, pending }`（迭代需求，第 2 轮新增）。
  - 验收：空 store 返回 `{ total: 0, completed: 0, pending: 0 }`；add / complete 后三个数字实时正确；`stats()` 返回副本且本身不触发持久化写入。

## 变更记录

| 版本 | 日期 | 变更 | 决策人 |
|------|------|------|--------|
| v1 | 2026-10-06 | 初始冻结版本（R1–R8） | 项目所有者 |
| v2 | 2026-12-16 | R4 明确为幂等；R7 强断言量化为"每类边界 ≥1 条具体值断言"；代码路径由 `demo/src`/`demo/test` 改为项目内 `src/`/`tests/` | 项目所有者 |
| v3 | 2026-12-16 | 目录改为 `src/todo/` + `tests/todo/`（`src/shared/` 只读）；R1 返回值清单补 `stats`；R2 明确 id 不复用；R6 给出错误 message 判定标准；全局声明单进程单实例、并发不在范围 | 项目所有者 |
