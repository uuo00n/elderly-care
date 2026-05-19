<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Delete, Download, Plus, Upload } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { fetchDict } from '@/api/dict'
import { deviceResourceApi } from '@/api/device'

const props = defineProps({
  type: { type: String, required: true },
  title: { type: String, required: true },
  deviceLabel: { type: String, required: true },
  defaultModel: { type: String, default: '' },
  defaultMetric: { type: String, default: '' },
})

const api = deviceResourceApi(props.type)
const loading = ref(false)
const saving = ref(false)
const rows = ref([])
const selectedRows = ref([])
const onlineOptions = ref([])

const filters = reactive({
  deviceNo: '',
  location: '',
  onlineStatus: '',
})

const pagination = reactive({
  page: 1,
  size: 15,
  total: 0,
})

const dialog = reactive({
  visible: false,
  mode: 'create',
})

const form = reactive(createDefaultForm())

const metricLabel = computed(() => {
  if (props.type === 'fall-detection') return '告警能力'
  if (props.type === 'location-sensors') return '定位能力'
  if (props.type === 'bindings') return '接入能力'
  return '监测能力'
})

const filterFields = computed(() => [
  { label: '设备编号', prop: 'deviceNo', placeholder: '请输入' },
  { label: '安装位置', prop: 'location', placeholder: '请输入' },
  { label: '在线状态', prop: 'onlineStatus', type: 'select', options: onlineOptions.value, placeholder: '全部' },
])

const columns = computed(() => [
  { prop: 'deviceNo', label: '设备编号', minWidth: 150 },
  { prop: 'sn', label: '设备SN', minWidth: 160 },
  { prop: 'deviceName', label: '设备名称', minWidth: 140 },
  { prop: 'model', label: '设备型号', minWidth: 120 },
  { prop: 'location', label: '安装位置', minWidth: 120 },
  { prop: 'installDate', label: '安装日期', minWidth: 120 },
  { prop: 'onlineStatus', label: '在线状态', minWidth: 100, slot: 'status' },
  { prop: 'battery', label: '当前电量', minWidth: 100, slot: 'battery' },
  { prop: 'metric', label: metricLabel.value, minWidth: 180 },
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

function resetForm(row = {}) {
  Object.assign(form, createDefaultForm(), row)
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

async function load() {
  loading.value = true
  try {
    const res = await api.list({
      ...filters,
      page: pagination.page,
      size: pagination.size,
    })
    rows.value = res.items || []
    pagination.total = res.total || 0
  } finally {
    loading.value = false
  }
}

function search() {
  pagination.page = 1
  load()
}

function reset() {
  filters.deviceNo = ''
  filters.location = ''
  filters.onlineStatus = ''
  pagination.page = 1
  load()
}

function onPageChange(page) {
  pagination.page = page
  load()
}

function onSizeChange(size) {
  pagination.size = size
  pagination.page = 1
  load()
}

function onSelectionChange(items) {
  selectedRows.value = items
}

function openCreate() {
  dialog.mode = 'create'
  resetForm()
  dialog.visible = true
}

function openEdit(row) {
  dialog.mode = 'edit'
  resetForm(row)
  dialog.visible = true
}

async function save() {
  if (!form.deviceNo || !form.sn || !form.deviceName || !form.location) {
    ElMessage.warning('请完善设备信息')
    return
  }
  saving.value = true
  try {
    if (dialog.mode === 'create') {
      await api.create({ ...form })
      ElMessage.success('新增成功')
    } else {
      await api.update({ ...form })
      ElMessage.success('保存成功')
    }
    dialog.visible = false
    await load()
  } finally {
    saving.value = false
  }
}

async function remove(row) {
  await ElMessageBox.confirm(`确认删除 ${row.deviceNo}？此操作不可恢复。`, '提示', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })
  await api.remove(row.id)
  ElMessage.success('删除成功')
  await load()
}

async function batchRemove() {
  if (!selectedRows.value.length) {
    ElMessage.warning('请选择要删除的项')
    return
  }
  await ElMessageBox.confirm(`确认删除选中的 ${selectedRows.value.length} 项？`, '提示', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })
  await Promise.all(selectedRows.value.map((row) => api.remove(row.id)))
  selectedRows.value = []
  ElMessage.success('删除成功')
  await load()
}

function feedback(text) {
  ElMessage.success(`${text}功能已触发（演示）`)
}

onMounted(async () => {
  onlineOptions.value = await fetchDict('onlineStatus')
  await load()
})
</script>

<template>
  <div class="device-resource-page">
    <section class="panel">
      <div class="filters">
        <label v-for="field in filterFields" :key="field.prop" class="filter">
          <span>{{ field.label }}</span>
          <el-select
            v-if="field.type === 'select'"
            v-model="filters[field.prop]"
            :placeholder="field.placeholder"
            clearable
          >
            <el-option v-for="item in field.options" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
          <el-input v-else v-model="filters[field.prop]" :placeholder="field.placeholder" clearable @keyup.enter="search" />
        </label>
        <el-button class="query-btn" type="primary" :loading="loading" @click="search">查询</el-button>
        <el-button class="reset-btn" @click="reset">重置</el-button>
        <el-button class="add-btn" type="primary" @click="openCreate">添加</el-button>
      </div>

      <div class="toolbar">
        <div class="toolbar-left">
          <el-button type="primary" :icon="Plus" @click="openCreate">添加{{ deviceLabel }}</el-button>
          <el-button :icon="Delete" :disabled="!selectedRows.length" @click="batchRemove">批量删除</el-button>
        </div>
        <div class="toolbar-right">
          <el-button :icon="Upload" @click="feedback('导入')">导入</el-button>
          <el-button :icon="Download" @click="feedback('导出')">导出</el-button>
        </div>
      </div>

      <el-table
        v-loading="loading"
        :data="rows"
        class="device-table"
        stripe
        @selection-change="onSelectionChange"
      >
        <el-table-column type="selection" width="44" />
        <el-table-column type="index" label="序号" width="64" align="center" />
        <el-table-column
          v-for="column in columns"
          :key="column.prop"
          :prop="column.prop"
          :label="column.label"
          :min-width="column.minWidth"
          align="center"
        >
          <template v-if="column.slot" #default="{ row }">
            <el-tag v-if="column.prop === 'onlineStatus'" :type="statusMeta(row.onlineStatus).type" effect="light">
              {{ statusMeta(row.onlineStatus).label }}
            </el-tag>
            <span v-else-if="column.prop === 'battery'">
              <span v-if="row.battery == null">未获取</span>
              <span v-else class="battery">
                <span class="battery-icon" />
                {{ row.battery }}%
              </span>
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right" align="center">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          :current-page="pagination.page"
          :page-size="pagination.size"
          :page-sizes="[15, 20, 50, 100]"
          :total="pagination.total"
          layout="sizes, total, prev, pager, next, jumper"
          @current-change="onPageChange"
          @size-change="onSizeChange"
        />
      </div>
    </section>

    <el-dialog
      v-model="dialog.visible"
      :title="dialog.mode === 'create' ? `添加${deviceLabel}` : `编辑${deviceLabel}`"
      width="640px"
      class="device-dialog"
      append-to-body
      destroy-on-close
    >
      <el-form :model="form" label-width="96px" class="device-form">
        <el-form-item v-for="field in formFields" :key="field.prop" :label="field.label">
          <el-select v-if="field.type === 'select'" v-model="form[field.prop]" style="width: 100%" clearable>
            <el-option v-for="item in field.options" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
          <el-date-picker
            v-else-if="field.type === 'date'"
            v-model="form[field.prop]"
            type="date"
            value-format="YYYY-MM-DD"
            style="width: 100%"
          />
          <el-input-number
            v-else-if="field.type === 'number'"
            v-model="form[field.prop]"
            :min="field.min"
            :max="field.max"
            style="width: 100%"
          />
          <el-input v-else-if="field.type === 'textarea'" v-model="form[field.prop]" type="textarea" :rows="3" />
          <el-input v-else v-model="form[field.prop]" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialog.visible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.device-resource-page {
  min-height: 100%;
  padding: 20px;
  background: var(--c-bg);
}

.panel {
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 72px);
  padding: 20px;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 4px 10px rgba(229, 230, 235, 0.7);
}

