import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const TASK_REQUIREMENTS = {
  user: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9'],
  todo: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8'],
  design: Array.from({ length: 14 }, (_, index) => `DAR-${String(index + 1).padStart(2, '0')}`),
};

const EXIT = { PASS: 0, FAIL: 2, PASS_WITH_NOTES: 3, INVALID: 4 };

/**
 * 五条机械决策规则（workflow v3 第 8 节）。
 * @returns {{ conclusion: string, exitCode: number, reasons: string[], requirements: object[] }}
 */
export function decide(report, { requirements, changedFiles = [] } = {}) {
  const reasons = [];

  if (!report || typeof report !== 'object') {
    return { conclusion: 'FAIL', exitCode: EXIT.INVALID, reasons: ['报告不是合法对象'], requirements: [] };
  }
  if (!['PASS', 'PASS_WITH_NOTES', 'FAIL'].includes(report.conclusion)) {
    return { conclusion: 'FAIL', exitCode: EXIT.INVALID, reasons: ['conclusion 不是三态之一'], requirements: [] };
  }

  const issues = Array.isArray(report.issues) ? report.issues : [];
  const requirementIds = requirements ?? TASK_REQUIREMENTS[report.task] ?? [];
  const reported = new Map((report.requirements ?? []).map((item) => [item.id, item.status]));
  const statuses = requirementIds.map((id) => ({ id, status: reported.get(id) ?? 'UNCOVERED' }));

  const fail = (reason) => {
    reasons.push(reason);
    return { conclusion: 'FAIL', exitCode: EXIT.FAIL, reasons, requirements: statuses };
  };

  // 规则 1：任一 blocker → FAIL
  const blockers = issues.filter((issue) => issue.severity === 'blocker');
  if (blockers.length > 0) return fail(`规则1：存在 ${blockers.length} 条 blocker`);

  // 规则 2：测试未通过 → FAIL
  if (report.testResult?.passed === false) return fail('规则2：testResult.passed 为 false');

  // 规则 4：UNCOVERED 一律不可降级
  const uncovered = statuses.filter((item) => item.status === 'UNCOVERED');
  if (uncovered.length > 0) {
    return fail(`规则4：需求未被报告覆盖（UNCOVERED）且不可降级：${uncovered.map((i) => i.id).join(', ')}`);
  }

  // 规则 3：FAIL 需求的降级条件
  const downgraded = [];
  for (const item of statuses.filter((entry) => entry.status === 'FAIL')) {
    const related = issues.filter((issue) => issue.requirement === item.id);
    if (related.length === 0) return fail(`规则3：${item.id} 为 FAIL 但没有任何关联 issue（无证据不可降级）`);
    const heavy = related.filter((issue) => issue.severity !== 'minor');
    if (heavy.length > 0) return fail(`规则3：${item.id} 关联了 ${heavy.length} 条非 minor issue`);
    const inDiff = related.filter((issue) => issue.inDiff === true);
    if (inDiff.length > 0) return fail(`规则3：${item.id} 关联 issue 位于本轮 diff 内`);
    downgraded.push(item.id);
  }

  // 规则 5：结论与内容自洽
  const heavyIssues = issues.filter((issue) => ['blocker', 'major'].includes(issue.severity));
  const nonPass = statuses.filter((item) => item.status !== 'PASS');
  if (report.conclusion === 'PASS' && (heavyIssues.length > 0 || nonPass.length > 0)) {
    return fail('规则5：conclusion 为 PASS，但存在 major 及以上 issue 或非 PASS 需求');
  }

  if (downgraded.length > 0) {
    reasons.push(`规则3：${downgraded.join(', ')} 为 FAIL，但关联 issue 均为 minor 且不在 diff 内，降级为 PASS_WITH_NOTES`);
    return { conclusion: 'PASS_WITH_NOTES', exitCode: EXIT.PASS_WITH_NOTES, reasons, requirements: statuses };
  }
  return { conclusion: 'PASS', exitCode: EXIT.PASS, reasons, requirements: statuses };
}

function parseArgs(argv) {
  const options = { report: null, task: null, diff: null, requirements: null };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--report') options.report = argv[++i];
    else if (arg === '--task') options.task = argv[++i];
    else if (arg === '--diff') options.diff = argv[++i];
    else if (arg === '--requirements') options.requirements = argv[++i].split(',').map((s) => s.trim());
  }
  return options;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  if (!options.report) {
    console.error('用法：node scripts/decide.mjs --report <review-report.json> [--task user|todo|design] [--diff <changed-files.txt>]');
    process.exit(EXIT.INVALID);
  }
  const report = JSON.parse(readFileSync(options.report, 'utf8'));
  const changedFiles = options.diff
    ? readFileSync(options.diff, 'utf8').split('\n').map((line) => line.trim()).filter(Boolean)
    : [];
  const result = decide(report, {
    requirements: options.requirements ?? (options.task ? TASK_REQUIREMENTS[options.task] : undefined),
    changedFiles,
  });
  console.log(`结论：${result.conclusion}`);
  for (const reason of result.reasons) console.log(`- ${reason}`);
  console.log(`报告：${basename(options.report)}（${dirname(resolve(options.report))}）`);
  process.exit(result.exitCode);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
