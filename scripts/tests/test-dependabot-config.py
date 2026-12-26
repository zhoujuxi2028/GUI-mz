import fnmatch
import unittest
from collections import Counter
from pathlib import Path

import yaml


ROOT = Path(__file__).resolve().parents[2]
PERFORMANCE = "/projects/platform/performance-testing-platform"
EXPECTED = {
    ("github-actions", "/"),
    ("npm", "/"),
    ("npm", "/infra/cicd-demo"),
    ("npm", "/projects/functional/playwright-demo"),
    ("npm", "/projects/platform/microservice-testing-platform"),
    ("npm", PERFORMANCE),
    ("npm", "/projects/functional/api-testing-demo"),
    ("npm", "/projects/functional/iwsva-cypress-e2e"),
    ("terraform", "/infra/cicd-demo/terraform"),
    ("docker", "/infra/cicd-demo"),
    ("docker", "/infra/k8s-auto-testing-platform/app"),
    ("docker", "/projects/platform/microservice-testing-platform/services/inventory-service"),
    ("docker", "/projects/platform/microservice-testing-platform/services/order-service"),
    ("docker", "/projects/platform/microservice-testing-platform/services/payment-service"),
    ("docker", PERFORMANCE),
    ("pip", "/ai-lab/ai-testing-platform"),
    ("pip", "/infra/k8s-auto-testing-platform"),
    ("pip", "/infra/k8s-auto-testing-platform/app"),
    ("pip", "/projects/functional/robot-framework-demo"),
    ("pip", "/projects/security/security-testing-demo"),
    ("pip", "/projects/functional/selenium-demo"),
    ("pip", "/projects/platform/sid-iam-testing-platform"),
    ("pip", "/projects/database/sql-testing-demo"),
    ("pip", "/projects/automotive/ivi-integration-lab"),
    ("pip", "/projects/automotive/diagnostics-log-triage-lab"),
    ("pip", "/projects/multimedia/av-testing-demo"),
}


def directories(update):
    if "directory" in update and "directories" not in update:
        return [update["directory"]]
    if "directories" in update and "directory" not in update:
        return update["directories"]
    raise ValueError("每个条目必须且只能指定 directory 或 directories")


class DependabotConfigTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with (ROOT / ".github/dependabot.yml").open(encoding="utf-8") as file:
            cls.config = yaml.safe_load(file)
        cls.updates = cls.config["updates"]

    def test_version(self):
        self.assertEqual(self.config["version"], 2)

    def test_directory_coverage_and_no_duplicates(self):
        pairs = [
            (update["package-ecosystem"], directory)
            for update in self.updates
            for directory in directories(update)
        ]
        duplicates = {pair: count for pair, count in Counter(pairs).items() if count > 1}
        self.assertFalse(duplicates, f"重复的生态系统和目录: {duplicates}")
        self.assertEqual(set(pairs), EXPECTED)

    def test_directories_exist(self):
        for update in self.updates:
            for directory in directories(update):
                with self.subTest(ecosystem=update["package-ecosystem"], directory=directory):
                    self.assertTrue(directory.startswith("/"))
                    self.assertNotIn("..", Path(directory).parts)
                    self.assertTrue((ROOT / directory.lstrip("/")).is_dir())

    def test_all_schedules_are_monthly(self):
        nonmonthly = [
            (update["package-ecosystem"], directories(update), update.get("schedule"))
            for update in self.updates
            if update.get("schedule", {}).get("interval") != "monthly"
        ]
        self.assertFalse(nonmonthly, f"非 monthly 条目: {nonmonthly}")

    def test_groups_separate_routine_and_major_updates(self):
        for update in self.updates:
            with self.subTest(ecosystem=update["package-ecosystem"], directories=directories(update)):
                groups = update.get("groups", {})
                self.assertEqual(set(groups), {"routine-updates", "major-updates"})
                self.assertCountEqual(groups["routine-updates"].get("update-types", []), ["minor", "patch"])
                self.assertCountEqual(groups["major-updates"].get("update-types", []), ["major"])

    def test_multi_directory_entries_are_consolidated(self):
        for ecosystem in ("pip", "docker", "npm"):
            with self.subTest(ecosystem=ecosystem):
                entries = [
                    update for update in self.updates
                    if update["package-ecosystem"] == ecosystem
                    and not (ecosystem == "npm" and directories(update) == [PERFORMANCE])
                ]
                self.assertEqual(len(entries), 1)
                self.assertIn("directories", entries[0])
                self.assertGreater(len(entries[0]["directories"]), 1)

    def test_consolidated_groups_use_dependency_name(self):
        missing = []
        for update in self.updates:
            ecosystem = update["package-ecosystem"]
            if ecosystem not in {"pip", "docker", "npm"}:
                continue
            if ecosystem == "npm" and directories(update) == [PERFORMANCE]:
                continue
            for name in ("routine-updates", "major-updates"):
                if update.get("groups", {}).get(name, {}).get("group-by") != "dependency-name":
                    missing.append((ecosystem, directories(update), name))
        self.assertFalse(missing, f"缺少 group-by: dependency-name: {missing}")

    def test_performance_ignore_is_isolated(self):
        npm = [update for update in self.updates if update["package-ecosystem"] == "npm"]
        performance = [update for update in npm if PERFORMANCE in directories(update)]
        self.assertEqual(len(performance), 1)
        self.assertEqual(directories(performance[0]), [PERFORMANCE])
        self.assertIn(
            {"dependency-name": "better-sqlite3", "update-types": ["version-update:semver-major"]},
            performance[0].get("ignore", []),
        )
        for update in npm:
            if update is performance[0]:
                continue
            for rule in update.get("ignore", []):
                matches = fnmatch.fnmatchcase("better-sqlite3", rule.get("dependency-name", ""))
                types = rule.get("update-types")
                if matches and (not types or "version-update:semver-major" in types):
                    self.fail(f"better-sqlite3 major ignore 扩散至 {directories(update)}: {rule}")


if __name__ == "__main__":
    unittest.main()
