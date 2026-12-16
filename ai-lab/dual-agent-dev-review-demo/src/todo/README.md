# src/todo — Todo JSON 存储

## 为什么存在

最小可判定的演示任务：不需要鉴权与多租户，只验证「持久化 + 边界 + 幂等」三类语义，作为双 Agent 流程的第一个任务（spec R1–R8）。

## 不可违反的约束

- **id 单调递增且不复用**：`nextId` 必须持久化；删除末尾条目后再 `add` 要得到更大的 id（R2）。
- **`complete` 幂等**：已完成条目再次 `complete` 直接返回，不改内部数据、不写盘，代码注释须说明幂等语义（R4）。
- **`stats` 不写盘**：只读计算，返回副本（R8）。
- **非法输入无副作用**：`title` 为空/非字符串/空白时抛 `Error` 且不落盘（R2）。

## 文件入口

| 文件 | 职责 |
|------|------|
| `todo-store.js` | `createStore(filePath)` → `add` / `list` / `complete` / `remove` / `stats`；`normalize` 负责加载后重建 `nextId` |
| `index.js` | 对外导出 |

## 关联需求

`docs/project-management/task-spec.md` R1–R8（已冻结）；测试在 `tests/todo/`（12 用例，全部强断言）。
