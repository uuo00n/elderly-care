<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Bell, ArrowDown, SwitchButton, User as UserIcon } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { useMenuStore } from '@/stores/menu'
import { ElMessageBox } from 'element-plus'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()
const menu = useMenuStore()

const activePrimary = computed(() => menu.resolvePrimaryFromPath(route.path) || menu.activePrimary)
const avatarUrl = computed(() => (
  auth.user?.avatar ||
  auth.user?.avatarUrl ||
  auth.user?.headImg ||
  auth.user?.photo ||
  auth.user?.profilePicture ||
  ''
))

function gotoPrimary(key) {
  menu.setActivePrimary(key)
  const first = menu.secondaryMenusOf(key)[0]
  if (first) router.push(first.path)
  else if (key === 'workbench') router.push('/workbench')
}

async function handleLogout() {
  await ElMessageBox.confirm('确认退出登录？', '提示', { type: 'warning' })
  await auth.logout()
  router.replace('/login')
}

function onCommand(cmd) {
  if (cmd === 'profile') router.push('/profile')
  else if (cmd === 'logout') handleLogout()
}
</script>

<template>
  <header class="topnav">
    <div class="brand">
      <img src="@/assets/logo.svg" class="logo" alt="logo" />
      <span class="name">颐养智善智慧养老</span>
    </div>
    <nav class="primary">
      <button
        v-for="m in menu.primaryMenus"
        :key="m.key"
        class="item"
        :class="{ active: activePrimary === m.key }"
        @click="gotoPrimary(m.key)"
      >
        {{ m.label }}
      </button>
    </nav>
    <div class="right">
      <div class="bell-wrap">
        <el-icon :size="18"><Bell /></el-icon>
        <span class="dot" />
      </div>
      <el-dropdown trigger="click" @command="onCommand">
        <div class="user">
          <el-avatar :size="32" class="avatar" :src="avatarUrl">
            {{ (auth.user?.name || auth.user?.username || '管')[0] }}
          </el-avatar>
          <span class="role">{{ auth.role || '管理员' }}</span>
          <el-icon :size="12"><ArrowDown /></el-icon>
        </div>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item :icon="UserIcon" command="profile">个人中心</el-dropdown-item>
            <el-dropdown-item :icon="SwitchButton" divided command="logout">退出登录</el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
    </div>
  </header>
</template>

<style lang="scss" scoped>
.topnav {
  height: var(--h-header);
  background: #2f54eb;
  color: #fff;
  display: flex;
  align-items: center;
  padding: 0 24px 0 16px;
  position: relative;
  z-index: 10;
}
.brand {
  display: flex; align-items: center; gap: 10px;
  min-width: 281px;
  flex-shrink: 0;
  .logo { width: 28px; height: 28px; }
  .name {
    font-size: 24px; font-weight: 600; color: #fff; letter-spacing: 0.5px;
  }
}
.primary {
  flex: 1;
  min-width: 0;
  display: flex;
  justify-content: flex-start;
  gap: 0;
  height: 100%;
  margin-left: 32px;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;

  &::-webkit-scrollbar {
    display: none;
  }
}
.item {
  height: 100%;
  flex: 0 0 140px;
  min-width: 140px;
  padding: 0 16px;
  background: transparent;
  border: none;
  color: rgba(255,255,255,0.85);
  font-size: 14px;
  cursor: pointer;
  border-radius: 0;
  transition: background 0.15s;
  &:hover { color: #fff; background: rgba(255,255,255,0.08); }
  &.active {
    color: #fff;
    background: #456aff;
    font-weight: 500;
  }
}
.right { display: flex; align-items: center; flex-shrink: 0; gap: 16px; }
.bell-wrap {
  position: relative; display: flex; align-items: center; cursor: pointer;
  color: #fff;
  .dot {
    position: absolute; top: -2px; right: -2px;
    width: 4px; height: 4px; border-radius: 50%;
    background: #ff2c2c;
  }
}
.user {
  display: flex; align-items: center; gap: 8px;
  cursor: pointer; padding: 4px 8px; border-radius: 4px;
  &:hover { background: rgba(255,255,255,0.1); }
  .avatar { background: rgba(255,255,255,0.3); color: #fff; font-weight: 500; font-size: 14px; }
  .role { color: #fff; font-size: 14px; }
}
</style>
