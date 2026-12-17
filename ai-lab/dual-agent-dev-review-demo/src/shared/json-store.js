import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * 读取 JSON 文件。
 * - 文件不存在或内容为空：返回 fallback（默认 null）
 * - 非法 JSON：抛出包含文件路径与 "JSON" 关键字的错误（spec R6 的可判定标准）
 */
export function readJson(filePath, fallback = null) {
  if (!existsSync(filePath)) return fallback;
  const text = readFileSync(filePath, 'utf8');
  if (text.trim() === '') return fallback;
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`JSON 解析失败：${filePath} 内容不是合法 JSON`);
  }
}

/**
 * 原子写入 JSON：先写临时文件再 rename，避免出现半写文件。
 * 父目录不存在时自动创建。
 */
export function writeJsonAtomic(filePath, data) {
  mkdirSync(dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.tmp`;
  writeFileSync(tmpPath, `${JSON.stringify(data, null, 2)}\n`, 'utf8');
  renameSync(tmpPath, filePath);
}
