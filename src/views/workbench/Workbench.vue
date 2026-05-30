<script setup>
import { ref, reactive, onMounted } from 'vue'
import WelcomeCard from './components/WelcomeCard.vue'
import AlarmCategory from './components/AlarmCategory.vue'
import HistoryPanel from './components/HistoryPanel.vue'
import HandleAlarmDialog from './components/HandleAlarmDialog.vue'
import { fetchAlarms, fetchHistory, fetchWorkbenchStats } from '@/api/workbench'

const stats = ref({ beds: 1080, bedsUsed: 783, bedsFree: 297, highFrequencyTypes: {} })

const alarms = reactive({ elder: [], environment: [], device: [] })
const history = reactive({ elder: [], environment: [], device: [] })
const dialog = reactive({ visible: false, alarm: null })

const SECTIONS = [
  { key: 'elder', title: '老人实时告警', historyTitle: '老人告警历史消息', color: '#fc7d28' },
  { key: 'environment', title: '环境实时告警', historyTitle: '环境告警历史消息', color: '#1ec997' },
  { key: 'device', title: '设备故障告警', historyTitle: '设备告警历史消息', color: '#2f54eb' },
]

async function loadAll() {
  const [s, a1, a2, a3, h1, h2, h3] = await Promise.all([
    fetchWorkbenchStats(),
    fetchAlarms({ category: 'elder' }),
    fetchAlarms({ category: 'environment' }),
    fetchAlarms({ category: 'device' }),
    fetchHistory({ category: 'elder' }),
    fetchHistory({ category: 'environment' }),
    fetchHistory({ category: 'device' }),
  ])
  stats.value = s || stats.value
  alarms.elder = a1 || []
  alarms.environment = a2 || []
  alarms.device = a3 || []
  history.elder = h1 || []
  history.environment = h2 || []
  history.device = h3 || []
}

function openHandle(alarm) {
  dialog.alarm = alarm
  dialog.visible = true
}

function onHandled(alarm) {
  const cat = alarm.category
  alarms[cat] = alarms[cat].filter((a) => a.id !== alarm.id)
  history[cat] = [
    {
      id: alarm.id,
      category: cat,
      elderName: alarm.elderName,
      location: alarm.location,
      typeLabel: alarm.typeLabel,
      level: alarm.level,
      timeText: '刚刚',
    },
    ...history[cat],
  ].slice(0, 8)
}

onMounted(loadAll)
</script>

<template>
  <div class="workbench-page">
    <WelcomeCard :stats="stats" />
    <div class="sections">
      <section v-for="sec in SECTIONS" :key="sec.key" class="section-row">
        <div class="alarms">
          <AlarmCategory
            :title="sec.title"
            :category="sec.key"
            :color="sec.color"
            :alarms="alarms[sec.key]"
            :high-frequency-types="stats.highFrequencyTypes?.[sec.key] || []"
            @handle="openHandle"
          />
        </div>
        <div class="history">
          <HistoryPanel :title="sec.historyTitle" :category="sec.key" :history="history[sec.key]" />
        </div>
      </section>
    </div>
    <HandleAlarmDialog v-model="dialog.visible" :alarm="dialog.alarm" @handled="onHandled" />
  </div>
</template>

<style lang="scss" scoped>
.workbench-page {
  background: #f2f4f8;
  min-height: 100%;
  padding: 0;
}
.sections {
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 20px;
}
.section-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(360px, 500px);
  gap: 20px;
  align-items: stretch;
  min-width: 0;
}
.alarms { min-width: 0; }
.history {
  min-width: 0;
}
@media (max-width: 1500px) {
  .section-row {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
