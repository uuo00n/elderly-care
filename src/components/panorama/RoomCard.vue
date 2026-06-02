<template>
  <div :class="['card', data.status === 'OFFLINE' ? 'card-offline' : 'card-default']">
    <div class="card-header" :class="theme.headerBg">
      <div class="left">
        <div class="status-circle">
          <span v-html="theme.icon"></span>
          <span v-if="data.status === 'NORMAL'" class="pulse"></span>
        </div>
        <h3 class="title" :class="theme.headerText">{{ data.name }}</h3>
      </div>
      <div class="badge" :class="theme.statusBadge">
        <span class="text">{{ theme.statusText }}</span>
      </div>
    </div>

    <div v-if="data.status !== 'OFFLINE'" class="card-body">
      <div class="grid">
        <MetricBubble
          v-for="m in data.metrics"
          :key="m.id"
          :metric="m"
          :status="data.status"
          @metric-click="onMetricClickLocal(m)"
        />
      </div>
    </div>

    <div v-else class="offline-body">
      <svg class="wifi" viewBox="0 0 24 24">
        <path
          d="M12 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm-6.4-6.4a12 12 0 0 1 12.8 0l-1.6 1.6a9.6 9.6 0 0 0-9.6 0l-1.6-1.6Zm-3.2-3.2a16 16 0 0 1 19.2 0l-1.6 1.6a13.6 13.6 0 0 0-16 0L2.4 8.4Z"
          fill="#94a3b8"
        />
      </svg>
      <h4 class="offline-title">设备当前离线</h4>
      <p class="offline-text">无法获取环境数据，请检查设备电源或网络连接</p>
    </div>

    <div v-if="data.status === 'ABNORMAL'" class="footer-alert">
      <div class="alert-icon">!</div>
      <div class="col">
        <span class="alert-title">环境指标异常</span>
        <span class="alert-desc">部分环境参数超出正常范围，建议立即检查通风系统。</span>
      </div>
    </div>
    <div v-if="data.status === 'NORMAL'" class="decorative-line green"></div>
    <div v-if="data.status === 'OFFLINE'" class="decorative-line gray"></div>
  </div>
</template>

<script setup>
import { computed } from 'vue';

import MetricBubble from './MetricBubble.vue';

const props = defineProps({
  data: { type: Object, required: true },
  onMetricClick: { type: Function, default: null },
});
const emit = defineEmits(['metric-click']);

function onMetricClickLocal(m) {
  const raw = m?.id || '';
  const mapId =
    raw === 't'
      ? 'temperature'
      : raw === 'h'
        ? 'humidity'
        : raw === 'c'
          ? 'co2'
          : raw === 'hcho'
            ? 'hcho'
            : '';
  if (!mapId) return;
  emit('metric-click', mapId);
  if (typeof props.onMetricClick === 'function') props.onMetricClick(mapId);
}

const theme = computed(() => {
  const t = {
    borderColor: 'border',
    headerBg: 'header-bg',
    headerText: 'header-text',
    icon: '',
    statusBadge: 'badge-normal',
    statusText: '正常',
  };
  if (props.data.status === 'NORMAL') {
    t.icon =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10" fill="#d1fae5"/><path d="M7 12l3 3 7-7" stroke="#10b981" stroke-width="2"/></svg>';
    t.headerBg = 'bg-emerald';
    t.headerText = 'text-emerald';
    t.statusBadge = 'badge-emerald';
    t.statusText = '正常';
  } else if (props.data.status === 'ABNORMAL') {
    t.icon =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10" fill="#fde68a"/><path d="M12 8v5" stroke="#f59e0b" stroke-width="2"/><circle cx="12" cy="16" r="1" fill="#f59e0b"/></svg>';
    t.headerBg = 'bg-amber';
    t.headerText = 'text-amber';
    t.statusBadge = 'badge-amber';
    t.statusText = '异常';
  } else {
    t.icon =
      '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><circle cx="12" cy="12" r="10" fill="#e2e8f0"/><path d="M4 8c5-4 11-4 16 0M6 11c3-2 9-2 12 0" stroke="#64748b" stroke-width="2"/></svg>';
    t.headerBg = 'bg-slate';
    t.headerText = 'text-slate';
    t.statusBadge = 'badge-slate';
    t.statusText = '设备离线';
  }
  return t;
});
</script>

<style scoped>
.card {
  position: relative;
  display: flex;
  flex-direction: column;
  border: 1px solid #e5e7eb;
  padding: 0px;
  border-radius: 16px;
  overflow: hidden;
  background: #fff;
  box-shadow: 0 8px 24px rgba(2, 6, 23, 0.12);
}
.card-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 16px;
  border-bottom: 1px solid #e5e7eb;
}
.left {
  display: flex;
  align-items: center;
  gap: 10px;
}
.status-circle {
  position: relative;
  width: 28px;
  height: 28px;
  border-radius: 999px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.pulse {
  position: absolute;
  inset: 0;
  border-radius: 999px;
  animation: ping 1.5s infinite;
  background: #10b981;
  opacity: 0.2;
}
.title {
  font-weight: 700;
  font-size: 16px;
}
.title {
  line-height: 1;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.badge {
  display: inline-flex;
  align-items: center;
  border: 1px solid;
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1;
}
.badge-emerald {
  background: #ecfdf5;
  color: #065f46;
  border-color: #10b981;
}
.badge-amber {
  background: #fffbeb;
  color: #92400e;
  border-color: #f59e0b;
}
.badge-slate {
  background: #f8fafc;
  color: #475569;
  border-color: #94a3b8;
}
.bg-emerald {
  background: #f0fdf4;
}
.bg-amber {
  background: #fefce8;
}
.bg-slate {
  background: #f8fafc;
}
.header-text {
  color: #111827;
}
.text-emerald {
  color: #065f46;
}
.text-amber {
  color: #92400e;
}
.text-slate {
  color: #475569;
}
.card-body {
  padding: 12px;
}
.card {
  width: 300px;
}
.card-default {
  min-height: 380px;
}
.card-offline {
  min-height: auto;
}
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.offline-body {
  padding: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: 8px;
}
.wifi {
  width: 64px;
  height: 64px;
  margin-bottom: 4px;
}
.offline-title {
  font-size: 16px;
  font-weight: 700;
  color: #64748b;
}
.offline-text {
  font-size: 13px;
  color: #94a3b8;
  max-width: 220px;
}
.footer-alert {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 16px;
  background: #fffbeb;
  border-top: 1px solid #fde68a;
}
.alert-icon {
  width: 18px;
  height: 18px;
  border-radius: 4px;
  background: #f59e0b;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 800;
}
.alert-title {
  font-size: 13px;
  font-weight: 700;
  color: #92400e;
}
.alert-desc {
  font-size: 12px;
  color: #b45309;
}
.decorative-line {
  height: 6px;
  width: 100%;
}
.decorative-line.green {
  background: linear-gradient(90deg, #34d399, #86efac, #5eead4);
  opacity: 0.5;
}
.decorative-line.gray {
  background: #e5e7eb;
}
@keyframes ping {
  75%,
  100% {
    transform: scale(1.6);
    opacity: 0;
  }
}
</style>
