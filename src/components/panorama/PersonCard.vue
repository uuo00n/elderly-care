<template>
  <div class="card person-card">
    <div class="card-header bg-blue header-text">
      <div class="left">
        <div class="status-circle">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <circle cx="12" cy="12" r="10" fill="#dbeafe" />
            <path
              d="M12 6a3 3 0 1 1 0 6 3 3 0 0 1 0-6Zm-6 11a6 6 0 1 1 12 0v1H6v-1Z"
              fill="#2563eb"
            />
          </svg>
        </div>
        <h3 class="title text-blue">{{ data.name }}</h3>
      </div>
      <div class="badge badge-blue">
        <span class="text">{{ data.role === 'ELDER' ? '老人' : '照护人员' }}</span>
      </div>
    </div>
    <div class="card-body">
      <div class="grid">
        <MetricBubble
          :metric="{
            id: 'gender',
            label: '性别',
            value: data.gender === 'MALE' ? '男' : '女',
            unit: '',
            isAbnormal: false,
          }"
          status="NORMAL"
          @metric-click="onMetricClick"
        />
        <MetricBubble
          :metric="{
            id: 'bp',
            label: '血压',
            value: `${data.vitals.systolicPressure}/${data.vitals.diastolicPressure}`,
            unit: 'mmHg',
            isAbnormal: false,
          }"
          status="NORMAL"
          @metric-click="onMetricClick"
        />
        <MetricBubble
          :metric="{
            id: 'hr',
            label: '心率',
            value: String(data.vitals.heartRate),
            unit: 'bpm',
            isAbnormal: false,
          }"
          status="NORMAL"
          @metric-click="onMetricClick"
        />
        <MetricBubble
          :metric="{
            id: 'spo2',
            label: '血氧',
            value: String(data.vitals.bloodOxygen),
            unit: '%',
            isAbnormal: false,
          }"
          status="NORMAL"
          @metric-click="onMetricClick"
        />
      </div>
      <div class="card-actions">
        <button class="btn-link" @click="triggerTrajectory">查看轨迹</button>
      </div>
    </div>
    <div class="decorative-line blue"></div>
  </div>
</template>

<script setup>
import MetricBubble from './MetricBubble.vue';
const props = defineProps({
  data: { type: Object, required: true },
  onMetricClick: { type: Function, default: null },
  onTrajectoryClick: { type: Function, default: null },
});
const emit = defineEmits(['metric-click', 'trajectory-click']);
function onMetricClick(id, label) {
  emit('metric-click', id, label);
  if (typeof props.onMetricClick === 'function') props.onMetricClick(id, label);
}
function triggerTrajectory() {
  emit('trajectory-click', props.data);
  if (typeof props.onTrajectoryClick === 'function') props.onTrajectoryClick(props.data);
  try {
    window.dispatchEvent(new CustomEvent('open-trajectory', { detail: { context: props.data } }));
  } catch {}
}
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
.title {
  font-weight: 700;
  font-size: 16px;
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
.badge-blue {
  background: #eff6ff;
  color: #1e40af;
  border-color: #60a5fa;
}
.bg-blue {
  background: #eff6ff;
}
.text-blue {
  color: #1e40af;
}
.header-text {
  color: #111827;
}
.card-body {
  padding: 12px;
}
.card {
  width: 300px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}
.card-actions {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}
.btn-link {
  border: none;
  background: transparent;
  color: #2563eb;
  cursor: pointer;
  font-size: 12px;
  padding: 0;
}
.decorative-line {
  height: 6px;
  width: 100%;
}
.decorative-line.blue {
  background: linear-gradient(90deg, #60a5fa, #93c5fd, #bfdbfe);
  opacity: 0.5;
}
</style>
