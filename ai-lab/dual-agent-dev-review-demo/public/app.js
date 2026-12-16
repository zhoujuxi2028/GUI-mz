import { rowActions, isSensitive } from '/src/user/ui/actions.js';
import { menuVisible } from '/src/user/ui/can.js';
import { confirmThen } from '/src/user/ui/confirm.js';
import {
  EMPTY_FILTERS,
  applyFilterChange,
  applyQuery,
  applyReset,
  buildQuery,
} from '/src/user/ui/filters.js';
import { paginate } from '/src/user/ui/pagination.js';

const $ = (selector) => document.querySelector(selector);
const STATUS_LABEL = { ENABLED: '启用', DISABLED: '禁用', SEALED: '封存' };

const state = {
  token: sessionStorage.getItem('dar-token'),
  user: null,
  features: [],
  meta: null,
  filters: { ...EMPTY_FILTERS },
  items: [],
  total: 0,
  editing: null,
};

function toast(message) {
  const node = document.createElement('div');
  node.className = 'toast';
  node.textContent = message;
  $('#toast').append(node);
  setTimeout(() => node.remove(), 2600);
}

async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (state.token) headers.authorization = `Bearer ${state.token}`;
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
}

function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[ch]);
}

function showView(name) {
  $('#login').classList.toggle('hidden', name !== 'login');
  $('#change-password').classList.toggle('hidden', name !== 'change-password');
  $('#app').classList.toggle('hidden', name !== 'app');
}

function applySession({ user, features, mustChangePassword }) {
  state.user = user;
  state.features = features ?? [];
  if (mustChangePassword) {
    showView('change-password');
    return;
  }
  showView('app');
  $('#current-user').textContent = `${user.name}（${user.phone}）`;
  $('#menu').innerHTML = menuVisible(state.features)
    ? '<div class="menu-item">用户管理</div>'
    : '';
  if (!menuVisible(state.features)) {
    $('#app-notice').classList.remove('hidden');
    $('#app-notice').textContent = '当前账号没有 user:list 权限，无法查看用户列表（接口返回 403）。';
    $('#rows').innerHTML = '';
    return;
  }
  $('#app-notice').classList.add('hidden');
  loadMeta().then(query);
}

async function loadMeta() {
  const meta = await api('/api/meta');
  state.meta = meta;
  const roleSelect = $('#f-role');
  const postSelect = $('#f-post');
  const statusSelect = $('#f-status');
  roleSelect.innerHTML = '<option value="">全部</option>' +
    meta.roles.map((role) => `<option value="${role.id}">${escapeHtml(role.name)}</option>`).join('');
  postSelect.innerHTML = '<option value="">全部</option>' +
    meta.posts.map((post) => `<option value="${post.id}">${escapeHtml(post.name)}</option>`).join('');
  statusSelect.innerHTML = '<option value="">全部</option>' +
    meta.statuses.map((status) => `<option value="${status}">${STATUS_LABEL[status]}</option>`).join('');
  $('#m-org').innerHTML = meta.orgs
    .map((org) => `<option value="${org.id}">${escapeHtml(org.name)}</option>`)
    .join('');
  $('#m-role').innerHTML = '<option value="">不设置</option>' +
    meta.roles.map((role) => `<option value="${role.id}">${escapeHtml(role.name)}</option>`).join('');
  $('#m-post').innerHTML = '<option value="">不设置</option>' +
    meta.posts.map((post) => `<option value="${post.id}">${escapeHtml(post.name)}</option>`).join('');
  $('#btn-create').classList.toggle('hidden', !state.features.includes('user:create'));
}

function orgName(orgId) {
  return state.meta?.orgs.find((org) => org.id === orgId)?.name ?? orgId;
}
function roleName(roleId) {
  return state.meta?.roles.find((role) => role.id === roleId)?.name ?? roleId;
}
function postName(postId) {
  return state.meta?.posts.find((post) => post.id === postId)?.name ?? postId;
}

function renderTable() {
  if (state.items.length === 0) {
    $('#rows').innerHTML = '<tr><td colspan="7" class="empty">暂无数据</td></tr>';
    return;
  }
  $('#rows').innerHTML = state.items.map((user) => {
    const actions = rowActions(user, state.features)
      .map((action) => `<button data-action="${action.key}" data-id="${user.id}" class="${action.key === 'seal' ? 'danger' : ''}">${action.label}</button>`)
      .join('');
    return `<tr>
      <td>${escapeHtml(user.name)}</td>
      <td>${escapeHtml(user.phone)}</td>
      <td>${escapeHtml(orgName(user.orgId))}</td>
      <td>${(user.roleIds ?? []).map((id) => escapeHtml(roleName(id))).join('、') || '-'}</td>
      <td>${(user.postIds ?? []).map((id) => escapeHtml(postName(id))).join('、') || '-'}</td>
      <td><span class="badge ${user.status}">${STATUS_LABEL[user.status]}</span></td>
      <td><div class="ops">${actions}</div></td>
    </tr>`;
  }).join('');
}

