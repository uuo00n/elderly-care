const pad = (n) => String(n).padStart(2, '0')
const fmtDate = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
const fmtDateTime = (d) => `${fmtDate(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`

const roleOptions = [
  { value: 'admin', label: '系统管理员' },
  { value: 'nurse_manager', label: '护理主管' },
  { value: 'nurse', label: '护理人员' },
  { value: 'device_admin', label: '设备管理员' },
  { value: 'auditor', label: '审计员' },
]

const userNames = ['刘美玲', '周建华', '王芳', '张晓燕', '陈国强', '赵丽', '孙海峰', '吴静', '徐敏', '胡伟', '马艳', '林雪', '何志军', '梁洁', '高明']
const departments = ['护理部', '医务室', '设备科', '行政部', '后勤部']
const statuses = ['enabled', 'enabled', 'enabled', 'disabled']

const users = userNames.map((name, i) => ({
  id: 2000 + i,
  username: `user${pad(i + 1)}`,
  name,
  phone: `139${String(52000000 + i * 1379).slice(0, 8)}`,
  department: departments[i % departments.length],
  roles: [roleOptions[i % roleOptions.length].value],
  status: statuses[i % statuses.length],
  lastLoginAt: fmtDateTime(new Date(Date.now() - i * 5 * 3600000)),
  createdAt: fmtDateTime(new Date(Date.now() - (i + 2) * 86400000)),
  remark: '',
}))

const roles = roleOptions.map((role, i) => ({
  id: 3000 + i,
  code: role.value,
  name: role.label,
  memberCount: users.filter((user) => user.roles.includes(role.value)).length,
  permissionCount: 8 + i * 3,
  status: i === 4 ? 'disabled' : 'enabled',
  description: ['管理系统基础配置与用户权限', '管理护理排班与告警处置', '查看老人信息并处理日常护理任务', '维护设备台账与绑定关系', '查看审计日志与导出记录'][i],
  createdAt: fmtDateTime(new Date(Date.now() - (i + 5) * 86400000)),
}))

const defaultPermissions = [
  {
    id: 'workbench',
    label: '工作台',
    enabled: true,
    children: [
      { id: 'workbench:view', label: '查看工作台', enabled: true },
      { id: 'workbench:alarm', label: '处理实时告警', enabled: true },
    ],
  },
  {
    id: 'basic',
    label: '基础信息',
    enabled: true,
    children: [
      { id: 'basic:room', label: '房间管理', enabled: true },
      { id: 'basic:bed', label: '床位管理', enabled: true },
      { id: 'basic:elder', label: '老人信息', enabled: true },
      { id: 'basic:staff', label: '工作人员', enabled: true },
    ],
  },
  {
    id: 'device',
    label: '设备信息',
    enabled: true,
    children: [
      { id: 'device:wearables', label: '健康手环管理', enabled: true },
      { id: 'device:environment', label: '环境检测管理', enabled: true },
      { id: 'device:gateway', label: '蓝牙网关管理', enabled: false },
    ],
  },
  {
    id: 'warning',
    label: '预警管理',
    enabled: true,
    children: [
      { id: 'warning:rules', label: '预警规则设置', enabled: true },
      { id: 'warning:history', label: '历史预警查询', enabled: true },
    ],
  },
  {
    id: 'settings',
    label: '系统设置',
    enabled: true,
    children: [
      { id: 'settings:users', label: '用户管理', enabled: true },
      { id: 'settings:roles', label: '角色分配', enabled: true },
      { id: 'settings:permissions', label: '权限管理', enabled: true },
      { id: 'settings:audit', label: '审计查询', enabled: true },
    ],
  },
]

let permissions = clone(defaultPermissions)
const rolePermissions = new Map(roles.map((role, index) => [
  String(role.id),
  flattenPermissionIds(defaultPermissions).filter((_, i) => index === 0 || i % (index + 2) !== 0),
]))

const loginAudits = Array.from({ length: 43 }).map((_, i) => ({
  id: 4000 + i,
  username: users[i % users.length].username,
  name: users[i % users.length].name,
  department: users[i % users.length].department,
  ip: `192.168.${1 + (i % 5)}.${20 + i}`,
  device: i % 3 === 0 ? 'Chrome / Windows' : i % 3 === 1 ? 'Edge / Windows' : 'Safari / iPadOS',
  result: i % 9 === 0 ? 'failed' : 'success',
  loginAt: fmtDateTime(new Date(Date.now() - i * 2700000)),
  message: i % 9 === 0 ? '密码错误' : '登录成功',
}))

