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

export function removeWearable(id) {
  return request.delete(`/api/device/wearables/${id}`)
}

export function bindWearableUser(id, payload) {
  return request.post(`/api/device/wearables/${id}/bind`, payload)
}

export function unbindWearableUser(id) {
  return request.post(`/api/device/wearables/${id}/unbind`)
}

export function fetchDeviceList(type, params) {
  return request.get(`/api/device/${type}`, params)
}

export function createDevice(type, payload) {
  return request.post(`/api/device/${type}`, payload)
}

export function updateDevice(type, payload) {
  return request.put(`/api/device/${type}`, payload)
}

export function removeDevice(type, id) {
  return request.delete(`/api/device/${type}/${id}`)
}

export function batchRemoveDevice(type, ids) {
  return request.post(`/api/device/${type}/batch-delete`, { ids })
}

export function importDevices(type, payload = {}) {
  return request.post(`/api/device/${type}/import`, payload)
}

export function exportDevices(type, params = {}) {
  return request.get(`/api/device/${type}/export`, params)
}

export const wearableApi = {
  list: fetchWearableList,
  create: createWearable,
  update: updateWearable,
  remove: removeWearable,
  bindUser: bindWearableUser,
  unbindUser: unbindWearableUser,
}

export function deviceResourceApi(type) {
  return {
    list: (params) => fetchDeviceList(type, params),
    create: (payload) => createDevice(type, payload),
    update: (payload) => updateDevice(type, payload),
    remove: (id) => removeDevice(type, id),
    batchRemove: (ids) => batchRemoveDevice(type, ids),
    import: (payload) => importDevices(type, payload),
    export: (params) => exportDevices(type, params),
  }
}
