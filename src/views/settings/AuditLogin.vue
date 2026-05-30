<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Download } from '@element-plus/icons-vue'
import FilterBar from '@/components/common/FilterBar.vue'
import DataTable from '@/components/common/DataTable.vue'
import { settingAuditApi } from '@/api/settings'
import { exportCsv } from '@/utils/exportCsv'

const loading = ref(false)
const list = ref([])
const filters = reactive({ keyword: '', result: null, timeRange: [] })
const pagination = reactive({ page: 1, size: 10, total: 0 })
const detailVisible = ref(false)
const activeRow = ref(null)

const resultOptions = [
  { value: 'success', label: '成功' },
  { value: 'failed', label: '失败' },
]

const filterFields = computed(() => [
  { prop: 'keyword', label: '关键字', placeholder: '用户/IP' },
  { prop: 'result', label: '登录结果', type: 'select', options: resultOptions },
  { prop: 'timeRange', label: '登录时间', type: 'daterange' },
])

const columns = [
  { prop: 'username', label: '用户名', minWidth: 110 },
  { prop: 'name', label: '姓名', minWidth: 100 },
  { prop: 'department', label: '部门', minWidth: 100 },
  { prop: 'ip', label: '登录 IP', minWidth: 130 },
  { prop: 'device', label: '设备/浏览器', minWidth: 160 },
  { prop: 'result', label: '结果', width: 90, slot: 'result' },
  { prop: 'message', label: '说明', minWidth: 130 },
  { prop: 'loginAt', label: '登录时间', minWidth: 170 },
]

function resultMeta(result) {
  return result === 'success' ? { label: '成功', type: 'success' } : { label: '失败', type: 'danger' }
}

async function load() {
  loading.value = true
  try {
    const res = await settingAuditApi.login({ ...filters, page: pagination.page, size: pagination.size })
    list.value = res.items || []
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

function reset(payload) {
  Object.assign(filters, payload || { keyword: '', result: null, timeRange: [] })
  pagination.page = 1
  load()
}

function onPageChange({ page, size }) {
  pagination.page = page
  pagination.size = size
  load()
}

function exportRows() {
  exportCsv('登录审计', [
    { prop: 'username', label: '用户名' },
    { prop: 'name', label: '姓名' },
    { prop: 'department', label: '部门' },
    { prop: 'ip', label: '登录IP' },
    { prop: 'device', label: '设备/浏览器' },
    { prop: 'result', label: '结果', formatter: (v) => (v === 'success' ? '成功' : '失败') },
    { prop: 'message', label: '说明' },
    { prop: 'loginAt', label: '登录时间' },
  ], list.value)
}

function openDetail(row) {
  activeRow.value = row
  detailVisible.value = true
}

onMounted(load)
</script>

<template>
  <div class="settings-page">
    <FilterBar
      :fields="filterFields"
      :model-value="filters"
      surface="boxed"
      @update:model-value="(v) => Object.assign(filters, v)"
      @search="search"
      @reset="reset"
    >
      <template #extra>
        <el-button :icon="Download" @click="exportRows">导出</el-button>
      </template>
    </FilterBar>

    <DataTable
      :columns="columns"
      :data="list"
      :loading="loading"
      :pagination="pagination"
      @page-change="onPageChange"
      @row-click="openDetail"
    >
      <template #result="{ row }">
        <el-tag :type="resultMeta(row.result).type" effect="light" size="small">
          {{ resultMeta(row.result).label }}
        </el-tag>
      </template>
    </DataTable>

    <el-drawer v-model="detailVisible" title="登录审计详情" size="440px">
      <el-descriptions v-if="activeRow" :column="1" border>
        <el-descriptions-item label="用户名">{{ activeRow.username }}</el-descriptions-item>
        <el-descriptions-item label="姓名">{{ activeRow.name }}</el-descriptions-item>
        <el-descriptions-item label="部门">{{ activeRow.department }}</el-descriptions-item>
        <el-descriptions-item label="IP">{{ activeRow.ip }}</el-descriptions-item>
        <el-descriptions-item label="设备">{{ activeRow.device }}</el-descriptions-item>
        <el-descriptions-item label="结果">
          <el-tag :type="resultMeta(activeRow.result).type" effect="light" size="small">
            {{ resultMeta(activeRow.result).label }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="说明">{{ activeRow.message }}</el-descriptions-item>
        <el-descriptions-item label="时间">{{ activeRow.loginAt }}</el-descriptions-item>
      </el-descriptions>
    </el-drawer>
  </div>
</template>

<style lang="scss" scoped>
.settings-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
  padding: 16px 20px 24px;
  background: var(--c-bg);
}
</style>
