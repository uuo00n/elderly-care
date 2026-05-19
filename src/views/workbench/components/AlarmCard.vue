<script setup>
import { computed } from 'vue'

const props = defineProps({
  alarm: { type: Object, required: true },
  categoryColor: { type: String, default: '#fc7d28' },
})
defineEmits(['click'])

const titleText = computed(() => `${props.alarm.typeLabel || '异常'}，请及时处理`)
const empty = computed(() => !!props.alarm.empty)
</script>

<template>
  <article
    class="alarm-card"
    :class="{ empty }"
    :style="{ '--cat-color': categoryColor }"
    @click="!empty && $emit('click', alarm)"
  >
    <div v-if="empty" class="empty-tip">一切平安</div>
    <template v-else>
      <div class="bar" />
      <div class="big">{{ titleText }}</div>
      <div class="line">
        <span class="dot-icon" :style="{ background: categoryColor }">
          <svg width="9" height="8" viewBox="0 0 9 8" xmlns="http://www.w3.org/2000/svg" fill="#fff"><path d="M4.5 0L9 8H0z"/></svg>
        </span>
        <span class="name">入住人：{{ alarm.elderName || '—' }}</span>
        <span class="age">{{ alarm.age || 52 }}岁</span>
      </div>
      <div class="line">
        <span class="loc">{{ alarm.location || alarm.bed || '—' }}</span>
        <span class="time">{{ alarm.timeText || '2026-02-13  23:09:23' }}</span>
      </div>
    </template>
  </article>
</template>

<style lang="scss" scoped>
.alarm-card {
  width: 315px;
  height: 200px;
  background: #fff;
  position: relative;
  cursor: pointer;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid transparent;
  transition: box-shadow 0.15s, transform 0.15s;
  &:hover:not(.empty) {
    box-shadow: var(--shadow-elevated);
    transform: translateY(-1px);
  }
  &.empty {
    cursor: default;
    background: #f5f7fa;
  }
}
.bar {
  position: absolute; left: 0; right: 0; top: 0;
  height: 3px;
  background: var(--cat-color);
}
.big {
  margin: 39px 0 0;
  padding: 0 20px;
  font-size: 24px;
  font-weight: 500;
  line-height: 48px;
  color: #ff3b4a;
  text-align: center;
}
.line {
  display: flex; align-items: center; gap: 8px;
  padding: 0 17px;
  font-size: 14px;
  color: #1e273a;
  margin-top: 6px;
  &:first-of-type { margin-top: 16px; }
}
.line .name { font-size: 16px; color: #1e273a; }
.line .age { color: #677280; }
.line .loc { color: #1e273a; }
.line .time { color: #677280; margin-left: auto; }
.dot-icon {
  width: 18px; height: 18px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
}
.empty-tip {
  flex: 1;
  display: flex; align-items: center; justify-content: center;
  color: #c9cdd4;
  font-size: 32px;
  letter-spacing: 4px;
}
</style>
