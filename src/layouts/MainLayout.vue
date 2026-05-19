<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import TopNav from '@/components/layout/TopNav.vue'
import Sidebar from '@/components/layout/Sidebar.vue'
import BreadcrumbTabs from '@/components/layout/BreadcrumbTabs.vue'

const route = useRoute()
const hideSidebar = computed(() => !!route.meta?.hideSidebar)
const hideTabs = computed(() => !!route.meta?.hideTabs)
</script>

<template>
  <div class="layout">
    <TopNav />
    <div class="body">
      <Sidebar v-if="!hideSidebar" />
      <div class="main">
        <BreadcrumbTabs v-if="!hideTabs" />
        <div class="content u-scrollbar" :class="{ 'no-padding': hideSidebar && hideTabs }">
          <router-view v-slot="{ Component, route: r }">
            <transition name="fade" mode="out-in">
              <component :is="Component" :key="r.fullPath" />
            </transition>
          </router-view>
        </div>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.layout {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background: var(--c-bg);
}
.body { flex: 1; display: flex; overflow: hidden; }
.main { flex: 1; display: flex; flex-direction: column; overflow: hidden; }
.content {
  flex: 1;
  overflow: auto;
  padding: 16px;
  &.no-padding { padding: 0; }
}
</style>
