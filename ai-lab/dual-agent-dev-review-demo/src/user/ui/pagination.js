const PAGE_SIZES = [10, 20, 50];

/** 分页计算：空结果 pages = 1，页码越界回到第 1 页（spec R1）。 */
export function paginate(total, page, pageSize) {
  const safeSize = PAGE_SIZES.includes(Number(pageSize)) ? Number(pageSize) : 10;
  const safeTotal = Number.isFinite(Number(total)) && Number(total) > 0 ? Number(total) : 0;
  const pages = Math.max(1, Math.ceil(safeTotal / safeSize));
  let current = Number(page);
  if (!Number.isInteger(current) || current < 1 || current > pages) current = 1;
  return {
    page: current,
    pages,
    hasPrev: current > 1,
    hasNext: current < pages,
    offset: (current - 1) * safeSize,
  };
}
