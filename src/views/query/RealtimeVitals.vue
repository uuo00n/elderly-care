<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh, Search, Star } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import PanoramaMap from '@/components/panorama/PanoramaMap.vue'
import TrendDialog from '@/components/common/TrendDialog.vue'
import TrackDialog from '@/components/common/TrackDialog.vue'
import { fetchDicts } from '@/api/dict'
import { queryApi } from '@/api/query'

const STORAGE_KEY = 'realtimeVitalsDefault'
const HEALTH_METRICS = ['bp', 'hr', 'spo2']
const trendTitleMap = {
  bp: '血压趋势', hr: '心率趋势', spo2: '血氧趋势',
  temperature: '温度趋势', humidity: '湿度趋势', co2: '二氧化碳趋势', hcho: '甲醛趋势',
}

const loading = ref(false)
const rooms = ref([])
const elders = ref([])
const dicts = ref({ building: [], floor: [], source: [] })
const defaults = { building: 'A', floor: 1, source: 'bluetooth-aoa' }
const filters = reactive({ ...defaults })

const title = computed(() => {
  const b = dicts.value.building.find((x) => x.value === filters.building)
  return `${b?.label || filters.building} - ${filters.floor} 楼全景视图`
})

// ---- 趋势弹窗：复用 common/TrendDialog，按指标/对象拉取 /panorama/trend ----
const trend = reactive({ visible: false, title: '趋势', metric: '', ctx: null })

function trendLabel(ts, granularity) {
  const d = dayjs(Number(ts))
  if (granularity === 'hour') return d.format('MM-DD HH:00')
  if (granularity === 'month') return d.format('YYYY-MM')
  return d.format('MM-DD')
}

function normalizeTrend(metric, data, granularity) {
  if (metric === 'bp') {
    const sbp = data?.sbp || data?.series?.sbp || []
    const dbp = data?.dbp || data?.series?.dbp || []
    const times = [...new Set([...sbp, ...dbp].map((p) => p.time))].sort((a, b) => Number(a) - Number(b))
    const sMap = new Map(sbp.map((p) => [p.time, p.value]))
    const dMap = new Map(dbp.map((p) => [p.time, p.value]))
    return {
      labels: times.map((t) => trendLabel(t, granularity)),
      systolic: times.map((t) => sMap.get(t) ?? null),
      diastolic: times.map((t) => dMap.get(t) ?? null),
    }
  }
  const points = (data?.points || []).slice().sort((a, b) => Number(a.time) - Number(b.time))
  return {
    labels: points.map((p) => trendLabel(p.time, granularity)),
    ys: points.map((p) => p.value),
  }
}

function trendFetcher({ metric, range, granularity }) {
  const grain = granularity || 'hour'
  const span = range === '1d' ? 1 : range === '30d' ? 30 : 7
  const endTime = Date.now()
  const startTime = endTime - span * 24 * 60 * 60 * 1000
  const ctx = trend.ctx || {}
  const params = { metric, startTime, endTime, granularity: grain }
  if (HEALTH_METRICS.includes(metric)) {
    params.targetType = 'ELDER'
    params.personId = ctx.elderId
    if (!params.personId) return Promise.resolve({ labels: [], ys: [] })
  } else {
    params.targetType = 'ROOM'
    const room = rooms.value.find((r) => String(r.roomNumber) === String(ctx.room ?? ctx.roomNumber))
    params.roomId = room?.roomId
    if (!params.roomId) return Promise.resolve({ labels: [], ys: [] })
  }
  return queryApi.trend(params).then((data) => normalizeTrend(metric, data, grain))
}

function openTrend(detail) {
  const metric = detail?.metricId
  if (!metric || metric === 'gender') return
  trend.metric = metric
  trend.ctx = detail?.context || {}
  trend.title = trendTitleMap[metric] || '指标趋势'
  trend.visible = true
}

// ---- 轨迹弹窗：复用 common/TrackDialog，POST /panorama/trajectory ----
const track = reactive({ visible: false, row: null })

function trackFetcher(params) {
  return queryApi.track({
    personId: track.row?.elderId || params.personId,
    personType: 'ELDER',
    trackSource: params.trackSource,
    startTime: params.startTime,
    endTime: params.endTime,
  })
}

function openTrajectory(detail) {
  const ctx = detail?.context || {}
  const elderId = ctx.elderId || ctx.id
  if (!elderId) return
  track.row = { elderId, name: ctx.name || '', roomNumber: ctx.roomNumber || '' }
  track.visible = true
}

function onOpenTrend(e) { openTrend(e?.detail) }
function onOpenTrajectory(e) { openTrajectory(e?.detail) }

// ---- 数据加载 ----
async function loadDicts() {
  const res = await fetchDicts(['building', 'floor'])
  dicts.value = {
    building: res.building || [],
    floor: res.floor || [],
    source: [
      { value: 'bluetooth-aoa', label: '蓝牙AOA' },
      { value: 'radar', label: '毫米波雷达' },
      { value: 'gps', label: '手环GPS' },
    ],
  }
  if (!dicts.value.building.some((b) => b.value === filters.building) && dicts.value.building[0]) {
    filters.building = dicts.value.building[0].value
  }
}

