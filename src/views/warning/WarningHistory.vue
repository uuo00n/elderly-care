<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Close, Download, Search, Refresh, Select } from '@element-plus/icons-vue'
import { warningApi } from '@/api/warning'
import { exportCsv } from '@/utils/exportCsv'

const loading = ref(false)
const resolving = ref(false)
const list = ref([])
const pagination = reactive({ page: 1, size: 14, total: 0 })
const resolveDialog = reactive({
  visible: false,
  row: null,
  form: { handler: '', remark: '' },
})

const filters = reactive({
  timeRange: [],
  type: '',
  level: '',
  status: '',
  person: '',
  room: '',
  deviceType: '',
})

const typeOptions = ['血压', '心率', '血氧', '环境', '设备']
const levelOptions = ['紧急', '重要', '一般']
const statusOptions = [
  { label: '全部', value: '' },
  { label: '待处理', value: 'pending' },
  { label: '已处理', value: 'processed' },
]
const personOptions = ['许江', '许万江', '孙发', '吴德顺']
const roomOptions = ['A1-101', 'A1-102', 'B1-101', 'C2-207']
const deviceOptions = ['手环', '环境监测', '蓝牙网关']

const displayRows = computed(() => list.value)

function buildParams() {
  const params = {
    page: pagination.page,
    size: pagination.size,
    type: filters.type,
    level: filters.level,
    status: filters.status,
    person: filters.person,
    room: filters.room,
    deviceType: filters.deviceType,
  }
  if (Array.isArray(filters.timeRange) && filters.timeRange.length === 2) {
    params.startTime = filters.timeRange[0]
    params.endTime = filters.timeRange[1]
  }
  return params
}

async function loadHistory() {
  loading.value = true
  try {
    const res = await warningApi.listHistory(buildParams())
    list.value = res?.items || []
    pagination.total = res?.total || 0
  } finally {
    loading.value = false
  }
}

function search() {
  pagination.page = 1
  loadHistory()
}

function reset() {
  Object.assign(filters, {
    timeRange: [],
    type: '',
    level: '',
    status: '',
    person: '',
    room: '',
    deviceType: '',
  })
  search()
}

function onSizeChange(size) {
  pagination.size = size
  pagination.page = 1
  loadHistory()
}

function onPageChange(page) {
  pagination.page = page
  loadHistory()
}

function openResolve(row) {
  resolveDialog.row = row
  resolveDialog.form = {
    handler: row.handler || '系统管理员',
    remark: row.remark || '',
  }
  resolveDialog.visible = true
}

async function submitResolve() {
  if (!resolveDialog.form.handler) {
    ElMessage.warning('请填写处理人')
    return
  }
  if (!resolveDialog.form.remark) {
    ElMessage.warning('请填写处理备注')
    return
  }
  resolving.value = true
  try {
    await warningApi.resolveHistory(resolveDialog.row.id, resolveDialog.form)
    ElMessage.success('处理成功')
    resolveDialog.visible = false
    loadHistory()
  } finally {
    resolving.value = false
  }
}

async function remove(row) {
  await ElMessageBox.confirm(`确认删除 ${row.person} 的告警记录？`, '删除告警', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })
  await warningApi.removeHistory(row.id)
  ElMessage.success('删除成功')
  loadHistory()
}

function exportRows() {
  exportCsv('告警历史', [
    { prop: 'type', label: '告警类型' },
    { prop: 'subtype', label: '告警子类型' },
    { prop: 'person', label: '涉事人员' },
    { prop: 'room', label: '涉事房间' },
    { prop: 'deviceType', label: '设备类型' },
    { prop: 'message', label: '告警消息' },
    { prop: 'alarmTime', label: '告警时间' },
    { prop: 'handler', label: '处理人' },
    { prop: 'remark', label: '处理备注' },
    { prop: 'source', label: '消息来源' },
  ], list.value)
}

onMounted(loadHistory)
</script>

