// 床位 mock —— 字段：id/buildingCode/buildingName/floor/roomNo/bedNo/bedType/status/elderName/elderId/createdAt
// 数据规模：A-E 栋 × 5 楼 × 每楼若干房间 × 每房间 4 床；至少 60 条

const BUILDINGS = [
  { code: 'A', name: 'A栋' },
  { code: 'B', name: 'B栋' },
  { code: 'C', name: 'C栋' },
  { code: 'D', name: 'D栋' },
  { code: 'E', name: 'E栋' },
]

const BED_TYPES = [
  { value: 'normal', label: '普通床位' },
  { value: 'nursing', label: '护理床位' },
  { value: 'special', label: '特殊床位' },
]

const ELDERS = ['刘德龙', '张晓明', '刘德明', '任中华', '赵鹏飞', '李建国', '陈广明', '马德顺', '王志强', '周明华', '孙立军', '黄国平']

function pad2(n) { return String(n).padStart(2, '0') }

function buildDataset() {
  const list = []
  let id = 1
  // 每栋 × 每楼 × 4 房 × 4 床 ≈ 5*5*4*4 = 400 条，覆盖性足够
  for (const b of BUILDINGS) {
    for (let floor = 1; floor <= 5; floor++) {
      for (let r = 1; r <= 4; r++) {
        const roomNo = `${floor}${pad2(r)}室`
        for (let bed = 1; bed <= 4; bed++) {
          const occupied = (id % 3 !== 0)
          const elder = occupied ? ELDERS[id % ELDERS.length] : ''
          const typeIdx = id % 3
          list.push({
            id,
            buildingCode: b.code,
            buildingName: b.name,
            floor,
            roomNo,
            bedNo: pad2(bed),
            bedType: BED_TYPES[typeIdx].value,
            bedTypeLabel: BED_TYPES[typeIdx].label,
            status: occupied ? 'occupied' : 'idle',
            elderName: elder,
            elderId: occupied ? `E${pad2(b.code.charCodeAt(0))}${id}` : '',
            createdAt: `2024-${pad2(((id % 12) + 1))}-${pad2(((id % 27) + 1))} 09:${pad2(id % 60)}:00`,
          })
          id++
        }
      }
    }
  }
  return list
}

let dataset = buildDataset()

function applyFilters(items, q = {}) {
  return items.filter((it) => {
    if (q.building && it.buildingCode !== q.building) return false
    if (q.floor && Number(it.floor) !== Number(q.floor)) return false
    if (q.room && it.roomNo !== q.room) return false
    if (q.bedNo && !String(it.bedNo).includes(String(q.bedNo))) return false
    if (q.status && it.status !== q.status) return false
    return true
  })
}

export function register(registerMocks) {
  registerMocks('GET', {
    '/api/bed/list': async ({ params }) => {
      const page = Number(params?.page) || 1
      const size = Number(params?.size) || 15
      const filtered = applyFilters(dataset, params || {})
      const start = (page - 1) * size
      const items = filtered.slice(start, start + size)
      return { total: filtered.length, items, list: items, page, size }
    },
  })

  registerMocks('POST', {
    '/api/bed': async ({ body }) => {
      const b = BUILDINGS.find((x) => x.code === body?.buildingCode) || BUILDINGS[0]
      const type = BED_TYPES.find((x) => x.value === body?.bedType) || BED_TYPES[0]
      const newId = (dataset[dataset.length - 1]?.id || 0) + 1
      const row = {
        id: newId,
        buildingCode: b.code,
        buildingName: b.name,
        floor: Number(body?.floor) || 1,
        roomNo: body?.roomNo || '101室',
        bedNo: body?.bedNo || '01',
        bedType: type.value,
        bedTypeLabel: type.label,
        status: 'idle',
        elderName: '',
        elderId: '',
        createdAt: new Date().toISOString().replace('T', ' ').slice(0, 19),
      }
      dataset = [row, ...dataset]
      return row
    },
    '/api/bed/batch-delete': async ({ body }) => {
      const ids = new Set((body?.ids || []).map(Number))
      dataset = dataset.filter((it) => !ids.has(Number(it.id)))
      return { ok: true, count: ids.size }
    },
  })

  registerMocks('PUT', {
    '/api/bed/:id': async ({ pathParams, body }) => {
      const id = Number(pathParams?.id)
      const idx = dataset.findIndex((it) => Number(it.id) === id)
      if (idx < 0) return { code: 404, message: '床位不存在' }
      const b = BUILDINGS.find((x) => x.code === body?.buildingCode) || BUILDINGS[0]
      const type = BED_TYPES.find((x) => x.value === body?.bedType) || BED_TYPES[0]
      dataset[idx] = {
        ...dataset[idx],
        ...body,
        buildingName: b.name,
        bedTypeLabel: type.label,
      }
      return dataset[idx]
    },
  })

  registerMocks('DELETE', {
    '/api/bed/:id': async ({ pathParams }) => {
      const id = Number(pathParams?.id)
      const before = dataset.length
      dataset = dataset.filter((it) => Number(it.id) !== id)
      return { ok: dataset.length < before }
    },
  })
}
