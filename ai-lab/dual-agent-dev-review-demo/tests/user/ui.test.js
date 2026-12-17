import test from 'node:test';
import assert from 'node:assert/strict';
import { can, menuVisible } from '../../src/user/ui/can.js';
import { isSensitive, rowActions } from '../../src/user/ui/actions.js';
import { confirmThen } from '../../src/user/ui/confirm.js';
import {
  EMPTY_FILTERS,
  applyFilterChange,
  applyQuery,
  applyReset,
  buildQuery,
} from '../../src/user/ui/filters.js';
import { paginate } from '../../src/user/ui/pagination.js';

const ALL = [
  'user:list',
  'user:create',
  'user:edit',
  'user:disable',
  'user:reset-password',
  'user:seal',
];

test('R9：can / menuVisible', () => {
  assert.equal(can(ALL, 'user:edit'), true);
  assert.equal(can(['user:list'], 'user:edit'), false);
  assert.equal(can(undefined, 'user:list'), false);
  assert.equal(menuVisible(['user:list']), true);
  assert.equal(menuVisible(['user:edit']), false);
});

test('R1：rowActions 按权限产出按钮，禁用/启用文案随状态切换', () => {
  assert.deepEqual(
    rowActions({ status: 'ENABLED' }, ALL).map((item) => item.key),
    ['edit', 'toggle', 'reset-password', 'seal']
  );
  assert.equal(rowActions({ status: 'ENABLED' }, ALL)[1].label, '禁用');
  assert.equal(rowActions({ status: 'DISABLED' }, ALL)[1].label, '启用');
  assert.deepEqual(rowActions({ status: 'ENABLED' }, ['user:list']), []);
  assert.deepEqual(
    rowActions({ status: 'ENABLED' }, ['user:disable']),
    [{ key: 'toggle', label: '禁用' }]
  );
});

test('R1：已封存用户不再提供状态切换与再次封存', () => {
  assert.deepEqual(
    rowActions({ status: 'SEALED' }, ALL).map((item) => item.key),
    ['edit', 'reset-password']
  );
  assert.equal(isSensitive('toggle'), true);
  assert.equal(isSensitive('seal'), true);
  assert.equal(isSensitive('edit'), false);
});

test('R2：条件变化不查询，查询与重置的请求意图正确', () => {
  const changed = applyFilterChange(EMPTY_FILTERS, { name: '张' });
  assert.equal(changed.requestInitiated, false);
  assert.equal(changed.state.name, '张');
  assert.equal(changed.state.page, 1);

  const queried = applyQuery({ ...EMPTY_FILTERS, page: 3 });
  assert.equal(queried.requestInitiated, true);
  assert.equal(queried.state.page, 1);

  const reset = applyReset();
  assert.equal(reset.requestInitiated, false);
  assert.deepEqual(reset.state, { ...EMPTY_FILTERS });
});

test('R2：buildQuery 忽略空值并限制 pageSize', () => {
  assert.equal(
    buildQuery({ ...EMPTY_FILTERS, name: '张', phone: '', roleId: 'role-admin', page: 2 }),
    '?name=%E5%BC%A0&roleId=role-admin&page=2&pageSize=10'
  );
  assert.equal(buildQuery({ ...EMPTY_FILTERS, pageSize: 20 }).includes('pageSize=20'), true);
  assert.equal(buildQuery({ ...EMPTY_FILTERS, pageSize: 7 }).includes('pageSize=10'), true);
  assert.equal(buildQuery({}).includes('page=1'), true);
});

test('R1：分页边界与越界收敛', () => {
  assert.deepEqual(paginate(0, 1, 10), { page: 1, pages: 1, hasPrev: false, hasNext: false, offset: 0 });
  assert.deepEqual(paginate(25, 2, 10), { page: 2, pages: 3, hasPrev: true, hasNext: true, offset: 10 });
  assert.deepEqual(paginate(25, 9, 10), { page: 1, pages: 3, hasPrev: false, hasNext: true, offset: 0 });
  assert.equal(paginate(25, 0, 10).page, 1);
  assert.equal(paginate(25, 1.5, 10).page, 1);
  assert.equal(paginate(10, 1, 999).pages, 1);
});

test('R1：confirmThen 在确认为 false 时不执行动作', () => {
  let called = 0;
  const declined = confirmThen(() => false, '确认？', () => { called += 1; });
  assert.equal(declined, false);
  assert.equal(called, 0);

  let message = '';
  const accepted = confirmThen((text) => { message = text; return true; }, '确认禁用？', () => { called += 1; });
  assert.equal(accepted, true);
  assert.equal(called, 1);
  assert.equal(message, '确认禁用？');

  assert.throws(() => confirmThen(null, 'x', () => {}), /confirmFn/);
});
