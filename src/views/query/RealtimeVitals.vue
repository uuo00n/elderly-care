<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { fetchDicts } from '@/api/dict'
import { queryApi } from '@/api/query'

const loading = ref(false)
const data = ref({ buildings: [], floors: [], sources: [], current: {} })
const dicts = ref({ building: [], floor: [], source: [] })
const filters = reactive({ building: 'A', floor: 1, source: 'bluetooth-aoa' })

const title = computed(() => `${filters.building}1栋 - ${filters.floor} 楼  全景视图`)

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
  filters.building = 'A'
  filters.floor = 1
  filters.source = 'bluetooth-aoa'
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
        <button class="primary-btn" @click="load">查询</button>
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

      <div class="panorama-box">
        <span>全景图</span>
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
  grid-template-columns: 238px 1fr 238px 1fr 266px 54px 80px 1fr;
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
  height: calc(100vh - var(--h-header) - var(--h-tabs) - 205px);
  min-height: 520px;
  margin-top: 16px;
  background: #f2f3f5;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #364560;
  font-size: 16px;
  font-weight: 600;
}
</style>
