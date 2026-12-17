import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { ApiError } from '../../src/shared/api-error.js';
import { createHttpServer, matchPath } from '../../src/shared/http-server.js';

function tempDir() {
  return mkdtempSync(join(tmpdir(), 'dar-http-'));
}

async function withServer({ routes = [], staticMounts = [] }, run) {
  const server = createHttpServer({ routes, staticMounts, logger: { error() {} } });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const base = `http://127.0.0.1:${port}`;
  try {
    await run(base);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}

test('matchPath：命中路由返回参数，不命中返回 null', () => {
  assert.deepEqual(matchPath('/api/users/:id', '/api/users/12'), { id: '12' });
  assert.deepEqual(matchPath('/api/users', '/api/users'), {});
  assert.equal(matchPath('/api/users/:id', '/api/users'), null);
  assert.equal(matchPath('/api/users', '/api/roles'), null);
  assert.equal(matchPath('/api/users/:id', '/api/users/1/status'), null);
});

test('matchPath：畸形百分号编码抛 ApiError(400)，接口返回 400 而非 500', async () => {
  assert.deepEqual(matchPath('/api/users/:id', '/api/users/%E5%BC%A0'), { id: '张' });
  assert.throws(
    () => matchPath('/api/users/:id', '/api/users/%zz'),
    (error) => error instanceof ApiError && error.status === 400 && error.message === '非法路径参数',
  );

  const routes = [{ method: 'GET', path: '/api/users/:id', handler: () => ({ body: { ok: true } }) }];
  await withServer({ routes }, async (base) => {
    const response = await fetch(`${base}/api/users/%zz`);
    assert.equal(response.status, 400);
    assert.deepEqual(await response.json(), { message: '非法路径参数' });
  });
});

test('路由：返回 JSON、自定义状态码与请求体', async () => {
  const routes = [
    {
      method: 'POST',
      path: '/api/echo',
      handler: ({ body, query }) => ({ status: 201, body: { echo: body, page: query.page } }),
    },
  ];
  await withServer({ routes }, async (base) => {
    const response = await fetch(`${base}/api/echo?page=2`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ a: 1 }),
    });
    assert.equal(response.status, 201);
    assert.deepEqual(await response.json(), { echo: { a: 1 }, page: '2' });
  });
});

test('路由：未定义接口 404，方法不匹配 405', async () => {
  const routes = [{ method: 'GET', path: '/api/ping', handler: () => ({ body: { ok: true } }) }];
  await withServer({ routes }, async (base) => {
    assert.equal((await fetch(`${base}/api/none`)).status, 404);
    assert.equal((await fetch(`${base}/api/ping`, { method: 'POST' })).status, 405);
  });
});

test('路由：ApiError 映射为状态码与错误体，未知异常映射 500', async () => {
  const routes = [
    {
      method: 'GET',
      path: '/api/bad',
      handler: () => {
        throw new ApiError(409, '手机号已存在', { phone: '重复' });
      },
    },
    {
      method: 'GET',
      path: '/api/boom',
      handler: () => {
        throw new Error('unexpected');
      },
    },
  ];
  await withServer({ routes }, async (base) => {
    const conflict = await fetch(`${base}/api/bad`);
    assert.equal(conflict.status, 409);
    assert.deepEqual(await conflict.json(), { message: '手机号已存在', fieldErrors: { phone: '重复' } });

    const boom = await fetch(`${base}/api/boom`);
    assert.equal(boom.status, 500);
    assert.deepEqual(await boom.json(), { message: '服务器内部错误' });
  });
});

test('路由：非法 JSON 请求体 400', async () => {
  const routes = [{ method: 'POST', path: '/api/x', handler: () => ({ body: {} }) }];
  await withServer({ routes }, async (base) => {
    const response = await fetch(`${base}/api/x`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{ bad',
    });
    assert.equal(response.status, 400);
  });
});

test('静态文件：首页、子路径、目录默认 index、越界路径 403', async () => {
  const dir = tempDir();
  mkdirSync(join(dir, 'sub'), { recursive: true });
  writeFileSync(join(dir, 'index.html'), '<h1>首页</h1>', 'utf8');
  writeFileSync(join(dir, 'app.js'), 'export const a = 1;', 'utf8');
  writeFileSync(join(dir, 'sub', 'index.html'), '<h1>子页</h1>', 'utf8');

  await withServer({ staticMounts: [{ prefix: '/', dir }] }, async (base) => {
    const home = await fetch(`${base}/`);
    assert.equal(home.status, 200);
    assert.equal(await home.text(), '<h1>首页</h1>');
    assert.match(home.headers.get('content-type'), /text\/html/);

    const js = await fetch(`${base}/app.js`);
    assert.equal(js.status, 200);
    assert.match(js.headers.get('content-type'), /javascript/);

    const sub = await fetch(`${base}/sub/`);
    assert.equal(await sub.text(), '<h1>子页</h1>');

    assert.equal((await fetch(`${base}/missing.txt`)).status, 404);
    assert.equal((await fetch(`${base}/%2e%2e/%2e%2e/etc/passwd`)).status >= 400, true);
  });
});
