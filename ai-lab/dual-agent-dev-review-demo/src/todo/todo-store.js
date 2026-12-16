import { readJson, writeJsonAtomic } from '../shared/json-store.js';

/**
 * Todo 存储（spec R1–R6、R8）。
 * - id 单调递增且不复用：持久化 nextId
 * - complete 幂等：已完成时不清洗数据、不写盘
 * - stats 返回副本且不触发写盘
 */
export function createStore(filePath) {
  if (typeof filePath !== 'string' || filePath.trim() === '') {
    throw new Error('filePath 必须是非空字符串');
  }

  const loaded = readJson(filePath, null);
  const data = normalize(loaded);

  function persist() {
    writeJsonAtomic(filePath, data);
  }

  function add(title) {
    if (typeof title !== 'string' || title.trim() === '') {
      throw new Error('title 必须是非空字符串');
    }
    const item = { id: data.nextId, title, completed: false };
    data.nextId += 1;
    data.items.push(item);
    persist();
    return { ...item };
  }

  function list() {
    return [...data.items]
      .sort((a, b) => a.id - b.id)
      .map((item) => ({ ...item }));
  }

  function complete(id) {
    const item = data.items.find((entry) => entry.id === id);
    if (!item) throw new Error(`待办不存在：${id}`);
    // 幂等：已完成条目再次 complete 直接返回，不修改内部数据、不写盘
    if (item.completed) return { ...item };
    item.completed = true;
    persist();
    return { ...item };
  }

  function remove(id) {
    const index = data.items.findIndex((entry) => entry.id === id);
    if (index < 0) throw new Error(`待办不存在：${id}`);
    const [removed] = data.items.splice(index, 1);
    persist();
    return { ...removed };
  }

  function stats() {
    const completed = data.items.filter((item) => item.completed).length;
    return { total: data.items.length, completed, pending: data.items.length - completed };
  }

  return { add, list, complete, remove, stats };
}

function normalize(loaded) {
  if (loaded === null || loaded === undefined) return { nextId: 1, items: [] };
  if (typeof loaded !== 'object' || !Array.isArray(loaded.items)) {
    throw new Error('JSON 数据结构非法：缺少 items 数组');
  }
  const items = loaded.items.map((item) => ({
    id: Number(item.id),
    title: String(item.title),
    completed: Boolean(item.completed),
  }));
  const maxId = items.reduce((max, item) => Math.max(max, item.id), 0);
  const nextId = Number.isInteger(loaded.nextId) && loaded.nextId > maxId ? loaded.nextId : maxId + 1;
  return { nextId, items };
}
