import test from 'node:test';
import assert from 'node:assert/strict';
import { decide, TASK_REQUIREMENTS } from '../../scripts/decide.mjs';

const USER_IDS = ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9'];
const passAll = (ids = USER_IDS) => ids.map((id) => ({ id, status: 'PASS' }));

function makeReport(overrides = {}) {
  return {
    round: 1,
    task: 'user',
    conclusion: 'PASS',
    requirements: passAll(),
    issues: [],
    testResult: { command: 'npm test', passed: true, summary: '全部通过' },
    reviewer: { agent: 'reviewer', model: '平台默认' },
    ...overrides,
  };
}

test('规则1：存在 blocker → FAIL', () => {
  const result = decide(
    makeReport({
      conclusion: 'FAIL',
      issues: [
        { id: 'I1', severity: 'blocker', requirement: 'R1', inDiff: true, file: 'src/user/a.js' },
      ],
    })
  );
  assert.equal(result.conclusion, 'FAIL');
  assert.equal(result.exitCode, 2);
  assert.match(result.reasons.join(), /规则1/);
});

test('规则2：testResult.passed 为 false → FAIL', () => {
  const result = decide(makeReport({ conclusion: 'FAIL', testResult: { passed: false } }));
  assert.equal(result.conclusion, 'FAIL');
  assert.match(result.reasons.join(), /规则2/);
});

test('规则4：需求漏报（UNCOVERED）→ FAIL，不可降级', () => {
  const result = decide(makeReport({ conclusion: 'FAIL', requirements: passAll(USER_IDS.slice(0, 8)) }));
  assert.equal(result.conclusion, 'FAIL');
  assert.match(result.reasons.join(), /UNCOVERED/);
  assert.deepEqual(
    result.requirements.find((item) => item.id === 'R9'),
    { id: 'R9', status: 'UNCOVERED' }
  );
});

test('规则3：FAIL 需求没有关联 issue → FAIL（无证据不可降级）', () => {
  const requirements = [...passAll(USER_IDS.slice(1)), { id: 'R1', status: 'FAIL' }];
  const result = decide(makeReport({ conclusion: 'FAIL', requirements }));
  assert.equal(result.conclusion, 'FAIL');
  assert.match(result.reasons.join(), /没有任何关联 issue/);
});

test('规则3：FAIL 需求关联 major → FAIL', () => {
  const requirements = [...passAll(USER_IDS.slice(1)), { id: 'R1', status: 'FAIL' }];
  const result = decide(
    makeReport({
      conclusion: 'FAIL',
      requirements,
      issues: [{ id: 'I1', severity: 'major', requirement: 'R1', inDiff: false, file: 'a.js' }],
    })
  );
  assert.equal(result.conclusion, 'FAIL');
  assert.match(result.reasons.join(), /非 minor/);
});

test('规则3：FAIL 需求关联 issue 在本轮 diff 内 → FAIL', () => {
  const requirements = [...passAll(USER_IDS.slice(1)), { id: 'R1', status: 'FAIL' }];
  const result = decide(
    makeReport({
      conclusion: 'FAIL',
      requirements,
      issues: [{ id: 'I1', severity: 'minor', requirement: 'R1', inDiff: true, file: 'a.js' }],
    })
  );
  assert.equal(result.conclusion, 'FAIL');
  assert.match(result.reasons.join(), /diff/);
});

test('规则3：FAIL 需求仅关联 minor 且不在 diff → PASS_WITH_NOTES', () => {
  const requirements = [...passAll(USER_IDS.slice(1)), { id: 'R1', status: 'FAIL' }];
  const result = decide(
    makeReport({
      conclusion: 'PASS_WITH_NOTES',
      requirements,
      issues: [{ id: 'I1', severity: 'minor', requirement: 'R1', inDiff: false, file: 'a.js' }],
    })
  );
  assert.equal(result.conclusion, 'PASS_WITH_NOTES');
  assert.equal(result.exitCode, 3);
});

test('规则5：conclusion 为 PASS 但存在 major → FAIL', () => {
  const result = decide(
    makeReport({
      issues: [{ id: 'I1', severity: 'major', requirement: 'R1', inDiff: true, file: 'a.js' }],
    })
  );
  assert.equal(result.conclusion, 'FAIL');
  assert.match(result.reasons.join(), /规则5/);
});

test('规则5：conclusion 为 PASS 但存在非 PASS 需求 → FAIL', () => {
  const requirements = [...passAll(USER_IDS.slice(1)), { id: 'R1', status: 'FAIL' }];
  const result = decide(
    makeReport({
      requirements,
      issues: [{ id: 'I1', severity: 'minor', requirement: 'R1', inDiff: false, file: 'a.js' }],
    })
  );
  assert.equal(result.conclusion, 'FAIL');
  assert.match(result.reasons.join(), /规则5/);
});

test('全部 PASS → PASS，退出码 0', () => {
  const result = decide(makeReport());
  assert.equal(result.conclusion, 'PASS');
  assert.equal(result.exitCode, 0);
  assert.deepEqual(result.reasons, []);
});

test('非法输入 → 退出码 4', () => {
  assert.equal(decide(null).exitCode, 4);
  assert.equal(decide(makeReport({ conclusion: 'MAYBE' })).exitCode, 4);
});

test('任务需求清单：todo 8 条、design 14 条', () => {
  assert.equal(TASK_REQUIREMENTS.todo.length, 8);
  assert.equal(TASK_REQUIREMENTS.design.length, 14);
  assert.equal(TASK_REQUIREMENTS.design[0], 'DAR-01');
  assert.equal(TASK_REQUIREMENTS.design[13], 'DAR-14');
});
