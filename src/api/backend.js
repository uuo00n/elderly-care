export function clean(payload = {}) {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== '' && value !== null && value !== undefined),
  )
}

export function clampPageSize(value, fallback = 10, max = 100) {
  const n = Number(value)
  const safeFallback = Number.isFinite(Number(fallback)) ? Number(fallback) : 10
  if (!Number.isFinite(n)) return Math.min(Math.max(safeFallback, 1), max)
  return Math.min(Math.max(n, 1), max)
}

export function pageParams(params = {}) {
  return clean({
    ...params,
    page: params.page || 1,
    pageSize: clampPageSize(params.pageSize || params.size),
    size: undefined,
  })
}

export function normalizePage(res, mapper = (row) => row) {
  const records = Array.isArray(res) ? res : res?.records || res?.items || res?.list || []
  const mappedRecords = records.map(mapper)
  return {
    records: mappedRecords,
    items: mappedRecords,
    total: Array.isArray(res) ? records.length : res?.total ?? records.length,
    current: res?.current ?? res?.page ?? 1,
    size: res?.size ?? res?.pageSize,
    pages: res?.pages ?? 1,
  }
}

export function downloadConfig(filename) {
  return {
    responseType: 'blob',
    headers: filename ? { 'X-Download-Filename': filename } : undefined,
  }
}
