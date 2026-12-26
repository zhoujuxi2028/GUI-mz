# Dependabot 跨项目更新治理 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 降低普通依赖更新的维护频率、跨目录合并同一依赖，并建立安全更新与既有 PR 的可验证处理流程。

**Architecture:** 在 `.github/dependabot.yml` 中使用固定目录列表按生态分组，performance npm 例外保持独立；安全告警和安全更新是仓库设置，独立核实。跨目录 CI、实际 Dependabot 更新行为和 18 个已有 PR 分别记录证据，不把静态检查当作实际运行结果。

**Tech Stack:** GitHub Dependabot、GitHub Actions、GitHub CLI、YAML、Python unittest。

**设计真源:** `docs/superpowers/specs/2026-12-26-dependabot-consolidation-design.md`。各阶段完成后暂停并等待人工评审，不预设批准后续阶段。

---

## 文件职责

| 路径 | 职责 |
|---|---|
| `.github/dependabot.yml` | 版本更新频率、生态目录、分组、例外 |
| `scripts/tests/test-dependabot-config.py` | 固定目录覆盖、调度、分组与特殊例外的回归测试 |
| `.github/workflows/repo-meta-ci.yml` | 对 PR 运行上述配置回归测试 |
| `docs/superpowers/plans/2026-12-26-dependabot-consolidation.md` | 实施、验证和现有 PR 分诊流程 |
| issue 1124 | 记录仓库设置、CI 结果、PR 分诊与后续观察 |

### Task 1：建立基线和失败测试

**Files:** Create `scripts/tests/test-dependabot-config.py`。

- [ ] 确认位于 `feature/dependabot-consolidation-1124` 的隔离 worktree，执行 `git status --short --branch`，保留所有无关更改。
- [ ] 在新文件写入以下测试；使用项目已用于 repository meta CI 的 PyYAML：

```python
import pathlib
import unittest

import yaml

ROOT = pathlib.Path(__file__).resolve().parents[2]
EXPECTED = {
    "github-actions": {"/"},
    "terraform": {"/infra/cicd-demo/terraform"},
    "npm": {
        "/", "/infra/cicd-demo", "/projects/functional/playwright-demo",
        "/projects/platform/microservice-testing-platform",
        "/projects/platform/performance-testing-platform",
        "/projects/functional/api-testing-demo",
        "/projects/functional/iwsva-cypress-e2e",
    },
    "docker": {
        "/infra/cicd-demo", "/infra/k8s-auto-testing-platform/app",
        "/projects/platform/microservice-testing-platform/services/inventory-service",
        "/projects/platform/microservice-testing-platform/services/order-service",
        "/projects/platform/microservice-testing-platform/services/payment-service",
        "/projects/platform/performance-testing-platform",
    },
    "pip": {
        "/ai-lab/ai-testing-platform", "/infra/k8s-auto-testing-platform",
        "/infra/k8s-auto-testing-platform/app",
        "/projects/functional/robot-framework-demo",
        "/projects/security/security-testing-demo",
        "/projects/functional/selenium-demo",
        "/projects/platform/sid-iam-testing-platform",
        "/projects/database/sql-testing-demo",
        "/projects/automotive/ivi-integration-lab",
        "/projects/automotive/diagnostics-log-triage-lab",
        "/projects/multimedia/av-testing-demo",
    },
}


class DependabotConfigTest(unittest.TestCase):
    def setUp(self):
        config = yaml.safe_load((ROOT / ".github/dependabot.yml").read_text())
        self.assertEqual(config["version"], 2)
        self.updates = config["updates"]

    def test_exact_directories_without_overlap(self):
        seen = {ecosystem: set() for ecosystem in EXPECTED}
        for update in self.updates:
            ecosystem = update["package-ecosystem"]
            self.assertIn(ecosystem, EXPECTED)
            dirs = update.get("directories", [update.get("directory")])
            self.assertNotIn(None, dirs)
            for directory in dirs:
                self.assertNotIn(directory, seen[ecosystem])
                seen[ecosystem].add(directory)
                self.assertTrue((ROOT / directory.lstrip("/")).is_dir())
        self.assertEqual(seen, EXPECTED)

    def test_monthly_and_grouping(self):
        for update in self.updates:
            self.assertEqual(update["schedule"]["interval"], "monthly")
            groups = update["groups"]
            self.assertEqual(set(groups["routine-updates"]["update-types"]), {"minor", "patch"})
            self.assertEqual(groups["major-updates"]["update-types"], ["major"])
            if len(update.get("directories", [])) > 1:
                for group in groups.values():
                    self.assertEqual(group["group-by"], "dependency-name")

    def test_performance_ignore_is_scoped(self):
        performance = "/projects/platform/performance-testing-platform"
        npm = [u for u in self.updates if u["package-ecosystem"] == "npm"]
        special = [u for u in npm if u.get("directory") == performance]
        self.assertEqual(len(special), 1)
        self.assertIn(
            {"dependency-name": "better-sqlite3", "update-types": ["version-update:semver-major"]},
            special[0]["ignore"],
        )
        self.assertTrue(all(not u.get("ignore") for u in npm if u is not special[0]))


if __name__ == "__main__":
    unittest.main()
```

