import request from './request'
import { clean, normalizePage, pageParams } from './backend'

const endpointMap = {
  wearables: '/bracelet-devices',
  'environment-sensors': '/environment-device',
  'fall-detection': '/radar-devices',
  'location-sensors': '/aoa-device',
  bindings: '/bluetooth-gateway',
}

function endpoint(type) {
  return endpointMap[type] || endpointMap.wearables
}

function mapDevice(row = {}) {
  return {
    ...row,
    id: row.deviceId,
    deviceNo: row.deviceId,
    sn: row.deviceSn,
    deviceName: row.deviceName || row.deviceModel,
    model: row.deviceModel,
    location: row.installationPosition || row.roomNumber,
    installDate: row.installationDate || row.purchaseDate,
    onlineStatus: row.onlineStatus || 'online',
    battery: row.batteryLevel,
    power: row.batteryLevel,
    metric: row.metric || row.notes,
    remark: row.notes,
    userId: row.bindingUserId,
    userName: row.bindingUserName,
    bindTime: row.bindingTime,
    bindStatus: row.bindingUserId || row.roomId ? 'bound' : 'unbound',
  }
}

function toDeviceDto(payload = {}) {
  return clean({
    deviceId: payload.deviceId || payload.id || payload.deviceNo,
    deviceSn: payload.deviceSn || payload.sn || payload.deviceNo,
    deviceModel: payload.deviceModel || payload.model || payload.deviceName,
    purchaseDate: payload.purchaseDate || payload.installDate,
    installationPosition: payload.installationPosition || payload.location,
    installationDate: payload.installationDate || payload.installDate,
    initialAngle: payload.initialAngle,
    coordinateX: payload.coordinateX,
    coordinateY: payload.coordinateY,
    coordinateZ: payload.coordinateZ,
    roomId: payload.roomId,
    notes: payload.notes || payload.remark || payload.metric,
  })
}

export function fetchWearableList(params = {}) {
  return request.get('/bracelet-devices/page', pageParams({
    deviceId: params.deviceNo,
    deviceSn: params.sn,
    bindingUserName: params.userName,
    bound: params.bindingStatus === 'bound' ? true : params.bindingStatus === 'unbound' ? false : undefined,
    page: params.page,
    pageSize: params.pageSize || params.size,
  })).then(async (res) => {
    const page = normalizePage(res, mapDevice)
    const users = await request.get('/person', pageParams({ page: 1, pageSize: 100 }))
      .then((personPage) => {
        const elders = normalizePage(personPage).records
        const groups = new Map()
        elders.forEach((elder) => {
          const room = elder.roomInfo || elder.buildingInfo || '老人'
          if (!groups.has(room)) groups.set(room, [])
          groups.get(room).push({ id: elder.elderId || elder.userId, name: elder.elderName || elder.username })
        })
        return Array.from(groups.entries()).map(([room, children]) => ({ room, children }))
      })
      .catch(() => [])
    return { ...page, users }
  })
}

export function createWearable(payload) {
  return request.post('/bracelet-devices', toDeviceDto(payload))
}

export function updateWearable(payload) {
  return request.put('/bracelet-devices', toDeviceDto(payload))
}

export function removeWearable(id) {
  return request.delete(`/bracelet-devices/${id}`)
}

export function bindWearableUser(id, payload) {
  return request.post('/bracelet-devices/bind', {
    deviceId: id,
    bindingUserId: payload.userId,
    bindingType: 'elder',
  })
}

export function unbindWearableUser(id) {
  return request.post('/bracelet-devices/unbind', { deviceId: id })
}

// 原仓库 BraceletStatusVO：{ deviceId, wearStatus('worn'|'unworn'|'offline'), batteryLevel(0-100), reportTime }
// 后端可能返回 'wearing'/'not_wearing'，统一归一到 'worn'/'unworn'（见 OLD models/bracelet.js）
function normalizeWearStatus(raw) {
  if (raw === 'wearing') return 'worn'
  if (raw === 'not_wearing') return 'unworn'
  return raw
}

