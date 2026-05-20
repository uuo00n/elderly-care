<script setup>
import { computed, onMounted, ref } from 'vue'
import { Delete, Download, Plus, Upload } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import FilterBar from '@/components/common/FilterBar.vue'
import DataTable from '@/components/common/DataTable.vue'
import FormDialog from '@/components/common/FormDialog.vue'
import { fetchDict } from '@/api/dict'
import { deviceResourceApi } from '@/api/device'
import { useResourcePage } from '@/composables/useResourcePage'

const props = defineProps({
  type: { type: String, required: true },
  title: { type: String, required: true },
  deviceLabel: { type: String, required: true },
  defaultModel: { type: String, default: '' },
  defaultMetric: { type: String, default: '' },
})

const api = deviceResourceApi(props.type)
const onlineOptions = ref([])

function createDefaultForm() {
  return {
    id: '',
    deviceNo: '',
    sn: '',
    deviceName: '',
    model: props.defaultModel,
    location: '',
    installDate: '',
    onlineStatus: 'online',
    battery: props.type === 'bindings' ? null : 86,
    metric: props.defaultMetric,
    remark: '',
  }
}

const page = useResourcePage({
  api,
  defaultFilters: { deviceNo: '', location: '', onlineStatus: '' },
  defaultForm: createDefaultForm(),
  pageSize: 15,
})
const { loading, list, selection, filters, pagination, dialog, form } = page
pagination.pageSizes = [15, 20, 50, 100]

const metricLabel = computed(() => {
  if (props.type === 'fall-detection') return '告警能力'
  if (props.type === 'location-sensors') return '定位能力'
  if (props.type === 'bindings') return '接入能力'
  return '监测能力'
})

const filterFields = computed(() => [
  { label: '设备编号', prop: 'deviceNo', placeholder: '请输入', width: 220 },
  { label: '安装位置', prop: 'location', placeholder: '请输入', width: 220 },
  { label: '在线状态', prop: 'onlineStatus', type: 'select', options: onlineOptions.value, placeholder: '全部', width: 180 },
])

const columns = computed(() => [
  { prop: 'deviceNo', label: '设备编号', minWidth: 150, align: 'center' },
  { prop: 'sn', label: '设备SN', minWidth: 160, align: 'center' },
  { prop: 'deviceName', label: '设备名称', minWidth: 140, align: 'center' },
  { prop: 'model', label: '设备型号', minWidth: 120, align: 'center' },
  { prop: 'location', label: '安装位置', minWidth: 120, align: 'center' },
  { prop: 'installDate', label: '安装日期', minWidth: 120, align: 'center' },
  { prop: 'onlineStatus', label: '在线状态', minWidth: 100, align: 'center', slot: 'status' },
  { prop: 'battery', label: '当前电量', minWidth: 100, align: 'center', slot: 'battery' },
  { prop: 'metric', label: metricLabel.value, minWidth: 180, align: 'center' },
])

const formFields = computed(() => [
  { prop: 'deviceNo', label: '设备编号' },
  { prop: 'sn', label: '设备SN' },
  { prop: 'deviceName', label: '设备名称' },
  { prop: 'model', label: '设备型号' },
  { prop: 'location', label: '安装位置' },
  { prop: 'installDate', label: '安装日期', type: 'date' },
  { prop: 'onlineStatus', label: '在线状态', type: 'select', options: onlineOptions.value },
  { prop: 'battery', label: '当前电量', type: 'number', min: 0, max: 100 },
  { prop: 'metric', label: metricLabel.value },
  { prop: 'remark', label: '备注', type: 'textarea' },
])

const formRules = {
  deviceNo: [{ required: true, message: '请输入设备编号', trigger: 'blur' }],
  sn: [{ required: true, message: '请输入设备SN', trigger: 'blur' }],
  deviceName: [{ required: true, message: '请输入设备名称', trigger: 'blur' }],
  location: [{ required: true, message: '请输入安装位置', trigger: 'blur' }],
}