.filters {
  display: grid;
  grid-template-columns: 266px 266px 266px 60px 60px 60px 1fr;
  column-gap: 34px;
  align-items: center;
  min-height: 32px;
  margin-bottom: 20px;
}

.filter {
  display: grid;
  grid-template-columns: 56px 200px;
  align-items: center;
  gap: 10px;
  color: #364560;
  font-size: 14px;
}

.filter span {
  text-align: right;
}

.filter :deep(.el-input__wrapper),
.filter :deep(.el-select__wrapper) {
  height: 32px;
  min-height: 32px;
  border-radius: 2px;
  box-shadow: 0 0 0 1px #dcdfe6 inset;
}

.query-btn,
.reset-btn,
.add-btn {
  width: 60px;
  height: 32px;
  border-radius: 2px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.toolbar-left,
.toolbar-right {
  display: flex;
  gap: 8px;
}

.device-table {
  --el-table-header-bg-color: #fff;
  --el-table-header-text-color: #1e273a;
  --el-table-row-hover-bg-color: #f7f8fa;
  color: #364560;
  font-size: 14px;

  :deep(.el-table__header th) {
    height: 49px;
    font-weight: 600;
    border-bottom: 1px solid #e5e6eb;
  }

  :deep(.el-table__row) {
    height: 49px;
  }
}

.battery {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.battery-icon {
  width: 16px;
  height: 10px;
  border: 1px solid #1ec997;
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
  background: #1ec997;
}

.pager {
  display: flex;
  justify-content: flex-end;
  padding-top: 20px;
}

.device-form {
  :deep(.el-form-item) {
    margin-bottom: 12px;
  }
}

:deep(.device-dialog) {
  border-radius: 10px;
  box-shadow: 0 4px 8px rgba(38, 43, 51, 0.14);
}

:deep(.device-dialog .el-dialog__header) {
  height: 49px;
  padding: 0 20px;
  margin: 0;
  border-bottom: 1px solid #e5e6eb;
}

:deep(.device-dialog .el-dialog__title) {
  color: #1e273a;
  font-size: 16px;
  font-weight: 600;
  line-height: 49px;
}

:deep(.device-dialog .el-dialog__body) {
  padding: 16px 20px 0;
}

:deep(.device-dialog .el-dialog__footer) {
  padding: 16px 20px 20px;
}
</style>
