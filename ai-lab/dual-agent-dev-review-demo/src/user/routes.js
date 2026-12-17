import { ApiError } from '../shared/api-error.js';
import { verifyToken } from '../shared/token.js';

/**
 * 路由表：HTTP 细节 → service。
 * 登录与改密之外的接口统一先做身份校验与强制改密拦截（PoC-01 结论）。
 */
export function buildRoutes({ service, store, secret }) {
  function authenticate(ctx) {
    const header = ctx.headers.authorization ?? '';
    const match = /^Bearer\s+(.+)$/i.exec(header);
    if (!match) throw new ApiError(401, '未登录或登录状态已失效');
    const payload = verifyToken(match[1].trim(), secret);
    if (!payload) throw new ApiError(401, '登录状态无效');
    const user = store.snapshot().users.find((item) => item.id === payload.uid);
    if (!user || user.tokenVersion !== payload.ver) {
      throw new ApiError(401, '登录状态已失效，请重新登录');
    }
    // 状态校验：禁用/封存必须同时吊销既有会话，否则 token 会绕过状态限制（与 login 文案保持一致）。
    // 语义区分：版本不匹配 → 401（身份失效）；状态受限 → 403（已认证但不可操作）。
    if (user.status === 'DISABLED') throw new ApiError(403, '账号已被禁用，无法登录');
    if (user.status === 'SEALED') throw new ApiError(403, '账号已封存，无法登录');
    return user;
  }

  function requirePasswordChanged(user) {
    if (user.mustChangePassword) {
      throw new ApiError(403, '首次登录须先完成改密，才能访问其他接口');
    }
  }

  function authed(fn, { bypassPasswordGate = false } = {}) {
    return (ctx) => {
      const user = authenticate(ctx);
      if (!bypassPasswordGate) requirePasswordChanged(user);
      return fn(user, ctx);
    };
  }

  return [
    {
      method: 'GET',
      path: '/api/tenants',
      handler: () => ({ body: service.listTenants() }),
    },
    {
      method: 'POST',
      path: '/api/login',
      handler: ({ body }) => ({ body: service.login(body ?? {}) }),
    },
    {
      method: 'POST',
      path: '/api/change-password',
      handler: authed((user, { body }) => ({ body: service.changePassword(user, body ?? {}) }), {
        bypassPasswordGate: true,
      }),
    },
    {
      method: 'GET',
      path: '/api/session',
      handler: authed((user) => ({ body: service.session(user) })),
    },
    {
      method: 'GET',
      path: '/api/meta',
      handler: authed((user) => ({ body: service.meta(user) })),
    },
    {
      method: 'GET',
      path: '/api/users',
      handler: authed((user, { query }) => ({ body: service.list(user, query) })),
    },
    {
      method: 'POST',
      path: '/api/users',
      handler: authed((user, { body }) => ({ status: 201, body: service.create(user, body ?? {}) })),
    },
    {
      method: 'GET',
      path: '/api/users/:id',
      handler: authed((user, { params }) => ({ body: service.get(user, params.id) })),
    },
    {
      method: 'PUT',
      path: '/api/users/:id',
      handler: authed((user, { params, body }) => ({
        body: service.update(user, params.id, body ?? {}),
      })),
    },
    {
      method: 'POST',
      path: '/api/users/:id/status',
      handler: authed((user, { params, body }) => ({
        body: service.setStatus(user, params.id, body ?? {}),
      })),
    },
    {
      method: 'POST',
      path: '/api/users/:id/seal',
      handler: authed((user, { params }) => ({ body: service.seal(user, params.id) })),
    },
    {
      method: 'POST',
      path: '/api/users/:id/reset-password',
      handler: authed((user, { params }) => ({ body: service.resetPassword(user, params.id) })),
    },
  ];
}
