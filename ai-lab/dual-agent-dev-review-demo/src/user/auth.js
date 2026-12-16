import { ApiError } from '../shared/api-error.js';
import { hashPassword, verifyPassword } from '../shared/password.js';
import { signToken } from '../shared/token.js';
import { effectiveFeatures } from './permissions.js';

/** 对外输出的用户视图：剔除口令散列与 token 版本 */
export function publicUser(user) {
  const { passwordHash, tokenVersion, ...rest } = user;
  return { ...rest };
}

/**
 * 会话用例：登录、当前会话、修改密码。
 * `data` 与 `store` 由服务层注入，保持对内存数据与落盘的单一口径。
 */
export function createAuth({ data, store, secret }) {
  function issueToken(user) {
    return signToken({ uid: user.id, ver: user.tokenVersion }, secret);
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

  return { login, session, changePassword };
}
