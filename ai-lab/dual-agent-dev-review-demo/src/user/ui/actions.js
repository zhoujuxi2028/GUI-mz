import { can } from './can.js';

const ACTIONS = [
  { key: 'edit', feature: 'user:edit', label: () => '编辑' },
  {
    key: 'toggle',
    feature: 'user:disable',
    label: (user) => (user.status === 'ENABLED' ? '禁用' : '启用'),
  },
  { key: 'reset-password', feature: 'user:reset-password', label: () => '重置密码' },
  { key: 'seal', feature: 'user:seal', label: () => '封存' },
];

/**
 * 行内按钮清单（spec R1 / R9）。
 * - 按功能权限过滤
 * - 「禁用/启用」按当前状态切换文案
 * - 已封存用户不再提供状态切换与再次封存
 */
export function rowActions(user, features) {
  return ACTIONS.filter((action) => can(features, action.feature))
    .filter((action) => {
      if (user.status !== 'SEALED') return true;
      return action.key !== 'toggle' && action.key !== 'seal';
    })
    .map((action) => ({ key: action.key, label: action.label(user) }));
}

/** 敏感操作是否需要二次确认（spec R1）。 */
export function isSensitive(actionKey) {
  return actionKey === 'toggle' || actionKey === 'seal';
}
