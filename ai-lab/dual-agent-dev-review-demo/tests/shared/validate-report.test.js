import test from 'node:test';
import assert from 'node:assert/strict';
import { checkMarkdownConsistency, validateReport } from '../../scripts/validate-report.mjs';

function makeReport(overrides = {}) {
  return {
    round: 1,
    task: 'user',
    conclusion: 'PASS',
    requirements: [{ id: 'R1', status: 'PASS' }],
    issues: [],
    testResult: { passed: true },
    reviewer: { agent: 'reviewer', model: '平台默认' },
    ...overrides,
  };
}

test('合法报告通过校验', () => {
  assert.deepEqual(validateReport(makeReport()), []);
});

test('缺字段与非法枚举逐项报错', () => {
  assert.match(validateReport(null).join(), /不是对象/);
  assert.match(validateReport(makeReport({ round: '1' })).join(), /round/);
  assert.match(validateReport(makeReport({ task: 'other' })).join(), /task/);
  assert.match(validateReport(makeReport({ conclusion: 'OK' })).join(), /conclusion/);
  assert.match(validateReport(makeReport({ requirements: 'x' })).join(), /requirements/);
  assert.match(
    validateReport(makeReport({ requirements: [{ id: 'R1', status: 'MAYBE' }] })).join(),
    /状态非法/
  );
  assert.match(validateReport(makeReport({ issues: {} })).join(), /issues/);
  assert.match(
    validateReport(
      makeReport({ issues: [{ id: 'I1', severity: 'huge', requirement: 'R1', inDiff: false }] })
    ).join(),
    /级别非法/
  );
  assert.match(
    validateReport(makeReport({ issues: [{ id: 'I1', severity: 'minor', requirement: 'R1' }] })).join(),
    /inDiff/
  );
  assert.match(validateReport(makeReport({ testResult: {} })).join(), /testResult/);
  assert.match(validateReport(makeReport({ reviewer: {} })).join(), /reviewer/);
});

test('PASS 结论不得携带 major/blocker', () => {
  const errors = validateReport(
    makeReport({ issues: [{ id: 'I1', severity: 'major', requirement: 'R1', inDiff: true }] })
  );
  assert.match(errors.join(), /不得存在 major/);
});

test('md 与 json 结论一致性', () => {
  assert.equal(checkMarkdownConsistency('# 结论：FAIL\n...', 'FAIL'), true);
  assert.equal(checkMarkdownConsistency('# 结论：PASS\n...', 'FAIL'), false);
  assert.equal(checkMarkdownConsistency(undefined, 'PASS'), false);
});