function renderPager() {
  const page = paginate(state.total, state.filters.page, state.filters.pageSize);
  $('#total-text').textContent = `共 ${state.total} 条`;
  $('#page-text').textContent = `第 ${page.page} / ${page.pages} 页`;
  $('#prev').disabled = !page.hasPrev;
  $('#next').disabled = !page.hasNext;
}

async function query() {
  try {
    const result = await api(`/api/users${buildQuery(state.filters)}`);
    state.items = result.items;
    state.total = result.total;
    state.filters.page = result.page;
    state.filters.pageSize = result.pageSize;
    renderTable();
    renderPager();
  } catch (error) {
    if (error.status === 403) {
      $('#app-notice').classList.remove('hidden');
      $('#app-notice').textContent = error.message;
      return;
    }
    toast(error.message);
  }
}

function rerenderFilters() {
  $('#f-name').value = state.filters.name;
  $('#f-phone').value = state.filters.phone;
  $('#f-role').value = state.filters.roleId;
  $('#f-post').value = state.filters.postId;
  $('#f-status').value = state.filters.status;
  $('#page-size').value = String(state.filters.pageSize);
}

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

function openModal(user) {
  state.editing = user ?? null;
  $('#modal-title').textContent = user ? '编辑用户' : '新建用户';
  $('#modal-error').textContent = '';
  ['name', 'phone', 'orgId'].forEach((key) => { $(`#e-${key}`).textContent = ''; });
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
  $('#modal-error').textContent = '';
  ['name', 'phone', 'orgId'].forEach((key) => { $(`#e-${key}`).textContent = ''; });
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

async function login() {
  $('#login-error').textContent = '';
  try {
    const data = await api('/api/login', {
      method: 'POST',
      body: { phone: $('#login-phone').value.trim(), password: $('#login-password').value },
    });
    state.token = data.token;
    sessionStorage.setItem('dar-token', data.token);
    applySession(data);
    toast('登录成功');
  } catch (error) {
    $('#login-error').textContent = error.message;
  }
}

async function changePassword() {
  $('#cp-error').textContent = '';
  try {
    const { token } = await api('/api/change-password', {
      method: 'POST',
      body: { oldPassword: $('#cp-old').value, newPassword: $('#cp-new').value },
    });
    state.token = token;
    sessionStorage.setItem('dar-token', token);
    const session = await api('/api/session');
    applySession(session);
    toast('密码已更新');
  } catch (error) {
    $('#cp-error').textContent = error.message;
  }
}

function logout() {
  sessionStorage.removeItem('dar-token');
  state.token = null;
  showView('login');
}

$('#login-submit').addEventListener('click', login);
$('#login-password').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') login();
});
$('#cp-submit').addEventListener('click', changePassword);
$('#logout').addEventListener('click', logout);

$('#f-name').addEventListener('input', (event) => {
  const result = applyFilterChange(state.filters, { name: event.target.value });
  state.filters = result.state;
});
$('#f-phone').addEventListener('input', (event) => {
  state.filters = applyFilterChange(state.filters, { phone: event.target.value }).state;
});
$('#f-role').addEventListener('change', (event) => {
  state.filters = applyFilterChange(state.filters, { roleId: event.target.value }).state;
});
$('#f-post').addEventListener('change', (event) => {
  state.filters = applyFilterChange(state.filters, { postId: event.target.value }).state;
});
$('#f-status').addEventListener('change', (event) => {
  state.filters = applyFilterChange(state.filters, { status: event.target.value }).state;
});

$('#btn-query').addEventListener('click', async () => {
  const result = applyQuery(state.filters);
  state.filters = result.state;
  if (result.requestInitiated) await query();
});

$('#btn-reset').addEventListener('click', () => {
  state.filters = applyReset().state;
  rerenderFilters();
});

$('#page-size').addEventListener('change', async (event) => {
  state.filters = applyFilterChange(state.filters, { pageSize: Number(event.target.value) }).state;
  await query();
});
$('#prev').addEventListener('click', async () => {
  const page = paginate(state.total, state.filters.page - 1, state.filters.pageSize);
  state.filters.page = page.page;
  await query();
});
$('#next').addEventListener('click', async () => {
  const page = paginate(state.total, state.filters.page + 1, state.filters.pageSize);
  state.filters.page = page.page;
  await query();
});

$('#rows').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const user = state.items.find((item) => item.id === Number(button.dataset.id));
  if (user) void handleAction(button.dataset.action, user);
});

$('#btn-create').addEventListener('click', () => openModal(null));
$('#modal-cancel').addEventListener('click', () => $('#modal').classList.add('hidden'));
$('#modal-save').addEventListener('click', saveModal);

async function boot() {
  rerenderFilters();
  if (!state.token) {
    showView('login');
    return;
  }
  try {
    applySession(await api('/api/session'));
  } catch {
    logout();
  }
}

void boot();
