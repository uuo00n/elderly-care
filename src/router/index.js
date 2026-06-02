import { createRouter, createWebHistory, START_LOCATION } from 'vue-router'
import { ElMessage } from 'element-plus'
import { storage } from '@/utils/storage'
import { useAuthStore } from '@/stores/auth'

const MainLayout = () => import('@/layouts/MainLayout.vue')
// 业务路由 meta:
// title  标签栏 / 浏览器标题
// parent 一级菜单 key (workbench/query/analysis/warning/basic/device/settings)
// icon   element-plus 图标名
// menu   是否进入菜单（默认 true）
// requiresAuth 默认 true
// requiredRoles / requiredPermissions  访问所需角色/权限（RBAC）

const businessRoutes = [
  {
    path: '/workbench',
    component: () => import('@/views/workbench/Workbench.vue'),
    meta: { title: '工作台', parent: 'workbench', icon: 'Monitor', menu: true, hideSidebar: true, hideTabs: true, requiredRoles: [1, 3, 4, 5, 6, 7] },
  },
  {
    path: '/query/realtime-vitals',
    component: () => import('@/views/query/RealtimeVitals.vue'),
    meta: { title: '实时全景查询', parent: 'query', icon: 'Aim', menu: true, requiredRoles: [1, 3, 4, 5, 6, 7] },
  },
  {
    path: '/query/realtime-environment',
    component: () => import('@/views/query/RealtimeEnvironment.vue'),
    meta: { title: '基础查询', parent: 'query', icon: 'Search', menu: true, requiredRoles: [1, 3, 4, 5, 6, 7] },
  },
  {
    path: '/analysis/realtime-dashboard',
    component: () => import('@/views/analysis/AnalysisDashboard.vue'),
    props: { type: 'realtime' },
    meta: { title: '实时 Dashboard', parent: 'analysis', icon: 'DataLine', menu: true, requiredRoles: [1, 3, 4, 5, 6, 7], requiredPermissions: ['analysis:view'] },
  },
  {
    path: '/analysis/offline-dashboard',
    component: () => import('@/views/analysis/AnalysisDashboard.vue'),
    props: { type: 'offline' },
    meta: { title: '离线分析 Dashboard', parent: 'analysis', icon: 'DataAnalysis', menu: true, requiredRoles: [1, 4, 5], requiredPermissions: ['analysis:view'] },
  },
  {
    path: '/warning/rules',
    component: () => import('@/views/warning/WarningRules.vue'),
    meta: { title: '预警规则设置', parent: 'warning', icon: 'AlarmClock', menu: true, requiredRoles: [1, 3, 4], requiredPermissions: ['warning:manage'] },
  },
  {
    path: '/warning/history',
    component: () => import('@/views/warning/WarningHistory.vue'),
    meta: { title: '历史预警', parent: 'warning', icon: 'Document', menu: true, requiredRoles: [1, 3, 4, 5, 6, 7], requiredPermissions: ['warning:view'] },
  },
  {
    path: '/basic/room-management',
    component: () => import('@/views/basic/RoomManagement.vue'),
    meta: { title: '房间管理', parent: 'basic', icon: 'House', menu: true, requiredRoles: [1] },
  },
  {
    path: '/basic/bed-management',
    component: () => import('@/views/basic/BedManagement.vue'),
    meta: { title: '床位管理', parent: 'basic', icon: 'Box', menu: true, requiredRoles: [1] },
  },
  {
    path: '/basic/elder-management',
    component: () => import('@/views/basic/ElderManagement.vue'),
    meta: { title: '老人信息', parent: 'basic', icon: 'User', menu: true, requiredRoles: [1, 3, 4, 5, 6], requiredPermissions: ['elder:view'] },
  },
  {
    path: '/basic/staff-management',
    component: () => import('@/views/basic/StaffManagement.vue'),
    meta: { title: '工作人员', parent: 'basic', icon: 'UserFilled', menu: true, requiredRoles: [1] },
  },
  {
    path: '/device/wearables',
    component: () => import('@/views/device/Wearables.vue'),
    meta: { title: '健康手环管理', parent: 'device', icon: 'Watch', menu: true, requiredRoles: [1, 4, 8], requiredPermissions: ['device:view'] },
  },
  {
    path: '/device/environment-sensors',
    component: () => import('@/views/device/EnvironmentSensors.vue'),
    meta: { title: '环境检测管理', parent: 'device', icon: 'Sunny', menu: true, requiredRoles: [1, 4, 8], requiredPermissions: ['device:view'] },
  },
  {
    path: '/device/fall-detection',
    component: () => import('@/views/device/FallDetection.vue'),
    meta: { title: '跌倒雷达管理', parent: 'device', icon: 'WarnTriangleFilled', menu: true, requiredRoles: [1, 4, 8], requiredPermissions: ['device:view'] },
  },
  {
    path: '/device/location-sensors',
    component: () => import('@/views/device/LocationSensors.vue'),
    meta: { title: '定位基站管理', parent: 'device', icon: 'Location', menu: true, requiredRoles: [1, 4, 8], requiredPermissions: ['device:view'] },
  },
  {
    path: '/device/bindings',
    component: () => import('@/views/device/BluetoothGateways.vue'),
    meta: { title: '蓝牙网关管理', parent: 'device', icon: 'Connection', menu: true, requiredRoles: [1, 4, 8], requiredPermissions: ['device:view'] },
  },
  {
    path: '/settings/users',
    component: () => import('@/views/settings/Users.vue'),
    meta: { title: '用户管理', parent: 'settings', icon: 'Avatar', menu: true, requiredRoles: [1], requiredPermissions: ['user:view'] },
  },
  {
    path: '/settings/roles',
    component: () => import('@/views/settings/Roles.vue'),
    meta: { title: '角色分配', parent: 'settings', icon: 'UserFilled', menu: true, requiredRoles: [1], requiredPermissions: ['role:assign'] },
  },
  {
    path: '/settings/permissions',
    component: () => import('@/views/settings/Permissions.vue'),
    meta: { title: '权限管理', parent: 'settings', icon: 'Lock', menu: true, requiredRoles: [1], requiredPermissions: ['permission:manage'] },
  },
  {
    path: '/settings/audit-login',
    component: () => import('@/views/settings/AuditLogin.vue'),
    meta: { title: '用户登录审计', parent: 'settings', icon: 'Key', menu: true, requiredRoles: [1, 4], requiredPermissions: ['audit:view'] },
  },
  {
    path: '/settings/audit-operations',
    component: () => import('@/views/settings/AuditOperations.vue'),
    meta: { title: '系统操作审计', parent: 'settings', icon: 'EditPen', menu: true, requiredRoles: [1, 4], requiredPermissions: ['audit:view'] },
  },
  {
    path: '/profile',
    component: () => import('@/views/profile/ProfileCenter.vue'),
    meta: { title: '个人中心', menu: false },
  },
]

