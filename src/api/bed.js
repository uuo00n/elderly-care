import request from './request'

// 床位列表（支持楼栋/楼层/房间/床位号/状态 + 分页）
export function fetchBedList(params) {
  return request.get('/api/bed/list', params)
}

export function createBed(payload) {
  return request.post('/api/bed', payload)
}

export function updateBed(payload) {
  return request.put(`/api/bed/${payload.id}`, payload)
}

export function removeBed(id) {
  return request.delete(`/api/bed/${id}`)
}

export function batchRemoveBeds(ids) {
  return request.post('/api/bed/batch-delete', { ids })
}

// 提供给 useResourcePage 直接消费的资源 API 形态
export const bedApi = {
  list: fetchBedList,
  create: createBed,
  update: updateBed,
  remove: removeBed,
  batchRemove: batchRemoveBeds,
}
