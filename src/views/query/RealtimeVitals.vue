<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Refresh, Search, Setting } from '@element-plus/icons-vue'
import FloorPlanMap from '@/components/common/FloorPlanMap.vue'
import TrackDialog from '@/components/common/TrackDialog.vue'
import { fetchDicts } from '@/api/dict'
import { queryApi } from '@/api/query'

const loading = ref(false)
const data = ref({ buildings: [], floors: [], sources: [], current: {}, markers: [], environments: [] })
const dicts = ref({ building: [], floor: [], source: [] })
const defaults = { building: 'A', floor: 1, source: 'bluetooth-aoa', keyword: '' }
const filters = reactive({ ...defaults })

const title = computed(() => `${filters.building}1栋 - ${filters.floor} 楼  全景视图`)
const markers = computed(() => [...(data.value.markers || []), ...(data.value.environments || []).map((item) => ({ ...item, type: 'environment' }))])
const hasMarkers = computed(() => markers.value.length > 0)

const track = reactive({ visible: false, row: null })

function onMarkerClick(m) {
  if (!m || m.type === 'environment') return
  track.row = m
  track.visible = true
}

function fetchTrack() {
  return queryApi.track({
    personId: track.row?.id,
    name: track.row?.name,
    trackSource: filters.source,
  })
}

async function loadDicts() {
  const res = await fetchDicts(['building', 'floor'])
  dicts.value = {
    building: res.building || [],
    floor: res.floor || [],
    source: [
      { value: 'bluetooth-aoa', label: '蓝牙AOA' },
      { value: 'uwb', label: 'UWB' },
      { value: 'radar', label: '毫米波雷达' },
    ],
  }
}

async function load() {
  loading.value = true
  try {
    data.value = await queryApi.panorama(filters)
  } finally {
    loading.value = false
  }
}

function setDefault() {
  Object.assign(filters, defaults)
  load()
}

function reset() {
  Object.assign(filters, defaults)
  load()
}

onMounted(async () => {
  await loadDicts()
  await load()
})
</script>

<template>
  <div class="query-page">
    <section class="query-card vitals-card" v-loading="loading">
      <div class="filter-row panorama-filter">
        <label>
          <span>楼栋</span>
          <select v-model="filters.building">
            <option v-for="item in dicts.building" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
        </label>
        <label>
          <span>楼层</span>
          <select v-model="filters.floor">
            <option v-for="item in dicts.floor" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
        </label>
        <label>
          <span>轨迹来源</span>
          <select v-model="filters.source">
            <option v-for="item in dicts.source" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
        </label>
        <label>
          <span>关键字</span>
          <input v-model.trim="filters.keyword" placeholder="姓名/房间/指标" @keyup.enter="load" />
        </label>
        <el-button type="primary" :icon="Search" class="query-btn" @click="load">查询</el-button>
        <div class="page-actions filter-actions">
          <el-button :icon="Refresh" @click="reset">重置</el-button>
          <el-button :icon="Setting" @click="setDefault">设为默认</el-button>
        </div>
      </div>

      <div class="panorama-head">
        <h2>{{ title }}</h2>
        <div class="legend">
          <span class="avatar elder"></span><span>老人</span>
          <span class="avatar staff"></span><span>照护人员</span>
          <span class="dot normal"></span><span>环境指标正常</span>
          <span class="dot warning"></span><span>环境指标异常</span>
        </div>
      </div>

      <div class="panorama-box">
        <FloorPlanMap
          class="floor-map"
          :markers="markers"
          :floor="Number(filters.floor)"
          @marker-click="onMarkerClick"
        />
        <el-empty v-if="!hasMarkers" class="map-empty" description="暂无全景定位数据" />
      </div>
    </section>

    <TrackDialog
      v-model="track.visible"
      :title="`${track.row?.name || ''}行动轨迹`"
      :person-id="track.row?.id"
      :fetcher="fetchTrack"
      width="860px"
    />
  </div>
</template>

