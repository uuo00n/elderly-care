<script setup>
import { Clock, More, Warning } from '@element-plus/icons-vue'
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
      <button class="more" @click="gotoMore">
        <span>更多</span>
        <el-icon :size="14"><More /></el-icon>
      </button>
    </header>
    <ul v-if="history.length" class="list">
      <li v-for="(h, i) in history.slice(0, 6)" :key="h.id || i">
        <span class="main" :title="[h.location || h.bed, h.elderName, h.typeLabel].filter(Boolean).join('  ')">
          <el-icon :size="15"><Warning /></el-icon>
          <span class="loc">{{ h.location || h.bed || '暂无数据' }}</span>
          <span class="name" v-if="h.elderName">{{ h.elderName }}</span>
          <span class="type">{{ h.typeLabel || '暂无数据' }}</span>
        </span>
        <span class="time" :title="h.timeText || '暂无数据'">
          <el-icon :size="15"><Clock /></el-icon>
          <span>{{ h.timeText || '暂无数据' }}</span>
        </span>
      </li>
    </ul>
    <el-empty v-else class="empty" description="暂无数据" :image-size="76" />
  </section>
</template>

<style lang="scss" scoped>
.history-panel {
  width: 100%;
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
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 0;
    &:hover { text-decoration: underline; }
  }
}
.list {
  list-style: none; margin: 0; padding: 10px 20px 12px;
  flex: 1; overflow-y: auto;
  li {
    display: flex;
    align-items: center;
    gap: 12px;
    font-size: 14px;
    line-height: 28px;
    color: #1e273a;
    min-width: 0;
    .main {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex: 1 1 auto;
      min-width: 0;
    }
    .loc, .name, .type {
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
      min-width: 0;
    }
    .loc { flex: 1 1 auto; }
    .name { color: #1e273a; }
    .type { color: #1e273a; flex: 0 0 auto; }
    .time {
      display: inline-flex;
      align-items: center;
      justify-content: flex-end;
      gap: 5px;
      flex: 0 0 158px;
      min-width: 0;
      margin-left: auto;
      color: #677280;
      span {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
    }
  }
}
.empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