const operationAudits = Array.from({ length: 58 }).map((_, i) => ({
  id: 5000 + i,
  operator: users[i % users.length].name,
  module: ['用户管理', '角色分配', '权限管理', '老人信息', '设备信息', '预警管理'][i % 6],
  action: ['新增', '编辑', '删除', '导出', '启用', '停用'][i % 6],
  target: ['用户 user01', '护理主管', '权限菜单', '老人档案', '健康手环', '预警规则'][i % 6],
  ip: `10.10.${2 + (i % 8)}.${30 + i}`,
  result: i % 13 === 0 ? 'failed' : 'success',
  operatedAt: fmtDateTime(new Date(Date.now() - i * 1800000)),
  detail: i % 13 === 0 ? '接口校验失败' : '操作成功',
}))

function clone(data) {
  return JSON.parse(JSON.stringify(data))
}

function flattenPermissionIds(items) {
  const ids = []
  function walk(list) {
    list.forEach((item) => {
      ids.push(item.id)
      if (item.children?.length) walk(item.children)
    })
  }
  walk(items)
  return ids
}

function paginate(items, q) {
  const page = Number(q?.page || 1)
  const size = Number(q?.size || 10)
  return { total: items.length, items: items.slice((page - 1) * size, page * size) }
}

function includesText(value, keyword) {
  if (!keyword) return true
  return String(value || '').includes(String(keyword).trim())
}

function inDateRange(value, range) {
  if (!Array.isArray(range) || range.length !== 2 || !range[0] || !range[1]) return true
  const time = new Date(value).getTime()
  return time >= new Date(range[0]).getTime() && time < new Date(range[1]).getTime() + 86400000
}

function refreshRoleCounts() {
  roles.forEach((role) => {
    role.memberCount = users.filter((user) => user.roles.includes(role.code)).length
    role.permissionCount = rolePermissions.get(String(role.id))?.length || 0
  })
}

function pushOperation(operator, module, action, target, result = 'success', detail = '操作成功') {
  operationAudits.unshift({
    id: Date.now() + Math.floor(Math.random() * 1000),
    operator,
    module,
    action,
    target,
    ip: '10.10.2.66',
    result,
    operatedAt: fmtDateTime(new Date()),
    detail,
  })
}

refreshRoleCounts()

