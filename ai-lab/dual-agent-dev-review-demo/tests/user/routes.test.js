import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHttpServer } from '../../src/shared/http-server.js';
import { hashPassword } from '../../src/shared/password.js';
import { buildRoutes } from '../../src/user/routes.js';
import { createUserService } from '../../src/user/user-service.js';
import { createUserStore } from '../../src/user/user-store.js';

const signingKey = 'route-test-signing-key';

async function startServer() {
  const dir = mkdtempSync(join(tmpdir(), 'dar-routes-'));
  const publicDir = join(dir, 'public');
  mkdirSync(publicDir);
  writeFileSync(join(publicDir, 'index.html'), '<h1>用户管理</h1>', 'utf8');

  const store = createUserStore(join(dir, 'data.json'));
  const service = createUserService({ store, secret: signingKey });
  const routes = buildRoutes({ service, store, secret: signingKey });
  const server = createHttpServer({
    routes,
    staticMounts: [{ prefix: '/', dir: publicDir }],
    logger: { error() {} },
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  async function call(path, { method = 'GET', token, body } = {}) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = response.status === 204 ? null : await response.json().catch(() => null);
    return { status: response.status, data };
  }

  const login = async (phone, password = 'Demo@2026', tenantId = 'tenant-1') => {
    const result = await call('/api/login', { method: 'POST', body: { tenantId, phone, password } });
    return { ...result, token: result.data?.token };
  };

  return { base, call, login, store, close: () => new Promise((resolve) => server.close(resolve)) };
}

test('HTTP：GET /api/tenants 公开可达，仅返回 id 与 name', async () => {
  const app = await startServer();
  try {
    const result = await app.call('/api/tenants');
    assert.equal(result.status, 200);
    assert.deepEqual(result.data, [
      { id: 'tenant-1', name: '云杉科技' },
      { id: 'tenant-2', name: '远山集团' },
    ]);
    for (const tenant of result.data) {
      assert.deepEqual(Object.keys(tenant).sort(), ['id', 'name']);
    }
  } finally {
    await app.close();
  }
});

test('HTTP：登录缺 tenantId / phone / password 返回 400', async () => {
  const app = await startServer();
  try {
    const cases = [
      { phone: '13800000001', password: 'Demo@2026' },
      { tenantId: 'tenant-1', password: 'Demo@2026' },
      { tenantId: 'tenant-1', phone: '13800000001' },
      {},
    ];
    for (const body of cases) {
      const result = await app.call('/api/login', { method: 'POST', body });
      assert.equal(result.status, 400);
    }
  } finally {
    await app.close();
  }
});

test('HTTP：未知租户 / 未知用户 / 密码错误统一 401 且文案为「手机号或密码错误」', async () => {
  const app = await startServer();
  try {
    const cases = [
      { tenantId: 'tenant-x', phone: '13800000001', password: 'Demo@2026' },
      { tenantId: 'tenant-2', phone: '13800000001', password: 'Demo@2026' },
      { tenantId: 'tenant-1', phone: '13800009999', password: 'Demo@2026' },
      { tenantId: 'tenant-1', phone: '13800000001', password: 'Wrong@2026' },
    ];
    for (const body of cases) {
      const result = await app.call('/api/login', { method: 'POST', body });
      assert.equal(result.status, 401);
      assert.equal(result.data.message, '手机号或密码错误');
    }
  } finally {
    await app.close();
  }
});

test('HTTP：跨租户同手机号按各自租户与密码分别登录到各自账号', async () => {
  const app = await startServer();
  try {
    const data = app.store.snapshot();
    const tenant2User = {
      id: data.nextUserId,
      tenantId: 'tenant-2',
      name: '远山同号用户',
      phone: '13800000003',
      orgId: 'org-t2-1',
      roleIds: [],
      postIds: [],
      status: 'ENABLED',
      passwordHash: hashPassword('Other@2026'),
      mustChangePassword: false,
      tokenVersion: 0,
      createdAt: '2026-12-16T00:00:00.000Z',
      updatedAt: '2026-12-16T00:00:00.000Z',
    };
    data.nextUserId += 1;
    data.users.push(tenant2User);
    app.store.save();

    const fromTenant1 = await app.login('13800000003');
    assert.equal(fromTenant1.status, 200);
    assert.equal(fromTenant1.data.user.id, 3);
    assert.equal(fromTenant1.data.user.tenantId, 'tenant-1');

    const fromTenant2 = await app.login('13800000003', 'Other@2026', 'tenant-2');
    assert.equal(fromTenant2.status, 200);
    assert.equal(fromTenant2.data.user.id, tenant2User.id);
    assert.equal(fromTenant2.data.user.tenantId, 'tenant-2');
    assert.equal(fromTenant2.data.user.name, '远山同号用户');
    assert.equal(
      (await app.call('/api/session', { token: fromTenant2.token })).data.user.tenantId,
      'tenant-2'
    );

    // 租户与密码错配不得串号登录
    const mismatch = await app.call('/api/login', {
      method: 'POST',
      body: { tenantId: 'tenant-1', phone: '13800000003', password: 'Other@2026' },
    });
    assert.equal(mismatch.status, 401);
    assert.equal(mismatch.data.message, '手机号或密码错误');
  } finally {
    await app.close();
  }
});

test('HTTP：登录、鉴权、列表与静态首页', async () => {
  const app = await startServer();
  try {
    const unauth = await app.call('/api/users');
    assert.equal(unauth.status, 401);

    const admin = await app.login('13800000001');
    assert.equal(admin.status, 200);
    assert.equal(admin.data.features.length, 6);

    const list = await app.call('/api/users', { token: admin.token });
    assert.equal(list.status, 200);
    assert.equal(list.data.total, 6);
    assert.deepEqual(list.data.items.map((item) => item.id), [1, 2, 3, 4, 5, 6]);

    const meta = await app.call('/api/meta', { token: admin.token });
    assert.equal(meta.status, 200);
    assert.equal(meta.data.orgs.length, 6);

    const home = await fetch(`${app.base}/`);
    assert.equal(await home.text(), '<h1>用户管理</h1>');

    const invalid = await fetch(`${app.base}/api/users`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${admin.token}` },
      body: '{ bad',
    });
    assert.equal(invalid.status, 400);
  } finally {
    await app.close();
  }
});

test('HTTP：无权限用户 403，无 list 权限不渲染菜单（features 为空）', async () => {
  const app = await startServer();
  try {
    const guest = await app.login('13800000006');
    assert.deepEqual(guest.data.features, []);
    assert.equal((await app.call('/api/users', { token: guest.token })).status, 403);
    assert.equal((await app.call('/api/meta', { token: guest.token })).status, 403);
  } finally {
    await app.close();
  }
});

test('HTTP：新建用户 201、重复手机号 409 且带 fieldErrors', async () => {
  const app = await startServer();
  try {
    const admin = await app.login('13800000001');
    const created = await app.call('/api/users', {
      method: 'POST',
      token: admin.token,
      body: { name: '新同事', phone: '13900000009', orgId: 'org-5' },
    });
    assert.equal(created.status, 201);
    assert.equal(created.data.id, 7);
    assert.equal(created.data.status, 'ENABLED');

    const duplicate = await app.call('/api/users', {
      method: 'POST',
      token: admin.token,
      body: { name: '重复', phone: '13800000003', orgId: 'org-1' },
    });
    assert.equal(duplicate.status, 409);
    assert.match(duplicate.data.fieldErrors.phone, /已存在/);
  } finally {
    await app.close();
  }
});

test('HTTP：读不可见 404、写不可见 403', async () => {
  const app = await startServer();
  try {
    const viewer = await app.login('13800000003');
    assert.equal((await app.call('/api/users/5', { token: viewer.token })).status, 404);
    assert.equal(
      (await app.call('/api/users/5/status', { method: 'POST', token: viewer.token, body: { status: 'DISABLED' } }))
        .status,
      403
    );
  } finally {
    await app.close();
  }
});

test('HTTP：禁用后登录 403 含"禁用"，重置密码使旧 token 失效并触发强制改密', async () => {
  const app = await startServer();
  try {
    const admin = await app.login('13800000001');
    const victim = await app.login('13800000003');
    assert.equal((await app.call('/api/session', { token: victim.token })).status, 200);

    // 禁用 → 登录失败且文案含关键字
    await app.call('/api/users/3/status', {
      method: 'POST',
      token: admin.token,
      body: { status: 'DISABLED' },
    });
    const disabled = await app.login('13800000003');
    assert.equal(disabled.status, 403);
    assert.match(disabled.data.message, /禁用/);

    // 禁用必须同时吊销既有会话：旧 token 不得继续访问受保护接口
    const staleAfterDisable = await app.call('/api/session', { token: victim.token });
    assert.equal(staleAfterDisable.status, 403);
    assert.match(staleAfterDisable.data.message, /禁用/);
    assert.equal((await app.call('/api/users', { token: victim.token })).status, 403);

    // 重新启用后可登录
    await app.call('/api/users/3/status', {
      method: 'POST',
      token: admin.token,
      body: { status: 'ENABLED' },
    });
    const again = await app.login('13800000003');
    assert.equal(again.status, 200);

    // 重置密码 → 旧 token 401
    const reset = await app.call('/api/users/3/reset-password', { method: 'POST', token: admin.token });
    assert.equal(reset.status, 200);
    assert.match(reset.data.message, /Demo@2026/);
    assert.equal((await app.call('/api/session', { token: again.token })).status, 401);

    // 初始密码登录 → 强制改密，其他接口 403 且含"改密"
    const relogin = await app.login('13800000003');
    assert.equal(relogin.data.mustChangePassword, true);
    const blocked = await app.call('/api/users', { token: relogin.token });
    assert.equal(blocked.status, 403);
    assert.match(blocked.data.message, /改密/);

    // 改密后恢复访问
    const changed = await app.call('/api/change-password', {
      method: 'POST',
      token: relogin.token,
      body: { oldPassword: 'Demo@2026', newPassword: 'NewPass@2026' },
    });
    assert.equal(changed.status, 200);
    assert.equal((await app.call('/api/users', { token: changed.data.token })).status, 200);
  } finally {
    await app.close();
  }
});

test('HTTP：封存后登录 403 含"封存"', async () => {
  const app = await startServer();
  try {
    const admin = await app.login('13800000001');
    const victim = await app.login('13800000005');
    assert.equal((await app.call('/api/session', { token: victim.token })).status, 200);
    const sealed = await app.call('/api/users/5/seal', { method: 'POST', token: admin.token });
    assert.equal(sealed.status, 200);
    assert.equal(sealed.data.status, 'SEALED');
    assert.equal((await app.call('/api/users/5/seal', { method: 'POST', token: admin.token })).status, 409);

    // 封存必须同时吊销既有会话：旧 token 不得继续访问受保护接口
    const staleAfterSeal = await app.call('/api/session', { token: victim.token });
    assert.equal(staleAfterSeal.status, 403);
    assert.match(staleAfterSeal.data.message, /封存/);
    assert.equal((await app.call('/api/users', { token: victim.token })).status, 403);

    const login = await app.login('13800000005');
    assert.equal(login.status, 403);
    assert.match(login.data.message, /封存/);
  } finally {
    await app.close();
  }
});
