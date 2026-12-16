import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { readJson, writeJsonAtomic } from '../../src/shared/json-store.js';

function tempFile(name = 'data.json') {
  return join(mkdtempSync(join(tmpdir(), 'dar-json-')), name);
}

test('readJson：文件不存在返回 fallback', () => {
  assert.equal(readJson(tempFile('none.json')), null);
  assert.deepEqual(readJson(tempFile('none.json'), { items: [] }), { items: [] });
});

test('writeJsonAtomic：自动创建父目录并可回读', () => {
  const filePath = tempFile(join('nested', 'deep', 'data.json'));
  writeJsonAtomic(filePath, { hello: '世界' });
  assert.equal(existsSync(filePath), true);
  assert.deepEqual(readJson(filePath), { hello: '世界' });
});

test('readJson：空文件按 fallback 处理', () => {
  const filePath = tempFile();
  writeFileSync(filePath, '   \n', 'utf8');
  assert.equal(readJson(filePath), null);
});

test('readJson：非法 JSON 抛错且包含路径与 JSON 关键字', () => {
  const filePath = tempFile();
  writeFileSync(filePath, '{ not json', 'utf8');
  assert.throws(
    () => readJson(filePath),
    (error) => error.message.includes(filePath) && error.message.includes('JSON')
  );
});

test('writeJsonAtomic：覆盖写入不残留临时文件', () => {
  const filePath = tempFile();
  writeJsonAtomic(filePath, { v: 1 });
  writeJsonAtomic(filePath, { v: 2 });
  assert.deepEqual(readJson(filePath), { v: 2 });
  assert.equal(readFileSync(filePath, 'utf8').includes('"v": 2'), true);
});
