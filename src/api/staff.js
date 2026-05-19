import request from './request'

export function fetchStaffList(params) {
  return request.get('/api/staff/list', params)
}

export function fetchStaffStats() {
  return request.get('/api/staff/stats')
}

export function createStaff(payload) {
  return request.post('/api/staff', payload)
}

export function updateStaff(payload) {
  return request.put('/api/staff', payload)
}

export function removeStaff(id) {
  return request.delete('/api/staff', { id })
}

export function batchRemoveStaff(ids) {
  return request.post('/api/staff/batch-delete', { ids })
}

export default {
  list: fetchStaffList,
  stats: fetchStaffStats,
  create: createStaff,
  update: updateStaff,
  remove: removeStaff,
  batchRemove: batchRemoveStaff,
}
