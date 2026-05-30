import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import {
  login as loginApi,
  logout as logoutApi,
  register as registerApi,
  currentUser as currentUserApi,
} from '@/api/auth'
import { storage } from '@/utils/storage'
import { getRolePermissions, getRoleName, resolveRoleId } from '@/utils/permissions'

export const useAuthStore = defineStore(
  'auth',
  () => {
    const token = ref(storage.get('token') || '')
    const user = ref(storage.get('user') || null)
    const roleId = ref(storage.get('roleId') || null)
    const permissions = ref(storage.get('permissions') || [])

    const isLogged = computed(() => !!token.value)
    // 展示用角色名（未知时返回空串，便于上层兜底）
    const role = computed(() => (roleId.value ? getRoleName(roleId.value) : ''))

    // 是否拥有权限：空要求恒为 true；数组为“任一满足”
    function hasPermission(permission) {
      if (!permission) return true
      if (Array.isArray(permission)) return permission.some((p) => permissions.value.includes(p))
      return permissions.value.includes(permission)
    }
    // 是否拥有角色：空要求恒为 true；数组为“任一满足”
    function hasRole(roleReq) {
      if (roleReq == null) return true
      if (Array.isArray(roleReq)) return roleReq.includes(roleId.value)
      return roleId.value === roleReq
    }

    function applyIdentity(data = {}) {
      const u = data.userVO || data.user || data.data?.userVO || data.data?.user || user.value || null
      const rid = resolveRoleId(
        data.roleId ?? data.data?.roleId ?? u?.roleId ?? data.role ?? data.data?.role ?? u?.role ?? u?.roles,
      )
      const perms = data.permissions ?? data.data?.permissions ?? u?.permissions ?? null

      user.value = u
      roleId.value = rid
      // 后端未下发权限时，按角色本地推导，保证菜单/按钮可用
      permissions.value = Array.isArray(perms) && perms.length ? perms : getRolePermissions(rid)

      storage.set('user', user.value)
      storage.set('roleId', roleId.value)
      storage.set('permissions', permissions.value)
    }

    async function login(form) {
      const data = await loginApi(form)
      const tk = data.token || data.tokenValue || data.data?.token || data.data?.tokenValue || ''
      token.value = tk
      storage.set('token', tk) // request.js 拦截器从 storage 读取 token
      applyIdentity(data)
      return data
    }

    async function register(form) {
      return registerApi(form)
    }

    // 拉取当前用户信息（GET /api/auth/me），刷新身份与权限
    async function fetchUserInfo() {
      try {
        const me = await currentUserApi()
        if (me) {
          user.value = { ...(user.value || {}), ...me }
          if (me.roleId != null || me.role != null) {
            roleId.value = resolveRoleId(me.roleId ?? me.role)
          }
          const perms = me.permissions
          permissions.value = Array.isArray(perms) && perms.length ? perms : getRolePermissions(roleId.value)
          storage.set('user', user.value)
          storage.set('roleId', roleId.value)
          storage.set('permissions', permissions.value)
        }
        return me
      } catch {
        return null
      }
    }

    async function logout() {
      try {
        await logoutApi()
      } catch {
        /* 始终清理本地登录态 */
      }
      token.value = ''
      user.value = null
      roleId.value = null
      permissions.value = []
      storage.remove('token')
      storage.remove('user')
      storage.remove('roleId')
      storage.remove('permissions')
    }

    return {
      token, user, roleId, permissions,
      isLogged, role,
      hasPermission, hasRole,
      login, register, fetchUserInfo, logout,
    }
  },
  {
    persist: {
      key: 'ec_auth',
      paths: ['token', 'user', 'roleId', 'permissions'],
    },
  },
)
