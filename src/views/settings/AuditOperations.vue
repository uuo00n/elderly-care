<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Download } from '@element-plus/icons-vue'
import FilterBar from '@/components/common/FilterBar.vue'
import DataTable from '@/components/common/DataTable.vue'
import { settingAuditApi } from '@/api/settings'
import { exportCsv } from '@/utils/exportCsv'

const loading = ref(false)
const list = ref([])
const filters = reactive({ keyword: '', module: null, action: null, result: null, timeRange: [] })
const pagination = reactive({ page: 1, size: 10, total: 0 })
const detailVisible = ref(false)
const activeRow = ref(null)

const moduleOptions = ['用户管理', '角色分配', '权限管理', '老人信息', '设备信息', '预警管理'].map((v) => ({ value: v, label: v }))
const actionOptions = ['新增', '编辑', '删除', '导出', '启用', '停用'].map((v) => ({ value: v, label: v }))
const resultOptions = [
  { value: 'success', label: '成功' },
  { value: 'failed', label: '失败' },
]

const filterFields = computed(() => [
  { prop: 'keyword', label: '关键字', placeholder: '操作人/对象/IP' },
  { prop: 'module', label: '模块', type: 'select', options: moduleOptions },
  { prop: 'action', label: '动作', type: 'select', options: actionOptions },
  { prop: 'result', label: '结果', type: 'select', options: resultOptions },
  { prop: 'timeRange', label: '操作时间', type: 'daterange' },
])

const columns = [
  { prop: 'operator', label: '操作人', minWidth: 100 },
  { prop: 'module', label: '模块', minWidth: 110 },
  { prop: 'action', label: '动作', width: 90 },
  { prop: 'target', label: '操作对象', minWidth: 150 },
  { prop: 'ip', label: '操作 IP', minWidth: 130 },
  { prop: 'result', label: '结果', width: 90, slot: 'result' },
  { prop: 'detail', label: '详情', minWidth: 150 },
  { prop: 'operatedAt', label: '操作时间', minWidth: 170 },
]

function resultMeta(result) {
  return result === 'success' ? { label: '成功', type: 'success' } : { label: '失败', type: 'danger' }
}

async function load() {
  loading.value = true
  try {
    const res = await settingAuditApi.operations({ ...filters, page: pagination.page, size: pagination.size })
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
  Object.assign(filters, payload || { keyword: '', module: null, action: null, result: null, timeRange: [] })
  pagination.page = 1
  load()
}

function onPageChange({ page, size }) {
  pagination.page = page
  pagination.size = size
  load()
}

function exportRows() {
  exportCsv('操作审计', [
    { prop: 'operator', label: '操作人' },
    { prop: 'module', label: '模块' },
    { prop: 'action', label: '动作' },
    { prop: 'target', label: '操作对象' },
    { prop: 'ip', label: '操作IP' },
    { prop: 'result', label: '结果', formatter: (v) => (v === 'success' ? '成功' : '失败') },
    { prop: 'detail', label: '详情' },
    { prop: 'operatedAt', label: '操作时间' },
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

    <el-drawer v-model="detailVisible" title="操作审计详情" size="460px">
      <el-descriptions v-if="activeRow" :column="1" border>
        <el-descriptions-item label="操作人">{{ activeRow.operator }}</el-descriptions-item>
        <el-descriptions-item label="模块">{{ activeRow.module }}</el-descriptions-item>
        <el-descriptions-item label="动作">{{ activeRow.action }}</el-descriptions-item>
        <el-descriptions-item label="对象">{{ activeRow.target }}</el-descriptions-item>
        <el-descriptions-item label="IP">{{ activeRow.ip }}</el-descriptions-item>
        <el-descriptions-item label="结果">
          <el-tag :type="resultMeta(activeRow.result).type" effect="light" size="small">
            {{ resultMeta(activeRow.result).label }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="详情">{{ activeRow.detail }}</el-descriptions-item>
        <el-descriptions-item label="时间">{{ activeRow.operatedAt }}</el-descriptions-item>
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
