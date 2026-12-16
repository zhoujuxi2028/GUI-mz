import { isSensitive } from '/src/user/ui/actions.js';
import { confirmThen } from '/src/user/ui/confirm.js';
import { $, toast } from './dom.js';

/**
 * 用户操作：行内动作（启停/封存/重置密码）与新建/编辑弹窗。
 * 依赖由外部注入，保持与页面状态的单一数据源。
 */
export function createUserActions({ api, state, query }) {
  async function handleAction(action, user) {
    if (action === 'edit') {
      openModal(user);
      return;
    }
    const nextStatus = user.status === 'ENABLED' ? 'DISABLED' : 'ENABLED';
    const messages = {
      toggle: `确认${user.status === 'ENABLED' ? '禁用' : '启用'}用户「${user.name}」吗？`,
      seal: `封存后该用户将无法登录，确认封存「${user.name}」吗？`,
      'reset-password': `确认重置「${user.name}」的密码吗？重置后该用户的所有登录状态将失效。`,
    };

    const run = async () => {
      if (action === 'toggle') {
        await api(`/api/users/${user.id}/status`, { method: 'POST', body: { status: nextStatus } });
        toast('状态已更新');
      } else if (action === 'seal') {
        await api(`/api/users/${user.id}/seal`, { method: 'POST' });
        toast('用户已封存');
      } else if (action === 'reset-password') {
        const result = await api(`/api/users/${user.id}/reset-password`, { method: 'POST' });
        toast(result.message);
      }
      await query();
    };

    try {
      if (isSensitive(action)) confirmThen(window.confirm, messages[action], () => { void run(); });
      else await run();
    } catch (error) {
      toast(error.message);
    }
  }

  function clearFieldErrors() {
    $('#modal-error').textContent = '';
    ['name', 'phone', 'orgId'].forEach((key) => { $(`#e-${key}`).textContent = ''; });
  }

  function openModal(user) {
    state.editing = user ?? null;
    $('#modal-title').textContent = user ? '编辑用户' : '新建用户';
    clearFieldErrors();
    $('#m-name').value = user?.name ?? '';
    $('#m-phone').value = user?.phone ?? '';
    if (user) {
      $('#m-org').value = user.orgId;
      $('#m-role').value = user.roleIds?.[0] ?? '';
      $('#m-post').value = user.postIds?.[0] ?? '';
      $('#m-status').value = user.status === 'SEALED' ? 'ENABLED' : user.status;
    } else {
      $('#m-org').value = state.meta?.orgs[0]?.id ?? '';
      $('#m-role').value = '';
      $('#m-post').value = '';
      $('#m-status').value = 'ENABLED';
    }
    $('#modal').classList.remove('hidden');
  }

  async function saveModal() {
    const payload = {
      name: $('#m-name').value.trim(),
      phone: $('#m-phone').value.trim(),
      orgId: $('#m-org').value,
      roleIds: $('#m-role').value ? [$('#m-role').value] : [],
      postIds: $('#m-post').value ? [$('#m-post').value] : [],
      status: $('#m-status').value,
    };
    clearFieldErrors();
    try {
      if (state.editing) {
        await api(`/api/users/${state.editing.id}`, { method: 'PUT', body: payload });
        toast('保存成功');
      } else {
        await api('/api/users', { method: 'POST', body: payload });
        toast('创建成功');
      }
      $('#modal').classList.add('hidden');
      await query();
    } catch (error) {
      $('#modal-error').textContent = error.message;
      for (const [field, message] of Object.entries(error.fieldErrors ?? {})) {
        const node = $(`#e-${field}`);
        if (node) node.textContent = message;
      }
    }
  }

  return { handleAction, openModal, saveModal };
}