- [ ] 执行 `python3 scripts/tests/test-dependabot-config.py`；预期旧配置的月度和跨目录要求失败。若缺 PyYAML，记录原因后按仓库 Python 环境规范使用虚拟环境安装；不得跳过测试或掩盖其他失败。

### Task 2：集中 Dependabot 配置

**Files:** Modify `.github/dependabot.yml`。

- [ ] 将该文件替换为以下配置。目录明确列出，不使用会纳入新项目的通配符：

```yaml
version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule: {interval: monthly}
    labels: [enhancement]
    commit-message: {prefix: "chore(actions)"}
    groups:
      routine-updates: {update-types: [minor, patch]}
      major-updates: {update-types: [major]}

  - package-ecosystem: terraform
    directory: /infra/cicd-demo/terraform
    schedule: {interval: monthly}
    labels: [enhancement, cicd]
    commit-message: {prefix: "chore(terraform)"}
    groups:
      routine-updates: {update-types: [minor, patch]}
      major-updates: {update-types: [major]}

  - package-ecosystem: npm
    directories:
      - /
      - /infra/cicd-demo
      - /projects/functional/playwright-demo
      - /projects/platform/microservice-testing-platform
      - /projects/functional/api-testing-demo
      - /projects/functional/iwsva-cypress-e2e
    schedule: {interval: monthly}
    labels: [enhancement]
    commit-message: {prefix: "chore(npm)"}
    groups:
      routine-updates: {update-types: [minor, patch], group-by: dependency-name}
      major-updates: {update-types: [major], group-by: dependency-name}

  - package-ecosystem: npm
    directory: /projects/platform/performance-testing-platform
    schedule: {interval: monthly}
    labels: [enhancement, performance-testing]
    commit-message: {prefix: "chore(perf)"}
    ignore:
      - dependency-name: better-sqlite3
        update-types: ["version-update:semver-major"]
    groups:
      routine-updates: {update-types: [minor, patch]}
      major-updates: {update-types: [major]}

  - package-ecosystem: docker
    directories:
      - /infra/cicd-demo
      - /infra/k8s-auto-testing-platform/app
      - /projects/platform/microservice-testing-platform/services/inventory-service
      - /projects/platform/microservice-testing-platform/services/order-service
      - /projects/platform/microservice-testing-platform/services/payment-service
      - /projects/platform/performance-testing-platform
    schedule: {interval: monthly}
    labels: [enhancement]
    commit-message: {prefix: "chore(docker)"}
    groups:
      routine-updates: {update-types: [minor, patch], group-by: dependency-name}
      major-updates: {update-types: [major], group-by: dependency-name}

  - package-ecosystem: pip
    directories:
      - /ai-lab/ai-testing-platform
      - /infra/k8s-auto-testing-platform
      - /infra/k8s-auto-testing-platform/app
      - /projects/functional/robot-framework-demo
      - /projects/security/security-testing-demo
      - /projects/functional/selenium-demo
      - /projects/platform/sid-iam-testing-platform
      - /projects/database/sql-testing-demo
      - /projects/automotive/ivi-integration-lab
      - /projects/automotive/diagnostics-log-triage-lab
      - /projects/multimedia/av-testing-demo
    schedule: {interval: monthly}
    labels: [enhancement]
    commit-message: {prefix: "chore(pip)"}
    groups:
      routine-updates: {update-types: [minor, patch], group-by: dependency-name}
      major-updates: {update-types: [major], group-by: dependency-name}
```

