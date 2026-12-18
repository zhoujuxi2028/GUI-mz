'use strict';

// PDEF-036: newman Job 的 postman-config 曾用 emptyDir 占位，subPath 挂载后变为目录，
// newman 读取 api-collection.json 报 EISDIR。这里锁定修复后的渲染契约。
const test = require('node:test');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const projectDir = path.resolve(__dirname, '..', '..');
const chartDir = path.join(projectDir, 'helm', 'qa-portfolio');
const valuesStaging = path.join(chartDir, 'values-staging.yaml');
const collectionSource = path.join(projectDir, 'postman', 'api-collection.json');
const collectionInChart = path.join(chartDir, 'files', 'api-collection.json');

function renderChart() {
  return execFileSync(
    'helm',
    ['template', 'qa-portfolio', chartDir, '-f', valuesStaging],
    { encoding: 'utf8' }
  );
}

function findDoc(rendered, predicate) {
  return rendered.split(/^---\s*$/m).find(predicate);
}

test('PDEF-036: chart 内嵌的 Postman collection 与 postman/api-collection.json 保持一致', () => {
  assert.ok(fs.existsSync(collectionInChart), '缺少 helm/qa-portfolio/files/api-collection.json');
  assert.equal(
    fs.readFileSync(collectionInChart, 'utf8'),
    fs.readFileSync(collectionSource, 'utf8'),
    'chart 内嵌 collection 与 postman/api-collection.json 不一致，需同步复制'
  );
});

test('PDEF-036: newman Job 的 postman-config 卷引用 collection ConfigMap 而非 emptyDir', () => {
  const job = findDoc(
    renderChart(),
    (doc) => /^kind:\s*Job\s*$/m.test(doc) && /^\s*name:\s*qa-portfolio-newman\s*$/m.test(doc)
  );
  assert.ok(job, '未渲染出 qa-portfolio-newman Job');
  assert.match(
    job,
    /-\s+name:\s*postman-config\s*\n\s+configMap:\s*\n\s+name:\s*qa-portfolio-postman-collection\b/,
    'postman-config 卷应引用 qa-portfolio-postman-collection ConfigMap'
  );
  assert.doesNotMatch(
    job,
    /-\s+name:\s*postman-config\s*\n\s+emptyDir:/,
    'postman-config 卷不能使用 emptyDir 占位'
  );
});

test('PDEF-036: 渲染出的 postman collection ConfigMap 包含 collection 内容', () => {
  const configMap = findDoc(
    renderChart(),
    (doc) => /^kind:\s*ConfigMap\s*$/m.test(doc) && /^\s*name:\s*qa-portfolio-postman-collection\s*$/m.test(doc)
  );
  assert.ok(configMap, '未渲染出 qa-portfolio-postman-collection ConfigMap');
  assert.match(configMap, /^\s*api-collection\.json:\s*\|/m, 'ConfigMap 缺少 api-collection.json 键');
  assert.ok(configMap.includes('QA Portfolio CI/CD Demo'), 'ConfigMap 未包含 collection 内容');
  assert.ok(configMap.includes('"Get All Users"'), 'ConfigMap 未包含 collection 中的请求项');
});
