import request from './request'
import { normalizePage, pageParams } from './backend'

// 与后端 AlarmRuleVO 字段对齐，按原 UI 四大区组织：
// layout: range=带最小/最大阈值的卡片，toggle=仅开关卡片
const ruleSpec = [
  {
    key: 'vital',
    title: '生命体征监测规则',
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
    title: '环境监测规则',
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
    key: 'behavior',
    title: '行为监测规则',
    layout: 'toggle',
    rules: [
      { id: 'fall', title: '跌倒', enabled: 'isFallOn', fields: [] },
      { id: 'radarFall', title: '雷达跌倒', enabled: 'isRadarFallOn', fields: [] },
      { id: 'braceletFall', title: '手环跌倒', enabled: 'isBraceletFallOn', fields: [] },
      { id: 'noHeartbeat', title: '无心跳', enabled: 'isNoHeartbeatOn', fields: [] },
      { id: 'trajectoryAbnormal', title: '行为轨迹异常', enabled: 'isTrajectoryAbnormalOn', fields: [] },
      { id: 'braceletSedentary', title: '手环久坐', enabled: 'isBraceletSedentaryOn', fields: [] },
      { id: 'radarLongStill', title: '雷达长时间不动', enabled: 'isRadarLongStillOn', fields: [] },
    ],
  },
  {
    key: 'device',
    title: '设备状态监测规则',
    layout: 'toggle',
    rules: [
      { id: 'braceletUnworn', title: '手环未佩戴', enabled: 'isBraceletUnwornOn', fields: [] },
      { id: 'braceletLowBattery', title: '手环低电量', enabled: 'isBraceletLowBatteryOn', fields: [] },
      { id: 'braceletOffline', title: '手环离线', enabled: 'isBraceletOfflineOn', fields: [] },
      { id: 'aoaLocationOffline', title: 'AOA定位离线', enabled: 'isAoaLocationOfflineOn', fields: [] },
      { id: 'bluetoothGatewayOffline', title: '蓝牙网关离线', enabled: 'isBluetoothGatewayOfflineOn', fields: [] },
      { id: 'environmentMonitorOffline', title: '环境监测离线', enabled: 'isEnvironmentMonitorOfflineOn', fields: [] },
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
        : [],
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
    type: row.alarmType,
    subtype: row.alarmSubtype,
    person: row.elderName || row.userId,
    room: row.locationInfo || row.roomId,
    message: row.alarmMessage,
    alarmTime: row.alarmTime,
    handler: row.handlerName,
    remark: row.handleNotes,
    source: row.messageSource,
    handleTime: row.handleTime,
    status: row.isHandled ? 'processed' : 'pending',
  }
}

// 缓存最近一次完整规则 VO，保存时合并未在表单中编辑的字段（id/创建时间/单位等）
let lastRuleVO = {}

export function fetchWarningRules() {
  return request.get('/alarm/rule').then((vo) => {
    lastRuleVO = vo || {}
    return toGroups(lastRuleVO)
  })
}

export function saveWarningRules(payload) {
  const dto = { ...lastRuleVO, ...fromGroups(payload.groups || payload) }
  return request.put('/alarm/rule', dto).then(() => fetchWarningRules())
}

// 重置：放弃本地未保存修改，重新拉取服务端当前规则
export function resetWarningRules() {
  return fetchWarningRules()
}

export function toggleWarningRule() {
  return Promise.resolve()
}

// 历史告警分页查询，参数对齐后端 AlarmMessageQueryDTO
export function fetchWarningHistory(params = {}) {
  return request.get('/alarm/message/page', pageParams({
    alarmType: params.alarmType || params.type || undefined,
    typeGroup: params.typeGroup || undefined,
    deviceType: params.deviceType || undefined,
    roomId: params.roomId || undefined,
    messageSource: params.messageSource || undefined,
    isHandled: params.status === 'processed' ? true : params.status === 'pending' ? false : undefined,
    startTime: params.startTime || undefined,
    endTime: params.endTime || undefined,
    page: params.page,
    pageSize: params.pageSize || params.size,
  })).then((res) => normalizePage(res, mapAlarm))
}

export function resolveWarning(id, payload) {
  return request.post(`/alarm/message/${id}/handle`, {
    handleNotes: payload.remark,
  })
}

export const warningApi = {
  listRules: fetchWarningRules,
  saveRules: saveWarningRules,
  resetRules: resetWarningRules,
  toggleRule: toggleWarningRule,
  listHistory: fetchWarningHistory,
  resolveHistory: resolveWarning,
}
