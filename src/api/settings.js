import request from './request'

export function fetchSettingUsers(params) {
  return request.get('/api/settings/users', params)
}

export function createSettingUser(payload) {
  return request.post('/api/settings/users', payload)
}

export function updateSettingUser(payload) {
  return request.put('/api/settings/users', payload)
}

export function removeSettingUser(id) {
  return request.delete('/api/settings/users', { id })
}

export function batchRemoveSettingUsers(ids) {
  return request.post('/api/settings/users/batch-delete', { ids })
}

export function resetSettingUserPassword(id) {
  return request.post('/api/settings/users/reset-password', { id })
}

export function fetchSettingRoleOptions() {
  return request.get('/api/settings/roles/options')
}

export function fetchSettingRoles(params) {
  return request.get('/api/settings/roles', params)
}

export function createSettingRole(payload) {
  return request.post('/api/settings/roles', payload)
}

export function updateSettingRole(payload) {
  return request.put('/api/settings/roles', payload)
}

export function removeSettingRole(id) {
  return request.delete('/api/settings/roles', { id })
}

export function fetchPermissionTree() {
  return request.get('/api/settings/permissions/tree')
}

export function updatePermissionTree(payload) {
  return request.put('/api/settings/permissions/tree', payload)
}

export function fetchRolePermissions(roleId) {
  return request.get('/api/settings/roles/permissions', { roleId })
}

export function updateRolePermissions(payload) {
  return request.put('/api/settings/roles/permissions', payload)
}

export function fetchLoginAudit(params) {
  return request.get('/api/settings/audit-login', params)
}

export function fetchOperationAudit(params) {
  return request.get('/api/settings/audit-operations', params)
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
