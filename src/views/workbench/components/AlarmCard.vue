<script setup>
import { computed } from 'vue'
import { Clock, Location, User, WarningFilled } from '@element-plus/icons-vue'

const props = defineProps({
  alarm: { type: Object, required: true },
  categoryColor: { type: String, default: '#fc7d28' },
})
defineEmits(['click'])

const titleText = computed(() => `${props.alarm.typeLabel || '异常'}，请及时处理`)
const hasAge = computed(() => props.alarm.age !== undefined && props.alarm.age !== null && props.alarm.age !== '')
</script>

<template>
  <article
    class="alarm-card"
    :style="{ '--cat-color': categoryColor }"
    @click="$emit('click', alarm)"
  >
    <div class="bar" />
    <div class="big" :title="titleText">{{ titleText }}</div>
    <div class="line resident">
      <span class="dot-icon" :style="{ background: categoryColor }">
        <el-icon :size="12"><WarningFilled /></el-icon>
      </span>
      <span class="name" :title="alarm.elderName || '暂无入住人'">
        <el-icon :size="15"><User /></el-icon>
        <span>入住人：{{ alarm.elderName || '暂无数据' }}</span>
      </span>
      <span v-if="hasAge" class="age">{{ alarm.age }}岁</span>
    </div>
    <div class="line detail">
      <span class="loc" :title="alarm.location || alarm.bed || '暂无数据'">
        <el-icon :size="15"><Location /></el-icon>
        <span>{{ alarm.location || alarm.bed || '暂无数据' }}</span>
      </span>
      <span class="time" :title="alarm.timeText || '暂无数据'">
        <el-icon :size="15"><Clock /></el-icon>
        <span>{{ alarm.timeText || '暂无数据' }}</span>
      </span>
    </div>
  </article>
</template>

<style lang="scss" scoped>
.alarm-card {
  min-width: 0;
  height: 200px;
  background: #fff;
  position: relative;
  cursor: pointer;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border: 1px solid transparent;
  transition: box-shadow 0.15s, transform 0.15s;
  overflow: hidden;
  &:hover {
    box-shadow: var(--shadow-elevated);
    transform: translateY(-1px);
  }
}
.bar {
  position: absolute; left: 0; right: 0; top: 0;
  height: 3px;
  background: var(--cat-color);
}
.big {
  margin: 38px 0 0;
  padding: 0 20px;
  font-size: 24px;
  font-weight: 500;
  line-height: 32px;
  color: #ff3b4a;
  text-align: center;
  min-height: 64px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.line {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  padding: 0 16px;
  font-size: 14px;
  color: #1e273a;
  margin-top: 10px;
}
.line :deep(.el-icon) {
  flex-shrink: 0;
}
.resident { margin-top: 13px; }
.line .name,
.line .loc,
.line .time {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
}
.line .name {
  flex: 1 1 auto;
  font-size: 16px;
  color: #1e273a;
}
.line .name span,
.line .loc span,
.line .time span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.line .age {
  flex-shrink: 0;
  color: #677280;
}
.line .loc {
  flex: 1 1 auto;
  color: #1e273a;
}
.line .time {
  flex: 0 0 132px;
  justify-content: flex-end;
  color: #677280;
  margin-left: auto;
}
.dot-icon {
  width: 18px; height: 18px; border-radius: 50%;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  color: #fff;
}
@media (max-width: 1280px) {
  .line.detail {
    align-items: flex-start;
    flex-direction: column;
    gap: 6px;
  }
  .line .time {
    flex-basis: auto;
    width: 100%;
    justify-content: flex-start;
    margin-left: 0;
  }
}
</style>
