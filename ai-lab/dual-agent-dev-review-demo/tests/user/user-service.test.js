import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createUserService } from '../../src/user/user-service.js';
import { createUserStore } from '../../src/user/user-store.js';
import { hashPassword } from '../../src/shared/password.js';

const signingKey = 'service-test-signing-key';

function setup() {
  const filePath = join(mkdtempSync(join(tmpdir(), 'dar-service-')), 'user-data.json');
  const store = createUserStore(filePath);
  const service = createUserService({ store, secret: signingKey });
  const data = store.snapshot();
  const userByPhone = (phone) => data.users.find((user) => user.phone === phone);
  return { filePath, store, service, data, userByPhone };
}

const isApiError = (status, keyword) => (error) =>
  error.status === status && (keyword ? error.message.includes(keyword) : true);

test('R6：登录成功返回 token/features；密码错误 401；参数缺失 400', () => {
  const { service } = setup();
  const result = service.login({ tenantId: 'tenant-1', phone: '13800000001', password: 'Demo@2026' });
  assert.equal(typeof result.token, 'string');
  assert.equal(result.user.phone, '13800000001');
  assert.equal(result.user.tenantId, 'tenant-1');
  assert.equal(result.user.passwordHash, undefined);
  assert.equal(result.features.length, 6);
  assert.equal(result.mustChangePassword, false);

  assert.throws(
    () => service.login({ tenantId: 'tenant-1', phone: '13800000001', password: 'bad' }),
    isApiError(401)
  );
  assert.throws(() => service.login({}), isApiError(400));
});

test('R6：登录缺 tenantId / phone / password 任一均 400', () => {
  const { service } = setup();
  const valid = { tenantId: 'tenant-1', phone: '13800000001', password: 'Demo@2026' };
  assert.throws(() => service.login({ phone: valid.phone, password: valid.password }), isApiError(400));
  assert.throws(() => service.login({ tenantId: valid.tenantId, password: valid.password }), isApiError(400));
  assert.throws(() => service.login({ tenantId: valid.tenantId, phone: valid.phone }), isApiError(400));
  assert.throws(
    () => service.login({ tenantId: '', phone: valid.phone, password: valid.password }),
    isApiError(400)
  );
  assert.throws(
    () => service.login({ tenantId: valid.tenantId, phone: '', password: valid.password }),
    isApiError(400)
  );
  assert.throws(
    () => service.login({ tenantId: valid.tenantId, phone: valid.phone, password: '' }),
    isApiError(400)
  );
});

test('R6：未知租户、未知用户、密码错误统一 401 且文案一致', () => {
  const { service } = setup();
  const cases = [
    { tenantId: 'tenant-x', phone: '13800000001', password: 'Demo@2026' }, // 租户不存在
    { tenantId: 'tenant-2', phone: '13800000001', password: 'Demo@2026' }, // 租户存在但用户不属于该租户
    { tenantId: 'tenant-1', phone: '13800009999', password: 'Demo@2026' }, // 用户不存在
    { tenantId: 'tenant-1', phone: '13800000001', password: 'Wrong@2026' }, // 密码错误
  ];
  for (const input of cases) {
    assert.throws(() => service.login(input), (error) => {
      assert.equal(error.status, 401);
      assert.equal(error.message, '手机号或密码错误');
      return true;
    });
  }
});

test('R6：跨租户同手机号用户按各自租户与密码分别登录到各自账号', () => {
  const { service, data, store } = setup();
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
  store.save();

  const fromTenant1 = service.login({ tenantId: 'tenant-1', phone: '13800000003', password: 'Demo@2026' });
  assert.equal(fromTenant1.user.id, 3);
  assert.equal(fromTenant1.user.tenantId, 'tenant-1');

  const fromTenant2 = service.login({ tenantId: 'tenant-2', phone: '13800000003', password: 'Other@2026' });
  assert.equal(fromTenant2.user.id, tenant2User.id);
  assert.equal(fromTenant2.user.tenantId, 'tenant-2');
  assert.equal(fromTenant2.user.name, '远山同号用户');

  // 租户与密码错配不得串号登录
  assert.throws(
    () => service.login({ tenantId: 'tenant-1', phone: '13800000003', password: 'Other@2026' }),
    isApiError(401, '手机号或密码错误')
  );
  assert.throws(
    () => service.login({ tenantId: 'tenant-2', phone: '13800000003', password: 'Demo@2026' }),
    isApiError(401, '手机号或密码错误')
  );
});

test('R6：listTenants 仅返回 id 与 name，不暴露套餐等内部字段', () => {
  const { service } = setup();
  const tenants = service.listTenants();
  assert.deepEqual(tenants, [
    { id: 'tenant-1', name: '云杉科技' },
    { id: 'tenant-2', name: '远山集团' },
  ]);
  for (const tenant of tenants) {
    assert.deepEqual(Object.keys(tenant).sort(), ['id', 'name']);
  }
});

