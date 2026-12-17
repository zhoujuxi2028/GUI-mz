import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const KEY_LENGTH = 32;

/** 生成 `scrypt$<salt>$<hash>` 形式的密码哈希。 */
export function hashPassword(plain) {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(String(plain), salt, KEY_LENGTH).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

/** 校验密码；存储格式非法时返回 false，不抛错。 */
export function verifyPassword(plain, stored) {
  const parts = String(stored ?? '').split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const actual = scryptSync(String(plain), parts[1], KEY_LENGTH);
  const expected = Buffer.from(parts[2], 'hex');
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(actual, expected);
}
