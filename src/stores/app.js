import { defineStore } from 'pinia'
import { ref } from 'vue'

const FIXED_TABS = [{ path: '/workbench', title: '工作台', closable: false }]

export const useAppStore = defineStore(
  'app',
  () => {
    const sidebarCollapsed = ref(false)
    const tabs = ref([...FIXED_TABS])

    function toggleSidebar() {
      sidebarCollapsed.value = !sidebarCollapsed.value
    }

    function addTab(tab) {
      if (!tab || !tab.path) return
      if (tabs.value.find((t) => t.path === tab.path)) return
      tabs.value.push({ path: tab.path, title: tab.title || tab.path, closable: tab.closable !== false })
    }

    function closeTab(path) {
      tabs.value = tabs.value.filter((t) => t.path !== path || t.closable === false)
    }

    function closeOthers(path) {
      tabs.value = tabs.value.filter((t) => t.path === path || t.closable === false)
    }

    function closeLeft(path) {
      const idx = tabs.value.findIndex((t) => t.path === path)
      if (idx < 0) return
      tabs.value = tabs.value.filter((t, i) => i >= idx || t.closable === false)
    }

    function closeRight(path) {
      const idx = tabs.value.findIndex((t) => t.path === path)
      if (idx < 0) return
      tabs.value = tabs.value.filter((t, i) => i <= idx || t.closable === false)
    }

    function closeAll() {
      tabs.value = [...FIXED_TABS]
    }

    return {
      sidebarCollapsed,
      tabs,
      toggleSidebar,
      addTab,
      closeTab,
      closeOthers,
      closeLeft,
      closeRight,
      closeAll,
    }
  },
  {
    persist: {
      key: 'ec_app',
      paths: ['sidebarCollapsed'],
    },
  }
)