test('R6：禁用与封存用户无法登录，文案含对应关键字', () => {
  const { service, userByPhone, store } = setup();
  const target = userByPhone('13800000003');
  target.status = 'DISABLED';
  store.save();
  assert.throws(
    () => service.login({ tenantId: 'tenant-1', phone: '13800000003', password: 'Demo@2026' }),
    isApiError(403, '禁用')
  );

  target.status = 'SEALED';
  store.save();
  assert.throws(
    () => service.login({ tenantId: 'tenant-1', phone: '13800000003', password: 'Demo@2026' }),
    isApiError(403, '封存')
  );
});

test('R1：列表默认分页、排序与空结果', () => {
  const { service, userByPhone } = setup();
  const admin = userByPhone('13800000001');
  const page = service.list(admin, {});
  assert.equal(page.total, 6);
  assert.equal(page.page, 1);
  assert.equal(page.pageSize, 10);
  assert.deepEqual(page.items.map((item) => item.id), [1, 2, 3, 4, 5, 6]);

  const empty = service.list(admin, { name: '不存在的人' });
  assert.equal(empty.total, 0);
  assert.deepEqual(empty.items, []);
});

test('R1：页码越界回第 1 页，pageSize 只接受 10/20/50', () => {
  const { service, userByPhone } = setup();
  const admin = userByPhone('13800000001');
  assert.equal(service.list(admin, { page: 99 }).page, 1);
  assert.equal(service.list(admin, { page: 'x' }).page, 1);
  assert.equal(service.list(admin, { pageSize: 20 }).pageSize, 20);
  assert.equal(service.list(admin, { pageSize: 999 }).pageSize, 10);
});

test('R2：多条件 AND 组合与包含匹配', () => {
  const { service, userByPhone } = setup();
  const admin = userByPhone('13800000001');
  assert.deepEqual(service.list(admin, { name: '张' }).items.map((item) => item.name), ['张伟']);
  assert.deepEqual(service.list(admin, { phone: '0003' }).items.map((item) => item.id), [3]);
  assert.deepEqual(service.list(admin, { roleId: 'role-viewer' }).items.map((item) => item.id), [3, 5]);
  assert.deepEqual(service.list(admin, { postId: 'post-be' }).items.map((item) => item.id), [4]);
  assert.deepEqual(service.list(admin, { status: 'ENABLED' }).total, 6);
  assert.equal(service.list(admin, { name: '张', roleId: 'role-admin' }).total, 0);
});

test('R8/R9：无 list 权限 403；数据范围限制可见行', () => {
  const { service, userByPhone } = setup();
  const guest = userByPhone('13800000006');
  assert.throws(() => service.list(guest, {}), isApiError(403));

  const viewer = userByPhone('13800000003');
  const page = service.list(viewer, {});
  assert.equal(page.total, 1);
  assert.deepEqual(page.items.map((item) => item.id), [3]);

  const manager = userByPhone('13800000002');
  assert.deepEqual(service.list(manager, {}).items.map((item) => item.id), [2]);
});

test('R8：读不可见用户 404，写不可见用户 403', () => {
  const { service, userByPhone } = setup();
  const viewer = userByPhone('13800000003');
  assert.throws(() => service.get(viewer, 5), isApiError(404));
  assert.throws(() => service.update(viewer, 5, {}), isApiError(403));
  assert.throws(() => service.get(viewer, 999), isApiError(404));
});

test('R3：新建成功并带默认值', () => {
  const { service, userByPhone, data } = setup();
  const admin = userByPhone('13800000001');
  const created = service.create(admin, {
    name: '新同事',
    phone: '13900000009',
    orgId: 'org-5',
  });
  assert.equal(created.id, 7);
  assert.equal(created.status, 'ENABLED');
  assert.deepEqual(created.roleIds, []);
  assert.deepEqual(created.postIds, []);
  assert.equal(data.users.length, 7);
  assert.equal(created.passwordHash, undefined);
});

test('R3：必填缺失与格式非法 400 且带 fieldErrors', () => {
  const { service, userByPhone } = setup();
  const admin = userByPhone('13800000001');
  assert.throws(() => service.create(admin, {}), (error) => {
    assert.equal(error.status, 400);
    assert.equal(error.fieldErrors.name, '姓名不能为空');
    assert.equal(error.fieldErrors.phone, '手机号不能为空');
    assert.equal(error.fieldErrors.orgId, '所属组织不能为空');
    return true;
  });

  assert.throws(
    () => service.create(admin, { name: '甲', phone: '12345', orgId: 'org-1' }),
    (error) => error.status === 400 && error.fieldErrors.phone.includes('格式')
  );
  assert.throws(
    () => service.create(admin, { name: '甲', phone: '13900000001', orgId: 'org-x' }),
    (error) => error.status === 400 && error.fieldErrors.orgId.includes('不存在')
  );
  assert.throws(
    () => service.create(admin, { name: '甲', phone: '13900000001', orgId: 'org-1', status: 'SEALED' }),
    isApiError(400)
  );
  assert.throws(
    () => service.create(admin, { name: '甲', phone: '13900000001', orgId: 'org-1', roleIds: ['role-x'] }),
    (error) => error.status === 400 && error.fieldErrors.roleIds.includes('角色')
  );
});

