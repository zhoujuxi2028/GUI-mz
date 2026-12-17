/** 视图层通用工具：选择器、状态文案、转义、视图切换、轻提示 */

export const $ = (selector) => document.querySelector(selector);

export const STATUS_LABEL = { ENABLED: '启用', DISABLED: '禁用', SEALED: '封存' };

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

export function showView(name) {
  $('#login').classList.toggle('hidden', name !== 'login');
  $('#change-password').classList.toggle('hidden', name !== 'change-password');
  $('#app').classList.toggle('hidden', name !== 'app');
}

export function toast(message) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  $('#toast').append(node);
  setTimeout(() => node.remove(), 2600);
}
