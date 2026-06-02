<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Download } from '@element-plus/icons-vue'
import dayjs from 'dayjs'
import FilterBar from '@/components/common/FilterBar.vue'
import DataTable from '@/components/common/DataTable.vue'
import StatsCards from '@/components/common/StatsCards.vue'
import { warningApi } from '@/api/warning'
import { exportCsv } from '@/utils/exportCsv'

const loading = ref(false)
const resolving = ref(false)
const list = ref([])
const pagination = reactive({ page: 1, size: 10, total: 0, pageSizes: [10, 20, 50, 100] })

const filters = reactive({
  timeRange: [],
  typeGroup: null,
  alarmType: null,
  status: null,
  messageSource: null,
  roomId: '',
  deviceType: '',
})

const typeGroupOptions = [
  { label: '老人告警', value: '老人告警' },
  { label: '环境告警', value: '环境告警' },
  { label: '设备告警', value: '设备告警' },
]

// 告警类型枚举（协议常量，可硬编码）
const alarmTypeOptions = [
  { label: '血压', value: 'blood_pressure' },
  { label: '心率', value: 'heart_rate' },
  { label: '血氧', value: 'blood_oxygen' },
  { label: '呼吸频率', value: 'respiratory_rate' },
  { label: '血糖', value: 'blood_glucose' },
  { label: '体重', value: 'weight' },
  { label: '温度', value: 'room_temperature' },
  { label: '湿度', value: 'room_humidity' },
  { label: '二氧化碳', value: 'room_co2' },
  { label: 'PM2.5', value: 'room_pm25' },
  { label: '雷达跌倒', value: 'radar_fall' },
  { label: '手环跌倒', value: 'bracelet_fall' },
  { label: '无心跳', value: 'no_heartbeat' },
  { label: '行为轨迹异常', value: 'trajectory_abnormal' },
  { label: '手环未佩戴', value: 'bracelet_unworn' },
  { label: '手环低电量', value: 'bracelet_low_battery' },
  { label: '手环离线', value: 'bracelet_offline' },
  { label: '雷达离线', value: 'radar_offline' },
]
const alarmTypeMap = alarmTypeOptions.reduce((acc, o) => ((acc[o.value] = o.label), acc), {})

const statusOptions = [
  { label: '待处理', value: 'pending' },
  { label: '已处理', value: 'processed' },
]

const sourceOptions = [
  { label: 'Kafka-仅数据', value: 'kafka-only' },
  { label: 'Kafka-已验证', value: 'kafka-checked' },
  { label: 'Flink', value: 'flink' },
]
const sourceMap = sourceOptions.reduce((acc, o) => ((acc[o.value] = o.label), acc), {})

const filterFields = [
  { prop: 'timeRange', label: '时间范围', type: 'daterange' },
  { prop: 'typeGroup', label: '告警组', type: 'select', options: typeGroupOptions, placeholder: '全部' },
  { prop: 'alarmType', label: '告警类型', type: 'select', options: alarmTypeOptions, placeholder: '全部', filterable: true },
  { prop: 'status', label: '处理状态', type: 'select', options: statusOptions, placeholder: '全部' },
  { prop: 'messageSource', label: '数据来源', type: 'select', options: sourceOptions, placeholder: '全部' },
  { prop: 'roomId', label: '涉事房间', placeholder: '请输入房间ID' },
  { prop: 'deviceType', label: '设备类型', placeholder: '请输入设备类型' },
]

const columns = [
  { prop: 'type', label: '告警类型', width: 110, formatter: (v) => alarmTypeMap[v] || v || '-' },
  { prop: 'subtype', label: '告警子类型', width: 140, formatter: (v) => v || '-' },
  { prop: 'person', label: '涉事人员', width: 120, formatter: (v) => v || '-' },
  { prop: 'room', label: '涉事房间', width: 110, formatter: (v) => v || '-' },
  { prop: 'deviceType', label: '设备类型', width: 120, formatter: (v) => v || '-' },
  { prop: 'message', label: '告警消息', minWidth: 240, showOverflowTooltip: true, formatter: (v) => v || '-' },
  { prop: 'alarmTime', label: '告警时间', width: 180, formatter: (v) => v || '-' },
  { prop: 'handler', label: '处理人', width: 110, formatter: (v) => v || '-' },
  { prop: 'remark', label: '处理备注', width: 160, showOverflowTooltip: true, formatter: (v) => v || '-' },
  { prop: 'source', label: '数据来源', width: 130, slot: 'source' },
]

