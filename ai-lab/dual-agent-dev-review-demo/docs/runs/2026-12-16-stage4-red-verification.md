# 第 4 阶段：CI 报红验证记录

- 日期：2026-12-16
- 项目：`ai-lab/dual-agent-dev-review-demo`
- 目的：确认 `.github/workflows/dual-agent-dev-review-demo-ci.yml` 在**真实失败**时确实变红，而不是永远绿（对应 `docs/process/ci-workflow-verification-checklist.md`、`risks.md` RSK-DAR-009）。
- 方式：临时分支故意破坏被测行为 → draft PR 触发 CI → 确认红 → 还原 → 确认绿 → 关闭临时 PR（不合并）。

## 破坏点

`src/todo/todo-store.js:26`：`data.nextId += 1;` → `data.nextId += 0;`（破坏 R2「id 从 1 严格递增」）。

选它的原因：todo 模块与鉴权无关，破坏面最小且能被多个需求用例同时捕获。

## 红色证据（CI 确实拦截）

- 临时 PR：#1080（已 CLOSED，未合并）
- run：`49793982557` → `Dual Agent Dev Review Demo / Unit Tests` **fail**（6s）
- 失败用例（3 条）：

```text
not ok 37 - R2：add 从 1 开始自增，返回完整对象并落盘
not ok 43 - R5：remove 后 list 不再包含该 id
not ok 44 - R2/R6：重新加载不丢数据，且 id 单调递增不复用
```

同一次 run 中 `Review Gates` 仍为 pass——符合预期：该 job 校验的是审查报告与决策，与业务行为无关。这说明两个 job 的职责边界有效，失败定位不会被互相掩盖。

## 绿色证据（还原后恢复）

- 还原 commit：`64f7ed5c`（`data.nextId += 1;` 复原）
- run：`49795124823` → `Dual Agent Dev Review Demo CI` **success**
- 说明：draft PR 的 synchronize 未自动触发 workflow，改用 `gh workflow run dual-agent-dev-review-demo-ci.yml --ref ci/red-verification` 手动触发验证。

## 结论

1. CI 在真实断言失败时变红，具备拦截能力，不是「永远绿」的门禁。
2. 失败粒度可用：3 条用例分别指向 R2/R5/R2+R6，便于定位。
3. 还原后恢复绿色，无残留改动：main 分支 `src/todo/todo-store.js:26` 保持 `data.nextId += 1;`。
4. 临时分支与 PR 均已清理，未污染 main。

## 副产品

本次验证暴露出 draft PR 场景下 `synchronize` 不一定触发 workflow，已用 `workflow_dispatch` 兜底；正式开发流程中仍以 push/PR 触发为主，不受影响。
