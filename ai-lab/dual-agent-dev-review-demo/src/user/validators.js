import { ApiError } from '../shared/api-error.js';

export const PHONE_PATTERN = /^1[3-9]\d{9}$/;
export const PAGE_SIZES = [10, 20, 50];
export const WRITABLE_STATUSES = ['ENABLED', 'DISABLED'];

/**
 * 入参校验器工厂：注入 `data`（组织/角色/岗位/用户）后返回 `validatePayload`。
 * 校验规则与错误文案集中在此，服务层只负责编排。
 */
export function createValidator(data) {
  return function validatePayload(input = {}, { excludeUserId } = {}) {
    const fieldErrors = {};
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const phone = typeof input.phone === 'string' ? input.phone.trim() : '';
    const orgId = typeof input.orgId === 'string' ? input.orgId.trim() : '';

    if (!name) fieldErrors.name = '姓名不能为空';
    if (!phone) fieldErrors.phone = '手机号不能为空';
    else if (!PHONE_PATTERN.test(phone)) fieldErrors.phone = '手机号格式不正确（须为大陆 11 位号码）';
    if (!orgId) fieldErrors.orgId = '所属组织不能为空';
    else if (!data.orgs.some((org) => org.id === orgId && org.tenantId === input.tenantId)) {
      fieldErrors.orgId = '所属组织不存在';
    }

    const status = input.status ?? 'ENABLED';
    if (!WRITABLE_STATUSES.includes(status)) fieldErrors.status = '状态值非法';

    const roleIds = Array.isArray(input.roleIds) ? input.roleIds : [];
    if (roleIds.some((roleId) => !data.roles.some((role) => role.id === roleId))) {
      fieldErrors.roleIds = '角色不存在';
    }
    const postIds = Array.isArray(input.postIds) ? input.postIds : [];
    if (postIds.some((postId) => !data.posts.some((post) => post.id === postId))) {
      fieldErrors.postIds = '岗位不存在';
    }

    const duplicate = data.users.some(
      (user) =>
        user.phone === phone &&
        user.tenantId === input.tenantId &&
        user.id !== excludeUserId
    );
    if (duplicate && !fieldErrors.phone) fieldErrors.phone = '手机号在该租户内已存在';

    if (Object.keys(fieldErrors).length > 0) {
      const conflict = Object.keys(fieldErrors).length === 1 && fieldErrors.phone === '手机号在该租户内已存在';
      throw new ApiError(conflict ? 409 : 400, conflict ? '手机号已存在' : '参数校验失败', fieldErrors);
    }

    return { name, phone, orgId, roleIds, postIds, status };
  };
}
