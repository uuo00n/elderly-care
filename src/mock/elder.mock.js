// 老人信息 mock
// 与 Sketch 画板 5281598A 字段对齐：序号/楼层信息/房间信息/人员名称/性别/年龄/评级/联系电话/紧急联系人/联系电话/操作
// 同时保留扩展字段（身份证/入住日期/状态等）以便弹窗使用

const buildings = ['A', 'B', 'C', 'D', 'E']
const surnames = ['许', '孙', '吴', '李', '王', '张', '刘', '陈', '杨', '黄', '赵', '周', '徐', '马', '朱', '胡', '林', '何', '高', '罗']
const givenNames = [
  '江', '万江', '发', '德顺', '建国', '志强', '玉兰', '桂英', '凤霞', '秀英',
  '招娣', '兰芳', '美玲', '淑芬', '惠珍', '永福', '长根', '世昌', '维新', '友亮',
  '春梅', '冬梅', '雪梅', '海燕', '红梅', '志明', '志成', '志远', '国华', '建华',
]
const sketchNames = ['许江', '许万江', '孙发', '吴德顺']
const sketchAges = [78, 76, 81, 75]
const sketchBuildings = ['A', 'A', 'B', 'B', 'B', 'C', 'C', 'C', 'C', 'C', 'C', 'D', 'D', 'D', 'D']
const careLevels = [
  { value: 'self', label: '自理老人' },
  { value: 'half', label: '半失能老人' },
  { value: 'full', label: '失能老人' },
  { value: 'special', label: '特殊照护' },
]
const statuses = [
  { value: 'living', label: '在住' },
  { value: 'leave', label: '请假' },
  { value: 'exited', label: '已退住' },
]
const relations = ['儿子', '女儿', '配偶', '兄弟', '姐妹', '侄子', '孙子']

function pad(n) { return String(n).padStart(2, '0') }
function pick(arr, i) { return arr[i % arr.length] }
function rand(seed) {
  // 简单的可复现伪随机
  let x = Math.sin(seed) * 10000
  return x - Math.floor(x)
}

function genIdCard(year, i) {
  // 18 位简易身份证
  const area = '330106'
  const ym = `${year}${pad(((i * 7) % 12) + 1)}${pad(((i * 13) % 28) + 1)}`
  const seq = String(100 + (i % 900)).padStart(3, '0')
  return `${area}${ym}${seq}X`
}

function genPhone(i) {
  return `136${String(88880000 + i * 7).slice(0, 8)}`
}

const items = Array.from({ length: 800 }, (_, i) => {
  const idx = i + 1
  const isSketchFirstPage = i < 15
  const surname = pick(surnames, i)
  const given = pick(givenNames, Math.floor(rand(i + 1) * givenNames.length))
  const name = isSketchFirstPage ? pick(sketchNames, i) : surname + given
  const genderVal = isSketchFirstPage ? 'male' : i % 2 === 0 ? 'male' : 'female'
  const age = isSketchFirstPage ? pick(sketchAges, i) : 60 + Math.floor(rand(i + 3) * 35)
  const birthYear = 2026 - age
  const careLevel = isSketchFirstPage ? (i % 2 === 0 ? 'full' : 'half') : careLevels[Math.floor(rand(i + 5) * careLevels.length)].value
  const buildingCode = isSketchFirstPage ? sketchBuildings[i] : buildings[i % buildings.length]
  const floor = isSketchFirstPage ? 1 : (i % 5) + 1
  const roomNo = isSketchFirstPage ? 102 : 100 + ((i * 3) % 30) + 1
  const bedNo = isSketchFirstPage ? 1 : (i % 4) + 1
  const status = i % 11 === 0 ? 'leave' : i % 23 === 0 ? 'exited' : 'living'
  const emName = isSketchFirstPage ? name : pick(surnames, i + 1) + pick(givenNames, (i * 5) % givenNames.length)
  return {
    id: `elder-${pad(idx)}`,
    seq: idx,
    name,
    gender: genderVal,
    birthDate: `${birthYear}-${pad(((i * 7) % 12) + 1)}-${pad(((i * 13) % 28) + 1)}`,
    age,
    idCard: genIdCard(birthYear, i),
    phone: isSketchFirstPage ? '13688889999' : genPhone(i),
    buildingCode,
    floor,
    floorInfo: `${buildingCode}栋-${floor}楼`,
    roomNo,
    bedNo,
    roomInfo: `${roomNo}室-${String(bedNo).padStart(4, '0')}`,
    careLevel,
    admissionDate: `${2020 + (i % 5)}-${pad(((i * 3) % 12) + 1)}-${pad(((i * 5) % 28) + 1)}`,
    status,
    emergencyName: emName,
    emergencyPhone: isSketchFirstPage ? '13688889999' : genPhone(i + 1000),
    emergencyRelation: relations[i % relations.length],
    remark: '',
    createdAt: `2024-${pad(((i * 3) % 12) + 1)}-${pad(((i * 5) % 28) + 1)} 09:${pad(i % 60)}:00`,
  }
})

