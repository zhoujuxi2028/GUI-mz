'use strict';

// Issue #1102 / PDEF-036: 遗留 k8s/job-newman.yaml 的 postman-config 曾用 emptyDir 占位，
// subPath 挂载后变为目录导致 newman 读取 api-collection.json 报 EISDIR。这里锁定修复后的清单契约。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const projectDir = path.resolve(__dirname, '..', '..');
const k8sDir = path.join(projectDir, 'k8s');
const configMapPath = path.join(k8sDir, 'configmap.yaml');
const jobNewmanPath = path.join(k8sDir, 'job-newman.yaml');
const collectionSourcePath = path.join(projectDir, 'postman', 'api-collection.json');
const configMapName = 'postman-collection';

function findConfigMap(yaml, name) {
  return yaml
    .split(/^---\s*$/m)
    .find(
      (doc) =>
        /^kind:\s*ConfigMap\s*$/m.test(doc) &&
        new RegExp(`^\\s*name:\\s*${name}\\s*$`, 'm').test(doc)
    );
}

function extractBlockScalar(yaml, key) {
  const lines = yaml.split('\n');
  const keyPattern = new RegExp(`^(\\s*)${key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}:\\s*\\|\\s*$`);
  const index = lines.findIndex((line) => keyPattern.test(line));
  if (index === -1) return null;

  const baseIndent = lines[index].match(keyPattern)[1].length;
  const body = [];
  for (let i = index + 1; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.trim() === '') {
      body.push('');
      continue;
    }
    const indent = line.match(/^\s*/)[0].length;
    if (indent <= baseIndent) break;
    body.push(line);
  }
  const contentIndent = Math.min(
    ...body.filter((line) => line.trim() !== '').map((line) => line.match(/^\s*/)[0].length)
  );
  return body.map((line) => line.slice(contentIndent)).join('\n');
}

test('Issue #1102: k8s/configmap.yaml 内嵌的 Postman collection 与 postman/api-collection.json 保持一致', () => {
  const configMap = findConfigMap(fs.readFileSync(configMapPath, 'utf8'), configMapName);
  assert.ok(configMap, `k8s/configmap.yaml 缺少 ${configMapName} ConfigMap`);

  const embedded = extractBlockScalar(configMap, 'api-collection.json');
  assert.ok(embedded, `${configMapName} 缺少 api-collection.json 键`);
  assert.deepEqual(
    JSON.parse(embedded),
    JSON.parse(fs.readFileSync(collectionSourcePath, 'utf8')),
    'k8s ConfigMap 内嵌 collection 与 postman/api-collection.json 不一致，需同步更新'
  );
});

test('Issue #1102: k8s/job-newman.yaml 的 postman-config 卷引用 collection ConfigMap 而非 emptyDir', () => {
  const jobYaml = fs.readFileSync(jobNewmanPath, 'utf8');
  assert.match(
    jobYaml,
    /-\s+name:\s*postman-config\s*\n\s+configMap:\s*\n\s+name:\s*postman-collection\b/,
    `postman-config 卷应引用 ${configMapName} ConfigMap`
  );
  assert.doesNotMatch(
    jobYaml,
    /-\s+name:\s*postman-config\s*\n\s+emptyDir:/,
    'postman-config 卷不能使用 emptyDir 占位'
  );
});
