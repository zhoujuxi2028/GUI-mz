import { ApiError } from '../shared/api-error.js';
import { hashPassword, verifyPassword } from '../shared/password.js';
import { signToken } from '../shared/token.js';
import { effectiveFeatures, isVisible, visibleUsers } from './permissions.js';

const PHONE_PATTERN = /^1[3-9]\d{9}$/;
const PAGE_SIZES = [10, 20, 50];
const WRITABLE_STATUSES = ['ENABLED', 'DISABLED'];

function publicUser(user) {
  const { passwordHash, tokenVersion, ...rest } = user;
  return { ...rest };
}

/**
 * 用户业务用例：登录、增删改查、状态、重置密码、改密。
 * 所有校验与权限判断集中在此层，路由层只做 HTTP 映射。
 */
export function createUserService({ store, secret, initialPassword = 'Demo@2026' }) {
  const data = store.snapshot();

  function issueToken(user) {
    return signToken({ uid: user.id, ver: user.tokenVersion }, secret);
  }

  function requireFeature(viewer, feature) {
    if (!effectiveFeatures(data, viewer).includes(feature)) {
      throw new ApiError(403, `无权执行该操作：${feature}`);
    }
  }

  function findUser(rawId) {
    const id = Number(rawId);
    if (!Number.isInteger(id)) return null;
    return data.users.find((user) => user.id === id) ?? null;
  }

  /** 读操作：不存在或不可见统一 404，不泄露存在性 */
  function findReadable(viewer, rawId) {
    const target = findUser(rawId);
    if (!target || !isVisible(data, viewer, target)) throw new ApiError(404, '用户不存在');
    return target;
  }

  /** 写操作：不可见目标返回 403（spec 第 7 节） */
  function findWritable(viewer, rawId) {
    const target = findUser(rawId);
    if (!target) throw new ApiError(404, '用户不存在');
    if (!isVisible(data, viewer, target)) throw new ApiError(403, '无权操作该用户');
    return target;
  }

  function validatePayload(input = {}, { excludeUserId } = {}) {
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
  }

  function login({ phone, password } = {}) {
    if (!phone || !password) throw new ApiError(400, '手机号与密码不能为空');
    const user = data.users.find((item) => item.phone === phone);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      throw new ApiError(401, '手机号或密码错误');
    }
    if (user.status === 'DISABLED') throw new ApiError(403, '账号已被禁用，无法登录');
    if (user.status === 'SEALED') throw new ApiError(403, '账号已封存，无法登录');
    return {
      token: issueToken(user),
      user: publicUser(user),
      features: effectiveFeatures(data, user),
      mustChangePassword: user.mustChangePassword,
    };
  }

  function session(viewer) {
    return {
      user: publicUser(viewer),
      features: effectiveFeatures(data, viewer),
      mustChangePassword: viewer.mustChangePassword,
    };
  }

  function changePassword(viewer, { oldPassword, newPassword } = {}) {
    if (!oldPassword || !newPassword) throw new ApiError(400, '旧密码与新密码不能为空');
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      throw new ApiError(400, '新密码长度不能少于 8 位');
    }
    if (!verifyPassword(oldPassword, viewer.passwordHash)) throw new ApiError(401, '旧密码错误');
    viewer.passwordHash = hashPassword(newPassword);
    viewer.mustChangePassword = false;
    viewer.tokenVersion += 1;
    viewer.updatedAt = new Date().toISOString();
    store.save();
    return { token: issueToken(viewer) };
  }

  function list(viewer, query = {}) {
    requireFeature(viewer, 'user:list');
    const name = String(query.name ?? '').trim().toLowerCase();
    const phone = String(query.phone ?? '').trim();
    const roleId = String(query.roleId ?? '').trim();
    const postId = String(query.postId ?? '').trim();
    const status = String(query.status ?? '').trim();

    const filtered = visibleUsers(data, viewer)
      .filter((user) => (name ? user.name.toLowerCase().includes(name) : true))
      .filter((user) => (phone ? user.phone.includes(phone) : true))
      .filter((user) => (roleId ? (user.roleIds ?? []).includes(roleId) : true))
      .filter((user) => (postId ? (user.postIds ?? []).includes(postId) : true))
      .filter((user) => (status ? user.status === status : true))
      .sort((a, b) => a.id - b.id);

    const pageSize = PAGE_SIZES.includes(Number(query.pageSize)) ? Number(query.pageSize) : 10;
    const total = filtered.length;
    const pages = Math.max(1, Math.ceil(total / pageSize));
    let page = Number(query.page ?? 1);
    if (!Number.isInteger(page) || page < 1 || page > pages) page = 1;

    const offset = (page - 1) * pageSize;
    return {
      items: filtered.slice(offset, offset + pageSize).map(publicUser),
      total,
      page,
      pageSize,
    };
  }

  function get(viewer, rawId) {
    requireFeature(viewer, 'user:list');
    return publicUser(findReadable(viewer, rawId));
  }

  function create(viewer, input = {}) {
    requireFeature(viewer, 'user:create');
    const payload = validatePayload({ ...input, tenantId: viewer.tenantId });
    const now = new Date().toISOString();
    const user = {
      id: data.nextUserId,
      tenantId: viewer.tenantId,
      ...payload,
      passwordHash: hashPassword(initialPassword),
      mustChangePassword: false,
      tokenVersion: 0,
      createdAt: now,
      updatedAt: now,
    };
    data.nextUserId += 1;
    data.users.push(user);
    store.save();
    return publicUser(user);
  }

  function update(viewer, rawId, input = {}) {
    requireFeature(viewer, 'user:edit');
    const target = findWritable(viewer, rawId);
    const payload = validatePayload(
      { ...input, tenantId: target.tenantId },
      { excludeUserId: target.id }
    );
    Object.assign(target, payload, { updatedAt: new Date().toISOString() });
    store.save();
    return publicUser(target);
  }

  function setStatus(viewer, rawId, { status } = {}) {
    requireFeature(viewer, 'user:disable');
    const target = findWritable(viewer, rawId);
    if (!WRITABLE_STATUSES.includes(status)) throw new ApiError(400, '状态值非法');
    if (target.status === 'SEALED') throw new ApiError(409, '已封存用户不可变更状态');
    target.status = status;
    target.updatedAt = new Date().toISOString();
    store.save();
    return publicUser(target);
  }

  function seal(viewer, rawId) {
    requireFeature(viewer, 'user:seal');
    const target = findWritable(viewer, rawId);
    if (target.status === 'SEALED') throw new ApiError(409, '用户已封存');
    target.status = 'SEALED';
    target.updatedAt = new Date().toISOString();
    store.save();
    return publicUser(target);
  }

  function resetPassword(viewer, rawId) {
    requireFeature(viewer, 'user:reset-password');
    const target = findWritable(viewer, rawId);
    target.passwordHash = hashPassword(initialPassword);
    target.mustChangePassword = true;
    target.tokenVersion += 1;
    target.updatedAt = new Date().toISOString();
    store.save();
    return {
      initialPassword,
      message: `密码已重置为初始密码 ${initialPassword}，该用户首次登录后须立即修改`,
    };
  }

  function meta(viewer) {
    requireFeature(viewer, 'user:list');
    return {
      roles: data.roles
        .filter((role) => role.tenantId === viewer.tenantId)
        .map(({ id, name, dataScope }) => ({ id, name, dataScope })),
      orgs: data.orgs.filter((org) => org.tenantId === viewer.tenantId),
      posts: data.posts,
      statuses: ['ENABLED', 'DISABLED', 'SEALED'],
      features: effectiveFeatures(data, viewer),
    };
  }

  return {
    login,
    session,
    changePassword,
    list,
    get,
    create,
    update,
    setStatus,
    seal,
    resetPassword,
    meta,
  };
}
