<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Fold, Expand } from '@element-plus/icons-vue'
import * as ElIcons from '@element-plus/icons-vue'
import { useAppStore } from '@/stores/app'
import { useMenuStore } from '@/stores/menu'

const app = useAppStore()
const menu = useMenuStore()
const route = useRoute()
const router = useRouter()

const activePrimary = computed(() => menu.resolvePrimaryFromPath(route.path) || menu.activePrimary)
const activeMeta = computed(() => menu.primaryMenus.find((m) => m.key === activePrimary.value))
const items = computed(() => menu.secondaryMenusOf(activePrimary.value))

function go(path) {
  if (path !== route.path) router.push(path)
}

function resolveIcon(name) {
  return ElIcons[name] || ElIcons.Document
}
</script>

<template>
  <aside class="sidebar" :class="{ collapsed: app.sidebarCollapsed }">
    <header class="primary-head" v-if="!app.sidebarCollapsed && activeMeta">
      <div class="dot">
        <el-icon :size="14" color="#fff"><component :is="resolveIcon(activeMeta.icon || 'Menu')" /></el-icon>
      </div>
      <span class="label">{{ activeMeta.label }}</span>
    </header>

    <ul class="menu">
      <li
        v-for="it in items"
        :key="it.path"
        class="item"
        :class="{ active: route.path === it.path || route.path.startsWith(it.path + '/') }"
        @click="go(it.path)"
      >
        <el-icon :size="16" class="icon">
          <component :is="resolveIcon(it.icon)" />
        </el-icon>
        <span v-if="!app.sidebarCollapsed" class="text">{{ it.title }}</span>
      </li>
    </ul>

    <div class="toggle" @click="app.toggleSidebar()">
      <el-icon><component :is="app.sidebarCollapsed ? Expand : Fold" /></el-icon>
      <span v-if="!app.sidebarCollapsed">收起菜单</span>
    </div>
  </aside>
</template>

<style lang="scss" scoped>
.sidebar {
  width: var(--w-sidebar);
  background: #fff;
  border-right: 1px solid #e6ecf2;
  display: flex;
  flex-direction: column;
  transition: width 0.2s ease;
  &.collapsed { width: var(--w-sidebar-collapsed, 64px); }
}

.primary-head {
  height: 40px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  background: #fff;
  .dot {
    width: 24px; height: 24px; border-radius: 50%;
    background: #005bac;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .label {
    font-size: 16px; color: #1e273a; font-weight: 500;
  }
}

.menu {
  list-style: none;
  margin: 0;
  padding: 4px 0;
  flex: 1;
  overflow-y: auto;
}

.item {
  height: 40px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 20px;
  font-size: 14px;
  color: #364560;
  cursor: pointer;
  user-select: none;
  .icon { color: #677280; }
  &:hover { background: #f2f3f5; }
  &.active {
    color: #2f54eb;
    background: #e6f0ff;
    font-weight: 500;
    .icon { color: #2f54eb; }
  }
}

.sidebar.collapsed .item {
  justify-content: center;
  padding: 0;
}

.toggle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 40px;
  cursor: pointer;
  border-top: 1px solid #e6ecf2;
  color: #677280;
  font-size: 12px;
  &:hover { color: #2f54eb; background: #f2f3f5; }
}
</style>