function labelOf(list, value, fallback = '') {
  return list.find((item) => item.value === value)?.label || fallback
}

function statusMeta(value) {
  return {
    label: labelOf(onlineOptions.value, value, value === 'online' ? '在线' : '离线'),
    type: value === 'online' ? 'success' : 'info',
  }
}

function openCreate() {
  page.openCreate(createDefaultForm())
}

async function save(payload) {
  await page.save(payload)
}

async function remove(row) {
  await page.remove(row, row.deviceNo)
}

async function batchRemove() {
  await page.batchRemove()
}

async function importRows() {
  const res = await api.import?.({ count: 3 })
  ElMessage.success(`导入成功${res?.imported ? `，新增 ${res.imported} 条` : ''}`)
  await page.load()
}

async function exportRows() {
  const res = await api.export?.({ ...filters })
  ElMessage.success(`导出成功${res?.exported != null ? `，共 ${res.exported} 条` : ''}`)
}

onMounted(async () => {
  onlineOptions.value = await fetchDict('onlineStatus')
  await page.load()
})
</script>

<template>
  <div class="device-resource-page">
    <section class="panel">
      <FilterBar
        :fields="filterFields"
        :model-value="filters"
        @update:model-value="(v) => Object.assign(filters, v)"
        @search="page.search"
        @reset="page.reset"
      />

      <div class="toolbar">
        <div class="toolbar-actions page-actions">
          <el-button type="primary" :icon="Plus" @click="openCreate">添加{{ deviceLabel }}</el-button>
          <el-button :icon="Delete" :disabled="!selection.length" @click="batchRemove">批量删除</el-button>
          <el-button :icon="Upload" @click="importRows">导入</el-button>
          <el-button :icon="Download" @click="exportRows">导出</el-button>
        </div>
      </div>

      <DataTable
        :columns="columns"
        :data="list"
        :loading="loading"
        :pagination="pagination"
        selectable
        :actions-width="150"
        @page-change="page.onPageChange"
        @sort="page.onSortChange"
        @selection-change="(rows) => (page.selection.value = rows)"
      >
        <template #status="{ row }">
          <el-tag :type="statusMeta(row.onlineStatus).type" effect="light">
            {{ statusMeta(row.onlineStatus).label }}
          </el-tag>
        </template>
        <template #battery="{ row }">
          <span v-if="row.battery == null">未获取</span>
          <span v-else class="battery">
            <span class="battery-icon" />
            {{ row.battery }}%
          </span>
        </template>
        <template #actions="{ row }">
          <el-button link type="primary" @click="page.openEdit(row)">编辑</el-button>
          <el-button link type="danger" @click="remove(row)">删除</el-button>
        </template>
      </DataTable>
    </section>

    <FormDialog
      v-model="dialog.visible"
      :title="dialog.mode === 'create' ? `添加${deviceLabel}` : `编辑${deviceLabel}`"
      :fields="formFields"
      :data="form"
      :rules="formRules"
      :loading="dialog.loading"
      width="640px"
      label-width="96px"
      @submit="save"
    />
  </div>
</template>

<style lang="scss" scoped>
.device-resource-page {
  min-height: 100%;
  padding: var(--space-page-y) var(--space-page-x);
  background: var(--c-bg);
}

.panel {
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 72px);
  padding: 20px;
  background: var(--c-panel-bg);
  border-radius: var(--radius-dialog);
  box-shadow: var(--shadow-panel);
}

.toolbar {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin: 16px 0 12px;
}

.toolbar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-left: auto;
}

.battery {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.battery-icon {
  width: 16px;
  height: 10px;
  border: 1px solid var(--c-success);
  border-radius: 2px;
  position: relative;
}

.battery-icon::after {
  content: '';
  position: absolute;
  left: 2px;
  top: 2px;
  width: 8px;
  height: 4px;
  background: var(--c-success);
}
</style>
