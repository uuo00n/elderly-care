<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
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
        <button class="primary-btn" @click="load">查询</button>
        <button class="plain-btn" @click="reset">重置</button>
        <button class="plain-btn wide" @click="setDefault">设为默认</button>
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

      <div class="panorama-box" :class="{ empty: !hasMarkers }">
        <template v-if="hasMarkers">
          <div class="floor-shell">
            <div class="room-grid">
              <div v-for="room in 10" :key="room" class="room-cell">{{ 100 + room }}</div>
            </div>
            <button
              v-for="item in markers"
              :key="item.id"
              class="map-marker"
              :class="[item.type, item.status]"
              :style="{ left: `${item.x}%`, top: `${item.y}%` }"
              :title="item.name || item.label"
            >
              <span class="marker-dot"></span>
              <span class="marker-label">{{ item.name || item.label }}</span>
            </button>
          </div>
        </template>
        <el-empty v-else description="暂无全景定位数据" />
      </div>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.query-page {
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 32px);
  margin: 4px;
}
.query-card {
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 40px);
  background: #fff;
  border-radius: 10px;
  padding: 20px;
}
.filter-row {
  display: grid;
  align-items: center;
  column-gap: 10px;
}
.panorama-filter {
  grid-template-columns: 238px 1fr 238px 1fr 266px 1fr 260px 54px 60px 80px;
}
label {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #364560;
  font-size: 14px;
}
label span {
  width: 28px;
  text-align: right;
}
select {
  width: 200px;
  height: 32px;
  border: 1px solid #d9dee8;
  border-radius: 2px;
  padding: 0 28px 0 10px;
  color: #364560;
  background: #fff;
  outline: none;
}
input {
  width: 200px;
  height: 32px;
  border: 1px solid #d9dee8;
  border-radius: 2px;
  padding: 0 10px;
  color: #364560;
  background: #fff;
  outline: none;
  box-sizing: border-box;
}
.primary-btn,
.plain-btn {
  height: 32px;
  border-radius: 2px;
  border: 0;
  font-size: 14px;
  cursor: pointer;
}
.primary-btn {
  width: 60px;
  color: #fff;
  background: #2f54eb;
}
.plain-btn {
  width: 60px;
  color: #364560;
  background: #fff;
  border: 1px solid #b9c2cb;
}
.plain-btn.wide { width: 80px; }
.panorama-head {
  display: flex;
  align-items: center;
  margin-top: 15px;
  height: 40px;
}
h2 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #364560;
}
.legend {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-left: 246px;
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
.floor-shell {
  position: relative;
  width: calc(100% - 56px);
  height: calc(100% - 48px);
  border: 2px solid #ccd3df;
  background: rgba(255, 255, 255, 0.7);
}
.room-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  grid-template-rows: repeat(2, 1fr);
  height: 100%;
}
.room-cell {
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
</style>
