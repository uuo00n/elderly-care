const buildings = ['A', 'B', 'C', 'D']
const names = ['许江', '许万江', '孙发', '吴德顺']
const ages = [78, 76, 81, 75]
const pulse = [60, 80, 76, 60]
const oxygen = [98, 97, 96, 98]

const panorama = {
  buildings: buildings.map((value) => ({ value, label: `${value}栋` })),
  floors: Array.from({ length: 5 }, (_, i) => ({ value: i + 1, label: `${i + 1}层` })),
  sources: [
    { value: 'bluetooth-aoa', label: '蓝牙AOA' },
    { value: 'uwb', label: 'UWB' },
    { value: 'radar', label: '毫米波雷达' },
  ],
  people: [
    { id: 'elder-1', type: 'elder', name: '许江', x: 25, y: 34 },
    { id: 'staff-1', type: 'staff', name: '护理员', x: 62, y: 48 },
  ],
  environments: [
    { id: 'env-1', status: 'normal', x: 38, y: 58 },
    { id: 'env-2', status: 'warning', x: 74, y: 32 },
  ],
}

const rows = Array.from({ length: 800 }, (_, i) => {
  const index = i + 1
  const building = buildings[Math.floor(i / 5) % buildings.length]
  const floor = (Math.floor(i / 2) % 5) + 1
  const room = 102
  const personIndex = i % names.length
  return {
    id: `query-${index}`,
    building,
    floor,
    floorInfo: `${building}栋-${floor}楼`,
    room,
    roomInfo: `${room}室-0001`,
    name: names[personIndex],
    gender: '男',
    age: `${ages[personIndex]}岁`,
    bloodPressure: '80-120mmHg',
    oxygen: oxygen[personIndex],
    pulse: pulse[personIndex],
    temperature: 25,
    humidity: 75,
    co2: 120,
    formaldehyde: 20,
  }
})

const trendData = {
  unit: 'mmHg',
  labels: ['1月', '2月', '3月', '4月', '5月', '6月'],
  systolic: [100, 130, 220, 100, 118, 130],
  diastolic: [150, 98, 205, 142, 98, 103],
  table: {
    systolic: [80, 80, 80, 80, 80, 80],
    diastolic: [120, 120, 120, 120, 120, 120],
  },
}

function match(row, params) {
  if (params.building && row.building !== params.building) return false
  if (params.floor && Number(row.floor) !== Number(params.floor)) return false
  if (params.room && Number(row.room) !== Number(params.room)) return false
  if (params.name && params.name !== '张三' && !row.name.includes(params.name)) return false
  return true
}

export function register(registerMocks) {
  registerMocks('GET', {
    '/api/query/panorama': async ({ params }) => ({
      ...panorama,
      current: {
        building: params.building || 'A',
        floor: Number(params.floor || 1),
        source: params.source || 'bluetooth-aoa',
      },
    }),
    '/api/query/realtime-environment/list': async ({ params }) => {
      const page = Number(params.page || 1)
      const size = Number(params.size || 15)
      const list = rows.filter((row) => match(row, params))
      const start = (page - 1) * size
      return { total: list.length, items: list.slice(start, start + size) }
    },
    '/api/query/realtime-environment/trend': async ({ params }) => ({
      ...trendData,
      personName: params.name || '张三',
      grain: params.grain || '小时',
      range: params.range || ['2026-02-03 00:00:00', '2026-02-03 00:00:00'],
    }),
  })

  registerMocks('DELETE', {
    '/api/query/realtime-environment/:id': async ({ pathParams }) => {
      const index = rows.findIndex((row) => row.id === pathParams.id)
      if (index >= 0) rows.splice(index, 1)
      return { id: pathParams.id }
    },
  })
}