async function load() {
  loading.value = true
  try {
    const { rooms: rs, elders: es } = await queryApi.sceneData(filters)
    rooms.value = rs
    elders.value = es
  } finally {
    loading.value = false
  }
}

function reset() {
  Object.assign(filters, defaults)
  load()
}

function setDefault() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...filters }))
  ElMessage.success('已设为默认视图')
}

onMounted(async () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) Object.assign(filters, JSON.parse(raw))
  } catch { /* ignore */ }
  await loadDicts()
  await load()
  window.addEventListener('open-trend', onOpenTrend)
  window.addEventListener('open-trajectory', onOpenTrajectory)
})

onUnmounted(() => {
  window.removeEventListener('open-trend', onOpenTrend)
  window.removeEventListener('open-trajectory', onOpenTrajectory)
})
</script>

<template>
  <div class="vitals-page">
    <section class="filter-card">
      <div class="field">
        <span class="label">楼栋</span>
        <el-select v-model="filters.building" style="width: 180px">
          <el-option v-for="b in dicts.building" :key="b.value" :label="b.label" :value="b.value" />
        </el-select>
      </div>
      <div class="field">
        <span class="label">楼层</span>
        <el-select v-model="filters.floor" style="width: 140px">
          <el-option v-for="f in dicts.floor" :key="f.value" :label="f.label" :value="f.value" />
        </el-select>
      </div>
      <div class="field">
        <span class="label">数据来源</span>
        <el-select v-model="filters.source" style="width: 160px">
          <el-option v-for="s in dicts.source" :key="s.value" :label="s.label" :value="s.value" />
        </el-select>
      </div>
      <div class="actions">
        <el-button type="primary" :icon="Search" @click="load">查询</el-button>
        <el-button :icon="Refresh" @click="reset">重置</el-button>
        <el-button :icon="Star" @click="setDefault">设为默认</el-button>
      </div>
    </section>

    <section class="map-card" v-loading="loading">
      <div class="map-head">
        <h2>{{ title }}</h2>
        <div class="legend">
          <span class="item"><i class="dot elder" />老人</span>
          <span class="item"><i class="dot caregiver" />照护人员</span>
          <span class="sep" />
          <span class="item"><i class="box normal" />环境正常</span>
          <span class="item"><i class="box abnormal" />异常/告警</span>
          <span class="item"><i class="box offline" />离线</span>
        </div>
      </div>
      <div class="map-box">
        <PanoramaMap :rooms="rooms" :elders="elders" />
      </div>
    </section>

    <TrendDialog
      v-model="trend.visible"
      :title="trend.title"
      :metric="trend.metric"
      :fetcher="trendFetcher"
      width="900px"
    />
    <TrackDialog
      v-model="track.visible"
      :title="`${track.row?.name || ''} 行动轨迹`"
      :person-id="track.row?.elderId"
      :fetcher="trackFetcher"
      width="980px"
    />
  </div>
</template>

<style lang="scss" scoped>
.vitals-page {
  min-height: 100%;
  padding: 0 4px 4px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.filter-card {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px 24px;
  padding: 16px 20px;
  background: var(--c-bg-elevated);
  border-radius: 10px;
  box-shadow: 0 4px 10px rgba(229, 230, 235, 0.7);
}

.field {
  display: flex;
  align-items: center;
  gap: 10px;

  .label {
    flex: 0 0 auto;
    min-width: max-content;
    color: #364560;
    font-size: 14px;
    white-space: nowrap;
    word-break: keep-all;
  }
}

.actions {
  display: flex;
  gap: 10px;
  margin-left: auto;
  flex-wrap: wrap;

  :deep(.el-button) {
    min-width: 88px;
    border-radius: var(--radius-control);
  }
}

.map-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px 20px 20px;
  background: var(--c-bg-elevated);
  border-radius: 10px;
  box-shadow: 0 4px 10px rgba(229, 230, 235, 0.7);
}

.map-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;

  h2 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--c-text);
  }
}

.legend {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  padding: 6px 14px;
  border-radius: 999px;
  background: #f7f8fa;
  color: #364560;
  font-size: 13px;

  .item { display: inline-flex; align-items: center; gap: 6px; }
  .sep { width: 1px; height: 16px; background: #d9dee8; }

  .dot {
    width: 12px;
    height: 12px;
    border-radius: 50%;
    border: 2px solid currentColor;
  }
  .dot.elder { color: #7c3aed; background: #ede9fe; }
  .dot.caregiver { color: #2f54eb; background: #edf2ff; }

  .box {
    width: 14px;
    height: 14px;
    border-radius: 3px;
    border: 1px solid #cbd5e1;
  }
  .box.normal { background: #ecfdf5; border-color: #6ee7b7; }
  .box.abnormal { background: #fff7ed; border-color: #fdba74; }
  .box.offline { background: #f1f5f9; border-color: #cbd5e1; }
}

.map-box {
  flex: 1;
  min-height: 560px;
  height: calc(100vh - var(--h-header) - var(--h-tabs) - 230px);
  border-radius: 12px;
  overflow: hidden;
}
</style>
