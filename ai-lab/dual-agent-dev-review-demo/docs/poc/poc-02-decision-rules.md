# PoC-02：机械决策规则真值表

- 日期：2026-12-16
- 目的：把 workflow v3 第 8 节的五条规则写成可执行代码并跑真值表，确认"需求 FAIL / UNCOVERED 何时允许 `PASS_WITH_NOTES`"没有歧义。
- 代码：临时脚本（`node:test`，含 `decide()` 实现与 10 条用例），不进入仓库；正式实现见实施计划 Task 3 的 `scripts/decide.mjs`。

## 用例与结果

| 用例 | 输入要点 | 期望 | 结果 |
|------|---------|------|------|
| C1 | 全部 PASS、无 issue | `PASS` | ✅ |
| C2 | 含 blocker，报告却写 PASS | `FAIL`（规则 1 优先） | ✅ |
| C3 | 测试未通过 | `FAIL`（规则 2） | ✅ |
| C4 | R2 FAIL + minor + `inDiff=false` | `PASS_WITH_NOTES` | ✅ |
| C5 | R2 FAIL + minor + 文件在本轮 diff | `FAIL` | ✅ |
| C6 | R1 FAIL + major | `FAIL` | ✅ |
| C7 | spec 有 R1/R2，报告只写 R1 | 补 UNCOVERED → **FAIL**（不可降级） | ✅ |
| C8 | 漏报需求但本轮 diff 触碰 | `FAIL` | ✅ |
| C9 | conclusion=PASS 但有 major issue | `FAIL` + 标记异常 | ✅ |
| C10 | 需求 FAIL 但没有任何关联 issue | `FAIL`（不允许无证据降级） | ✅ |

```
# tests 10 / # pass 10 / # fail 0
```

## 发现的规则漏洞（已修）

初版规则 4 只要求"关联 issue 全为 minor 且不在 diff"，当 Reviewer 只写一句 `note`、不产出 issue 时，`related` 为空集，`every()` 对空数组恒为真 → **需求 FAIL 也能被降级为 `PASS_WITH_NOTES`**，等于给"不写证据"开了后门。

C10 复现并锁定该漏洞，规则收紧为：

> `FAIL` 可降级 ⇔ **至少存在 1 条关联 issue**，且全部为 `minor`，且全部 `inDiff=false`（或文件不在本轮 diff）。

同步写入 workflow v3 第 8 节与 Reviewer prompt 模板的硬规则。

## 补记：UNCOVERED 分支的同型漏洞（round-0 审查 ISSUE-4）

第 2 阶段独立审查指出：UNCOVERED 的降级条件原为"该需求关联文件均不在本轮 diff"，但漏报需求根本没有 `issues[]` 与 `file`，空集使 `every()` 恒真 → 漏报也能降级为 `PASS_WITH_NOTES`，与 C10 同型。

修复：**UNCOVERED 一律不可降级**（漏报本身就是报告缺陷）。C7 的期望由 `PASS_WITH_NOTES` 改为 `FAIL` 并重跑，10/10 仍全绿。

## 其余结论

1. 规则顺序必须固定：`blocker` → `testResult` → 补齐 UNCOVERED → 降级判定 → 自相矛盾检测；顺序变了会出现不同结论。
2. `inDiff` 由 Reviewer 填写，同时用 `git diff --name-only` 交叉校验 `issues[].file`，两者不一致时按"在本轮 diff 内"从严处理。
3. 决策器退出码：`0` PASS/PASS_WITH_NOTES、`3` FAIL、`2` 参数或 schema 错误、`4` 报告自相矛盾——C9 对应退出码 4。