function filterList(query) {
  const {
    name, gender, ageRange, careLevel,
    buildingCode, floor, roomNo, status,
  } = query
  return items.filter((it) => {
    if (name && !it.name.includes(name)) return false
    if (gender && it.gender !== gender) return false
    if (careLevel && it.careLevel !== careLevel) return false
    if (buildingCode && it.buildingCode !== buildingCode) return false
    if (floor != null && floor !== '' && Number(it.floor) !== Number(floor)) return false
    if (roomNo != null && roomNo !== '' && Number(it.roomNo) !== Number(roomNo)) return false
    if (status && it.status !== status) return false
    if (Array.isArray(ageRange) && ageRange.length === 2) {
      const [lo, hi] = ageRange
      if (lo != null && it.age < Number(lo)) return false
      if (hi != null && it.age > Number(hi)) return false
    }
    return true
  })
}

let autoId = items.length + 1

export function register(registerMocks) {
  registerMocks('GET', {
    '/api/elder/list': async ({ params }) => {
      const page = Number(params.page || 1)
      const size = Number(params.size || 15)
      const list = filterList(params)
      const start = (page - 1) * size
      return { total: list.length, items: list.slice(start, start + size) }
    },
    '/api/elder/stats': async () => {
      const total = items.length
      const living = items.filter((x) => x.status === 'living').length
      const leave = items.filter((x) => x.status === 'leave').length
      const exited = items.filter((x) => x.status === 'exited').length
      return { total, living, leave, exited }
    },
    '/api/elder/:id': async ({ pathParams }) => {
      return items.find((x) => x.id === pathParams.id) || null
    },
  })

  registerMocks('POST', {
    '/api/elder': async ({ body }) => {
      const id = `elder-${pad(autoId++)}`
      const row = { ...body, id, createdAt: new Date().toISOString().slice(0, 19).replace('T', ' ') }
      row.floorInfo = `${row.buildingCode}栋-${row.floor}楼`
      row.roomInfo = `${row.roomNo}室-${String(row.bedNo).padStart(4, '0')}`
      items.unshift(row)
      return row
    },
    '/api/elder/batch-delete': async ({ body }) => {
      const ids = body?.ids || []
      for (let i = items.length - 1; i >= 0; i--) {
        if (ids.includes(items[i].id)) items.splice(i, 1)
      }
      return { removed: ids.length }
    },
  })

  registerMocks('PUT', {
    '/api/elder': async ({ body }) => {
      const idx = items.findIndex((x) => x.id === body.id)
      if (idx >= 0) {
        items[idx] = { ...items[idx], ...body }
        items[idx].floorInfo = `${items[idx].buildingCode}栋-${items[idx].floor}楼`
        items[idx].roomInfo = `${items[idx].roomNo}室-${String(items[idx].bedNo).padStart(4, '0')}`
      }
      return items[idx] || null
    },
  })

  registerMocks('DELETE', {
    '/api/elder/:id': async ({ pathParams }) => {
      const idx = items.findIndex((x) => x.id === pathParams.id)
      if (idx >= 0) items.splice(idx, 1)
      return { id: pathParams.id }
    },
  })
}
