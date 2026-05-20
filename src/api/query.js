import request from './request'

export const queryApi = {
  panorama(params) {
    return request.get('/api/query/panorama', params)
  },
  realtimeList(params) {
    return request.get('/api/query/realtime-environment/list', params)
  },
  removeRealtime(id) {
    return request.delete(`/api/query/realtime-environment/${id}`)
  },
  trend(params) {
    return request.get('/api/query/realtime-environment/trend', params)
  },
  track(params) {
    return request.get('/api/query/realtime-environment/track', params)
  },
}
