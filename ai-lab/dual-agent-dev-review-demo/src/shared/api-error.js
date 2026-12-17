/**
 * 统一的业务错误：路由层据此映射 HTTP 状态码与错误体。
 */
export class ApiError extends Error {
  /**
   * @param {number} status HTTP 状态码
   * @param {string} message 中文可读文案
   * @param {Record<string, string>} [fieldErrors] 字段级错误
   */
  constructor(status, message, fieldErrors) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    if (fieldErrors) this.fieldErrors = fieldErrors;
  }
}
