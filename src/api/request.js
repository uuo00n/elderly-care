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
    if (resp.config?.responseType === 'blob') return resp.data
    return unwrap(resp.data, resp.config)
  },
  (error) => {
    const msg = error?.response?.data?.message || error?.message || '网络异常'
    ElMessage.error(msg)
    return Promise.reject(error)
  }
)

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