export function register(registerMocks) {
  registerMocks('GET', {
    '/api/settings/users': async ({ params }) => {
      const filtered = users.filter((item) => {
        if (!includesText(item.name, params?.keyword) && !includesText(item.username, params?.keyword) && !includesText(item.phone, params?.keyword)) return false
        if (params?.department && item.department !== params.department) return false
        if (params?.role && !item.roles.includes(params.role)) return false
        if (params?.status && item.status !== params.status) return false
        return true
      })
      return paginate(filtered, params)
    },
    '/api/settings/roles': async ({ params }) => {
      const filtered = roles.filter((item) => {
        if (!includesText(item.name, params?.keyword) && !includesText(item.code, params?.keyword)) return false
        if (params?.status && item.status !== params.status) return false
        return true
      })
      return paginate(filtered, params)
    },
    '/api/settings/roles/options': async () => roles
      .filter((item) => item.status === 'enabled')
      .map((item) => ({ value: item.code, label: item.name, id: item.id })),
    '/api/settings/permissions/tree': async () => clone(permissions),
    '/api/settings/roles/permissions': async ({ params }) => ({
      roleId: params?.roleId,
      checkedKeys: clone(rolePermissions.get(String(params?.roleId)) || []),
    }),
    '/api/settings/audit-login': async ({ params }) => {
      const filtered = loginAudits.filter((item) => {
        if (!includesText(item.name, params?.keyword) && !includesText(item.username, params?.keyword) && !includesText(item.ip, params?.keyword)) return false
        if (params?.result && item.result !== params.result) return false
        if (!inDateRange(item.loginAt, params?.timeRange)) return false
        return true
      })
      return paginate(filtered, params)
    },
    '/api/settings/audit-operations': async ({ params }) => {
      const filtered = operationAudits.filter((item) => {
        if (!includesText(item.operator, params?.keyword) && !includesText(item.target, params?.keyword) && !includesText(item.ip, params?.keyword)) return false
        if (params?.module && item.module !== params.module) return false
        if (params?.action && item.action !== params.action) return false
        if (params?.result && item.result !== params.result) return false
        if (!inDateRange(item.operatedAt, params?.timeRange)) return false
        return true
      })
      return paginate(filtered, params)
    },
  })

  registerMocks('POST', {
    '/api/settings/users': async ({ body }) => {
      const row = { id: Date.now(), createdAt: fmtDateTime(new Date()), lastLoginAt: '-', ...body }
      users.unshift(row)
      refreshRoleCounts()
      pushOperation('系统管理员', '用户管理', '新增', `用户 ${row.username}`)
      return row
    },
    '/api/settings/users/batch-delete': async ({ body }) => {
      const ids = new Set((body?.ids || []).map(String))
      for (let i = users.length - 1; i >= 0; i--) {
        if (ids.has(String(users[i].id))) users.splice(i, 1)
      }
      refreshRoleCounts()
      pushOperation('系统管理员', '用户管理', '删除', `批量用户 ${ids.size} 项`)
      return { ok: true }
    },
    '/api/settings/users/reset-password': async ({ body }) => {
      const user = users.find((item) => String(item.id) === String(body?.id))
      pushOperation('系统管理员', '用户管理', '编辑', `重置密码 ${user?.username || body?.id}`)
      return { password: 'Aa123456' }
    },
    '/api/settings/roles': async ({ body }) => {
      const row = { id: Date.now(), memberCount: 0, permissionCount: 0, createdAt: fmtDateTime(new Date()), ...body }
      roles.unshift(row)
      rolePermissions.set(String(row.id), [])
      pushOperation('系统管理员', '角色分配', '新增', row.name)
      return row
    },
  })

  registerMocks('PUT', {
    '/api/settings/users': async ({ body }) => {
      const idx = users.findIndex((item) => String(item.id) === String(body?.id))
      if (idx >= 0) users[idx] = { ...users[idx], ...body }
      refreshRoleCounts()
      pushOperation('系统管理员', '用户管理', '编辑', `用户 ${body?.username || body?.id}`)
      return users[idx] || null
    },
    '/api/settings/roles': async ({ body }) => {
      const idx = roles.findIndex((item) => String(item.id) === String(body?.id))
      if (idx >= 0) roles[idx] = { ...roles[idx], ...body }
      pushOperation('系统管理员', '角色分配', '编辑', body?.name || body?.code || body?.id)
      return roles[idx] || null
    },
    '/api/settings/permissions/tree': async ({ body }) => {
      permissions = clone(body?.items || body || [])
      pushOperation('系统管理员', '权限管理', '编辑', '全局权限树')
      return clone(permissions)
    },
    '/api/settings/roles/permissions': async ({ body }) => {
      const key = String(body?.roleId)
      rolePermissions.set(key, clone(body?.checkedKeys || []))
      const role = roles.find((item) => String(item.id) === key)
      if (role) role.permissionCount = rolePermissions.get(key).length
      pushOperation('系统管理员', '权限管理', '编辑', role?.name || `角色 ${key}`)
      return { roleId: body?.roleId, checkedKeys: clone(rolePermissions.get(key) || []) }
    },
  })

  registerMocks('DELETE', {
    '/api/settings/users': async ({ params }) => {
      const idx = users.findIndex((item) => String(item.id) === String(params?.id))
      const [removed] = idx >= 0 ? users.splice(idx, 1) : []
      refreshRoleCounts()
      pushOperation('系统管理员', '用户管理', '删除', `用户 ${removed?.username || params?.id}`)
      return { ok: true }
    },
    '/api/settings/roles': async ({ params }) => {
      const idx = roles.findIndex((item) => String(item.id) === String(params?.id))
      const [removed] = idx >= 0 ? roles.splice(idx, 1) : []
      if (removed) rolePermissions.delete(String(removed.id))
      pushOperation('系统管理员', '角色分配', '删除', removed?.name || params?.id)
      return { ok: true }
    },
  })
}
