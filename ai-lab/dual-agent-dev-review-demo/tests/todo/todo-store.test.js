import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createStore } from '../../src/todo/todo-store.js';

function tempFile() {
  return join(mkdtempSync(join(tmpdir(), 'dar-todo-')), 'todo.json');
}

test('R1：filePath 非法时抛 Error', () => {
  assert.throws(() => createStore(''), /filePath/);
  assert.throws(() => createStore(123), /filePath/);
});

test('R2：add 从 1 开始自增，返回完整对象并落盘', () => {
  const filePath = tempFile();
  const store = createStore(filePath);
  assert.deepEqual(store.add('写测试'), { id: 1, title: '写测试', completed: false });
  assert.deepEqual(store.add('写文档'), { id: 2, title: '写文档', completed: false });
  assert.deepEqual(store.list(), [
    { id: 1, title: '写测试', completed: false },
    { id: 2, title: '写文档', completed: false },
  ]);
  const persisted = JSON.parse(readFileSync(filePath, 'utf8'));
  assert.deepEqual(persisted, {
    nextId: 3,
    items: [
      { id: 1, title: '写测试', completed: false },
      { id: 2, title: '写文档', completed: false },
    ],
  });
});

test('R2：title 非法时抛错且不产生任何副作用', () => {
  const filePath = tempFile();
  const store = createStore(filePath);
  store.add('已有');
  const before = readFileSync(filePath, 'utf8');
  assert.throws(() => store.add(''), /title/);
  assert.throws(() => store.add('   '), /title/);
  assert.throws(() => store.add(null), /title/);
  assert.equal(store.list().length, 1);
  assert.equal(readFileSync(filePath, 'utf8'), before);
});

test('R3：list 返回副本，外部修改不影响内部数据', () => {
  const store = createStore(tempFile());
  store.add('a');
  const first = store.list();
  first[0].title = '被改了';
  first.push({ id: 99, title: 'x', completed: false });
  assert.deepEqual(store.list(), [{ id: 1, title: 'a', completed: false }]);
});

test('R4：complete 标记完成并持久化', () => {
  const filePath = tempFile();
  const store = createStore(filePath);
  store.add('a');
  assert.deepEqual(store.complete(1), { id: 1, title: 'a', completed: true });
  assert.equal(store.list()[0].completed, true);
  assert.equal(JSON.parse(readFileSync(filePath, 'utf8')).items[0].completed, true);
});

test('R4：重复 complete 幂等，返回 completed: true 且文件内容不变', () => {
  const filePath = tempFile();
  const store = createStore(filePath);
  store.add('a');
  store.complete(1);
  const before = readFileSync(filePath, 'utf8');
  assert.deepEqual(store.complete(1), { id: 1, title: 'a', completed: true });
  assert.equal(readFileSync(filePath, 'utf8'), before);
});

test('R4/R5：操作不存在的 id 抛 Error', () => {
  const store = createStore(tempFile());
  assert.throws(() => store.complete(42), /不存在/);
  assert.throws(() => store.remove(42), /不存在/);
});

test('R5：remove 后 list 不再包含该 id', () => {
  const store = createStore(tempFile());
  store.add('a');
  store.add('b');
  assert.deepEqual(store.remove(1), { id: 1, title: 'a', completed: false });
  assert.deepEqual(store.list(), [{ id: 2, title: 'b', completed: false }]);
});

test('R2/R6：重新加载不丢数据，且 id 单调递增不复用', () => {
  const filePath = tempFile();
  const first = createStore(filePath);
  first.add('a');
  first.add('b');
  first.remove(2);

  const second = createStore(filePath);
  assert.deepEqual(second.list(), [{ id: 1, title: 'a', completed: false }]);
  assert.deepEqual(second.add('c'), { id: 3, title: 'c', completed: false });
});

test('R6：数据损坏时抛错且 message 含路径与 JSON', () => {
  const filePath = tempFile();
  writeFileSync(filePath, '{ 坏数据', 'utf8');
  assert.throws(
    () => createStore(filePath),
    (error) => error.message.includes(filePath) && error.message.includes('JSON')
  );
});

test('R6：结构缺失 items 时抛错', () => {
  const filePath = tempFile();
  writeFileSync(filePath, JSON.stringify({ nextId: 2 }), 'utf8');
  assert.throws(() => createStore(filePath), /items/);
});

test('R8：stats 空/变化/副本，且不触发写盘', () => {
  const filePath = tempFile();
  const store = createStore(filePath);
  assert.deepEqual(store.stats(), { total: 0, completed: 0, pending: 0 });

  store.add('a');
  store.add('b');
  store.complete(1);
  assert.deepEqual(store.stats(), { total: 2, completed: 1, pending: 1 });

  const before = readFileSync(filePath, 'utf8');
  const snapshot = store.stats();
  snapshot.total = 99;
  assert.equal(readFileSync(filePath, 'utf8'), before);
  assert.deepEqual(store.stats(), { total: 2, completed: 1, pending: 1 });
});