const statsItems = computed(() => {
  const pending = list.value.filter((r) => r.status === 'pending').length
  const processed = list.value.filter((r) => r.status === 'processed').length
  return [
    { label: '预警总数', value: pagination.total, color: 'var(--c-text)', bg: 'var(--brand-primary-soft-2)' },
    { label: '待处理', value: pending, color: 'var(--c-danger)', bg: 'var(--c-elder-soft)', hint: '当前页统计' },
    { label: '已处理', value: processed, color: 'var(--c-env-strong)', bg: 'var(--c-env-soft)', hint: '当前页统计' },
  ]
})

function statusMeta(status) {
  return status === 'processed'
    ? { label: '已处理', type: 'success' }
    : { label: '待处理', type: 'warning' }
}

function sourceLabel(source) {
  return sourceMap[source] || source || '-'
}

function buildParams() {
  const params = {
    page: pagination.page,
    size: pagination.size,
    typeGroup: filters.typeGroup || undefined,
    alarmType: filters.alarmType || undefined,
    status: filters.status || '',
    messageSource: filters.messageSource || undefined,
    roomId: (filters.roomId || '').trim() || undefined,
    deviceType: (filters.deviceType || '').trim() || undefined,
  }
  if (Array.isArray(filters.timeRange) && filters.timeRange.length === 2) {
    params.startTime = dayjs(filters.timeRange[0]).format('YYYY-MM-DDT00:00:00')
    params.endTime = dayjs(filters.timeRange[1]).format('YYYY-MM-DDT23:59:59')
  }
  return params
}

async function loadHistory() {
  loading.value = true
  try {
    const res = await warningApi.listHistory(buildParams())
    list.value = res?.items || res?.records || []
    pagination.total = res?.total || 0
  } finally {
    loading.value = false
  }
}

function search(payload) {
  if (payload) Object.assign(filters, payload)
  pagination.page = 1
  loadHistory()
}

function reset(payload) {
  if (payload) Object.assign(filters, payload)
  pagination.page = 1
  loadHistory()
}

function onPageChange({ page, size }) {
  pagination.page = page
  pagination.size = size
  loadHistory()
}

// 详情弹窗
const detailVisible = ref(false)
const detailRow = ref(null)

function openDetail(row) {
  detailRow.value = row
  detailVisible.value = true
}

// 处理弹窗
const resolveDialog = reactive({ visible: false, row: null, remark: '' })

function openResolve(row) {
  resolveDialog.row = row
  resolveDialog.remark = ''
  resolveDialog.visible = true
}

async function submitResolve() {
  if (!resolveDialog.remark.trim()) {
    ElMessage.warning('请填写处理备注')
    return
  }
  resolving.value = true
  try {
    await warningApi.resolveHistory(resolveDialog.row.id, { remark: resolveDialog.remark.trim() })
    ElMessage.success('处理成功')
    resolveDialog.visible = false
    loadHistory()
  } finally {
    resolving.value = false
  }
}

function exportRows() {
  exportCsv('告警历史', [
    { prop: 'type', label: '告警类型', formatter: (v) => alarmTypeMap[v] || v || '' },
    { prop: 'subtype', label: '告警子类型' },
    { prop: 'person', label: '涉事人员' },
    { prop: 'room', label: '涉事房间' },
    { prop: 'deviceType', label: '设备类型' },
    { prop: 'message', label: '告警消息' },
    { prop: 'alarmTime', label: '告警时间' },
    { prop: 'handler', label: '处理人' },
    { prop: 'remark', label: '处理备注' },
    { prop: 'source', label: '数据来源', formatter: (v) => sourceLabel(v) },
    { prop: 'status', label: '处理状态', formatter: (v) => statusMeta(v).label },
  ], list.value)
}

