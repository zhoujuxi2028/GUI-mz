/**
 * 请求层：注入 token、序列化 JSON、把非 2xx 响应映射为带 status/fieldErrors 的 Error。
 * 只处理 HTTP 细节，不感知页面状态。
 */
export function createApi(getToken) {
  return async function api(path, { method = 'GET', body } = {}) {
    const headers = {};
    if (body !== undefined) headers['content-type'] = 'application/json';
    const token = getToken();
    if (token) headers.authorization = `Bearer ${token}`;
    const res = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const data = res.status === 204 ? null : await res.json().catch(() => null);
    if (!res.ok) {
      const error = new Error(data?.message ?? '请求失败');
      error.status = res.status;
      error.fieldErrors = data?.fieldErrors ?? {};
      throw error;
    }
    return data;
  };
}
