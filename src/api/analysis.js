import request from './request'

export const analysisApi = {
  realtime(params) {
    return request.get('/api/analysis/realtime-dashboard', params)
  },
  offline(params) {
    return request.get('/api/analysis/offline-dashboard', params)
  },
}
