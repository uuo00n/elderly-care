import request from './request'
import { clean, normalizePage, pageParams } from './backend'
import { PERMISSIONS, ROLE_NAMES, getRolePermissions } from '@/utils/permissions'

// 角色/权限是系统预置 RBAC（见 utils/permissions.js），后端无独立角色/权限表
const roleOptions = Object.entries(ROLE_NAMES).map(([id, label]) => ({ value: Number(id), label }))

const MODULE_LABELS = {
  user: '用户管理',
  role: '角色管理',
  permission: '权限管理',
  audit: '审计日志',
  elder: '老人信息',
  device: '设备管理',
  warning: '预警管理',
  analysis: '数据分析',
}
const ACTION_LABELS = {
  view: '查看',
  create: '新增',
  edit: '编辑',
  delete: '删除',
  manage: '管理',
  assign: '分配',
  bind: '绑定',
  export: '导出',
}

// 由 PERMISSIONS（module:action）构造“模块 → 操作”两级权限树
function buildPermissionTree() {
  const groups = new Map()
  Object.values(PERMISSIONS).forEach((perm) => {
    const [mod, action] = perm.split(':')
    if (!groups.has(mod)) groups.set(mod, [])
    groups.get(mod).push({ id: perm, label: ACTION_LABELS[action] || action, enabled: true })
  })
  return Array.from(groups.entries()).map(([mod, children]) => ({
    id: mod,
    label: MODULE_LABELS[mod] || mod,
    enabled: true,
    children,
  }))
}

function mapUser(row = {}) {
  return {
    ...row,
    id: row.userId,
    name: row.staffName,
    phone: row.phoneNumber,
    roles: row.roleId ? [row.roleId] : [],
    status: row.userStatus === 0 ? 'disabled' : 'enabled',
    createdAt: row.userCreatedTime,
  }
}

function toUserDto(payload = {}) {
  return clean({
    userId: payload.userId || payload.id,
    username: payload.username,
    password: payload.password || (payload.id ? undefined : 'StrongPass123'),
    email: payload.email,
    userStatus: payload.status === 'disabled' ? 0 : 1,
    roleId: Array.isArray(payload.roles) ? payload.roles[0] : payload.roleId || payload.role,
    staffId: payload.staffId,
    staffName: payload.staffName || payload.name,
    phoneNumber: payload.phoneNumber || payload.phone,
    department: payload.department,
    position: payload.position,
    staffStatus: payload.staffStatus ?? 0,
    notes: payload.notes || payload.remark,
  })
}

function mapLogin(row = {}) {
  return {
    ...row,
    id: row.loginId,
    name: row.staffName,
    ip: row.ipAddress,
    device: row.userAgent,
    result: row.loginStatus === 'SUCCESS' || row.loginStatus === 'success' ? 'success' : 'failed',
    message: row.failureReason || row.logoutMethod || '',
    loginAt: row.loginTime,
  }
}

function mapOperation(row = {}) {
  return {
    ...row,
    id: row.operationId,
    operator: row.username,
    module: row.operationModule,
    action: row.operationType,
    target: row.targetObject,
    ip: '',
    result: row.operationResult === 'SUCCESS' ? 'success' : 'failed',
    detail: row.operationContent || row.errorMessage,
    operatedAt: row.operationTime,
  }
}

export function fetchSettingUsers(params = {}) {
  return request.get('/user-management/page', pageParams({
    username: params.keyword || params.username,
    staffName: params.name,
    phoneNumber: params.phone,
    department: params.department,
    userStatus: params.status === 'disabled' ? 0 : params.status === 'enabled' ? 1 : undefined,
    page: params.page,
    pageSize: params.pageSize || params.size,
  })).then((res) => normalizePage(res, mapUser))
}

export function createSettingUser(payload) {
  return request.post('/user-management', toUserDto(payload))
}

export function updateSettingUser(payload) {
  return request.put('/user-management', toUserDto(payload))
}

export function removeSettingUser(id) {
  return request.delete(`/user-management/${id}`)
}

export function batchRemoveSettingUsers(ids) {
  return Promise.all(ids.map((id) => removeSettingUser(id)))
}

export function resetSettingUserPassword(id, password = 'StrongPass123') {
  // 后端无独立重置接口：复用用户更新接口写入新密码
  return request.put('/user-management', clean({ userId: id, password })).then(() => ({ password }))
}

export function fetchSettingRoleOptions() {
  return Promise.resolve(roleOptions)
}

export function fetchSettingRoles() {
  const records = roleOptions.map((item) => ({
    id: item.value,
    code: `ROLE_${item.value}`,
    name: item.label,
    memberCount: '-',
    permissionCount: getRolePermissions(item.value).length,
    status: 'enabled',
    description: '',
    createdAt: '',
  }))
  return Promise.resolve({ records, total: records.length })
}

// 角色为系统预置（RBAC 由代码定义），无后端表；增删改仅前端本地态、不持久化
export function createSettingRole() {
  return Promise.resolve()
}

export function updateSettingRole() {
  return Promise.resolve()
}

export function removeSettingRole() {
  return Promise.resolve()
}

export function fetchPermissionTree() {
  return Promise.resolve(buildPermissionTree())
}

export function updatePermissionTree(payload = {}) {
  // 权限由代码定义、无法持久化；回显当前选择以保持界面状态
  return Promise.resolve(payload.items || buildPermissionTree())
}

export function fetchRolePermissions(roleId) {
  return Promise.resolve({ checkedKeys: getRolePermissions(Number(roleId)) })
}

export function updateRolePermissions(payload = {}) {
  return Promise.resolve({ checkedKeys: payload.checkedKeys || [] })
}

export function fetchLoginAudit(params = {}) {
  return request.post('/login-records/page', pageParams({
    username: params.keyword || params.username,
    page: params.page,
    pageSize: params.pageSize || params.size,
  })).then((res) => normalizePage(res, mapLogin))
}

export function fetchOperationAudit(params = {}) {
  return request.post('/operation-records/page', pageParams({
    username: params.keyword || params.operator,
    operationModule: params.module,
    operationType: params.action,
    operationResult: params.result === 'success' ? 'SUCCESS' : params.result === 'failed' ? 'FAILED' : undefined,
    page: params.page,
    pageSize: params.pageSize || params.size,
  })).then((res) => normalizePage(res, mapOperation))
}

export const settingUserApi = {
  list: fetchSettingUsers,
  create: createSettingUser,
  update: updateSettingUser,
  remove: removeSettingUser,
  batchRemove: batchRemoveSettingUsers,
  resetPassword: resetSettingUserPassword,
}

export const settingRoleApi = {
  list: fetchSettingRoles,
  create: createSettingRole,
  update: updateSettingRole,
  remove: removeSettingRole,
  options: fetchSettingRoleOptions,
  permissions: fetchRolePermissions,
  updatePermissions: updateRolePermissions,
}

export const settingPermissionApi = {
  tree: fetchPermissionTree,
  update: updatePermissionTree,
  role: fetchRolePermissions,
  updateRole: updateRolePermissions,
}

export const settingAuditApi = {
  login: fetchLoginAudit,
  operations: fetchOperationAudit,
}
