<script setup>
import AlarmCard from './AlarmCard.vue'

const props = defineProps({
  title: { type: String, required: true },
  category: { type: String, required: true },
  color: { type: String, default: '#fc7d28' },
  alarms: { type: Array, default: () => [] },
  highFrequencyTypes: { type: Array, default: () => [] },
})
defineEmits(['handle'])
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
    <div v-if="alarms.length" class="cards">
      <AlarmCard
        v-for="a in alarms.slice(0, 3)"
        :key="a.id"
        :alarm="a"
        :category-color="color"
        @click="(p) => $emit('handle', p)"
      />
    </div>
    <el-empty v-else class="empty" description="暂无数据" :image-size="76" />
  </section>
</template>

<style lang="scss" scoped>
.alarm-category {
  flex: 1;
  min-width: 0;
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
  min-width: 0;
  .title {
    font-size: 16px;
    color: #1e273a;
    font-weight: 500;
    white-space: nowrap;
  }
  .badge {
    min-width: 25px; height: 25px; padding: 0 6px;
    border-radius: 999px; background: #ff3b4a;
    color: #fff; font-size: 14px; font-weight: 500;
    display: inline-flex; align-items: center; justify-content: center;
  }
  .chips {
    margin-left: auto;
    display: flex;
    gap: 8px;
    min-width: 0;
    overflow: hidden;
  }
  .chip {
    height: 32px;
    padding: 0 10px;
    background: #fefce6;
    display: inline-flex; align-items: center; gap: 6px;
    font-size: 14px; color: #677280;
    border-radius: 2px;
    flex: 0 1 auto;
    min-width: 0;
  }
  .chip-label {
    color: #677280;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chip-num { font-size: 20px; font-weight: 500; margin: 0 2px; }
  .chip-tag { color: #677280; flex-shrink: 0; }
}
.cards {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, minmax(220px, 1fr));
  gap: 20px;
  padding: 21px 20px 24px;
  overflow: hidden;
}
.empty {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}
@media (max-width: 1280px) {
  .alarm-category {
    height: auto;
    min-height: 300px;
  }
  .cards {
    grid-template-columns: repeat(2, minmax(220px, 1fr));
  }
}
</style>
