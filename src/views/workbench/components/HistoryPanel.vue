<script setup>
import { useRouter } from 'vue-router'

const props = defineProps({
  title: { type: String, default: '历史消息' },
  category: { type: String, required: true },
  history: { type: Array, default: () => [] },
})

const router = useRouter()
function gotoMore() {
  router.push({ path: '/warning/history', query: { category: props.category } })
}
</script>

<template>
  <section class="history-panel">
    <header class="head">
      <span class="title">{{ title }}</span>
      <button class="more" @click="gotoMore">更多</button>
    </header>
    <ul class="list">
      <li v-for="(h, i) in history.slice(0, 6)" :key="h.id || i">
        <span class="loc">{{ h.location || h.bed }}</span>
        <span class="name" v-if="h.elderName">{{ h.elderName }}</span>
        <span class="type">{{ h.typeLabel }}</span>
        <span class="time">{{ h.timeText || '2026-02-13  23:09:23' }}</span>
      </li>
    </ul>
  </section>
</template>

<style lang="scss" scoped>
.history-panel {
  width: min(500px, 100%);
  min-width: 0;
  height: 300px;
  background: #fff;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  box-shadow: var(--shadow-card);
}
.head {
  height: 56px;
  border-bottom: 1px solid #e5e6eb;
  padding: 0 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  .title { font-size: 16px; color: #1e273a; font-weight: 500; }
  .more {
    border: none; background: transparent; cursor: pointer;
    color: #2f54eb; font-size: 14px;
    &:hover { text-decoration: underline; }
  }
}
.list {
  list-style: none; margin: 0; padding: 10px 20px 12px;
  flex: 1; overflow-y: auto;
  li {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 14px;
    line-height: 28px;
    color: #1e273a;
    .loc, .name, .type { white-space: nowrap; }
    .name { color: #1e273a; }
    .type { color: #1e273a; }
    .time { margin-left: auto; color: #677280; }
  }
}
</style>
