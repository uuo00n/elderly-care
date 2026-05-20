const defaultRules = [
  {
    key: 'vital',
    title: '体征指标告警设置',
    layout: 'three',
    rules: [
      {
        id: 'bp',
        title: '血压规则',
        enabled: true,
        fields: [
          { label: '舒张压', min: 80, max: 140, unit: 'mmHg' },
          { label: '收缩压', min: 60, max: 100, unit: 'mmHg' },
        ],
      },
      {
        id: 'oxygen',
        title: '血氧规则',
        enabled: true,
        fields: [{ label: '血氧', min: 90, max: 100, unit: '%' }],
      },
      {
        id: 'heart',
        title: '心率规则',
        enabled: true,
        fields: [{ label: '心率', min: 50, max: 100, unit: '次 / 分' }],
      },
    ],
  },
  {
    key: 'environment',
    title: '环境指标告警设置',
    layout: 'three',
    rules: [
      { id: 'temperature', title: '温度规则', enabled: true, fields: [{ label: '温度', min: 18, max: 26, unit: '摄氏度' }] },
      { id: 'humidity', title: '湿度规则', enabled: true, fields: [{ label: '湿度', min: 65, max: 80, unit: '%' }] },
      { id: 'co2', title: '二氧化碳规则', enabled: true, fields: [{ label: '二氧化碳', min: 50, max: 100, unit: 'ppm' }] },
      { id: 'formaldehyde', title: '甲醛规则', enabled: true, fields: [{ label: '甲醛', min: 18, max: 26, unit: 'mg / m³' }] },
      { id: 'pm25', title: 'PM 2.5 规则', enabled: true, fields: [{ label: 'PM 2.5', min: 18, max: 26, unit: 'μm / m³' }] },
      { id: 'pm10', title: 'PM 10 规则', enabled: true, fields: [{ label: 'PM 10', min: 18, max: 26, unit: 'μm / m³' }] },
    ],
  },
  {
    key: 'behavior',
    title: '行为告警设置',
    layout: 'two',
    rules: [
      { id: 'fall', title: '跌倒告警（雷达）', enabled: true, fields: [] },
      { id: 'track', title: '行为轨迹异常', enabled: true, fields: [] },
    ],
  },
  {
    key: 'device',
    title: '设备状态告警设置',
    layout: 'two',
    rules: [
      { id: 'braceletOffline', title: '手环未佩戴', enabled: true, fields: [] },
      { id: 'gatewayOffline', title: '蓝牙网关离线', enabled: true, fields: [] },
    ],
  },
]

const names = ['许江', '许万江', '孙发', '吴德顺']
const subtypes = ['收缩压过高', '舒张压过低', '心率异常', '血氧异常', '温度过高', '蓝牙网关离线']
const types = ['血压', '心率', '血氧', '环境', '设备']
const levels = ['紧急', '重要', '一般']
const statuses = ['processed', 'processed', 'pending', 'pending']
const rooms = ['A1-101', 'A1-102', 'B1-101', 'C2-207']
const devices = ['手环', '手环', '环境监测', '蓝牙网关']

let rules = clone(defaultRules)
let history = Array.from({ length: 800 }, (_, i) => {
  const idx = i % 4
  const type = types[i % types.length]
  const subtype = subtypes[i % subtypes.length]
  const processed = statuses[idx] === 'processed'
  return {
    id: i + 1,
    type,
    subtype,
    level: levels[i % levels.length],
    status: processed ? 'processed' : 'pending',
    person: names[idx],
    room: rooms[idx],
    deviceType: devices[idx],
    message: type === '设备' ? `${subtype}，请及时处理` : `${subtype.includes('过') ? subtype : `${subtype}超过阈值`}，请及时处理`,
    alarmTime: `2025-10-${String((i % 27) + 1).padStart(2, '0')}  13:02`,
    handler: processed ? names[idx] : '',
    remark: processed ? '已处理已服用降压药...' : '',
    source: 'kafka-checked',
  }
})

function clone(data) {
  return JSON.parse(JSON.stringify(data))
}

function filterHistory(items, q = {}) {
  return items.filter((it) => {
    if (q.type && it.type !== q.type) return false
    if (q.level && it.level !== q.level) return false
    if (q.status && it.status !== q.status) return false
    if (q.person && !it.person.includes(q.person)) return false
    if (q.room && it.room !== q.room) return false
    if (q.deviceType && it.deviceType !== q.deviceType) return false
    if (q.startTime && it.alarmTime.slice(0, 10) < q.startTime) return false
    if (q.endTime && it.alarmTime.slice(0, 10) > q.endTime) return false
    return true
  })
}

function updateRuleValue(group) {
  const source = rules.find((it) => it.key === group.key)
  if (!source) return
  source.rules = group.rules
}

export function register(registerMocks) {
  registerMocks('GET', {
    '/api/warning/rules': async () => clone(rules),
    '/api/warning/history': async ({ params }) => {
      const page = Number(params?.page) || 1
      const size = Number(params?.size) || 14
      const filtered = filterHistory(history, params)
      const start = (page - 1) * size
      const items = filtered.slice(start, start + size)
      return { total: filtered.length, items, list: items, page, size }
    },
  })

  registerMocks('PUT', {
    '/api/warning/rules': async ({ body }) => {
      if (Array.isArray(body)) rules = clone(body)
      else if (body?.groups) rules = clone(body.groups)
      rules.forEach(updateRuleValue)
      return clone(rules)
    },
    '/api/warning/rules/:id/toggle': async ({ pathParams, body }) => {
      const id = pathParams?.id
      let target = null
      rules.forEach((group) => {
        const hit = group.rules.find((rule) => rule.id === id)
        if (hit) target = hit
      })
      if (!target) return { code: 404, message: '预警规则不存在' }
      target.enabled = Boolean(body?.enabled)
      return clone(target)
    },
    '/api/warning/history/:id/resolve': async ({ pathParams, body }) => {
      const id = Number(pathParams?.id)
      const row = history.find((it) => it.id === id)
      if (!row) return { code: 404, message: '告警记录不存在' }
      row.status = 'processed'
      row.handler = body?.handler || row.person
      row.remark = body?.remark || '已处理已服用降压药...'
      return row
    },
  })

  registerMocks('POST', {
    '/api/warning/rules/reset': async () => {
      rules = clone(defaultRules)
      return clone(rules)
    },
  })

  registerMocks('DELETE', {
    '/api/warning/history/:id': async ({ pathParams }) => {
      const id = Number(pathParams?.id)
      const before = history.length
      history = history.filter((it) => it.id !== id)
      return { ok: history.length < before }
    },
  })
}
