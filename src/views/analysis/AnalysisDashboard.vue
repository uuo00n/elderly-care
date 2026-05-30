<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import VChart from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, LineChart, PieChart } from 'echarts/charts'
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components'
import { Download, Refresh } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { analysisApi } from '@/api/analysis'
import FilterBar from '@/components/common/FilterBar.vue'
import StatsCards from '@/components/common/StatsCards.vue'
import DataTable from '@/components/common/DataTable.vue'
import { exportCsv } from '@/utils/exportCsv'

use([CanvasRenderer, LineChart, BarChart, PieChart, GridComponent, LegendComponent, TooltipComponent])

const props = defineProps({
  type: { type: String, default: 'realtime' },
})

const loading = ref(false)
const filters = reactive({ keyword: '', range: [] })
const pagination = reactive({ page: 1, size: 10, total: 0, pageSizes: [10, 20, 50] })
const stats = ref([])
const trend = ref({ labels: [], series: [] })
const distribution = ref([])
const rows = ref([])
const detailVisible = ref(false)
const activeRow = ref(null)

const isRealtime = computed(() => props.type === 'realtime')
const pageTitle = computed(() => (isRealtime.value ? '实时 Dashboard' : '离线分析 Dashboard'))

const filterFields = computed(() => [
  { prop: 'keyword', label: isRealtime.value ? '老人 / 房间' : '老人姓名', placeholder: '请输入关键字' },
  { prop: 'range', label: '时间范围', type: 'daterange' },
])

const columns = computed(() => (isRealtime.value
  ? [
      { prop: 'room', label: '房间', minWidth: 110, align: 'center' },
      { prop: 'elderName', label: '老人姓名', minWidth: 110, align: 'center' },
      { prop: 'heartRate', label: '心率', minWidth: 100, align: 'center', formatter: (v) => `${v} 次 / 分` },
      { prop: 'oxygen', label: '血氧', minWidth: 100, align: 'center', formatter: (v) => `${v}%` },
      { prop: 'temperature', label: '室温', minWidth: 100, align: 'center', formatter: (v) => `${v}℃` },
      { prop: 'status', label: '状态', minWidth: 100, align: 'center', slot: 'status' },
      { prop: 'updatedAt', label: '更新时间', minWidth: 180, align: 'center' },
    ]
  : [
      { prop: 'period', label: '统计周期', minWidth: 120, align: 'center' },
      { prop: 'elderName', label: '老人姓名', minWidth: 110, align: 'center' },
      { prop: 'warningCount', label: '告警次数', minWidth: 110, align: 'center' },
      { prop: 'avgHeartRate', label: '平均心率', minWidth: 120, align: 'center', formatter: (v) => `${v} 次 / 分` },
      { prop: 'avgOxygen', label: '平均血氧', minWidth: 120, align: 'center', formatter: (v) => `${v}%` },
      { prop: 'activeHours', label: '活动时长', minWidth: 120, align: 'center', formatter: (v) => `${v} 小时` },
      { prop: 'riskLevel', label: '风险等级', minWidth: 110, align: 'center', slot: 'risk' },
    ]))

const trendOption = computed(() => ({
  color: ['#2f54eb', '#1ec997'],
  tooltip: { trigger: 'axis' },
  legend: { top: 0, right: 8, textStyle: { color: '#677280' } },
  grid: { left: 36, right: 24, top: 42, bottom: 28 },
  xAxis: { type: 'category', data: trend.value.labels, axisTick: { show: false }, axisLine: { lineStyle: { color: '#d9dee8' } } },
  yAxis: { type: 'value', splitLine: { lineStyle: { color: '#eef1f5' } } },
  series: trend.value.series.map((item) => ({
    name: item.name,
    type: isRealtime.value ? 'line' : 'bar',
    smooth: true,
    barWidth: 18,
    data: item.data,
  })),
}))

const pieOption = computed(() => ({
  color: distribution.value.map((item) => item.color),
  tooltip: { trigger: 'item' },
  legend: { bottom: 0, textStyle: { color: '#677280' } },
  series: [{
    type: 'pie',
    radius: ['48%', '70%'],
    center: ['50%', '44%'],
    avoidLabelOverlap: true,
    label: { formatter: '{b}\n{c}', color: '#364560' },
    data: distribution.value,
  }],
}))

async function load() {
  loading.value = true
  try {
    const api = isRealtime.value ? analysisApi.realtime : analysisApi.offline
    const res = await api({ ...filters, page: pagination.page, size: pagination.size })
    stats.value = res.stats || []
    trend.value = res.trend || { labels: [], series: [] }
    distribution.value = res.distribution || []
    rows.value = res.table?.items || []
    pagination.total = res.table?.total || 0
  } finally {
    loading.value = false
  }
}

function search() {
  pagination.page = 1
  load()
}

function reset() {
  filters.keyword = ''
  filters.range = []
  search()
}

async function refresh() {
  await load()
  ElMessage.success('数据已刷新')
}

