import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const CONCLUSIONS = ['PASS', 'PASS_WITH_NOTES', 'FAIL'];
const SEVERITIES = ['blocker', 'major', 'minor'];
const STATUSES = ['PASS', 'FAIL', 'UNCOVERED'];

/** 校验单份报告的结构，返回错误列表（空数组表示通过）。 */
export function validateReport(report) {
  const errors = [];
  if (!report || typeof report !== 'object') return ['报告不是对象'];
  if (!Number.isInteger(report.round)) errors.push('round 必须为整数');
  if (!['user', 'todo', 'design'].includes(report.task)) errors.push('task 必须是 user/todo/design');
  if (!CONCLUSIONS.includes(report.conclusion)) errors.push('conclusion 必须是三态之一');
  if (!Array.isArray(report.requirements)) errors.push('requirements 必须是数组');
  else {
    for (const item of report.requirements) {
      if (!item.id) errors.push('requirements[] 缺少 id');
      if (!STATUSES.includes(item.status)) errors.push(`requirements[${item.id}] 状态非法`);
    }
  }
  if (!Array.isArray(report.issues)) errors.push('issues 必须是数组');
  else {
    for (const issue of report.issues) {
      if (!issue.id) errors.push('issues[] 缺少 id');
      if (!SEVERITIES.includes(issue.severity)) errors.push(`issue ${issue.id} 级别非法`);
      if (typeof issue.inDiff !== 'boolean') errors.push(`issue ${issue.id} 缺少布尔型 inDiff`);
      if (!issue.requirement) errors.push(`issue ${issue.id} 缺少 requirement`);
    }
  }
  if (typeof report.testResult?.passed !== 'boolean') errors.push('testResult.passed 必须是布尔值');
  if (!report.reviewer?.agent || !report.reviewer?.model) errors.push('reviewer.agent 与 reviewer.model 必填');
  if (report.conclusion === 'PASS') {
    const issues = Array.isArray(report.issues) ? report.issues : [];
    if (issues.some((i) => i.severity !== 'minor')) {
      errors.push('conclusion 为 PASS 时不得存在 major/blocker issue');
    }
  }
  return errors;
}

/** 校验 md 与 json 结论一致（md 需出现与 json 相同的结论字样）。 */
export function checkMarkdownConsistency(mdText, conclusion) {
  return typeof mdText === 'string' && mdText.includes(conclusion);
}

function main() {
  const files = process.argv.slice(2);
  if (files.length === 0) {
    console.error('用法：node scripts/validate-report.mjs <review-report.json ...>');
    process.exit(1);
  }
  let failed = 0;
  for (const file of files) {
    const report = JSON.parse(readFileSync(file, 'utf8'));
    const errors = validateReport(report);
    if (errors.length > 0) {
      failed += 1;
      console.error(`✗ ${file}`);
      for (const error of errors) console.error(`  - ${error}`);
      continue;
    }
    const mdPath = resolve(file, '../review-report.md');
    let mdText = '';
    try {
      mdText = readFileSync(mdPath, 'utf8');
    } catch {
      mdText = '';
    }
    if (!checkMarkdownConsistency(mdText, report.conclusion)) {
      failed += 1;
      console.error(`✗ ${file}：md 与 json 结论不一致（json=${report.conclusion}）`);
      continue;
    }
    console.log(`✓ ${file}（${report.conclusion}）`);
  }
  process.exit(failed === 0 ? 0 : 1);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
