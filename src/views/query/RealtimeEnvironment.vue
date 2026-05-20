<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessageBox, ElMessage } from 'element-plus'
import FilterBar from '@/components/common/FilterBar.vue'
import DataTable from '@/components/common/DataTable.vue'
import TrendDialog from '@/components/common/TrendDialog.vue'
import TrackDialog from '@/components/common/TrackDialog.vue'
import { fetchDicts } from '@/api/dict'
import { queryApi } from '@/api/query'

const loading = ref(false)
const dicts = ref({ building: [], floor: [] })
const rows = ref([])
const filters = reactive({ building: 'A', floor: 1, room: 102, name: '张三' })
const pagination = reactive({ page: 1, size: 15, total: 0, pageSizes: [15, 20, 50, 100] })
const trend = reactive({ visible: false, row: null })
const track = reactive({ visible: false, row: null })

const roomOptions = [102, 103, 104].map((value) => ({ value, label: `${value}` }))
const nameOptions = ['张三', '许江', '许万江', '孙发', '吴德顺'].map((value) => ({ value, label: value }))

const filterFields = computed(() => [
  { prop: 'building', label: '楼栋', type: 'select', options: dicts.value.building, width: 200 },
  { prop: 'floor', label: '楼层', type: 'select', options: dicts.value.floor, width: 200 },
  { prop: 'room', label: '房间', type: 'select', options: roomOptions, width: 200 },
  { prop: 'name', label: '姓名', type: 'select', options: nameOptions, width: 200, filterable: true },
])

const columns = [
  { prop: 'floorInfo', label: '楼层信息', minWidth: 120, align: 'center' },
  { prop: 'roomInfo', label: '房间信息', minWidth: 130, align: 'center' },
  { prop: 'name', label: '人员名称', minWidth: 110, align: 'center' },
  { prop: 'gender', label: '性别', width: 80, align: 'center' },
  { prop: 'age', label: '年龄', width: 90, align: 'center' },
  { prop: 'bloodPressure', label: '血压', minWidth: 130, align: 'center', slot: 'bloodPressure' },
  { prop: 'oxygen', label: '血氧', width: 90, align: 'center' },
  { prop: 'pulse', label: '心率', width: 90, align: 'center' },
  { prop: 'track', label: '行动轨迹', minWidth: 110, align: 'center', slot: 'track' },
  { prop: 'temperature', label: '室内温度', minWidth: 110, align: 'center' },
  { prop: 'humidity', label: '室内湿度', minWidth: 110, align: 'center' },
  { prop: 'co2', label: '二氧化碳浓度', minWidth: 140, align: 'center' },
  { prop: 'formaldehyde', label: '甲醛浓度', minWidth: 110, align: 'center' },
]

async function loadDicts() {
  const res = await fetchDicts(['building', 'floor'])
  dicts.value = { building: res.building || [], floor: res.floor || [] }
}

async function load() {
  loading.value = true
  try {
    const res = await queryApi.realtimeList({ ...filters, page: pagination.page, size: pagination.size })
    rows.value = res.items || []
    pagination.total = res.total || 0
  } finally {
    loading.value = false
  }
}

function search(payload) {
  Object.assign(filters, payload || {})
  pagination.page = 1
  load()
}

function reset() {
  Object.assign(filters, { building: 'A', floor: 1, room: 102, name: '张三' })
  search(filters)
}

function onPageChange({ page, size }) {
  pagination.page = page
  pagination.size = size
  load()
}

async function removeRow(row) {
  await ElMessageBox.confirm(`确认删除 ${row.name} 的实时数据？`, '提示', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })
  await queryApi.removeRealtime(row.id)
  ElMessage.success('删除成功')
  if (rows.value.length === 1 && pagination.page > 1) pagination.page -= 1
  await load()
}

function openTrend(row) {
  trend.row = row
  trend.visible = true
}

function openTrack(row) {
  track.row = row
  track.visible = true
}

function fetchTrend(params) {
  return queryApi.trend({
    id: trend.row?.id,
    name: trend.row?.name,
    grain: params.granularity === 'hour' ? '小时' : '天',
    range: params.range,
  })
}

function fetchTrack() {
  return queryApi.track({
    personId: track.row?.id,
    name: track.row?.name,
  })
}

onMounted(async () => {
  await loadDicts()
  await load()
})
</script>

<template>
  <div class="query-page">
    <section class="query-card">
      <FilterBar
        :fields="filterFields"
        :model-value="filters"
        @update:model-value="(v) => Object.assign(filters, v)"
        @search="search"
        @reset="reset"
      />

      <DataTable
        class="query-table"
        :columns="columns"
        :data="rows"
        :loading="loading"
        :pagination="pagination"
        :actions-width="80"
        @page-change="onPageChange"
      >
        <template #bloodPressure="{ row }">
          <el-button link type="primary" @click="openTrend(row)">{{ row.bloodPressure }}</el-button>
        </template>
        <template #track="{ row }">
          <el-button link type="primary" @click="openTrack(row)">点击查看</el-button>
        </template>
        <template #actions="{ row }">
          <el-button link type="danger" @click="removeRow(row)">删除</el-button>
        </template>
      </DataTable>
    </section>

    <TrendDialog
      v-model="trend.visible"
      title="血压趋势分析"
      metric="血压"
      :fetcher="fetchTrend"
      width="760px"
    />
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
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 32px);
  margin: 4px;
}

.query-card {
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 40px);
  background: var(--c-panel-bg);
  border-radius: var(--radius-dialog);
  padding: 20px;
}

.query-table {
  margin-top: 16px;

  :deep(.el-table) {
    color: #364560;
    font-size: 14px;
  }
}
</style>
