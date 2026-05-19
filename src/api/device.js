import request from './request'

export function fetchWearableList(params) {
  return request.get('/api/device/wearables', params)
}

export function createWearable(payload) {
  return request.post('/api/device/wearables', payload)
}

export function updateWearable(payload) {
  return request.put('/api/device/wearables', payload)
}

export function bindWearableUser(id, payload) {
  return request.post(`/api/device/wearables/${id}/bind`, payload)
}

export function unbindWearableUser(id) {
  return request.post(`/api/device/wearables/${id}/unbind`)
}

export const wearableApi = {
  list: fetchWearableList,
  create: createWearable,
  update: updateWearable,
  bindUser: bindWearableUser,
  unbindUser: unbindWearableUser,
}