function exportRows() {
  const cols = columns.value.map((c) => {
    if (c.prop === 'status') return { ...c, formatter: (v) => (v === 'warning' ? '异常' : '正常') }
    if (c.prop === 'riskLevel') return { ...c, formatter: (v) => `${v}风险` }
    return c
  })
  exportCsv(`${pageTitle.value}明细`, cols, rows.value)
}

function onPageChange({ page, size }) {
  pagination.page = page
  pagination.size = size
  load()
}

function riskType(level) {
  if (level === '高') return 'danger'
  if (level === '中') return 'warning'
  return 'success'
}

function openDetail(row) {
  activeRow.value = row
  detailVisible.value = true
}

onMounted(load)
watch(() => props.type, () => {
  reset()
})
</script>

<template>
  <div class="analysis-page">
    <FilterBar
      :model-value="filters"
      :fields="filterFields"
      surface="boxed"
      @update:model-value="(v) => Object.assign(filters, v)"
      @search="search"
      @reset="reset"
    >
      <template #extra>
        <el-button :icon="Refresh" @click="refresh">刷新</el-button>
        <el-button :icon="Download" @click="exportRows">导出</el-button>
      </template>
    </FilterBar>

    <StatsCards :items="stats" />

    <section class="dashboard-grid" v-loading="loading">
      <div class="chart-panel wide">
        <header>{{ pageTitle }}趋势</header>
        <VChart class="chart" :option="trendOption" autoresize />
      </div>
      <div class="chart-panel">
        <header>{{ isRealtime ? '实时状态分布' : '风险等级分布' }}</header>
        <VChart class="chart" :option="pieOption" autoresize />
      </div>
    </section>

    <DataTable
      :columns="columns"
      :data="rows"
      :loading="loading"
      :pagination="pagination"
      @page-change="onPageChange"
      @row-click="openDetail"
    >
      <template #status="{ row }">
        <el-tag :type="row.status === 'warning' ? 'warning' : 'success'" effect="light">
          {{ row.status === 'warning' ? '异常' : '正常' }}
        </el-tag>
      </template>
      <template #risk="{ row }">
        <el-tag :type="riskType(row.riskLevel)" effect="light">{{ row.riskLevel }}风险</el-tag>
      </template>
    </DataTable>

    <el-drawer
      v-model="detailVisible"
      :title="isRealtime ? '实时监测详情' : '离线分析详情'"
      size="460px"
      destroy-on-close
    >
      <el-descriptions v-if="activeRow" :column="1" border>
        <template v-if="isRealtime">
          <el-descriptions-item label="房间">{{ activeRow.room }}</el-descriptions-item>
          <el-descriptions-item label="老人姓名">{{ activeRow.elderName }}</el-descriptions-item>
          <el-descriptions-item label="心率">{{ activeRow.heartRate }} 次 / 分</el-descriptions-item>
          <el-descriptions-item label="血氧">{{ activeRow.oxygen }}%</el-descriptions-item>
          <el-descriptions-item label="室温">{{ activeRow.temperature }}℃</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag :type="activeRow.status === 'warning' ? 'warning' : 'success'" effect="light">
              {{ activeRow.status === 'warning' ? '异常' : '正常' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="更新时间">{{ activeRow.updatedAt }}</el-descriptions-item>
        </template>
        <template v-else>
          <el-descriptions-item label="统计周期">{{ activeRow.period }}</el-descriptions-item>
          <el-descriptions-item label="老人姓名">{{ activeRow.elderName }}</el-descriptions-item>
          <el-descriptions-item label="告警次数">{{ activeRow.warningCount }} 次</el-descriptions-item>
          <el-descriptions-item label="平均心率">{{ activeRow.avgHeartRate }} 次 / 分</el-descriptions-item>
          <el-descriptions-item label="平均血氧">{{ activeRow.avgOxygen }}%</el-descriptions-item>
          <el-descriptions-item label="活动时长">{{ activeRow.activeHours }} 小时</el-descriptions-item>
          <el-descriptions-item label="风险等级">
            <el-tag :type="riskType(activeRow.riskLevel)" effect="light">{{ activeRow.riskLevel }}风险</el-tag>
          </el-descriptions-item>
        </template>
      </el-descriptions>
    </el-drawer>
  </div>
</template>

<style lang="scss" scoped>
.analysis-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 16px;
  min-height: 100%;
  background: var(--c-bg);
}

.dashboard-grid {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(320px, 1fr);
  gap: 16px;
}

.chart-panel {
  height: 320px;
  padding: 16px 20px 12px;
  background: #fff;
  border: 1px solid #e6ecf2;
  border-radius: 4px;

  header {
    height: 24px;
    color: #1e273a;
    font-size: 16px;
    font-weight: 600;
  }
}

.chart {
  width: 100%;
  height: 260px;
}

@media (max-width: 1280px) {
  .dashboard-grid {
    grid-template-columns: 1fr;
  }
}
</style>
