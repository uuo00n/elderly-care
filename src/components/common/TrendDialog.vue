<script setup>
import { ref, reactive, watch, shallowRef, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts'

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
const chartInst = shallowRef(null)

const filters = reactive({
  range: props.defaultRange,
  granularity: 'day',
})

const summary = ref({ min: '-', max: '-', avg: '-' })

watch(() => props.modelValue, (v) => { visible.value = v })
watch(visible, (v) => {
  emit('update:modelValue', v)
  if (v) {
    setTimeout(() => { initChart(); load() }, 50)
  } else {
    chartInst.value?.dispose()
    chartInst.value = null
  }
})

function initChart() {
  if (!chartRef.value) return
  if (chartInst.value) return
  chartInst.value = echarts.init(chartRef.value)
}

async function load() {
  if (!props.fetcher) return
  loading.value = true
  try {
    const res = await props.fetcher({ metric: props.metric, ...filters })
    const xs = res?.xs || []
    const ys = res?.ys || []
    if (chartInst.value) {
      chartInst.value.setOption({
        tooltip: { trigger: 'axis' },
        grid: { left: 40, right: 20, top: 30, bottom: 40 },
        xAxis: { type: 'category', data: xs, boundaryGap: false },
        yAxis: { type: 'value' },
        series: [{
          name: props.metric,
          type: 'line',
          smooth: true,
          data: ys,
          itemStyle: { color: '#2f54eb' },
          areaStyle: { color: 'rgba(47,84,235,0.1)' },
        }],
      })
    }
    if (ys.length) {
      summary.value = {
        min: Math.min(...ys),
        max: Math.max(...ys),
        avg: (ys.reduce((a, b) => a + b, 0) / ys.length).toFixed(1),
      }
    } else {
      summary.value = { min: '-', max: '-', avg: '-' }
    }
  } finally {
    loading.value = false
  }
}

onBeforeUnmount(() => chartInst.value?.dispose())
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
        <el-button type="primary" @click="load">查询</el-button>
      </div>
      <div class="summary">
        <span>最小：<b>{{ summary.min }}</b></span>
        <span>最大：<b>{{ summary.max }}</b></span>
        <span>平均：<b>{{ summary.avg }}</b></span>
      </div>
    </div>
    <div ref="chartRef" v-loading="loading" class="chart" />
  </el-dialog>
</template>

<style lang="scss" scoped>
.head { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; flex-wrap: wrap; gap: 8px; }
.filters { display: flex; align-items: center; gap: 8px; .lbl { font-size: 13px; color: #364560; } }
.summary { display: flex; gap: 16px; font-size: 13px; color: #677280; b { color: #2f54eb; margin-left: 4px; } }
.chart { width: 100%; height: 360px; }
</style>
