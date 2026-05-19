<script setup>
import { computed } from 'vue'
import AlarmCard from './AlarmCard.vue'

const props = defineProps({
  title: { type: String, required: true },
  category: { type: String, required: true },
  color: { type: String, default: '#fc7d28' },
  alarms: { type: Array, default: () => [] },
  highFrequencyTypes: { type: Array, default: () => [] },
})
defineEmits(['handle'])

// 固定 4 张卡片槽，未占满用"一切平安"占位
const slots = computed(() => {
  const arr = [...props.alarms.slice(0, 4)]
  while (arr.length < 4) arr.push({ empty: true })
  return arr
})
</script>

<template>
  <section class="alarm-category">
    <header class="head">
      <span class="title">{{ title }}</span>
      <span class="badge">{{ alarms.length }}</span>
      <div class="chips">
        <span
          v-for="t in highFrequencyTypes"
          :key="t.label"
          class="chip"
          :style="{ color: '#677280' }"
        >
          <span class="chip-label">{{ t.label }}</span>
          <span class="chip-num" :style="{ color }">{{ t.count }}</span>
          <span class="chip-tag">报警</span>
        </span>
      </div>
    </header>
    <div class="cards">
      <AlarmCard
        v-for="(a, i) in slots"
        :key="a.id || 'empty-' + i"
        :alarm="a"
        :category-color="color"
        @click="(p) => $emit('handle', p)"
      />
    </div>
  </section>
</template>

<style lang="scss" scoped>
.alarm-category {
  flex: 1;
  background: #fff;
  height: 300px;
  display: flex;
  flex-direction: column;
}
.head {
  height: 56px;
  display: flex;
  align-items: center;
  padding: 0 20px;
  border-bottom: 1px solid #e5e6eb;
  gap: 8px;
  .title { font-size: 16px; color: #1e273a; font-weight: 500; }
  .badge {
    min-width: 25px; height: 25px; padding: 0 6px;
    border-radius: 999px; background: #ff3b4a;
    color: #fff; font-size: 14px; font-weight: 500;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .chips {
    margin-left: auto;
    display: flex; gap: 12px;
  }
  .chip {
    height: 32px;
    padding: 0 10px;
    background: #fefce6;
    display: inline-flex; align-items: center; gap: 6px;
    font-size: 14px; color: #677280;
    border-radius: 2px;
  }
  .chip-label { color: #677280; }
  .chip-num { font-size: 20px; font-weight: 500; margin: 0 2px; }
  .chip-tag { color: #677280; }
}
.cards {
  flex: 1;
  display: flex;
  gap: 20px;
  padding: 21px 20px 24px;
  overflow-x: auto;
  scrollbar-width: none;
  &::-webkit-scrollbar { display: none; }
}
</style>
