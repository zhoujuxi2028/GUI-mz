import { paginate } from '/src/user/ui/pagination.js';
import { $, STATUS_LABEL, escapeHtml } from './dom.js';

function nameOf(list, id) {
  return list?.find((item) => item.id === id)?.name ?? id;
}

/** 填充下拉选项与「新建」按钮可见性 */
export function renderMeta(meta, features) {
  $('#f-role').innerHTML = '<option value="">全部</option>' +
    meta.roles.map((role) => `<option value="${role.id}">${escapeHtml(role.name)}</option>`).join('');
  $('#f-post').innerHTML = '<option value="">全部</option>' +
    meta.posts.map((post) => `<option value="${post.id}">${escapeHtml(post.name)}</option>`).join('');
  $('#f-status').innerHTML = '<option value="">全部</option>' +
    meta.statuses.map((status) => `<option value="${status}">${STATUS_LABEL[status]}</option>`).join('');
  $('#m-org').innerHTML = meta.orgs
    .map((org) => `<option value="${org.id}">${escapeHtml(org.name)}</option>`)
    .join('');
  $('#m-role').innerHTML = '<option value="">不设置</option>' +
    meta.roles.map((role) => `<option value="${role.id}">${escapeHtml(role.name)}</option>`).join('');
  $('#m-post').innerHTML = '<option value="">不设置</option>' +
    meta.posts.map((post) => `<option value="${post.id}">${escapeHtml(post.name)}</option>`).join('');
  $('#btn-create').classList.toggle('hidden', !features.includes('user:create'));
}

/** 渲染用户表格主体（操作按钮由 rowActions 决定） */
export function renderTable({ items, meta, features, rowActions }) {
  if (items.length === 0) {
    $('#rows').innerHTML = '<tr><td colspan="7" class="empty">暂无数据</td></tr>';
    return;
  }
  $('#rows').innerHTML = items.map((user) => {
    const actions = rowActions(user, features)
      .map((action) => `<button data-action="${action.key}" data-id="${user.id}" class="${action.key === 'seal' ? 'danger' : ''}">${action.label}</button>`)
      .join('');
    return `<tr>
      <td>${escapeHtml(user.name)}</td>
      <td>${escapeHtml(user.phone)}</td>
      <td>${escapeHtml(nameOf(meta?.orgs, user.orgId))}</td>
      <td>${(user.roleIds ?? []).map((id) => escapeHtml(nameOf(meta?.roles, id))).join('、') || '-'}</td>
      <td>${(user.postIds ?? []).map((id) => escapeHtml(nameOf(meta?.posts, id))).join('、') || '-'}</td>
      <td><span class="badge ${user.status}">${STATUS_LABEL[user.status]}</span></td>
      <td><div class="ops">${actions}</div></td>
    </tr>`;
  }).join('');
}

/** 渲染分页信息与按钮可用态 */
export function renderPager({ total, page, pageSize }) {
  const view = paginate(total, page, pageSize);
  $('#total-text').textContent = `共 ${total} 条`;
  $('#page-text').textContent = `第 ${view.page} / ${view.pages} 页`;
  $('#prev').disabled = !view.hasPrev;
  $('#next').disabled = !view.hasNext;
}

/** 把筛选状态回填到控件 */
export function rerenderFilters(filters) {
  $('#f-name').value = filters.name;
  $('#f-phone').value = filters.phone;
  $('#f-role').value = filters.roleId;
  $('#f-post').value = filters.postId;
  $('#f-status').value = filters.status;
  $('#page-size').value = String(filters.pageSize);
}