- [ ] 运行 `python3 scripts/tests/test-dependabot-config.py`，预期 3 项通过。对照 [GitHub Dependabot options reference](https://docs.github.com/en/code-security/reference/supply-chain-security/dependabot-options-reference) 核对 `directories`、`groups`、`group-by`、`update-types` 和重叠目录限制；YAML 可解析不等于 Dependabot schema 已验证。发现 GitHub 不接受的组合时停止并修订设计，不声称通过。
- [ ] 在 `.github/workflows/repo-meta-ci.yml` 的 `lint` job 中、`Run repository meta lint` 之前插入：

```yaml
      - name: Test Dependabot configuration
        run: python3 scripts/tests/test-dependabot-config.py
```

- [ ] 核对当前 runner 已提供 `yaml`，运行 `python3 scripts/tests/test-dependabot-config.py`。执行 `git diff --check` 并审查仅涉及计划内路径。提交明确路径并带 Copilot trailer；开发阶段结束后等待评审，再进入测试阶段。

### Task 3：验证 CI 路径与安全设置

- [ ] 对 26 个原配置目录建立目录 → workflow → `pull_request.paths` 的映射，按变更路径逐项核对；根目录及共享依赖也必须有明确验证。将无对应 workflow、跳过项和人工验证限制记录到 issue，不得推断默认覆盖。
- [ ] 核对 `ivi-integration-ci.yml` 和 `diag-log-triage-ci.yml` 都监听各自项目路径；构造同时触及这两个目录的测试 PR 或在真实跨目录 PR 中检查两个 workflow 均成功。只有 YAML 解析或单目录成功不能代替实际双项目 CI。
- [ ] `gh api repos/zhoujuxi2028/michael-zhou-qa-portfolio` 检查 security updates；`gh api repos/zhoujuxi2028/michael-zhou-qa-portfolio/vulnerability-alerts` 检查 alerts。当前 alerts API 报 disabled 且提示可能缺少 `admin:repo_hook`，security updates 为 disabled。若凭据不足，通过用户授权刷新 scope 或仓库 Settings 启用；不得私自绕开权限。
- [ ] 已获用户同意启用 alerts 与 security updates：先核实 dependency graph 和告警前置条件，再通过 GitHub Settings 启用；重新查询 API 或 Settings 验证。失败则在 issue 留下明确阻塞，不标记完成。
- [ ] 运行任务 1 的回归测试、`git diff --check` 及仓库针对 workflow 的既有检查；创建 PR 前遵循目标仓库 PR 模板与 `scripts/create-pr.sh`，在 PR 中记录每个命令及结果。真实 Dependabot 分组行为只有默认分支启用并发生更新后才能验证。

### Task 4：盘点现有 PR 并分阶段处理

- [ ] 执行 `gh pr list -R zhoujuxi2028/michael-zhou-qa-portfolio --state open --limit 100 --json number,title,author,files,statusCheckRollup,mergeStateStatus,url`，以最新结果逐项记录依赖、路径、是否安全更新、major、各相关 workflow 的成功/跳过/缺失、合并状态与建议。安全告警启用后重新核对，不凭标题判定安全性。
- [ ] 优先处理已确认的安全修复；普通更新按项目逐项处理；major（目前包括 1123、1122、1114）单独审查 release notes、运行时兼容性与相关 CI。对于 1121、1112 等单独生成的版本范围更新，根据实际依赖及告警判断，不能仅按标题分类。
- [ ] 每次合并前重新读取 PR 最新 commit、变更文件和所有必需检查；确认适用的项目 CI 均已成功，按仓库 squash 策略处理。冲突、失败、缺少覆盖、破坏性变更或安全关联不明的 PR 不合并，记录阻塞与下一步。禁止一次性批量合并或关闭。
- [ ] 配置 PR 合并后，观察至少一次实际 Dependabot 运行；记录同依赖跨目录合并情况、新 PR 数及仍需人工处理的项目。若分组数量或 CI 覆盖不符合预期，恢复相关目录独立配置并重新验证；保留现有 PR，逐项处理。
- [ ] 更新 issue：记录设置变更、验证结果、每项 PR 状态及尚未完成的观察。只有验收项全部完成后才关闭 issue。
