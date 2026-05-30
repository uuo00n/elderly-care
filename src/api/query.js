import request from './request'
import { normalizePage, pageParams } from './backend'

async function resolveBuildingId(value) {
  if (!value) return value
  const buildings = await request.get('/building/list').catch(() => [])
  return (buildings || []).find((item) => item.buildingId === value || item.buildingCode === value)?.buildingId || value
}

function mapPanorama(row = {}) {
  return {
    ...row,
    id: row.elderId || row.roomId,
    floorInfo: row.floor ? `${row.buildingCode || ''}${row.floor}层` : '',
    roomInfo: row.roomNumber,
    name: row.elderName,
    bloodPressure: row.systolicPressure && row.diastolicPressure
      ? `${row.systolicPressure}/${row.diastolicPressure}`
      : '',
    oxygen: row.bloodOxygen,
    pulse: row.heartRate,
    temperature: row.temperature,
    humidity: row.humidity,
    co2: row.co2Level,
    formaldehyde: row.formaldehyde,
  }
}

function mapScene(rooms = []) {
  const markers = []
  const environments = []
  ;(rooms || []).forEach((room, roomIndex) => {
    const baseX = 12 + (roomIndex % 5) * 18
    const baseY = 18 + Math.floor(roomIndex / 5) * 28
    ;(room.elders || []).forEach((elder, elderIndex) => {
      markers.push({
        id: elder.elderId,
        type: 'elder',
        status: elder.healthStatus ? 'normal' : 'warning',
        name: elder.elderName,
        label: elder.elderName,
        roomId: room.roomId,
        x: elder.currentPosition?.x ?? Math.min(baseX + elderIndex * 4, 92),
        y: elder.currentPosition?.y ?? baseY,
      })
    })
    const env = (room.devices || []).find((device) => device.environment)?.environment
    if (env) {
      environments.push({
        id: `${room.roomId}-environment`,
        type: 'environment',
        status: env.temperature || env.humidity || env.co2 ? 'normal' : 'warning',
        label: room.roomNumber,
        roomId: room.roomId,
        x: baseX + 8,
        y: baseY + 12,
        ...env,
      })
    }
  })
  return { buildings: [], floors: [], sources: [], current: {}, markers, environments }
}

const trackTypeMap = {
  'bluetooth-aoa': 'BLUETOOTH',
  bluetooth: 'BLUETOOTH',
  BLUETOOTH: 'BLUETOOTH',
  uwb: 'GPS',
  gps: 'GPS',
  GPS: 'GPS',
  radar: 'RADAR',
  RADAR: 'RADAR',
}

export const queryApi = {
  async panorama(params = {}) {
    const buildingId = await resolveBuildingId(params.buildingId || params.building)
    const trackType = trackTypeMap[params.trackType || params.source] || 'BLUETOOTH'
    return request.get('/panorama/scene', {
      buildingId,
      floor: params.floor,
      trackType,
    }).then(mapScene)
  },
  realtimeList(params = {}) {
    return request.get('/panorama/basic-query', pageParams({
      buildingId: params.buildingId || params.building,
      floor: params.floor,
      roomNumber: params.roomNumber || params.room,
      name: params.name,
      page: params.page,
      pageSize: params.pageSize || params.size,
    })).then((res) => normalizePage(res, mapPanorama))
  },
  removeRealtime() {
    return Promise.resolve()
  },
  trend(params = {}) {
    const now = Date.now()
    return request.post('/panorama/trend', {
      metric: params.metric || 'bloodPressure',
      targetType: params.targetType || 'person',
      personId: params.personId || params.id,
      roomId: params.roomId,
      startTime: params.startTime || now - 7 * 24 * 60 * 60 * 1000,
      endTime: params.endTime || now,
      granularity: params.granularity || params.grain || 'day',
    })
  },
  track(params = {}) {
    const now = Date.now()
    return request.post('/panorama/trajectory', {
      personId: params.personId || params.id,
      personType: params.personType || 'elder',
      trackSource: params.trackSource || 'all',
      startTime: params.startTime || now - 24 * 60 * 60 * 1000,
      endTime: params.endTime || now,
    })
  },
  scene(params) {
    return request.get('/panorama/scene', params)
  },
  vitalsLatest(personId) {
    return request.get('/panorama/vitals/latest', { personId })
  },
  environmentLatest(roomId) {
    return request.get('/panorama/environment/latest-by-room', { roomId })
  },
}
