import request from './request'
import { normalizePage, pageParams } from './backend'

const categoryGroup = {
  elder: '老人告警',
  environment: '环境告警',
  device: '设备告警',
}

function mapAlarm(row = {}, category = 'elder') {
  return {
    ...row,
    id: row.id,
    category,
    elderName: row.elderName,
    age: row.age,
    location: row.locationInfo || row.roomId,
    typeLabel: row.alarmSubtype || row.alarmType,
    level: 'high',
    time: row.alarmTime,
    timeText: row.alarmTime,
    message: row.alarmMessage,
  }
}

export function fetchAlarms(params = {}) {
  const category = params.category || 'elder'
  return request.get('/alarm/message/page', pageParams({
    typeGroup: categoryGroup[category],
    isHandled: false,
    page: 1,
    pageSize: params.limit || 10,
  })).then((res) => normalizePage(res, (row) => mapAlarm(row, category)).records)
}

export function fetchHistory(params = {}) {
  const category = params.category || 'elder'
  return request.get('/alarm/message/page', pageParams({
    typeGroup: categoryGroup[category],
    isHandled: true,
    page: 1,
    pageSize: params.limit || 8,
  })).then((res) => normalizePage(res, (row) => mapAlarm(row, category)).records)
}

export function handleAlarm(payload) {
  return request.post(`/alarm/message/${payload.id}/handle`, { handleNotes: payload.remark })
}

export async function fetchWorkbenchStats() {
  const info = await request.get('/auth/me').catch(() => ({}))
  return {
    beds: info?.totalBeds || 0,
    bedsUsed: info?.usedBeds || 0,
    bedsFree: info?.unusedBeds || 0,
    highFrequencyTypes: {},
    user: info?.userVO || info?.user || info,
  }
}
