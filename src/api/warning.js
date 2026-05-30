import request from './request'
import { normalizePage, pageParams } from './backend'

const ruleSpec = [
  {
    key: 'health',
    title: '健康预警',
    layout: 'three',
    rules: [
      { id: 'bloodPressure', title: '血压', enabled: 'isBloodPressureOn', fields: [['收缩压', 'systolicMin', 'systolicMax', 'mmHg'], ['舒张压', 'diastolicMin', 'diastolicMax', 'mmHg']] },
      { id: 'heartRate', title: '心率', enabled: 'isHeartRateOn', fields: [['心率', 'heartRateMin', 'heartRateMax', '次/分']] },
      { id: 'bloodOxygen', title: '血氧', enabled: 'isBloodOxygenOn', fields: [['血氧', 'bloodOxygenMin', 'bloodOxygenMax', '%']] },
      { id: 'respiratory', title: '呼吸频率', enabled: 'isRespiratoryOn', fields: [['呼吸频率', 'respiratoryRateMin', 'respiratoryRateMax', '次/分']] },
      { id: 'bloodGlucose', title: '血糖', enabled: 'isBloodGlucoseOn', fields: [['血糖', 'bloodGlucoseMin', 'bloodGlucoseMax', 'mmol/L']] },
      { id: 'weight', title: '体重', enabled: 'isWeightOn', fields: [['体重', 'weightMin', 'weightMax', 'kg']] },
    ],
  },
  {
    key: 'environment',
    title: '环境预警',
    layout: 'three',
    rules: [
      { id: 'temperature', title: '温度', enabled: 'isTemperatureOn', fields: [['温度', 'temperatureMin', 'temperatureMax', '℃']] },
      { id: 'humidity', title: '湿度', enabled: 'isHumidityOn', fields: [['湿度', 'humidityMin', 'humidityMax', '%']] },
      { id: 'co2', title: '二氧化碳', enabled: 'isCo2On', fields: [['二氧化碳', 'co2Min', 'co2Max', 'ppm']] },
      { id: 'formaldehyde', title: '甲醛', enabled: 'isFormaldehydeOn', fields: [['甲醛', 'formaldehydeMin', 'formaldehydeMax', 'mg/m³']] },
      { id: 'pm25', title: 'PM2.5', enabled: 'isPm25On', fields: [['PM2.5', 'pm25Min', 'pm25Max', 'μg/m³']] },
      { id: 'pm10', title: 'PM10', enabled: 'isPm10On', fields: [['PM10', 'pm10Min', 'pm10Max', 'μg/m³']] },
    ],
  },
  {
    key: 'device',
    title: '设备及行为预警',
    layout: 'two',
    rules: [
      { id: 'fall', title: '跌倒', enabled: 'isFallOn', fields: [] },
      { id: 'braceletOffline', title: '手环离线', enabled: 'isBraceletOfflineOn', fields: [] },
      { id: 'braceletLowBattery', title: '手环低电量', enabled: 'isBraceletLowBatteryOn', fields: [] },
      { id: 'radarOffline', title: '雷达离线', enabled: 'isRadarOfflineOn', fields: [] },
    ],
  },
]

function toGroups(vo = {}) {
  return ruleSpec.map((group) => ({
    ...group,
    rules: group.rules.map((rule) => ({
      id: rule.id,
      title: rule.title,
      enabled: Boolean(vo[rule.enabled]),
      enabledKey: rule.enabled,
      fields: rule.fields.length
        ? rule.fields.map(([label, minKey, maxKey, unit]) => ({
          label,
          minKey,
          maxKey,
          min: vo[minKey] ?? 0,
          max: vo[maxKey] ?? 0,
          unit,
        }))
        : [{ label: '阈值', min: 0, max: 1, unit: '' }],
    })),
  }))
}

function fromGroups(groups = []) {
  const dto = { temperatureUnit: '℃' }
  for (const group of groups) {
    for (const rule of group.rules || []) {
      if (rule.enabledKey) dto[rule.enabledKey] = Boolean(rule.enabled)
      for (const field of rule.fields || []) {
        if (field.minKey) dto[field.minKey] = Number(field.min)
        if (field.maxKey) dto[field.maxKey] = Number(field.max)
      }
    }
  }
  return dto
}

function mapAlarm(row = {}) {
  return {
    ...row,
    type: row.typeGroup || row.alarmType,
    subtype: row.alarmSubtype,
    person: row.elderName || row.userId,
    room: row.locationInfo || row.roomId,
    message: row.alarmMessage,
    handler: row.handlerName,
    remark: row.handleNotes,
    source: row.messageSource,
    status: row.isHandled ? 'processed' : 'pending',
  }
}

export function fetchWarningRules() {
  return request.get('/alarm/rule').then(toGroups)
}

export function saveWarningRules(payload) {
  return request.put('/alarm/rule', fromGroups(payload.groups || payload)).then(toGroups)
}

export function resetWarningRules() {
  return fetchWarningRules()
}

export function toggleWarningRule() {
  return Promise.resolve()
}

export function fetchWarningHistory(params = {}) {
  return request.get('/alarm/message/page', pageParams({
    alarmType: params.type,
    isHandled: params.status === 'processed' ? true : params.status === 'pending' ? false : undefined,
    deviceType: params.deviceType,
    startTime: params.startTime,
    endTime: params.endTime,
    page: params.page,
    pageSize: params.pageSize || params.size,
  })).then((res) => normalizePage(res, mapAlarm))
}

export function resolveWarning(id, payload) {
  return request.post(`/alarm/message/${id}/handle`, {
    handleNotes: payload.remark,
  })
}

export function removeWarningHistory() {
  return Promise.resolve()
}

export const warningApi = {
  listRules: fetchWarningRules,
  saveRules: saveWarningRules,
  resetRules: resetWarningRules,
  toggleRule: toggleWarningRule,
  listHistory: fetchWarningHistory,
  resolveHistory: resolveWarning,
  removeHistory: removeWarningHistory,
}
