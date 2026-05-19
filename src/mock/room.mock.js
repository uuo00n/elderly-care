// 房间管理 mock —— 字段按 Sketch 画板 C99D6B1A 对齐：
// 楼栋树 + 楼层分组 + 房间卡（145×80）
// 数据结构：building { code, name, maxFloor, area }；room { id, buildingCode, floor, roomNo, label }

let buildings = [
  { code: 'A', name: 'A 栋', area: '东区', maxFloor: 5 },
  { code: 'B', name: 'B 栋', area: '东区', maxFloor: 4 },
  { code: 'C', name: 'C 栋', area: '西区', maxFloor: 5 },
  { code: 'D', name: 'D 栋', area: '西区', maxFloor: 3 },
  { code: 'E', name: 'E 栋', area: '北区', maxFloor: 4 },
]

let nextRoomId = 1
let rooms = []

function seedRooms() {
  rooms = []
  buildings.forEach((b) => {
    for (let f = 1; f <= b.maxFloor; f++) {
      // 每层 8 间，房间号 {floor}01..{floor}08
      const count = 6 + (f % 3) // 6~8 间
      for (let i = 1; i <= count; i++) {
        const roomNo = `${f}${String(i).padStart(2, '0')}`
        rooms.push({
          id: nextRoomId++,
          buildingCode: b.code,
          buildingName: b.name,
          floor: f,
          roomNo: `${roomNo}室`,
          label: `${roomNo}室`,
        })
      }
    }
  })
}
seedRooms()

export function register(registerMocks) {
  registerMocks('GET', {
    '/api/room/buildings': async () => buildings.map((b) => ({ ...b })),
    '/api/room/rooms': async ({ params }) => {
      const code = params?.building
      const list = code ? rooms.filter((r) => r.buildingCode === code) : rooms
      // 返回扁平数组；视图层再 group by floor
      return list.map((r) => ({ ...r }))
    },
  })

  registerMocks('POST', {
    '/api/room/buildings': async ({ body }) => {
      const code = (body?.code || '').trim()
      const name = (body?.name || '').trim() || code
      const maxFloor = Number(body?.maxFloor) || 1
      if (!code) return { code: 400, message: '楼幢号不能为空' }
      if (buildings.some((b) => b.code === code)) return { code: 400, message: '楼幢已存在' }
      const item = { code, name, area: body?.area || '东区', maxFloor }
      buildings = [...buildings, item]
      return item
    },
    '/api/room/rooms': async ({ body }) => {
      const { buildingCode, floor, roomNo, count } = body || {}
      if (!buildingCode || !floor || !roomNo) {
        return { code: 400, message: '楼栋/楼层/房间号必填' }
      }
      const b = buildings.find((x) => x.code === buildingCode)
      if (!b) return { code: 404, message: '楼栋不存在' }
      const n = Math.max(1, Number(count) || 1)
      const startSeq = parseInt(String(roomNo).replace(/[^0-9]/g, ''), 10) || 1
      const created = []
      for (let i = 0; i < n; i++) {
        const seq = startSeq + i
        const numStr = String(seq).padStart(roomNo.toString().replace(/[^0-9]/g, '').length || 3, '0')
        const item = {
          id: nextRoomId++,
          buildingCode,
          buildingName: b.name,
          floor: Number(floor),
          roomNo: `${numStr}室`,
          label: `${numStr}室`,
        }
        rooms.push(item)
        created.push(item)
      }
      return { count: created.length, items: created }
    },
  })

  registerMocks('PUT', {
    '/api/room/rooms/:id': async ({ pathParams, body }) => {
      const id = Number(pathParams?.id)
      const idx = rooms.findIndex((r) => r.id === id)
      if (idx < 0) return { code: 404, message: '房间不存在' }
      rooms[idx] = { ...rooms[idx], ...body, id }
      if (body?.roomNo) rooms[idx].label = body.roomNo
      return rooms[idx]
    },
  })

  registerMocks('DELETE', {
    '/api/room/buildings/:code': async ({ pathParams }) => {
      const code = pathParams?.code
      const before = buildings.length
      buildings = buildings.filter((b) => b.code !== code)
      rooms = rooms.filter((r) => r.buildingCode !== code)
      return { ok: buildings.length < before }
    },
    '/api/room/rooms/:id': async ({ pathParams }) => {
      const id = Number(pathParams?.id)
      const before = rooms.length
      rooms = rooms.filter((r) => r.id !== id)
      return { ok: rooms.length < before }
    },
  })
}
