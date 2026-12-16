import test from 'node:test';
import assert from 'node:assert/strict';
import { KEY_MODULES, parseCoverageReport, THRESHOLDS } from '../../scripts/check-coverage.mjs';

const SAMPLE = `
ℹ start of coverage report
ℹ ------------------------------------------------------------------
ℹ file                              | line % | branch % | funcs % | uncovered lines
ℹ ------------------------------------------------------------------
ℹ scripts                           |        |          |         | 
ℹ  decide.mjs                       |  70.91 |    90.91 |   87.50 | 76-86
ℹ src                               |        |          |         | 
ℹ  shared                           |        |          |         | 
ℹ   json-store.js                   |  92.31 |   80.00 |   90.00 | 12-13
ℹ  user                             |        |          |         | 
ℹ   ui                              |        |          |         | 
ℹ    can.js                         | 100.00 |  100.00 |  100.00 | 
ℹ all files                         |  89.68 |   88.77 |   86.00 |
ℹ ------------------------------------------------------------------
ℹ end of coverage report
`;

test('解析全局覆盖率与单文件覆盖率', () => {
  const { overall, files } = parseCoverageReport(SAMPLE);
  assert.deepEqual(overall, { lines: 89.68, branches: 88.77, functions: 86 });
  assert.deepEqual(files.get('src/user/ui/can.js'), { lines: 100, branches: 100, functions: 100 });
  assert.deepEqual(files.get('src/shared/json-store.js'), { lines: 92.31, branches: 80, functions: 90 });
});

test('无覆盖率表格时返回空结果', () => {
  const { overall, files } = parseCoverageReport('没有覆盖率输出');
  assert.equal(overall, null);
  assert.equal(files.size, 0);
});

test('门槛与关键模块清单符合设计', () => {
  assert.deepEqual(THRESHOLDS, { lines: 80, branches: 70, functions: 75 });
  assert.equal(KEY_MODULES.length >= 10, true);
  assert.equal(KEY_MODULES.includes('src/user/user-service.js'), true);
});
