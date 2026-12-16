export const FILTER_FIELDS = ['name', 'phone', 'roleId', 'postId', 'status'];
export const PAGE_SIZES = [10, 20, 50];

export const EMPTY_FILTERS = Object.freeze({
  name: '',
  phone: '',
  roleId: '',
  postId: '',
  status: '',
  page: 1,
  pageSize: 10,
});

/** 条件变化：不发请求；筛选项变化时回到第 1 页（spec R2）。 */
export function applyFilterChange(state, patch = {}) {
  const touchesFilter = Object.keys(patch).some((key) => FILTER_FIELDS.includes(key));
  return {
    state: { ...state, ...patch, ...(touchesFilter ? { page: 1 } : {}) },
    requestInitiated: false,
  };
}

/** 点击查询：发请求并回到第 1 页。 */
export function applyQuery(state) {
  return { state: { ...state, page: 1 }, requestInitiated: true };
}

/** 重置：清空条件、回第 1 页，但不自动查询。 */
export function applyReset() {
  return { state: { ...EMPTY_FILTERS }, requestInitiated: false };
}

/** 组装查询串：忽略空值，pageSize 只允许 10 / 20 / 50。 */
export function buildQuery(state = {}) {
  const params = new URLSearchParams();
  for (const field of FILTER_FIELDS) {
    const value = state[field];
    if (value === undefined || value === null) continue;
    const text = String(value).trim();
    if (text === '') continue;
    params.set(field, text);
  }
  const page = Number(state.page);
  params.set('page', String(Number.isInteger(page) && page > 0 ? page : 1));
  const pageSize = Number(state.pageSize);
  params.set('pageSize', String(PAGE_SIZES.includes(pageSize) ? pageSize : 10));
  return `?${params.toString()}`;
}
