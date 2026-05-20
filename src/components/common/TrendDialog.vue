<script setup>
import { computed, nextTick, reactive, ref, watch } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { LineChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { Search } from '@element-plus/icons-vue'

use([CanvasRenderer, LineChart, GridComponent, LegendComponent, TooltipComponent])

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '趋势' },
  metric: { type: String, default: '' },
  fetcher: { type: Function, default: null },
  width: { type: String, default: '900px' },
  defaultRange: { type: String, default: '7d' },
})
const emit = defineEmits(['update:modelValue'])

const visible = ref(props.modelValue)
const loading = ref(false)
const chartRef = ref(null)
const filters = reactive({ range: props.defaultRange, granularity: 'day' })
const seriesData = ref({ labels: [], series: [] })
const summary = ref({ min: '-', max: '-', avg: '-' })

const autoresize = { throttle: 100 }
const hasData = computed(() => seriesData.value.series.some((item) => item.data?.length))
const chartOption = computed(() => ({
  color: ['#2f54eb', '#1ec997', '#fc7d28', '#ff3b4a'],
  tooltip: { trigger: 'axis' },
  legend: { top: 0, right: 8, textStyle: { color: '#677280' } },
  grid: { left: 40, right: 20, top: 42, bottom: 36 },
  xAxis: {
    type: 'category',
    data: seriesData.value.labels,
    boundaryGap: false,
    axisTick: { show: false },
    axisLine: { lineStyle: { color: '#d9dee8' } },
  },
  yAxis: {
    type: 'value',
    splitLine: { lineStyle: { color: '#eef1f5' } },
  },
  series: seriesData.value.series.map((item) => ({
    name: item.name,
    type: 'line',
    smooth: true,
    data: item.data,
    areaStyle: item.area ? { opacity: 0.08 } : undefined,
  })),
}))

watch(() => props.modelValue, (v) => { visible.value = v })
watch(visible, async (v) => {
  emit('update:modelValue', v)
  if (v) {
    await nextTick()
    await load()
    await nextTick()
    chartRef.value?.resize()
  }
})

function normalizeTrend(res) {
  const labels = res?.labels || res?.xs || []
  if (Array.isArray(res?.series)) return { labels, series: res.series }
  if (Array.isArray(res?.ys)) return { labels, series: [{ name: props.metric || '趋势', data: res.ys, area: true }] }
  const systolic = res?.systolic || []
  const diastolic = res?.diastolic || []
  return {
    labels,
    series: [
      { name: '收缩压', data: systolic },
      { name: '舒张压', data: diastolic },
    ].filter((item) => item.data.length),
  }
}

function updateSummary(series) {
  const values = series.flatMap((item) => item.data || []).filter((v) => Number.isFinite(Number(v))).map(Number)
  if (!values.length) {
    summary.value = { min: '-', max: '-', avg: '-' }
    return
  }
  summary.value = {
    min: Math.min(...values),
    max: Math.max(...values),
    avg: (values.reduce((a, b) => a + b, 0) / values.length).toFixed(1),
  }
}

async function load() {
  if (!props.fetcher) {
    seriesData.value = { labels: [], series: [] }
    updateSummary([])
    return
  }
  loading.value = true
  try {
    const res = await props.fetcher({ metric: props.metric, ...filters })
    const normalized = normalizeTrend(res)
    seriesData.value = normalized
    updateSummary(normalized.series)
  } catch {
    seriesData.value = { labels: [], series: [] }
    updateSummary([])
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="title"
    :width="width"
    :close-on-click-modal="false"
    append-to-body
    destroy-on-close
  >
    <div class="head">
      <div class="filters">
        <span class="lbl">时间范围</span>
        <el-select v-model="filters.range" style="width: 120px" @change="load">
          <el-option label="今天" value="1d" />
          <el-option label="近7天" value="7d" />
          <el-option label="近30天" value="30d" />
        </el-select>
        <span class="lbl">粒度</span>
        <el-select v-model="filters.granularity" style="width: 100px" @change="load">
          <el-option label="小时" value="hour" />
          <el-option label="天" value="day" />
        </el-select>
        <el-button type="primary" :icon="Search" @click="load">查询</el-button>
      </div>
      <div class="summary">
        <span>最小：<b>{{ summary.min }}</b></span>
        <span>最大：<b>{{ summary.max }}</b></span>
        <span>平均：<b>{{ summary.avg }}</b></span>
      </div>
    </div>
    <el-empty v-if="!loading && !hasData" class="empty" description="暂无趋势数据" />
    <VChart
      v-show="loading || hasData"
      ref="chartRef"
      class="chart"
      :option="chartOption"
      :loading="loading"
      :autoresize="autoresize"
    />
  </el-dialog>
</template>

<style lang="scss" scoped>
.head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px; }
.filters { display: flex; align-items: center; gap: 8px; .lbl { font-size: 13px; color: #364560; white-space: nowrap; word-break: keep-all; } }
.summary { display: flex; gap: 16px; font-size: 13px; color: #677280; b { color: #2f54eb; margin-left: 4px; } }
.chart { width: 100%; height: 360px; }
.empty { height: 360px; }
</style>
