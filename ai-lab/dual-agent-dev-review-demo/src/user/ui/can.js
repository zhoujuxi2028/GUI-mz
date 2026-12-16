/** 功能点是否在权限集合内（spec R9）。 */
export function can(features, feature) {
  return Array.isArray(features) && features.includes(feature);
}

/** 无 `user:list` 权限时不渲染用户管理菜单。 */
export function menuVisible(features) {
  return can(features, 'user:list');
}
