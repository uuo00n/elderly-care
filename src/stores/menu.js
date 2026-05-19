import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import router from '@/router'

// 由 router 推导菜单：
// - meta.menu === true 才上菜单
// - meta.parent 用于一级分组 (workbench/query/analysis/warning/basic/device/settings)
// - 一级菜单顺序与图标在 PRIMARY_MENUS 维护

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
  const activePrimary = ref('workbench')

  function flattenMenuRoutes(routes, acc = []) {
    routes.forEach((r) => {
      if (r.meta?.menu) acc.push(r)
      if (r.children?.length) flattenMenuRoutes(r.children, acc)
    })
    return acc
  }

  const allMenuRoutes = computed(() => flattenMenuRoutes(router.options.routes))

  const primaryMenus = computed(() => PRIMARY_MENUS)

  function secondaryMenusOf(primaryKey) {
    return allMenuRoutes.value
      .filter((r) => r.meta?.parent === primaryKey)
      .map((r) => ({ path: r.path, title: r.meta?.title, icon: r.meta?.icon }))
  }

  function setActivePrimary(key) {
    activePrimary.value = key
  }

  function resolvePrimaryFromPath(path) {
    const match = allMenuRoutes.value.find((r) => path === r.path || path.startsWith(r.path + '/'))
    return match?.meta?.parent || null
  }

  return { activePrimary, primaryMenus, secondaryMenusOf, setActivePrimary, resolvePrimaryFromPath }
})
