const dayLabels = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const monthLabels = ['1月', '2月', '3月', '4月', '5月', '6月']

const realtimeRows = Array.from({ length: 36 }, (_, i) => ({
  id: `rt-${i + 1}`,
  room: ['A1-101', 'A1-102', 'B1-201', 'C2-207'][i % 4],
  elderName: ['许江', '许万江', '孙发', '吴德顺'][i % 4],
  heartRate: [60, 74, 88, 92][i % 4],
  oxygen: [98, 97, 96, 95][i % 4],
  temperature: [24.8, 25.1, 26.2, 23.9][i % 4],
  status: ['normal', 'normal', 'warning', 'normal'][i % 4],
  updatedAt: `2026-02-03 13:${String((i * 3) % 60).padStart(2, '0')}`,
}))

const offlineRows = Array.from({ length: 48 }, (_, i) => ({
  id: `off-${i + 1}`,
  period: `2026-${String((i % 6) + 1).padStart(2, '0')}`,
  elderName: ['许江', '许万江', '孙发', '吴德顺'][i % 4],
  warningCount: [12, 8, 15, 5][i % 4],
  avgHeartRate: [68, 72, 76, 70][i % 4],
  avgOxygen: [98, 97, 96, 98][i % 4],
  activeHours: [18, 16, 14, 20][i % 4],
  riskLevel: ['低', '中', '高', '低'][i % 4],
}))

function normalizeTime(value) {
  if (!value) return 0
  if (value instanceof Date) return value.getTime()
  const text = String(value)
  return new Date(text.length === 7 ? `${text}-01` : text).getTime()
}

function inRange(value, range) {
  if (!Array.isArray(range) || range.length !== 2 || !range[0] || !range[1]) return true
  const time = normalizeTime(value)
  const start = normalizeTime(range[0])
  const end = normalizeTime(range[1])
  return time >= start && time <= end + 86400000
}

function pageRows(rows, params, dateField) {
  const page = Number(params.page || 1)
  const size = Number(params.size || 10)
  const keyword = params.keyword || ''
  const filtered = rows.filter((row) => {
    if (keyword && !row.elderName.includes(keyword) && !row.room?.includes(keyword)) return false
    if (dateField && !inRange(row[dateField], params.range)) return false
    return true
  })
  const start = (page - 1) * size
  return { total: filtered.length, items: filtered.slice(start, start + size) }
}

export function register(registerMocks) {
  registerMocks('GET', {
    '/api/analysis/realtime-dashboard': async ({ params }) => ({
      stats: [
        { label: '在线设备', value: 1268, unit: '台', color: '#2f54eb' },
        { label: '监测老人', value: 783, unit: '人', color: '#1ec997' },
        { label: '实时告警', value: 23, unit: '条', color: '#fc7d28' },
        { label: '异常房间', value: 8, unit: '间', color: '#ff3b4a' },
      ],
      trend: {
        labels: dayLabels,
        series: [
          { name: '体征异常', data: [12, 18, 14, 21, 16, 11, 9] },
          { name: '环境异常', data: [6, 9, 7, 12, 8, 5, 4] },
        ],
      },
      distribution: [
        { name: '正常', value: 760, color: '#1ec997' },
        { name: '关注', value: 18, color: '#fc7d28' },
        { name: '紧急', value: 5, color: '#ff3b4a' },
      ],
      table: pageRows(realtimeRows, params, 'updatedAt'),
    }),
    '/api/analysis/offline-dashboard': async ({ params }) => ({
      stats: [
        { label: '累计告警', value: 1286, unit: '条', color: '#2f54eb' },
        { label: '已处理', value: 1198, unit: '条', color: '#1ec997' },
        { label: '高风险老人', value: 36, unit: '人', color: '#fc7d28' },
        { label: '平均响应', value: 7.8, unit: '分钟', color: '#ff3b4a' },
      ],
      trend: {
        labels: monthLabels,
        series: [
          { name: '告警总数', data: [180, 210, 196, 238, 221, 241] },
          { name: '处理完成', data: [168, 198, 184, 222, 210, 229] },
        ],
      },
      distribution: [
        { name: '低风险', value: 618, color: '#1ec997' },
        { name: '中风险', value: 129, color: '#fc7d28' },
        { name: '高风险', value: 36, color: '#ff3b4a' },
      ],
      table: pageRows(offlineRows, params, 'period'),
    }),
  })
}
