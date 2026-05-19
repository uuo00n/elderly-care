// 工作台 mock —— 字段按 Sketch 原型对齐：bed/age/elderName/typeLabel/timeText/category

const minutesAgo = (m) => new Date(Date.now() - m * 60 * 1000).toISOString()
const timeText = (m) => {
  const d = new Date(Date.now() - m * 60 * 1000)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}  ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

const ELDER_NAMES = ['刘德龙', '张晓明', '刘德明', '任中华', '赵鹏飞', '李建国', '陈广明']

function makeBed(area, floor, room, bed) {
  return `${area}区 ${floor}楼${room}室-${String(bed).padStart(2, '0')}床`
}

const elderAlarms = [
  { id: 101, category: 'elder', elderName: '刘德龙', age: 52, typeLabel: '心率异常', type: 'HR', level: 'high', location: makeBed('A', 1, 102, 9), timeText: timeText(5), time: minutesAgo(5) },
  { id: 102, category: 'elder', elderName: '刘德龙', age: 52, typeLabel: '跌倒', type: 'FALL', level: 'high', location: makeBed('A', 1, 102, 9), timeText: timeText(12), time: minutesAgo(12) },
  { id: 103, category: 'elder', elderName: '刘德龙', age: 52, typeLabel: '跌倒', type: 'FALL', level: 'high', location: makeBed('A', 1, 102, 9), timeText: timeText(18), time: minutesAgo(18) },
  { id: 104, category: 'elder', elderName: '刘德龙', age: 52, typeLabel: '血氧异常', type: 'SPO2', level: 'medium', location: makeBed('A', 1, 102, 9), timeText: timeText(25), time: minutesAgo(25) },
]
const envAlarms = [
  { id: 201, category: 'environment', elderName: '刘德龙', age: 52, typeLabel: '温度超过28°C', type: 'TEMP', level: 'medium', location: 'A区 1楼102室', timeText: timeText(6), time: minutesAgo(6) },
  { id: 202, category: 'environment', elderName: '刘德龙', age: 52, typeLabel: '湿度超过85%', type: 'HUMID', level: 'medium', location: 'A区 1楼102室', timeText: timeText(14), time: minutesAgo(14) },
  { id: 203, category: 'environment', elderName: '刘德龙', age: 52, typeLabel: '甲醛浓度超过0.09 mg/m³', type: 'HCHO', level: 'high', location: 'A区 1楼102室', timeText: timeText(22), time: minutesAgo(22) },
]
const deviceAlarms = [
  { id: 301, category: 'device', elderName: '刘德龙、马德顺', typeLabel: '蓝牙网关离线', type: 'BT_OFFLINE', level: 'medium', location: '设备故障', timeText: timeText(8), time: minutesAgo(8) },
  { id: 302, category: 'device', elderName: '刘德龙、马德顺', typeLabel: '环境监测离线', type: 'ENV_OFFLINE', level: 'medium', location: '设备故障', timeText: timeText(16), time: minutesAgo(16) },
  { id: 303, category: 'device', elderName: '刘德龙、马德顺', typeLabel: 'AOA定位离线', type: 'AOA_OFFLINE', level: 'high', location: '设备故障', timeText: timeText(24), time: minutesAgo(24) },
  { id: 304, category: 'device', elderName: '刘德龙、马德顺', typeLabel: '雷达离线', type: 'RADAR_OFFLINE', level: 'high', location: '设备故障', timeText: timeText(31), time: minutesAgo(31) },
]

function makeHistory(cat) {
  const sample = {
    elder: [
      { bed: 'A区3楼307室08床', elderName: '张晓明', typeLabel: '血压' },
      { bed: 'B区3楼316室04床', elderName: '刘德明', typeLabel: '血压' },
      { bed: 'B区3楼327室01床', elderName: '任中华', typeLabel: '心率' },
      { bed: 'C区2楼207室05床', elderName: '赵鹏飞', typeLabel: '跌倒' },
      { bed: 'A区3楼307室08床', elderName: '张晓明', typeLabel: '血压' },
      { bed: 'A区3楼307室08床', elderName: '张晓明', typeLabel: '血压' },
    ],
    environment: [
      { bed: 'A区3楼307室', typeLabel: '温度' },
      { bed: 'B区3楼316室', typeLabel: '湿度' },
      { bed: 'B区3楼327室', typeLabel: '甲醛' },
      { bed: 'C区2楼207室', typeLabel: '温度' },
      { bed: 'A区3楼307室', typeLabel: '二氧化碳' },
      { bed: 'A区3楼307室', typeLabel: 'PM2.5' },
    ],
    device: [
      { bed: 'A区3楼307室', typeLabel: '蓝牙网关离线' },
      { bed: 'B区3楼316室', typeLabel: '蓝牙网关离线' },
      { bed: 'B区3楼327室', typeLabel: '蓝牙网关离线' },
      { bed: 'C区2楼207室', typeLabel: '蓝牙网关离线' },
    ],
  }
  return sample[cat].map((it, i) => ({
    id: `${cat}-h-${i}`,
    category: cat,
    location: it.bed,
    bed: it.bed,
    elderName: it.elderName,
    typeLabel: it.typeLabel,
    timeText: timeText((i + 6) * 20),
    handledAt: minutesAgo((i + 6) * 20),
  }))
}

export function register(registerMocks) {
  registerMocks('GET', {
    '/api/workbench/alarms': async ({ params }) => {
      const cat = params?.category
      if (cat === 'elder') return elderAlarms
      if (cat === 'environment') return envAlarms
      if (cat === 'device') return deviceAlarms
      return [...elderAlarms, ...envAlarms, ...deviceAlarms]
    },
    '/api/workbench/history': async ({ params }) => {
      const cat = params?.category
      return makeHistory(cat || 'elder')
    },
    '/api/workbench/stats': async () => ({
      beds: 1080,
      bedsUsed: 783,
      bedsFree: 297,
      highFrequencyTypes: {
        elder: [
          { label: '跌倒', count: 2 },
          { label: '心率异常', count: 1 },
          { label: '血氧异常', count: 1 },
        ],
        environment: [
          { label: '温度', count: 1 },
          { label: '湿度', count: 1 },
          { label: '甲醛浓度', count: 1 },
        ],
        device: [
          { label: '蓝牙网关', count: 1 },
          { label: '环境监测', count: 1 },
          { label: 'AOA定位', count: 1 },
          { label: '雷达', count: 1 },
        ],
      },
    }),
  })
  registerMocks('POST', {
    '/api/workbench/handle': async ({ body }) => {
      if (!body?.id) return { code: 400, message: '缺少告警 id' }
      return { ok: true, id: body.id, remark: body.remark }
    },
  })
}