const routes = [
  { path: '/', redirect: '/welcome' },
  {
    path: '/welcome',
    component: () => import('@/views/public/Welcome.vue'),
    meta: { title: '欢迎', public: true },
  },
  {
    path: '/login',
    component: () => import('@/views/public/Login.vue'),
    meta: { title: '登录', public: true },
  },
  {
    path: '/register',
    component: () => import('@/views/public/Register.vue'),
    meta: { title: '注册', public: true },
  },
  {
    path: '/errors/:code',
    component: () => import('@/views/public/ErrorPage.vue'),
    meta: { title: '出错了', public: true },
  },
  {
    path: '/',
    component: MainLayout,
    children: businessRoutes,
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/errors/404',
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior() {
    return { top: 0 }
  },
})

router.beforeEach((to, from) => {
  const isPublic = to.matched.some((r) => r.meta?.public)
  const token = storage.get('token')

  if (!isPublic && !token) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }

  // 已登录：按 meta 做角色/权限校验（仅在身份已知时）
  if (!isPublic && token) {
    const auth = useAuthStore()
    if (auth.roleId != null) {
      const roleReq = to.meta?.requiredRoles
      const permReq = to.meta?.requiredPermissions
      const blocked =
        (roleReq && !auth.hasRole(roleReq)) || (permReq && !auth.hasPermission(permReq))
      if (blocked) {
        ElMessage.warning('您当前用户无权访问该界面')
        // 首次进入被拦截 → 跳 403；应用内跳转被拦截 → 停留当前页
        return from === START_LOCATION ? { path: '/errors/403' } : false
      }
    }
  }

  if (to.meta?.title) {
    document.title = `${to.meta.title} · ${import.meta.env.VITE_APP_TITLE || '颐养智善智慧养老'}`
  }
})

export default router
