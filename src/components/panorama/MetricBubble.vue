<template>
  <div :class="[baseClasses, colorClasses]" @click="onClick">
    <div class="bubble-header">
      <div :class="['bubble-icon', isAbnormalItem ? 'abnormal' : 'normal']">
        <span v-html="iconSvg"></span>
      </div>
      <div class="trend">
        <span v-html="trendIconSvg"></span>
      </div>
    </div>
    <div class="bubble-body">
      <div class="value-row">
        <span :class="['value', isAbnormalItem ? 'value-abnormal' : 'value-normal']">{{
          metric.value
        }}</span>
        <span class="unit">{{ metric.unit }}</span>
      </div>
      <p class="label">{{ metric.label }}</p>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

const props = defineProps({
  metric: { type: Object, required: true },
  status: { type: String, required: true },
});
const emit = defineEmits(['metric-click']);

const isAbnormalItem = computed(() => !!props.metric.isAbnormal);

const baseClasses = 'bubble';
const colorClasses = computed(() => (isAbnormalItem.value ? 'bubble-abnormal' : 'bubble-normal'));

const iconSvg = computed(() => {
  const lower = String(props.metric.label || '').toLowerCase();
  if (lower.includes('温度'))
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M14 14.76V5a2 2 0 1 0-4 0v9.76a4 4 0 1 0 4 0Z" stroke="currentColor" stroke-width="2"/></svg>';
  if (lower.includes('湿度'))
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M12 3s7 7.09 7 11a7 7 0 0 1-14 0c0-3.91 7-11 7-11Z" stroke="currentColor" stroke-width="2"/></svg>';
  if (lower.includes('co2') || lower.includes('二氧化碳'))
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="8" stroke="currentColor" stroke-width="2"/><path d="M8 12h8" stroke="currentColor" stroke-width="2"/></svg>';
  if (lower.includes('甲醛'))
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><rect x="5" y="5" width="14" height="14" rx="3" stroke="currentColor" stroke-width="2"/></svg>';
  if (lower.includes('pm'))
    return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 12h16" stroke="currentColor" stroke-width="2"/><path d="M8 16h8" stroke="currentColor" stroke-width="2"/></svg>';
  return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 14c4-4 12-4 16 0" stroke="currentColor" stroke-width="2"/></svg>';
});

const trendIconSvg = computed(() => {
  if (props.status === 'ABNORMAL' && isAbnormalItem.value)
    return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 16l6-8 6 8" stroke="#ef4444" stroke-width="2"/></svg>';
  if (props.status === 'NORMAL')
    return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M5 12h14" stroke="#10b981" stroke-width="2"/></svg>';
  return '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M6 16l6-8 6 8" stroke="#f59e0b" stroke-width="2"/></svg>';
});

function onClick() {
  const id = props.metric?.id || '';
  const label = props.metric?.label || '';
  emit('metric-click', id, label);
}
</script>

<style scoped>
.bubble {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: 14px;
  border-radius: 12px;
  transition: all 0.3s ease;
  height: 110px;
  cursor: pointer;
}
.bubble-normal {
  background: #f8fafc;
  border: 1px solid #e5e7eb;
  color: #334155;
}
.bubble-normal:hover {
  background: #fff;
  border-color: #d1fae5;
  box-shadow: 0 1px 6px rgba(16, 185, 129, 0.15);
}
.bubble-abnormal {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #b91c1c;
}
.bubble-abnormal:hover {
  background: #fee2e2;
  box-shadow: 0 2px 8px rgba(239, 68, 68, 0.15);
}
.bubble-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 5px;
}
.bubble-icon {
  padding: 6px;
  border-radius: 999px;
  display: inline-flex;
}
.bubble-icon.normal {
  background: #fff;
  color: #10b981;
  box-shadow: 0 1px 2px rgba(2, 6, 23, 0.06);
}
.bubble-icon.abnormal {
  background: #fee2e2;
  color: #ef4444;
}
.trend {
  opacity: 0.7;
}
.bubble-body {
}
.value-row {
  display: flex;
  align-items: baseline;
  gap: 5px;
}
.value-row .unit {
  margin-left: 3px;
}
.value {
  font-size: 18px;
  font-weight: 700;
}
.value-normal {
  color: #0f172a;
}
.value-abnormal {
  color: #b91c1c;
}
.unit {
  font-size: 12px;
  opacity: 0.6;
}
.label {
  font-size: 12px;
  font-weight: 500;
  margin-top: 6px;
  opacity: 0.8;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