<style lang="scss" scoped>
.query-page {
  min-width: 0;
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 32px);
  margin: 4px;
}
.query-card {
  min-width: 0;
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 40px);
  background: #fff;
  border-radius: 10px;
  padding: 20px;
}
.filter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 12px;
}
.panorama-filter {
  width: 100%;
}
label {
  display: flex;
  flex: 0 1 300px;
  align-items: center;
  gap: 10px;
  color: #364560;
  font-size: 14px;
}
label span {
  flex: 0 0 auto;
  min-width: max-content;
  text-align: right;
  white-space: nowrap;
  word-break: keep-all;
}
select {
  width: 100%;
  min-width: 0;
  height: 32px;
  border: 1px solid #d9dee8;
  border-radius: var(--radius-control);
  padding: 0 28px 0 10px;
  color: #364560;
  background: #fff;
  outline: none;
}
input {
  width: 100%;
  min-width: 0;
  height: 32px;
  border: 1px solid #d9dee8;
  border-radius: var(--radius-control);
  padding: 0 10px;
  color: #364560;
  background: #fff;
  outline: none;
  box-sizing: border-box;
}
.query-btn {
  flex: 0 0 auto;
  min-width: 72px;
  padding: 0;
}

.filter-actions {
  flex: 1 1 auto;
  min-width: 180px;
}
.panorama-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 28px;
  margin-top: 15px;
  min-height: 40px;
}
h2 {
  flex: 0 0 auto;
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #364560;
}
.legend {
  display: flex;
  flex: 1;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  min-width: 0;
  margin-left: 218px;
  color: #364560;
  font-size: 14px;
}
.avatar {
  width: 18px;
  height: 18px;
  border: 1px solid #00bc8b;
  border-radius: 50%;
  background: linear-gradient(#fff, #e9f8f4);
}
.avatar.staff { margin-left: 28px; }
.dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  margin-left: 28px;
}
.dot.normal { background: #00bc8b; }
.dot.warning { background: #fc7d28; }
.panorama-box {
  position: relative;
  width: 100%;
  min-width: 0;
  height: calc(100vh - var(--h-header) - var(--h-tabs) - 205px);
  min-height: 520px;
  margin-top: 16px;
  background:
    linear-gradient(90deg, rgba(217, 222, 232, 0.6) 1px, transparent 1px) 0 0 / 72px 72px,
    linear-gradient(rgba(217, 222, 232, 0.6) 1px, transparent 1px) 0 0 / 72px 72px,
    #f2f3f5;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #364560;
  font-size: 16px;
  font-weight: 600;
  overflow: hidden;
}
.panorama-box.empty {
  background: #f2f3f5;
}
.floor-map {
  position: absolute;
  inset: 0;
}
.map-empty {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(242, 243, 245, 0.7);
  pointer-events: none;
}
.floor-shell {
  position: relative;
  width: calc(100% - 56px);
  min-width: 0;
  height: calc(100% - 48px);
  border: 2px solid #ccd3df;
  background: rgba(255, 255, 255, 0.7);
}
.room-grid {
  display: grid;
  min-width: 0;
  grid-template-columns: repeat(5, 1fr);
  grid-template-rows: repeat(2, 1fr);
  height: 100%;
}
.room-cell {
  min-width: 0;
  display: flex;
  align-items: flex-start;
  justify-content: flex-start;
  border-right: 1px solid #d9dee8;
  border-bottom: 1px solid #d9dee8;
  padding: 12px;
  color: #9aa5b5;
  font-size: 13px;
  font-weight: 500;
}
.room-cell:nth-child(5n) {
  border-right: 0;
}
.room-cell:nth-child(n + 6) {
  border-bottom: 0;
}
.map-marker {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 74px;
  height: 28px;
  transform: translate(-50%, -50%);
  border: 0;
  border-radius: 14px;
  padding: 0 9px;
  color: #364560;
  background: #fff;
  box-shadow: 0 4px 12px rgba(37, 52, 75, 0.16);
  cursor: default;
}
.marker-dot {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  flex: 0 0 auto;
}
.marker-label {
  max-width: 84px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 500;
}
.map-marker.elder .marker-dot {
  border: 1px solid #00bc8b;
  background: linear-gradient(#fff, #e9f8f4);
}
.map-marker.staff .marker-dot {
  border: 1px solid #2f54eb;
  background: #edf2ff;
}
.map-marker.environment.normal .marker-dot {
  background: #00bc8b;
}
.map-marker.environment.warning .marker-dot,
.map-marker.warning .marker-dot {
  background: #fc7d28;
}

@media (max-width: 1500px) {
  label {
    flex-basis: 268px;
  }

  .legend {
    margin-left: 120px;
  }
}

@media (max-width: 1280px) {
  .panorama-head {
    align-items: flex-start;
  }

  .legend {
    width: 100%;
    margin-left: 0;
  }
}
</style>