export function fetchWearableStatus(deviceIds = []) {
  if (!deviceIds.length) return Promise.resolve([])
  return request.post('/bracelet-devices/status', { deviceIds }).then((list) =>
    (list || []).map((vo) => ({
      deviceId: vo.deviceId,
      wearStatus: normalizeWearStatus(vo.wearStatus),
      batteryLevel: vo.batteryLevel == null ? undefined : Number(vo.batteryLevel),
    })),
  )
}

export function fetchDeviceList(type, params = {}) {
  const base = endpoint(type)
  const query = pageParams({
    deviceId: params.deviceNo,
    deviceSn: params.sn || params.deviceNo,
    deviceModel: params.model || params.deviceName,
    buildingCode: params.buildingCode,
    floor: params.floor,
    roomNumber: params.roomNumber || params.location,
    onlineStatus: params.onlineStatus,
    bindingStatus: params.bindingStatus,
    page: params.page,
    pageSize: params.pageSize || params.size,
  })
  if (type === 'environment-sensors') {
    query.pageNum = query.page
    delete query.page
  }
  return request.get(`${base}/page`, query).then((res) => normalizePage(res, mapDevice))
}

export function createDevice(type, payload) {
  return request.post(endpoint(type), toDeviceDto(payload))
}

export function updateDevice(type, payload) {
  const base = endpoint(type)
  if (type === 'environment-sensors') {
    return request.put(`${base}/${payload.id || payload.deviceId || payload.deviceNo}`, toDeviceDto(payload))
  }
  return request.put(base, toDeviceDto(payload))
}

export function removeDevice(type, id) {
  return request.delete(`${endpoint(type)}/${id}`)
}

export function batchRemoveDevice(type, ids = []) {
  return Promise.all((ids || []).map((id) => removeDevice(type, id)))
}

// 各设备类型的房间绑定/解绑端点（来自原仓库契约；手环为“使用人”绑定，见 wearableApi）
const roomBindConfig = {
  'environment-sensors': {
    bind: (deviceId, roomId) => request.post('/environment-device/bind-room', { deviceId, roomId }),
    unbind: (deviceId) => request.post(`/environment-device/${deviceId}/unbind-room`),
  },
  'fall-detection': {
    bind: (deviceId, roomId) => request.post('/radar-devices/bind', { deviceId, roomId }),
    unbind: (deviceId) => request.post('/radar-devices/unbind', { deviceId }),
  },
  'location-sensors': {
    // AOA 无独立绑定端点：通过更新设备 roomId 完成绑定
    bind: (deviceId, roomId) => request.put('/aoa-device', { deviceId, roomId }),
    unbind: (deviceId) => request.post('/aoa-device/unbind', { deviceId }),
  },
  bindings: {
    // 蓝牙网关无独立绑定端点：通过更新设备 roomId 完成绑定
    bind: (deviceId, roomId) => request.put('/bluetooth-gateway', { deviceId, roomId }),
    unbind: (deviceId) => request.post('/bluetooth-gateway/unbind', { deviceId }),
  },
}

export function supportsRoomBinding(type) {
  return !!roomBindConfig[type]
}

export function bindDeviceRoom(type, deviceId, roomId) {
  return roomBindConfig[type]?.bind(deviceId, roomId) ?? Promise.resolve()
}

export function unbindDeviceRoom(type, deviceId) {
  return roomBindConfig[type]?.unbind(deviceId) ?? Promise.resolve()
}

export const wearableApi = {
  list: fetchWearableList,
  create: createWearable,
  update: updateWearable,
  remove: removeWearable,
  bindUser: bindWearableUser,
  unbindUser: unbindWearableUser,
  status: fetchWearableStatus,
}

export function deviceResourceApi(type) {
  return {
    list: (params) => fetchDeviceList(type, params),
    create: (payload) => createDevice(type, payload),
    update: (payload) => updateDevice(type, payload),
    remove: (id) => removeDevice(type, id),
    batchRemove: (ids) => batchRemoveDevice(type, ids),
    bindRoom: (deviceId, roomId) => bindDeviceRoom(type, deviceId, roomId),
    unbindRoom: (deviceId) => unbindDeviceRoom(type, deviceId),
    supportsBinding: supportsRoomBinding(type),
  }
}
