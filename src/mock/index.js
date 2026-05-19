// Mock 调度中心：
// - 每个业务模块注册 handler 到 handlers
// - request.js 在 VITE_USE_MOCK=true 时走 mockRequest
// - 支持简单的路径匹配 (`/api/foo/bar` 或参数化 `/api/foo/:id`)
//   匹配优先级：精确 > 参数化

const handlers = {}

export function registerMock(method, path, handler) {
  const key = `${method.toUpperCase()} ${path}`
  handlers[key] = handler
}

export function registerMocks(method, table) {
  Object.entries(table).forEach(([path, handler]) => registerMock(method, path, handler))
}

export function delay(ms = 200) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function matchHandler(method, url) {
  const key = `${method.toUpperCase()} ${url}`
  if (handlers[key]) return { handler: handlers[key], params: {} }

  // 参数化匹配
  for (const k of Object.keys(handlers)) {
    const [m, pattern] = k.split(' ')
    if (m !== method.toUpperCase()) continue
    if (!pattern.includes(':')) continue
    const segPattern = pattern.split('/')
    const segUrl = url.split('/')
    if (segPattern.length !== segUrl.length) continue
    const params = {}
    let ok = true
    for (let i = 0; i < segPattern.length; i++) {
      const sp = segPattern[i]
      const su = segUrl[i]
      if (sp.startsWith(':')) params[sp.slice(1)] = su
      else if (sp !== su) { ok = false; break }
    }
    if (ok) return { handler: handlers[k], params }
  }
  return null
}

export async function mockRequest({ method = 'GET', url, params, data }) {
  await delay(120 + Math.random() * 180)
  const matched = matchHandler(method, url)
  if (!matched) {
    return { code: 404, data: null, message: `Mock 未实现: ${method} ${url}` }
  }
  try {
    const payload = await matched.handler({ params: params || {}, body: data, pathParams: matched.params })
    if (payload && typeof payload === 'object' && 'code' in payload) return payload
    return { code: 0, data: payload, message: 'success' }
  } catch (err) {
    return { code: err.code || 500, data: null, message: err.message || 'Mock 异常' }
  }
}

// 启动时按需注册所有 mock 模块
async function loadAllMocks() {
  // 业务模块通过 import.meta.glob 自动注册
  const modules = import.meta.glob('./*.mock.js', { eager: true })
  Object.values(modules).forEach((m) => m.register?.(registerMocks, { delay }))
}

loadAllMocks()
