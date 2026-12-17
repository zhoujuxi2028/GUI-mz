import { ApiError } from '../shared/api-error.js';
import { hashPassword } from '../shared/password.js';
import { createAuth, publicUser } from './auth.js';
import { effectiveFeatures, isVisible, visibleUsers } from './permissions.js';
import { PAGE_SIZES, WRITABLE_STATUSES, createValidator } from './validators.js';

/**
 * 用户业务用例：登录、增删改查、状态、重置密码、改密。
 * 所有校验与权限判断集中在此层，路由层只做 HTTP 映射。
 */
export function createUserService({ store, secret, initialPassword = 'Demo@2026' }) {
  const data = store.snapshot();
  const validatePayload = createValidator(data);
  const { login, listTenants, session, changePassword } = createAuth({ data, store, secret });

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
    listTenants,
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
