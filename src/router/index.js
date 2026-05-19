import { createRouter, createWebHistory } from 'vue-router'
import { storage } from '@/utils/storage'

const MainLayout = () => import('@/layouts/MainLayout.vue')
// 业务路由 meta:
// title  标签栏 / 浏览器标题
// parent 一级菜单 key (workbench/query/analysis/warning/basic/device/settings)
// icon   element-plus 图标名
// menu   是否进入菜单（默认 true）
// requiresAuth 默认 true

const businessRoutes = [
  {
    path: '/workbench',
    component: () => import('@/views/workbench/Workbench.vue'),
    meta: { title: '工作台', parent: 'workbench', icon: 'Monitor', menu: true, hideSidebar: true, hideTabs: true },
  },
  {
    path: '/query/realtime-vitals',
    component: () => import('@/views/query/RealtimeVitals.vue'),
    meta: { title: '实时全景查询', parent: 'query', icon: 'Aim', menu: true },
  },
  {
    path: '/query/realtime-environment',
    component: () => import('@/views/query/RealtimeEnvironment.vue'),
    meta: { title: '基础查询', parent: 'query', icon: 'Search', menu: true },
  },
  {
    path: '/analysis/realtime-dashboard',
    component: () => import('@/views/analysis/AnalysisDashboard.vue'),
    props: { type: 'realtime' },
    meta: { title: '实时 Dashboard', parent: 'analysis', icon: 'DataLine', menu: true },
  },
  {
    path: '/analysis/offline-dashboard',
    component: () => import('@/views/analysis/AnalysisDashboard.vue'),
    props: { type: 'offline' },
    meta: { title: '离线分析 Dashboard', parent: 'analysis', icon: 'DataAnalysis', menu: true },
  },
  {
    path: '/warning/rules',
    component: () => import('@/views/warning/WarningRules.vue'),
    meta: { title: '预警规则设置', parent: 'warning', icon: 'AlarmClock', menu: true },
  },
  {
    path: '/warning/history',
    component: () => import('@/views/warning/WarningHistory.vue'),
    meta: { title: '历史预警', parent: 'warning', icon: 'Document', menu: true },
  },
  {
    path: '/basic/room-management',
    component: () => import('@/views/basic/RoomManagement.vue'),
    meta: { title: '房间管理', parent: 'basic', icon: 'House', menu: true },
  },
  {
    path: '/basic/bed-management',
    component: () => import('@/views/basic/BedManagement.vue'),
    meta: { title: '床位管理', parent: 'basic', icon: 'Box', menu: true },
  },
  {
    path: '/basic/elder-management',
    component: () => import('@/views/basic/ElderManagement.vue'),
    meta: { title: '老人信息', parent: 'basic', icon: 'User', menu: true },
  },
  {
    path: '/basic/staff-management',
    component: () => import('@/views/basic/StaffManagement.vue'),
    meta: { title: '工作人员', parent: 'basic', icon: 'UserFilled', menu: true },
  },
  {
    path: '/device/wearables',
    component: () => import('@/views/device/Wearables.vue'),
    meta: { title: '健康手环管理', parent: 'device', icon: 'Watch', menu: true },
  },
  {
    path: '/device/environment-sensors',
    component: () => import('@/views/device/EnvironmentSensors.vue'),
    meta: { title: '环境检测管理', parent: 'device', icon: 'Sunny', menu: true },
  },
  {
    path: '/device/fall-detection',
    component: () => import('@/views/device/FallDetection.vue'),
    meta: { title: '跌倒雷达管理', parent: 'device', icon: 'WarnTriangleFilled', menu: true },
  },
  {
    path: '/device/location-sensors',
    component: () => import('@/views/device/LocationSensors.vue'),
    meta: { title: '定位基站管理', parent: 'device', icon: 'Location', menu: true },
  },
  {
    path: '/device/bindings',
    component: () => import('@/views/device/BluetoothGateways.vue'),
    meta: { title: '蓝牙网关管理', parent: 'device', icon: 'Connection', menu: true },
  },
  {
    path: '/settings/users',
    component: () => import('@/views/settings/Users.vue'),
    meta: { title: '用户管理', parent: 'settings', icon: 'Avatar', menu: true },
  },
  {
    path: '/settings/roles',
    component: () => import('@/views/settings/Roles.vue'),
    meta: { title: '角色分配', parent: 'settings', icon: 'UserFilled', menu: true },
  },
  {
    path: '/settings/permissions',
    component: () => import('@/views/settings/Permissions.vue'),
    meta: { title: '权限管理', parent: 'settings', icon: 'Lock', menu: true },
  },
  {
    path: '/settings/audit-login',
    component: () => import('@/views/settings/AuditLogin.vue'),
    meta: { title: '用户登录审计', parent: 'settings', icon: 'Key', menu: true },
  },
  {
    path: '/settings/audit-operations',
    component: () => import('@/views/settings/AuditOperations.vue'),
    meta: { title: '系统操作审计', parent: 'settings', icon: 'EditPen', menu: true },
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

router.beforeEach((to) => {
  const isPublic = to.matched.some((r) => r.meta?.public)
  const token = storage.get('token')
  if (!isPublic && !token) {
    return { path: '/login', query: { redirect: to.fullPath } }
  }
  if (to.meta?.title) {
    document.title = `${to.meta.title} · ${import.meta.env.VITE_APP_TITLE || '颐养智善智慧养老'}`
  }
})

export default router
