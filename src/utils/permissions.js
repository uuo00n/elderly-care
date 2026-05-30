// 权限与角色定义（迁移自 elderlycare-front/src/utils/permissions.js）
// 与后端 role 表一致：roleId 1-8

export const PERMISSIONS = {
  USER_VIEW: 'user:view',
  USER_CREATE: 'user:create',
  USER_EDIT: 'user:edit',
  USER_DELETE: 'user:delete',
  USER_MANAGE: 'user:manage',
  ROLE_VIEW: 'role:view',
  ROLE_CREATE: 'role:create',
  ROLE_EDIT: 'role:edit',
  ROLE_DELETE: 'role:delete',
  ROLE_ASSIGN: 'role:assign',
  PERMISSION_VIEW: 'permission:view',
  PERMISSION_MANAGE: 'permission:manage',
  AUDIT_VIEW: 'audit:view',
  AUDIT_EXPORT: 'audit:export',
  ELDER_VIEW: 'elder:view',
  ELDER_CREATE: 'elder:create',
  ELDER_EDIT: 'elder:edit',
  ELDER_DELETE: 'elder:delete',
  DEVICE_VIEW: 'device:view',
  DEVICE_MANAGE: 'device:manage',
  DEVICE_BIND: 'device:bind',
  WARNING_VIEW: 'warning:view',
  WARNING_MANAGE: 'warning:manage',
  ANALYSIS_VIEW: 'analysis:view',
  ANALYSIS_EXPORT: 'analysis:export',
}

export const ROLES = {
  ADMIN: 1, // 系统管理员
  ELDER: 2, // 老人
  STAFF: 3, // 工作人员
  OPERATOR: 4, // 运营管理员
  MANAGER: 5, // 管理人员
  MEDICAL_STAFF: 6, // 医护人员
  NURSE: 7, // 护理人员
  EQUIPMENT_MAINTENANCE: 8, // 设备维护人员
}

export const ROLE_NAMES = {
  1: '系统管理员',
  2: '老人',
  3: '工作人员',
  4: '运营管理员',
  5: '管理人员',
  6: '医护人员',
  7: '护理人员',
  8: '设备维护人员',
}

// 后端可能返回字符串角色名，统一映射为 roleId
const ROLE_KEY_TO_ID = {
  ADMIN: 1,
  ELDER: 2,
  STAFF: 3,
  OPERATOR: 4,
  MANAGER: 5,
  MEDICAL_STAFF: 6,
  MEDICAL: 6,
  NURSE: 7,
  EQUIPMENT_MAINTENANCE: 8,
  EQUIPMENT: 8,
}

const P = PERMISSIONS

export const ROLE_PERMISSIONS = {
  [ROLES.ADMIN]: [
    P.USER_VIEW, P.USER_CREATE, P.USER_EDIT, P.USER_DELETE, P.USER_MANAGE,
    P.ROLE_VIEW, P.ROLE_CREATE, P.ROLE_EDIT, P.ROLE_DELETE, P.ROLE_ASSIGN,
    P.PERMISSION_VIEW, P.PERMISSION_MANAGE,
    P.AUDIT_VIEW, P.AUDIT_EXPORT,
    P.ELDER_VIEW, P.ELDER_CREATE, P.ELDER_EDIT, P.ELDER_DELETE,
    P.DEVICE_VIEW, P.DEVICE_MANAGE, P.DEVICE_BIND,
    P.WARNING_VIEW, P.WARNING_MANAGE,
    P.ANALYSIS_VIEW, P.ANALYSIS_EXPORT,
  ],
  [ROLES.ELDER]: [P.ELDER_VIEW, P.DEVICE_VIEW, P.WARNING_VIEW, P.ANALYSIS_VIEW],
  [ROLES.STAFF]: [P.ELDER_VIEW, P.ELDER_EDIT, P.DEVICE_VIEW, P.WARNING_VIEW, P.WARNING_MANAGE, P.ANALYSIS_VIEW],
  [ROLES.OPERATOR]: [P.USER_VIEW, P.ELDER_VIEW, P.DEVICE_VIEW, P.DEVICE_MANAGE, P.WARNING_VIEW, P.WARNING_MANAGE, P.ANALYSIS_VIEW],
  [ROLES.MANAGER]: [P.USER_VIEW, P.ELDER_VIEW, P.ELDER_EDIT, P.DEVICE_VIEW, P.WARNING_VIEW, P.WARNING_MANAGE, P.ANALYSIS_VIEW, P.AUDIT_VIEW],
  [ROLES.MEDICAL_STAFF]: [P.ELDER_VIEW, P.ELDER_EDIT, P.DEVICE_VIEW, P.WARNING_VIEW, P.WARNING_MANAGE, P.ANALYSIS_VIEW],
  [ROLES.NURSE]: [P.ELDER_VIEW, P.WARNING_VIEW, P.WARNING_MANAGE, P.ANALYSIS_VIEW],
  [ROLES.EQUIPMENT_MAINTENANCE]: [P.DEVICE_VIEW, P.DEVICE_MANAGE, P.DEVICE_BIND, P.WARNING_VIEW],
}

export function getRolePermissions(roleId) {
  return ROLE_PERMISSIONS[roleId] || []
}

export function getRoleName(roleId) {
  return ROLE_NAMES[roleId] || '未知角色'
}

// 把后端返回的角色（数字 / 字符串 / 数组）解析为 roleId
export function resolveRoleId(roleRaw) {
  if (roleRaw == null) return null
  const one = Array.isArray(roleRaw) ? roleRaw[0] : roleRaw
  if (one == null) return null
  if (typeof one === 'number') return one
  const n = Number(one)
  if (Number.isFinite(n) && String(one).trim() !== '') return n
  return ROLE_KEY_TO_ID[String(one).trim().toUpperCase()] ?? null
}

export function checkPermission(permission, userPermissions) {
  if (!permission) return true
  if (!userPermissions || userPermissions.length === 0) return false
  if (Array.isArray(permission)) return permission.some((p) => userPermissions.includes(p))
  return userPermissions.includes(permission)
}

export function checkRole(role, userRole) {
  if (!role && role !== 0) return true
  if (!userRole) return false
  if (Array.isArray(role)) return role.includes(userRole)
  return userRole === role
}
