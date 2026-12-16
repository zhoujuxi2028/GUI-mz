import { ALL_FEATURES } from './seed.js';

export { ALL_FEATURES };

function findTenant(data, tenantId) {
  return data.tenants.find((tenant) => tenant.id === tenantId);
}

function rolesOf(data, user) {
  return (user.roleIds ?? [])
    .map((roleId) => data.roles.find((role) => role.id === roleId && role.tenantId === user.tenantId))
    .filter(Boolean);
}

/** 有效功能权限 = 角色功能并集 ∩ 所属租户套餐功能范围（spec R9）。 */
export function effectiveFeatures(data, user) {
  const tenant = findTenant(data, user.tenantId);
  const granted = new Set();
  for (const role of rolesOf(data, user)) {
    for (const feature of role.features ?? []) granted.add(feature);
  }
  const packageFeatures = data.packages.find((item) => item.id === tenant?.packageId)?.features ?? [];
  return ALL_FEATURES.filter((feature) => granted.has(feature) && packageFeatures.includes(feature));
}

function collectDescendants(data, orgId, tenantId) {
  const result = new Set([orgId]);
  const queue = [orgId];
  while (queue.length > 0) {
    const current = queue.shift();
    for (const org of data.orgs) {
      if (org.tenantId === tenantId && org.parentId === current && !result.has(org.id)) {
        result.add(org.id);
        queue.push(org.id);
      }
    }
  }
  return result;
}

/**
 * 可见组织集合。
 * - DEPT：仅本部门
 * - DEPT_AND_CHILD：本部门及下级
 * - 其他（SELF / ALL / CUSTOM / 未配置）：按"仅本人"降级，不并入组织
 */
export function visibleOrgIds(data, viewer) {
  const ids = new Set();
  for (const role of rolesOf(data, viewer)) {
    if (role.dataScope === 'DEPT') ids.add(viewer.orgId);
    else if (role.dataScope === 'DEPT_AND_CHILD') {
      for (const orgId of collectDescendants(data, viewer.orgId, viewer.tenantId)) ids.add(orgId);
    }
  }
  return ids;
}

/** 可见用户：同租户 + 组织在可见集合内；本人始终可见。 */
export function visibleUsers(data, viewer) {
  const orgIds = visibleOrgIds(data, viewer);
  return data.users.filter(
    (user) =>
      user.tenantId === viewer.tenantId && (user.id === viewer.id || orgIds.has(user.orgId))
  );
}

/** 目标用户是否在查看者可见范围内；跨租户一律不可见。 */
export function isVisible(data, viewer, target) {
  if (!target || target.tenantId !== viewer.tenantId) return false;
  if (target.id === viewer.id) return true;
  return visibleOrgIds(data, viewer).has(target.orgId);
}
