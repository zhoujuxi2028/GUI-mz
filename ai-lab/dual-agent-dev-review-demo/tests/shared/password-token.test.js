import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { hashPassword, verifyPassword } from '../../src/shared/password.js';
import { signToken, verifyToken } from '../../src/shared/token.js';

test('password：哈希后可校验，错误密码不通过', () => {
  const hash = hashPassword('Demo@2026');
  assert.equal(hash.startsWith('scrypt$'), true);
  assert.equal(verifyPassword('Demo@2026', hash), true);
  assert.equal(verifyPassword('demo@2026', hash), false);
});

test('password：存储格式非法时返回 false 而非抛错', () => {
  assert.equal(verifyPassword('x', ''), false);
  assert.equal(verifyPassword('x', 'plain$text'), false);
  assert.equal(verifyPassword('x', 'scrypt$only-salt'), false);
  assert.equal(verifyPassword('x', 'scrypt$abc$zz'), false);
});

test('token：签发后可校验出原始 payload', () => {
  const token = signToken({ uid: 7, ver: 2 }, 'secret');
  assert.deepEqual(verifyToken(token, 'secret'), { uid: 7, ver: 2 });
});

test('token：签名错误、密钥错误、格式错误均返回 null', () => {
  const token = signToken({ uid: 1, ver: 0 }, 'secret');
  assert.equal(verifyToken(token, 'other-secret'), null);
  assert.equal(verifyToken(`${token}x`, 'secret'), null);
  assert.equal(verifyToken('no-dot', 'secret'), null);
  assert.equal(verifyToken('a.b', 'secret'), null);
  assert.equal(verifyToken(null, 'secret'), null);
});

test('token：payload 非 JSON 时返回 null', () => {
  const body = Buffer.from('not-json', 'utf8').toString('base64url');
  const signature = createHmac('sha256', 'secret').update(body).digest('base64url');
  assert.equal(verifyToken(`${body}.${signature}`, 'secret'), null);
});
