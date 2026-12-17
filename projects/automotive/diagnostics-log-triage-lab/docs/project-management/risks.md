# diagnostics-log-triage-lab 风险清单

**更新于**: Stage 5 — Closing（2026-11-20）
**Issue**: #838

---

## 活跃风险

| ID | 风险描述 | 类型 | 概率 | 影响 | 缓解措施 | 状态 |
|----|---------|------|------|------|---------|------|
| RISK-01 | 自证循环：生成器与规则出自同一人，准确率虚高 | 方法 | 高 | 高 | 场景与 `expected_priority` 手写，不来自 `triage_rules.json`（TC-GEN-06 检查）；上下文相关升级规则；dev / eval profile 分离且 eval 加扰动；手写对抗样本（TC-INT-04）；报告标注「合成场景上的分流一致性」 | Open |
| RISK-02 | 本机 Python 3.15 与 CI 3.13 行为差异 | 环境 | 中 | 中 | 本地 venv 用 3.13；CI 读取 `.python-version`（3.13）为准 | Open |
| RISK-03 | LLM 输出不确定、有费用、需 key | 技术 | 中 | 低 | 后端可选；CI/单测 mock；不参与指标 | Open |
| RISK-04 | 协议深度失控（ISO-TP 时序、NRC 全集、DoIP/SOME/IP 细节） | 范围 | 中 | 中 | 仅实现需求表所列服务；README 写明简化点；DoIP/SOME/IP 归 Phase 2 | Open |
| RISK-05 | 「AI」宣称过度 | 声誉 | 中 | 高 | README 设「规则 / 模型边界」章节；默认路径称 statistical triage | Open |
| RISK-06 | 无真实车辆数据，结论外推性有限 | 数据 | 高 | 中 | 定位 simulation lab；指标仅对合成数据成立 | Open |
| RISK-07 | scikit-learn 等 native wheel 在新 Python 版本缺失 | 依赖 | 低 | 中 | 已 dry-run 验证 3.13/3.15；版本精确锁定 | Open |
| RISK-08 | 聚类质量高度依赖 `Event.message` 设计：字段通配过度会合并不同故障，TF-IDF 阈值过大会把不同 kind 并簇 | 技术 | 中 | 高 | PoC-1/4 已复现；分类字段永不通配；AD-08 身份约束（Stage 3 实测纯 TF-IDF 会误合并不同 ID）；TC-CL-01~03 | Mitigated |
| RISK-09 | numpy 2.5 / scipy 1.18 要求 Python ≥ 3.12，精确锁定会使旧 CI Python 安装失败 | 依赖 | 高 | 中 | 只锁直接依赖，numpy/scipy 由 scikit-learn 约束解析；2026-12-17 起 CI 读取 `.python-version`（3.13），不再验证 3.11（PDEF-035） | Resolved |
| RISK-10 | 不同 numpy 版本下聚类浮点结果可能有微小差异 | 环境 | 低 | 低 | 同环境内断言标签一致；跨版本只断言指标阈值，不断言具体标签 | Open |
| RISK-11 | 冷启动时 scikit-learn 首次导入（编译 .pyc）超过 60 s，可能拖慢 CI 首个测试 | 环境 | 中 | 低 | PoC-4 实测；Stage 3 中首次聚类测试 33 s；TC-INT-02 先预热再计时；5 个 seed 的回归模板合并为一次子进程运行 | Open |
| RISK-13 | 仓库 pre-commit 用 ruff format，项目用 black，两者格式可能冲突 | 工具 | 中 | 低 | 两者行宽统一为 120；`make lint` 同时运行两者；Stage 3 未再出现冲突 | Mitigated |
| RISK-14 | 修改 dev/eval 标注（A02 单次越界 P2→P1）可能被视为向样本调参，削弱评估独立性 | 方法 | 中 | 中 | 改动依据为安全优先原则而非样本分数；三份标注同步改，决策记为 AD-09；README 已披露对抗样本不再完全独立；eval 指标未变 | Mitigated |
| RISK-15 | CI Python 版本与依赖 `Requires-Python` 漂移：workflow 硬编码版本，依赖升级后 `pip install` 失败（同类第 3 次，PDEF-035） | 依赖 | 中 | 中 | 三个 job 改读 `.python-version`（3.13）统一声明；依赖升级 PR 核对新版本 `Requires-Python`；记录见缺陷台账 PDEF-035 | Mitigated |

---

## 已解决风险

| ID | 描述 | 解决方式 |
|----|------|---------|
| — | `python-can` 读取器遇非法行中断（Stage 2 PoC-3 发现） | AD-01 自写解析器，移除该依赖 |
| RISK-12 | 对抗样本暴露 3 个规则缺口（A02 / A07 / A12） | #891 DLT-23~25 修补；TC-INT-04 召回 / 分流准确率 100% |
| RISK-15 | bus-off 阈值降到 2 次后 eval 可能误升 P1 | 仅限 `class=0x040`；eval seed 1001–1005 改前改后指标一致 |
