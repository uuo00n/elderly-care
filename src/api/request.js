import axios from 'axios'
import { ElMessage } from 'element-plus'
import { storage } from '@/utils/storage'
import { mockRequest } from '@/mock'

const useMock = import.meta.env.VITE_USE_MOCK === 'true'

const instance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '/api',
  timeout: 15000,
})

instance.interceptors.request.use((config) => {
  const token = storage.get('token')
  if (token) {
    config.headers = config.headers || {}
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

instance.interceptors.response.use(
  (resp) => {
    if (resp.config?.responseType === 'blob') return saveBlobResponse(resp)
    return unwrap(resp.data, resp.config)
  },
  (error) => {
    const data = error?.response?.data
    // blob 通道出错时，后端通常返回 JSON 错误体（被当作 Blob 读入）
    if (data instanceof Blob && data.type?.includes('json')) {
      return data.text().then((text) => {
        const msg = safeParseMessage(text) || '请求失败'
        ElMessage.error(msg)
        return Promise.reject(Object.assign(new Error(msg), { config: error.config }))
      })
    }
    const msg = error?.response?.data?.message || error?.message || '网络异常'
    ElMessage.error(msg)
    return Promise.reject(error)
  }
)

// 下载通道：把 Blob 触发为浏览器下载；若后端改返 JSON 则视为错误透出
function saveBlobResponse(resp) {
  const blob = resp.data
  if (blob instanceof Blob && blob.type?.includes('application/json')) {
    return blob.text().then((text) => {
      const msg = safeParseMessage(text) || '导出失败'
      ElMessage.error(msg)
      throw new Error(msg)
    })
  }
  triggerDownload(blob, resolveFilename(resp))
  return blob
}

function safeParseMessage(text) {
  try {
    return JSON.parse(text)?.message
  } catch {
    return ''
  }
}

function resolveFilename(resp) {
  const cd = resp.headers?.['content-disposition'] || resp.headers?.['Content-Disposition']
  if (cd) {
    const star = /filename\*=(?:UTF-8'')?([^;]+)/i.exec(cd)
    if (star) return decodeURIComponent(star[1].replace(/["']/g, ''))
    const plain = /filename="?([^";]+)"?/i.exec(cd)
    if (plain) return decodeURIComponent(plain[1])
  }
  return resp.config?.headers?.['X-Download-Filename'] || 'download'
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function unwrap(payload, config) {
  if (!payload || typeof payload !== 'object') return payload
  const { code, data, message } = payload
  if (code === 0 || code === 200) return data
  if (code === 401) {
    ElMessage.error('登录已失效，请重新登录')
    storage.remove('token')
    // 避免循环依赖，使用 location 跳转
    if (location.pathname !== '/login') location.assign('/login')
    throw Object.assign(new Error(message || '未登录'), { code, config })
  }
  ElMessage.error(message || '请求失败')
  throw Object.assign(new Error(message || '请求失败'), { code, config })
}

// 暴露主调用入口；mock 与 axios 通用
function request(config) {
  if (useMock) {
    const rawUrl = config.url || ''
    const url = rawUrl.startsWith('/api') ? rawUrl : `/api${rawUrl.startsWith('/') ? '' : '/'}${rawUrl}`
    return mockRequest({
      method: (config.method || 'GET').toUpperCase(),
      url,
      params: config.params,
      data: config.data,
    }).then((resp) => unwrap(resp, config))
  }
  return instance(config)
}

request.get = (url, params, config = {}) => request({ ...config, method: 'GET', url, params })
request.post = (url, data, config = {}) => request({ ...config, method: 'POST', url, data })
request.put = (url, data, config = {}) => request({ ...config, method: 'PUT', url, data })
request.delete = (url, params, config = {}) => request({ ...config, method: 'DELETE', url, params })

export default request
