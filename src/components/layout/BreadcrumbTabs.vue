<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Close } from '@element-plus/icons-vue'
import { useAppStore } from '@/stores/app'

const app = useAppStore()
const route = useRoute()
const router = useRouter()

watch(
  () => route.fullPath,
  (path) => {
    if (route.meta?.public) return
    app.addTab({ path, title: route.meta?.title || path })
  },
  { immediate: true }
)

const ctxMenu = ref({ visible: false, x: 0, y: 0, path: '' })

function onTabClick(path) {
  if (path !== route.path) router.push(path)
}

function onCloseTab(path) {
  const isActive = path === route.path
  app.closeTab(path)
  if (isActive) {
    const last = app.tabs[app.tabs.length - 1]
    router.push(last.path)
  }
}

function onContextMenu(e, path) {
  e.preventDefault()
  ctxMenu.value = { visible: true, x: e.clientX, y: e.clientY, path }
}

function closeCtx() {
  ctxMenu.value.visible = false
}

function ctxAction(act) {
  const path = ctxMenu.value.path
  const isActive = path === route.path
  switch (act) {
    case 'close':
      app.closeTab(path)
      if (isActive) router.push(app.tabs[app.tabs.length - 1].path)
      break
    case 'others':
      app.closeOthers(path)
      if (!isActive) router.push(path)
      break
    case 'left':
      app.closeLeft(path)
      break
    case 'right':
      app.closeRight(path)
      if (!app.tabs.find((t) => t.path === route.path)) router.push(path)
      break
    case 'all':
      app.closeAll()
      router.push('/workbench')
      break
  }
  closeCtx()
}

onMounted(() => document.addEventListener('click', closeCtx))
onBeforeUnmount(() => document.removeEventListener('click', closeCtx))
</script>

<template>
  <div class="tabs">
    <div class="tabs-scroll u-scrollbar">
      <div
        v-for="t in app.tabs"
        :key="t.path"
        class="tab"
        :class="{ active: route.path === t.path }"
        @click="onTabClick(t.path)"
        @contextmenu="onContextMenu($event, t.path)"
      >
        <span>{{ t.title }}</span>
        <el-icon
          v-if="t.closable !== false"
          class="close"
          @click.stop="onCloseTab(t.path)"
        >
          <Close />
        </el-icon>
      </div>
    </div>

    <ul
      v-if="ctxMenu.visible"
      class="ctx-menu"
      :style="{ left: ctxMenu.x + 'px', top: ctxMenu.y + 'px' }"
    >
      <li @click="ctxAction('close')">关闭当前</li>
      <li @click="ctxAction('others')">关闭其他</li>
      <li @click="ctxAction('left')">关闭左侧</li>
      <li @click="ctxAction('right')">关闭右侧</li>
      <li class="danger" @click="ctxAction('all')">全部关闭</li>
    </ul>
  </div>
</template>

<style lang="scss" scoped>
.tabs {
  height: var(--h-tabs);
  background: #fff;
  border-bottom: 1px solid #e6ecf2;
  display: flex;
  align-items: center;
  padding: 0 12px;
  position: relative;
}
.tabs-scroll { display: flex; gap: 4px; overflow-x: auto; flex: 1; }
.tab {
  height: 28px;
  padding: 0 12px;
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #364560;
  background: #f2f3f5;
  border-radius: var(--radius-control);
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s, color 0.15s;
  &:hover { background: #e6ecf2; }
  &.active {
    background: #2f54eb;
    color: #fff;
    .close { color: #fff; }
  }
  .close {
    border-radius: 50%;
    padding: 1px;
    font-size: 10px;
    color: #677280;
    &:hover { background: rgba(255,255,255,0.3); }
  }
}
.ctx-menu {
  position: fixed;
  background: #fff;
  border: 1px solid #e6ecf2;
  border-radius: 4px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  padding: 4px 0;
  list-style: none;
  margin: 0;
  z-index: 2000;
  min-width: 120px;
  li {
    padding: 6px 12px;
    font-size: 13px;
    cursor: pointer;
    &:hover { background: #f0f5ff; color: #2f54eb; }
    &.danger:hover { background: #fef0f0; color: #ff3b4a; }
  }
}
</style>
