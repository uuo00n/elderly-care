import request from './request'

export function fetchElderList(params) {
  return request.get('/api/elder/list', params)
}

export function fetchElderStats() {
  return request.get('/api/elder/stats')
}

export function fetchElderDetail(id) {
  return request.get(`/api/elder/${id}`)
}

export function createElder(payload) {
  return request.post('/api/elder', payload)
}

export function updateElder(payload) {
  return request.put('/api/elder', payload)
}

export function removeElder(id) {
  return request.delete(`/api/elder/${id}`)
}

export function batchRemoveElder(ids) {
  return request.post('/api/elder/batch-delete', { ids })
}

// 给 useResourcePage 使用的 api 适配
export const elderApi = {
  list: fetchElderList,
  create: createElder,
  update: updateElder,
  remove: removeElder,
  batchRemove: batchRemoveElder,
}
