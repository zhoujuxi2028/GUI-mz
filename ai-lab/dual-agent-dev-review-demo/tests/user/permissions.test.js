import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ALL_FEATURES,
  effectiveFeatures,
  isVisible,
  visibleOrgIds,
  visibleUsers,
} from '../../src/user/permissions.js';

function makeData() {
  return {
    tenants: [
      { id: 't1', packageId: 'pkg-full' },
      { id: 't2', packageId: 'pkg-basic' },
    ],
    packages: [
      { id: 'pkg-full', features: [...ALL_FEATURES] },
      { id: 'pkg-basic', features: ['user:list'] },
    ],
    roles: [
      { id: 'r-admin', tenantId: 't1', features: [...ALL_FEATURES], dataScope: 'DEPT_AND_CHILD' },
      { id: 'r-dept', tenantId: 't1', features: [...ALL_FEATURES], dataScope: 'DEPT' },
      { id: 'r-self', tenantId: 't1', features: ['user:list'], dataScope: 'SELF' },
      { id: 'r-all', tenantId: 't1', features: ['user:list'], dataScope: 'ALL' },
      { id: 'r-t2admin', tenantId: 't2', features: [...ALL_FEATURES], dataScope: 'DEPT_AND_CHILD' },
    ],
    orgs: [
      { id: 'o1', tenantId: 't1', parentId: null },
      { id: 'o2', tenantId: 't1', parentId: 'o1' },
      { id: 'o3', tenantId: 't1', parentId: 'o2' },
      { id: 'o9', tenantId: 't2', parentId: null },
    ],
    posts: [],
    users: [
      { id: 1, tenantId: 't1', orgId: 'o1', roleIds: ['r-admin'] },
      { id: 2, tenantId: 't1', orgId: 'o2', roleIds: ['r-dept'] },
      { id: 3, tenantId: 't1', orgId: 'o3', roleIds: ['r-self'] },
      { id: 4, tenantId: 't2', orgId: 'o9', roleIds: ['r-t2admin'] },
      { id: 5, tenantId: 't1', orgId: 'o3', roleIds: ['r-all'] },
      { id: 6, tenantId: 't1', orgId: 'o1', roleIds: ['missing-role'] },
    ],
  };
}

test('R9：有效权限 = 角色并集 ∩ 租户套餐', () => {
  const data = makeData();
  const [admin, dept, self, t2admin, , unknownRole] = data.users;
  assert.equal(effectiveFeatures(data, admin).length, 6);
  assert.deepEqual(effectiveFeatures(data, dept).length, 6);
  assert.deepEqual(effectiveFeatures(data, self), ['user:list']);
  assert.deepEqual(effectiveFeatures(data, t2admin), ['user:list']);
  assert.deepEqual(effectiveFeatures(data, unknownRole), []);
});

test('R8：DEPT 只含本部门，DEPT_AND_CHILD 含下级', () => {
  const data = makeData();
  const [, dept, self, , , ,] = data.users;
  assert.deepEqual([...visibleOrgIds(data, dept)], ['o2']);
  assert.deepEqual([...visibleOrgIds(data, data.users[0])].sort(), ['o1', 'o2', 'o3']);
  assert.deepEqual([...visibleOrgIds(data, self)], []);
});

test('R8：SELF / ALL 按"仅本人"降级', () => {
  const data = makeData();
  const self = data.users[2];
  const all = data.users[4];
  assert.deepEqual(visibleUsers(data, self).map((user) => user.id), [3]);
  assert.deepEqual(visibleUsers(data, all).map((user) => user.id), [5]);
});

test('R8：可见用户按组织边界过滤并排除跨租户', () => {
  const data = makeData();
  const admin = data.users[0];
  const dept = data.users[1];
  assert.deepEqual(visibleUsers(data, admin).map((user) => user.id), [1, 2, 3, 5, 6]);
  assert.deepEqual(visibleUsers(data, dept).map((user) => user.id), [2]);
});

test('R8：isVisible 处理跨租户、不可见与空目标', () => {
  const data = makeData();
  const admin = data.users[0];
  const self = data.users[2];
  assert.equal(isVisible(data, admin, data.users[1]), true);
  assert.equal(isVisible(data, admin, data.users[3]), false);
  assert.equal(isVisible(data, self, data.users[4]), false);
  assert.equal(isVisible(data, self, self), true);
  assert.equal(isVisible(data, admin, null), false);
});
