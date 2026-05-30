import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import router from '@/router'
import { useAuthStore } from '@/stores/auth'

// 由 router 推导菜单：
// - meta.menu === true 才上菜单
// - meta.parent 用于一级分组 (workbench/query/analysis/warning/basic/device/settings)
// - 一级菜单顺序与图标在 PRIMARY_MENUS 维护
// - 依据登录用户的角色/权限过滤（RBAC）

export const PRIMARY_MENUS = [
  { key: 'workbench', label: '工作台', icon: 'Monitor' },
  { key: 'query', label: '查询', icon: 'Search' },
  { key: 'analysis', label: '分析', icon: 'TrendCharts' },
  { key: 'warning', label: '预警', icon: 'Warning' },
  { key: 'basic', label: '基础信息', icon: 'Files' },
  { key: 'device', label: '设备信息', icon: 'Cpu' },
  { key: 'settings', label: '系统设置', icon: 'Setting' },
]

export const useMenuStore = defineStore('menu', () => {
  const auth = useAuthStore()
  const activePrimary = ref('workbench')

  // 未知身份（无 roleId）不做限制，避免误锁；已知身份按 meta 校验
  function canAccess(meta) {
    if (!meta) return true
    if (auth.roleId == null) return true
    if (meta.requiredRoles && !auth.hasRole(meta.requiredRoles)) return false
    if (meta.requiredPermissions && !auth.hasPermission(meta.requiredPermissions)) return false
    return true
  }

  function flattenMenuRoutes(routes, acc = []) {
    routes.forEach((r) => {
      if (r.meta?.menu) acc.push(r)
      if (r.children?.length) flattenMenuRoutes(r.children, acc)
    })
    return acc
  }

  const allMenuRoutes = computed(() => flattenMenuRoutes(router.options.routes))

  function secondaryMenusOf(primaryKey) {
    return allMenuRoutes.value
      .filter((r) => r.meta?.parent === primaryKey && canAccess(r.meta))
      .map((r) => ({ path: r.path, title: r.meta?.title, icon: r.meta?.icon }))
  }

  // 仅保留有可见子菜单的一级菜单
  const primaryMenus = computed(() =>
    PRIMARY_MENUS.filter((m) => secondaryMenusOf(m.key).length > 0),
  )

  function setActivePrimary(key) {
    activePrimary.value = key
  }

  function resolvePrimaryFromPath(path) {
    const match = allMenuRoutes.value.find((r) => path === r.path || path.startsWith(r.path + '/'))
    return match?.meta?.parent || null
  }

  return { activePrimary, primaryMenus, secondaryMenusOf, setActivePrimary, resolvePrimaryFromPath }
})
