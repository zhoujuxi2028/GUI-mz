/**
 * 二次确认包装：confirmFn 由调用方注入（浏览器传 window.confirm，测试传桩）。
 * 返回 false 时不执行 action（spec R1）。
 */
export function confirmThen(confirmFn, message, action) {
  if (typeof confirmFn !== 'function') throw new Error('confirmFn 必须是函数');
  if (!confirmFn(message)) return false;
  action();
  return true;
}