<template>
  <div class="warning-history-page">
    <section class="history-shell" v-loading="loading">
      <header class="filter-panel">
        <div class="filters-line first">
          <label class="field time">
            <span>时间</span>
            <el-date-picker
              v-model="filters.timeRange"
              type="daterange"
              start-placeholder="请输入"
              end-placeholder="请输入"
              range-separator="→"
              value-format="YYYY-MM-DD"
            />
          </label>

          <label class="field">
            <span>告警类型</span>
            <el-select v-model="filters.type" placeholder="请选择" clearable>
              <el-option v-for="item in typeOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </label>

          <label class="field">
            <span>告警级别</span>
            <el-select v-model="filters.level" placeholder="请选择" clearable>
              <el-option v-for="item in levelOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </label>

          <label class="field">
            <span>处理状态</span>
            <el-select v-model="filters.status" placeholder="请选择" clearable>
              <el-option v-for="item in statusOptions" :key="item.value" :label="item.label" :value="item.value" />
            </el-select>
          </label>

          <label class="field person">
            <span>涉事人员</span>
            <el-select v-model="filters.person" placeholder="请选择" clearable>
              <el-option v-for="item in personOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </label>
        </div>

        <div class="filters-line second">
          <label class="field room">
            <span>涉事房间</span>
            <el-select v-model="filters.room" placeholder="请选择" clearable>
              <el-option v-for="item in roomOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </label>

          <label class="field device">
            <span>涉事设备类型</span>
            <el-select v-model="filters.deviceType" placeholder="请选择" clearable>
              <el-option v-for="item in deviceOptions" :key="item" :label="item" :value="item" />
            </el-select>
          </label>

          <div class="filter-actions">
            <el-button type="primary" :icon="Search" @click="search">查询</el-button>
            <el-button :icon="Refresh" @click="reset">重置</el-button>
          </div>

          <el-button type="primary" :icon="Download" class="export-btn" @click="exportRows">导出</el-button>
        </div>
      </header>

      <el-table
        :data="displayRows"
        class="history-table"
        :row-class-name="({ rowIndex }) => (rowIndex % 2 === 0 ? 'stripe-row' : '')"
      >
        <el-table-column type="index" label="序号" width="50" />
        <el-table-column prop="type" label="告警类型" width="100" />
        <el-table-column prop="subtype" label="告警子类型" width="150" />
        <el-table-column prop="person" label="涉事人员" width="120" />
        <el-table-column prop="room" label="涉事房间" width="100" />
        <el-table-column prop="deviceType" label="设备类型" width="120" />
        <el-table-column prop="message" label="告警消息" min-width="280" show-overflow-tooltip />
        <el-table-column prop="alarmTime" label="告警时间" width="190" />
        <el-table-column prop="handler" label="处理人" width="110" />
        <el-table-column prop="remark" label="处理备注" width="180" show-overflow-tooltip />
        <el-table-column prop="source" label="消息来源" width="140" />
        <el-table-column label="操作" width="72" fixed="right">
          <template #default="{ row }">
            <el-button v-if="row.status === 'pending'" link type="primary" @click="openResolve(row)">处理</el-button>
            <el-button v-else link class="processed-action" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <footer class="pager-row">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.size"
          layout="sizes, total, prev, pager, next, jumper"
          :page-sizes="[14, 20, 50, 100]"
          :total="pagination.total"
          @size-change="onSizeChange"
          @current-change="onPageChange"
        />
      </footer>
    </section>

    <el-dialog
      v-model="resolveDialog.visible"
      title="处理告警"
      width="520px"
      :close-on-click-modal="false"
      append-to-body
      destroy-on-close
    >
      <el-form :model="resolveDialog.form" label-width="84px">
        <el-form-item label="涉事人员">
          <el-input :model-value="resolveDialog.row?.person || ''" disabled />
        </el-form-item>
        <el-form-item label="告警消息">
          <el-input :model-value="resolveDialog.row?.message || ''" disabled />
        </el-form-item>
        <el-form-item label="处理人" required>
          <el-input v-model="resolveDialog.form.handler" placeholder="请输入处理人" />
        </el-form-item>
        <el-form-item label="处理备注" required>
          <el-input v-model="resolveDialog.form.remark" type="textarea" :rows="3" placeholder="请输入处理备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :icon="Close" @click="resolveDialog.visible = false">取消</el-button>
        <el-button type="primary" :icon="Select" :loading="resolving" @click="submitResolve">确认处理</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.warning-history-page {
  min-height: 100%;
  padding: 0 4px 4px;
  background: var(--c-bg);
}

.history-shell {
  min-height: 944px;
  padding: 20px 20px 18px;
  background: var(--c-bg-elevated);
  border-radius: 10px;
  box-shadow: 0 4px 10px rgba(229, 230, 235, 0.7);
  min-width: 0;
}

.filter-panel {
  min-height: 109px;
}

.filters-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 18px 32px;

  &.first {
    padding-right: 0;
  }

  &.second {
    margin-top: 18px;
  }
}

.field {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;

  > span {
    flex: 0 0 auto;
    min-width: max-content;
    text-align: right;
    font-size: 14px;
    color: #364560;
    white-space: nowrap;
    word-break: keep-all;
  }

  &.time > span {
    min-width: max-content;
  }

  &.room > span {
    min-width: max-content;
  }

  &.device > span {
    min-width: max-content;
  }

  :deep(.el-select),
  :deep(.el-date-editor) {
    width: 160px;
  }

  &.time :deep(.el-date-editor) {
    width: 310px;
  }
}

.filter-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;

  :deep(.el-button) {
    min-width: 72px;
    height: 32px;
    margin: 0;
    border-radius: var(--radius-control);
  }
}

.export-btn {
  min-width: 72px;
  height: 32px;
  margin-left: auto;
  border-radius: var(--radius-control);
}

:deep(.el-input__wrapper),
:deep(.el-select__wrapper) {
  height: 32px;
  border-radius: var(--radius-control);
  box-shadow: 0 0 0 1px #dcdfe6 inset;
}

.history-table {
  margin-top: 24px;
  color: #364560;
  font-size: 14px;
  width: 100%;

  :deep(.el-table__header-wrapper th.el-table__cell) {
    background: #fff;
    color: #1e273a;
    font-weight: 600;
  }

  :deep(.el-table__row:nth-child(odd)) {
    background: #f7f8fa;
  }

  :deep(.el-table__cell) {
    border-bottom: 0;
  }
}

.processed-action {
  color: #364560;
}

.pager-row {
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  height: 54px;
  overflow-x: auto;

  :deep(.el-pagination) {
    min-width: max-content;
  }
}

@media (max-width: 1280px) {
  .filters-line {
    gap: 12px 20px;
  }

  .export-btn {
    margin-left: 0;
  }
}
</style>
