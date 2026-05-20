// 工作人员 mock —— 字段与原型保持一致：工号/姓名/性别/出生日期/身份证/联系电话/部门/职位/入职日期/状态/备注

const pad = (n) => String(n).padStart(2, '0')
const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const fmtDateTime = (d) => `${fmtDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`

const DEPARTMENTS = ['nursing', 'medical', 'logistics', 'admin', 'security']
const POSITIONS = ['director', 'head_nurse', 'nurse', 'aide', 'doctor', 'guard']
const CARE_LEVELS = ['self', 'half', 'full', 'special']
const STATUS = ['active', 'resigned', 'intern']

const NAMES = [
  '张丽华', '王建国', '李秀英', '赵宝山', '陈淑芬',
  '刘晓东', '杨翠英', '黄文军', '吴美玲', '周建平',
  '徐桂兰', '孙志强', '马春霞', '朱永发', '胡海燕',
  '高志远', '林淑娟', '何伟杰', '郑国强', '罗丽萍',
  '梁建华', '宋秀珍', '唐志刚', '韩梦雪', '冯学军',
  '邓晓梅', '曹建军',
]

function makePhone(i) {
  const tail = String(1000 + (i * 37) % 9000)
  return `138${pad((i * 7) % 100)}${tail}${pad((i * 3) % 100)}`.slice(0, 11)
}

function makeIdCard(i) {
  const y = 1965 + (i * 11) % 35
  const m = pad(1 + (i * 5) % 12)
  const d = pad(1 + (i * 13) % 28)
  return `34010${pad(1 + i % 9)}${y}${m}${d}${pad(100 + (i * 17) % 900)}${i % 10}`
}

const list = NAMES.map((name, i) => {
  const dept = DEPARTMENTS[i % DEPARTMENTS.length]
  const pos = POSITIONS[i % POSITIONS.length]
  const gender = i % 3 === 0 ? 'male' : 'female'
  const birthYear = 1965 + (i * 11) % 35
  const birthDate = `${birthYear}-${pad(1 + (i * 5) % 12)}-${pad(1 + (i * 13) % 28)}`
  const hireYear = 2015 + (i % 9)
  const hireDate = `${hireYear}-${pad(1 + (i * 3) % 12)}-${pad(1 + (i * 7) % 28)}`
  const status = STATUS[i % 7 === 0 ? 2 : i % 11 === 0 ? 1 : 0]
  return {
    id: 1000 + i,
    staffNo: `Y${String(2024000 + i).padStart(7, '0')}`,
    name,
    gender,
    birthDate,
    idCard: makeIdCard(i),
    phone: makePhone(i),
    department: dept,
    position: pos,
    careLevel: CARE_LEVELS[i % CARE_LEVELS.length],
    hireDate,
    status,
    remark: '',
    createdAt: fmtDateTime(new Date(Date.now() - i * 86400000)),
  }
})

function applyFilters(items, q) {
  return items.filter((it) => {
    if (q.name && !it.name.includes(String(q.name).trim())) return false
    if (q.department && it.department !== q.department) return false
    if (q.position && it.position !== q.position) return false
    if (q.careLevel && it.careLevel !== q.careLevel) return false
    if (q.gender && it.gender !== q.gender) return false
    if (q.status && it.status !== q.status) return false
    if (Array.isArray(q.hireDateRange) && q.hireDateRange.length === 2 && q.hireDateRange[0] && q.hireDateRange[1]) {
      const start = new Date(q.hireDateRange[0]).getTime()
      const end = new Date(q.hireDateRange[1]).getTime() + 86400000
      const t = new Date(it.hireDate).getTime()
      if (t < start || t >= end) return false
    }
    return true
  })
}

export function register(registerMocks) {
  registerMocks('GET', {
    '/api/staff/list': async ({ params }) => {
      const page = Number(params?.page || 1)
      const size = Number(params?.size || 10)
      const filtered = applyFilters(list, params || {})
      const items = filtered.slice((page - 1) * size, page * size)
      return { total: filtered.length, items }
    },
    '/api/staff/stats': async () => {
      const total = list.length
      const active = list.filter((x) => x.status === 'active').length
      const resigned = list.filter((x) => x.status === 'resigned').length
      const intern = list.filter((x) => x.status === 'intern').length
      return { total, active, resigned, intern }
    },
  })
  registerMocks('POST', {
    '/api/staff': async ({ body }) => {
      const id = Date.now()
      const row = { id, createdAt: fmtDateTime(new Date()), ...body }
      list.unshift(row)
      return row
    },
    '/api/staff/batch-delete': async ({ body }) => {
      const ids = new Set((body?.ids || []).map(String))
      for (let i = list.length - 1; i >= 0; i--) {
        if (ids.has(String(list[i].id))) list.splice(i, 1)
      }
      return { ok: true, removed: ids.size }
    },
  })
  registerMocks('PUT', {
    '/api/staff': async ({ body }) => {
      const idx = list.findIndex((x) => String(x.id) === String(body?.id))
      if (idx >= 0) list[idx] = { ...list[idx], ...body }
      return list[idx] || null
    },
  })
  registerMocks('DELETE', {
    '/api/staff': async ({ params }) => {
      const id = params?.id
      const idx = list.findIndex((x) => String(x.id) === String(id))
      if (idx >= 0) list.splice(idx, 1)
      return { ok: true }
    },
  })
}