test('R3：手机号同租户唯一，重复 409 且不写入', () => {
  const { service, userByPhone, data } = setup();
  const admin = userByPhone('13800000001');
  const before = data.users.length;
  assert.throws(
    () => service.create(admin, { name: '重复', phone: '13800000003', orgId: 'org-1' }),
    (error) => error.status === 409 && error.fieldErrors.phone.includes('已存在')
  );
  assert.equal(data.users.length, before);
});

test('R4：编辑回显字段、手机号可改，重复 409 且保持原值', () => {
  const { service, userByPhone } = setup();
  const admin = userByPhone('13800000001');
  const updated = service.update(admin, 3, {
    name: '张伟（改）',
    phone: '13800000010',
    orgId: 'org-5',
    roleIds: ['role-viewer'],
    postIds: ['post-fe'],
  });
  assert.equal(updated.name, '张伟（改）');
  assert.equal(updated.phone, '13800000010');

  assert.throws(
    () => service.update(admin, 3, { name: '张伟', phone: '13800000004', orgId: 'org-5' }),
    isApiError(409)
  );
  const after = userByPhone('13800000010');
  assert.equal(after.name, '张伟（改）');
  assert.equal(after.phone, '13800000010');
});

test('R6：状态切换与封存，含非法值与重复操作', () => {
  const { service, userByPhone } = setup();
  const admin = userByPhone('13800000001');

  const disabled = service.setStatus(admin, 3, { status: 'DISABLED' });
  assert.equal(disabled.status, 'DISABLED');
  assert.throws(() => service.setStatus(admin, 3, { status: 'SEALED' }), isApiError(400));

  const sealed = service.seal(admin, 3);
  assert.equal(sealed.status, 'SEALED');
  assert.throws(() => service.seal(admin, 3), isApiError(409));
  assert.throws(() => service.setStatus(admin, 3, { status: 'ENABLED' }), isApiError(409));
});

test('R9：无对应操作权限时 403', () => {
  const { service, userByPhone } = setup();
  const viewer = userByPhone('13800000003');
  assert.throws(() => service.setStatus(viewer, 3, { status: 'DISABLED' }), isApiError(403));
  assert.throws(() => service.resetPassword(viewer, 3), isApiError(403));
  assert.throws(() => service.create(viewer, { name: 'x', phone: '13900000002', orgId: 'org-5' }), isApiError(403));
});

test('R7：重置密码返回初始密码、置强制改密并递增 tokenVersion', () => {
  const { service, userByPhone } = setup();
  const admin = userByPhone('13800000001');
  const target = userByPhone('13800000003');
  const before = target.tokenVersion;
  const result = service.resetPassword(admin, 3);
  assert.equal(result.initialPassword, 'Demo@2026');
  assert.match(result.message, /Demo@2026/);
  assert.equal(target.mustChangePassword, true);
  assert.equal(target.tokenVersion, before + 1);

  const login = service.login({ tenantId: 'tenant-1', phone: '13800000003', password: 'Demo@2026' });
  assert.equal(login.mustChangePassword, true);
});

test('R7：改密校验旧密码、长度，成功后清除标记', () => {
  const { service, userByPhone } = setup();
  const viewer = userByPhone('13800000003');

  assert.throws(() => service.changePassword(viewer, { oldPassword: 'bad', newPassword: 'NewPass@2026' }), isApiError(401));
  assert.throws(() => service.changePassword(viewer, { oldPassword: 'Demo@2026', newPassword: 'short' }), isApiError(400));
  assert.throws(() => service.changePassword(viewer, {}), isApiError(400));

  viewer.mustChangePassword = true;
  const result = service.changePassword(viewer, { oldPassword: 'Demo@2026', newPassword: 'NewPass@2026' });
  assert.equal(typeof result.token, 'string');
  assert.equal(viewer.mustChangePassword, false);
  assert.throws(
    () => service.login({ tenantId: 'tenant-1', phone: '13800000003', password: 'Demo@2026' }),
    isApiError(401)
  );
  assert.equal(
    service.login({ tenantId: 'tenant-1', phone: '13800000003', password: 'NewPass@2026' }).user.id,
    3
  );
});

test('meta：返回角色、组织、岗位、状态与自身权限', () => {
  const { service, userByPhone } = setup();
  const admin = userByPhone('13800000001');
  const meta = service.meta(admin);
  assert.equal(meta.roles.length, 5);
  assert.equal(meta.orgs.length, 6);
  assert.equal(meta.posts.length, 3);
  assert.deepEqual(meta.statuses, ['ENABLED', 'DISABLED', 'SEALED']);
  assert.equal(meta.features.length, 6);
});

test('session：返回当前用户与权限，且不含密码哈希', () => {
  const { service, userByPhone } = setup();
  const viewer = userByPhone('13800000003');
  const session = service.session(viewer);
  assert.equal(session.user.id, 3);
  assert.equal(session.user.passwordHash, undefined);
  assert.deepEqual(session.features, ['user:list']);
});