onMounted(loadHistory)
</script>

<template>
  <div class="warning-history-page">
    <FilterBar
      :fields="filterFields"
      :model-value="filters"
      :loading="loading"
      surface="boxed"
      @update:model-value="(v) => Object.assign(filters, v)"
      @search="search"
      @reset="reset"
    >
      <template #extra>
        <el-button type="primary" :icon="Download" @click="exportRows">导出</el-button>
      </template>
    </FilterBar>

    <StatsCards :items="statsItems" />

    <DataTable
      :columns="columns"
      :data="list"
      :loading="loading"
      :pagination="pagination"
      :actions-width="140"
      @page-change="onPageChange"
    >
      <template #source="{ row }">
        <el-tag type="info" effect="light" size="small">{{ sourceLabel(row.source) }}</el-tag>
      </template>
      <template #actions="{ row }">
        <el-button link type="primary" @click="openDetail(row)">查看</el-button>
        <el-button v-if="row.status === 'pending'" link type="primary" @click="openResolve(row)">处理</el-button>
        <el-tag v-else type="success" effect="light" size="small">已处理</el-tag>
      </template>
    </DataTable>

    <el-dialog
      v-model="detailVisible"
      title="告警详情"
      width="640px"
      append-to-body
      destroy-on-close
    >
      <el-descriptions v-if="detailRow" :column="2" border>
        <el-descriptions-item label="告警类型">{{ alarmTypeMap[detailRow.type] || detailRow.type || '-' }}</el-descriptions-item>
        <el-descriptions-item label="告警子类型">{{ detailRow.subtype || '-' }}</el-descriptions-item>
        <el-descriptions-item label="涉事人员">{{ detailRow.person || '-' }}</el-descriptions-item>
        <el-descriptions-item label="涉事房间">{{ detailRow.room || '-' }}</el-descriptions-item>
        <el-descriptions-item label="设备类型">{{ detailRow.deviceType || '-' }}</el-descriptions-item>
        <el-descriptions-item label="处理状态">
          <el-tag :type="statusMeta(detailRow.status).type" effect="light" size="small">
            {{ statusMeta(detailRow.status).label }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="告警值">{{ detailRow.alarmValue ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="阈值">{{ detailRow.threshold ?? '-' }}</el-descriptions-item>
        <el-descriptions-item label="告警时间">{{ detailRow.alarmTime || '-' }}</el-descriptions-item>
        <el-descriptions-item label="数据来源">{{ sourceLabel(detailRow.source) }}</el-descriptions-item>
        <el-descriptions-item label="处理人">{{ detailRow.handler || '-' }}</el-descriptions-item>
        <el-descriptions-item label="处理时间">{{ detailRow.handleTime || '-' }}</el-descriptions-item>
        <el-descriptions-item label="告警消息" :span="2">{{ detailRow.message || '-' }}</el-descriptions-item>
        <el-descriptions-item label="处理备注" :span="2">{{ detailRow.remark || '-' }}</el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="resolveDialog.visible"
      title="处理告警"
      width="520px"
      :close-on-click-modal="false"
      append-to-body
      destroy-on-close
    >
      <el-form label-width="84px">
        <el-form-item label="涉事人员">
          <el-input :model-value="resolveDialog.row?.person || '-'" disabled />
        </el-form-item>
        <el-form-item label="告警消息">
          <el-input :model-value="resolveDialog.row?.message || '-'" disabled />
        </el-form-item>
        <el-form-item label="处理备注" required>
          <el-input v-model="resolveDialog.remark" type="textarea" :rows="3" placeholder="请输入处理备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="resolveDialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="resolving" @click="submitResolve">确认处理</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.warning-history-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
  padding: 16px 20px 24px;
  background: var(--c-bg);
}
</style>
