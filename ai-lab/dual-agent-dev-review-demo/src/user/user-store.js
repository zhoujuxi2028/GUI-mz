import { readJson, writeJsonAtomic } from '../shared/json-store.js';
import { buildSeedData } from './seed.js';

/**
 * 用户数据存储：内存态 + 原子落盘。
 * 只负责读写，不做校验与权限判断。
 */
export function createUserStore(filePath) {
  const loaded = readJson(filePath, null);
  const data = loaded ?? buildSeedData();
  if (!loaded) writeJsonAtomic(filePath, data);

  return {
    /** 直接返回内存引用，调用方修改后需显式 save() */
    snapshot: () => data,
    save: () => writeJsonAtomic(filePath, data),
  };
}
