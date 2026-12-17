import { rowActions } from '/src/user/ui/actions.js';
import { menuVisible } from '/src/user/ui/can.js';
import {
  EMPTY_FILTERS,
  applyFilterChange,
  applyQuery,
  applyReset,
  buildQuery,
} from '/src/user/ui/filters.js';
import { paginate } from '/src/user/ui/pagination.js';
import { createApi } from './api.js';
import { $, showView, toast } from './dom.js';
import { renderMeta, renderPager, renderTable, rerenderFilters } from './render.js';
import { createUserActions } from './user-modal.js';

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

const api = createApi(() => state.token);
const actions = createUserActions({ api, state, query });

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
  state.meta = await api('/api/meta');
  renderMeta(state.meta, state.features);
}

async function query() {
  try {
    const result = await api(`/api/users${buildQuery(state.filters)}`);
    state.items = result.items;
    state.total = result.total;
    state.filters.page = result.page;
    state.filters.pageSize = result.pageSize;
    renderTable({ items: state.items, meta: state.meta, features: state.features, rowActions });
    renderPager({ total: state.total, page: state.filters.page, pageSize: state.filters.pageSize });
  } catch (error) {
    if (error.status === 403) {
      $('#app-notice').classList.remove('hidden');
      $('#app-notice').textContent = error.message;
      return;
    }
    toast(error.message);
  }
}

async function loadTenants() {
  const select = $('#login-tenant');
  try {
    const tenants = await api('/api/tenants');
    select.replaceChildren(...tenants.map((tenant) => {
      const option = document.createElement('option');
      option.value = tenant.id;
      option.textContent = tenant.name;
      return option;
    }));
  } catch (error) {
    $('#login-error').textContent = error.message;
  }
}

async function login() {
  $('#login-error').textContent = '';
  try {
    const data = await api('/api/login', {
      method: 'POST',
      body: {
        tenantId: $('#login-tenant').value,
        phone: $('#login-phone').value.trim(),
        password: $('#login-password').value,
      },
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
    applySession(await api('/api/session'));
    toast('密码已更新');
  } catch (error) {
    $('#cp-error').textContent = error.message;
  }
}

function logout() {
  sessionStorage.removeItem('dar-token');
  state.token = null;
  showView('login');
  void loadTenants();
}

$('#login-submit').addEventListener('click', login);
$('#login-password').addEventListener('keydown', (event) => {
  if (event.key === 'Enter') login();
});
$('#cp-submit').addEventListener('click', changePassword);
$('#logout').addEventListener('click', logout);

const FILTER_FIELDS = { 'f-name': 'name', 'f-phone': 'phone', 'f-role': 'roleId', 'f-post': 'postId', 'f-status': 'status' };
for (const [id, field] of Object.entries(FILTER_FIELDS)) {
  $(`#${id}`).addEventListener(field === 'name' || field === 'phone' ? 'input' : 'change', (event) => {
    state.filters = applyFilterChange(state.filters, { [field]: event.target.value }).state;
  });
}

$('#btn-query').addEventListener('click', async () => {
  const result = applyQuery(state.filters);
  state.filters = result.state;
  if (result.requestInitiated) await query();
});

$('#btn-reset').addEventListener('click', () => {
  state.filters = applyReset().state;
  rerenderFilters(state.filters);
});

$('#page-size').addEventListener('change', async (event) => {
  state.filters = applyFilterChange(state.filters, { pageSize: Number(event.target.value) }).state;
  await query();
});

$('#prev').addEventListener('click', async () => {
  state.filters.page = paginate(state.total, state.filters.page - 1, state.filters.pageSize).page;
  await query();
});
$('#next').addEventListener('click', async () => {
  state.filters.page = paginate(state.total, state.filters.page + 1, state.filters.pageSize).page;
  await query();
});

$('#rows').addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const user = state.items.find((item) => item.id === Number(button.dataset.id));
  if (user) void actions.handleAction(button.dataset.action, user);
});

$('#btn-create').addEventListener('click', () => actions.openModal(null));
$('#modal-cancel').addEventListener('click', () => $('#modal').classList.add('hidden'));
$('#modal-save').addEventListener('click', actions.saveModal);

async function boot() {
  rerenderFilters(state.filters);
  if (!state.token) {
    await loadTenants();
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
