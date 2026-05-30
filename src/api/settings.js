import request from './request'
import { clean, normalizePage, pageParams } from './backend'

const roleOptions = [
  { value: 1, label: '管理员' },
  { value: 2, label: '老人' },
  { value: 3, label: '工作人员' },
  { value: 4, label: '运营管理员' },
  { value: 5, label: '管理人员' },
  { value: 6, label: '医护人员' },
  { value: 7, label: '护理人员' },
  { value: 8, label: '设备维护人员' },
]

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

export function resetSettingUserPassword() {
  return Promise.resolve({ password: 'StrongPass123' })
}

export function fetchSettingRoleOptions() {
  return Promise.resolve(roleOptions)
}

export function fetchSettingRoles() {
  return Promise.resolve({ records: roleOptions.map((item) => ({ id: item.value, name: item.label })), total: roleOptions.length })
}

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
  return Promise.resolve([])
}

export function updatePermissionTree() {
  return Promise.resolve()
}

export function fetchRolePermissions() {
  return Promise.resolve([])
}

export function updateRolePermissions() {
  return Promise.resolve()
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
