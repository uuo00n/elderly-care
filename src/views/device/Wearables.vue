<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Close, Plus, Select } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import FilterBar from '@/components/common/FilterBar.vue'
import { fetchDict } from '@/api/dict'
import { wearableApi } from '@/api/device'

const loading = ref(false)
const saving = ref(false)
const rows = ref([])
const users = ref([])
const onlineOptions = ref([])
const bindStatusOptions = ref([])
const total = ref(0)

const filters = reactive({
  userName: '',
  bindingStatus: '',
  deviceNo: '',
  sn: '',
})

const pagination = reactive({
  page: 1,
  size: 15,
  total: 0,
})

const editDialog = reactive({
  visible: false,
  mode: 'create',
  data: createDefaultForm(),
})

const bindDialog = reactive({
  visible: false,
  row: null,
  keyword: '',
  selectedUserId: '',
  selectedUserName: '',
})

const bindTree = computed(() => {
  const keyword = bindDialog.keyword.trim()
  const source = users.value || []
  if (!keyword) return source
  return source
    .map((group) => ({
      ...group,
      children: (group.children || []).filter((child) => child.name.includes(keyword)),
    }))
    .filter((group) => group.children.length)
})

const filterFields = computed(() => [
  { prop: 'userName', label: '使用人', placeholder: '请输入', width: 240 },
  { prop: 'bindingStatus', label: '绑定状态', type: 'select', options: bindStatusOptions.value, placeholder: '全部', width: 120, minWidth: 120 },
  { prop: 'deviceNo', label: '设备编号', placeholder: '请输入', width: 240 },
  { prop: 'sn', label: '设备SN', placeholder: '请输入', width: 240 },
])

function createDefaultForm() {
  return {
    id: '',
    deviceNo: '',
    sn: '',
    model: 'HW - 102',
    purchaseDate: '2025-10-02',
    onlineStatus: 'online',
    power: 86,
  }
}

function resetEditData(data = {}) {
  editDialog.data = {
    ...createDefaultForm(),
    ...data,
  }
}

function labelOf(list, value, fallback = '') {
  return list.find((item) => item.value === value)?.label || fallback
}

function statusText(value) {
  return labelOf(onlineOptions.value, value, value === 'online' ? '在线' : '离线')
}

// 佩戴状态：worn 佩戴中 / unworn 未佩戴 / offline 离线（对齐原仓库 BraceletStatusVO）
function wearStatusMeta(value) {
  if (value === 'worn') return { type: 'success', label: '佩戴中' }
  if (value === 'unworn') return { type: 'info', label: '未佩戴' }
  if (value === 'offline') return { type: 'danger', label: '离线' }
  return null
}

function powerClass(power) {
  if (power == null) return 'none'
  if (power <= 10) return 'low'
  if (power <= 50) return 'middle'
  return 'high'
}

async function load() {
  loading.value = true
  try {
    const res = await wearableApi.list({
      ...filters,
      page: pagination.page,
      size: pagination.size,
    })
    rows.value = res.items || []
    total.value = res.total || 0
    pagination.total = total.value
    users.value = res.users || users.value
    await loadWearStatus()
  } finally {
    loading.value = false
  }
}

async function loadWearStatus() {
  const ids = rows.value.map((row) => row.deviceNo).filter(Boolean)
  if (!ids.length) return
  const list = await wearableApi.status(ids).catch(() => [])
  const map = new Map(list.map((item) => [item.deviceId, item]))
  rows.value = rows.value.map((row) => {
    const status = map.get(row.deviceNo)
    if (!status) return row
    return { ...row, wearStatus: status.wearStatus, batteryLevel: status.batteryLevel }
  })
}

function search() {
  pagination.page = 1
  load()
}

function reset() {
  filters.userName = ''
  filters.bindingStatus = ''
  filters.deviceNo = ''
  filters.sn = ''
  pagination.page = 1
  load()
}

function openCreate() {
  editDialog.mode = 'create'
  resetEditData()
  editDialog.visible = true
}

function openEdit(row) {
  editDialog.mode = 'edit'
  resetEditData(row)
  editDialog.visible = true
}

async function saveDevice() {
  if (!editDialog.data.deviceNo || !editDialog.data.sn) {
    ElMessage.warning('请填写手环编号和手环SN')
    return
  }
  saving.value = true
  try {
    if (editDialog.mode === 'create') {
      await wearableApi.create(editDialog.data)
      ElMessage.success('添加成功')
    } else {
      await wearableApi.update(editDialog.data)
      ElMessage.success('保存成功')
    }
    editDialog.visible = false
    await load()
  } finally {
    saving.value = false
  }
}

function openBind(row) {
  bindDialog.row = row
  bindDialog.keyword = row.userName || ''
  bindDialog.selectedUserId = row.userId || ''
  bindDialog.selectedUserName = row.userName || ''
  bindDialog.visible = true
}

function selectUser(user) {
  bindDialog.selectedUserId = user.id
  bindDialog.selectedUserName = user.name
  bindDialog.keyword = user.name
}

async function saveBind() {
  if (!bindDialog.row || !bindDialog.selectedUserId) {
    ElMessage.warning('请选择绑定使用人')
    return
  }
  saving.value = true
  try {
    await wearableApi.bindUser(bindDialog.row.id, {
      userId: bindDialog.selectedUserId,
      userName: bindDialog.selectedUserName,
    })
    bindDialog.visible = false
    ElMessage.success('绑定成功')
    await load()
  } finally {
    saving.value = false
  }
}

async function unbind(row) {
  if (row.bindStatus !== 'bound') {
    ElMessage.warning('当前手环未绑定使用人')
    return
  }
  await ElMessageBox.confirm(`确认解绑 ${row.deviceNo} 的使用人？`, '解绑', {
    type: 'warning',
    confirmButtonText: '解绑',
    cancelButtonText: '取消',
  })
  await wearableApi.unbindUser(row.id)
  ElMessage.success('解绑成功')
  await load()
}

async function remove(row) {
  await ElMessageBox.confirm(`确认删除手环 ${row.deviceNo}？此操作不可恢复。`, '提示', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })
  await wearableApi.remove(row.id)
  ElMessage.success('删除成功')
  await load()
}

function onSizeChange(size) {
  pagination.size = size
  pagination.page = 1
  load()
}

function onPageChange(page) {
  pagination.page = page
  load()
}

function formatRoom(group) {
  const room = group.room || ''
  const parts = room.split(' / ')
  return {
    building: parts.length > 2 ? parts[1] : parts[0] || 'A 座',
    floor: parts.length > 2 ? parts[2] : parts[1] || '',
  }
}

onMounted(async () => {
  const [online, bindStatus] = await Promise.all([fetchDict('onlineStatus'), fetchDict('bindStatus')])
  onlineOptions.value = online || []
  bindStatusOptions.value = bindStatus || []
  await load()
})
</script>

<template>
  <div class="wearables-page">
    <section class="panel">
          <FilterBar
            class="wearables-filter-bar"
            :fields="filterFields"
            :model-value="filters"
            :loading="loading"
            :show-reset="false"
            @update:model-value="(v) => Object.assign(filters, v)"
            @search="search"
          >
            <template #extra>
              <el-button class="add-btn" type="primary" :icon="Plus" :loading="saving" @click="openCreate">添加</el-button>
            </template>
          </FilterBar>

          <el-table
            v-loading="loading"
            :data="rows"
            class="wearables-table"
            :row-class-name="({ rowIndex }) => (rowIndex % 2 === 0 ? 'stripe-row' : '')"
          >
            <el-table-column type="index" label="序号" width="70" />
            <el-table-column prop="deviceNo" label="手环编号" min-width="160" />
            <el-table-column prop="sn" label="手环SN" min-width="180" />
            <el-table-column prop="model" label="手环型号" min-width="150" />
            <el-table-column prop="purchaseDate" label="购置日期" min-width="150" />
            <el-table-column prop="userName" label="使用人" min-width="110" />
            <el-table-column prop="bindTime" label="绑定时间" min-width="170" />
            <el-table-column label="在线状态" width="120">
              <template #default="{ row }">
                <span class="status-tag" :class="row.onlineStatus">{{ statusText(row.onlineStatus) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="佩戴状态" width="120">
              <template #default="{ row }">
                <el-tag
                  v-if="wearStatusMeta(row.wearStatus)"
                  :type="wearStatusMeta(row.wearStatus).type"
                  effect="light"
                  size="small"
                >
                  {{ wearStatusMeta(row.wearStatus).label }}
                </el-tag>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column label="当前电量" width="140">
              <template #default="{ row }">
                <span v-if="row.batteryLevel == null">-</span>
                <span v-else class="power-cell">
                  <i class="battery" :class="powerClass(row.batteryLevel)" />
                  {{ row.batteryLevel }}%
                </span>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="190" fixed="right">
              <template #default="{ row }">
                <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
                <el-button v-if="row.bindStatus !== 'bound'" link type="primary" @click="openBind(row)">绑定使用人</el-button>
                <el-button v-else link type="primary" @click="unbind(row)">解绑</el-button>
                <el-button link type="danger" @click="remove(row)">删除</el-button>
              </template>
            </el-table-column>
          </el-table>

          <div class="pager">
            <div class="pager-left">
              每页
              <el-select v-model="pagination.size" class="pager-size" @change="onSizeChange">
                <el-option v-for="item in [15, 30, 50, 100]" :key="item" :label="item" :value="item" />
              </el-select>
              条
              <span class="pager-total">共 {{ total }} 条</span>
            </div>
            <el-pagination
              v-model:current-page="pagination.page"
              :page-size="pagination.size"
              :total="pagination.total"
              layout="prev, pager, next, jumper"
              :pager-count="7"
              @current-change="onPageChange"
            />
          </div>
    </section>

    <el-dialog
      v-model="editDialog.visible"
      :title="editDialog.mode === 'create' ? '添加' : '编辑'"
      width="400px"
      class="device-dialog"
      append-to-body
    >
      <el-form :model="editDialog.data" label-position="top" class="device-form">
        <el-form-item label="手环编号">
          <el-input v-model="editDialog.data.deviceNo" placeholder="请输入" />
        </el-form-item>
        <el-form-item label="手环SN">
          <el-input v-model="editDialog.data.sn" placeholder="请输入" />
        </el-form-item>
        <el-form-item label="手环型号">
          <el-input v-model="editDialog.data.model" placeholder="请输入" />
        </el-form-item>
        <el-form-item label="购置日期">
          <el-input v-model="editDialog.data.purchaseDate" placeholder="请输入" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :icon="Close" @click="editDialog.visible = false">取消</el-button>
        <el-button type="primary" :icon="Select" :loading="saving" @click="saveDevice">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="bindDialog.visible"
      width="400px"
      class="bind-dialog"
      append-to-body
      :show-close="false"
    >
      <template #header>
        <div class="bind-header">
          <span>绑定使用人</span>
          <el-icon class="bind-close" @click="bindDialog.visible = false"><Close /></el-icon>
        </div>
      </template>
      <div class="bind-body">
        <label class="bind-label">绑定使用人</label>
        <el-input v-model="bindDialog.keyword" class="bind-input" />
        <div class="user-tree">
          <div v-for="group in bindTree" :key="group.room" class="tree-group">
            <div class="tree-line level-1"><span class="caret">⌄</span>老人</div>
            <div class="tree-line level-2"><span class="caret">⌄</span>{{ formatRoom(group).building }}</div>
            <div class="tree-line level-3"><span class="caret">⌄</span>{{ formatRoom(group).floor }}</div>
            <button
              v-for="user in group.children"
              :key="user.id"
              class="tree-user"
              :class="{ active: user.id === bindDialog.selectedUserId }"
              type="button"
              @click="selectUser(user)"
            >
              {{ user.name }}
            </button>
          </div>
        </div>
      </div>
      <template #footer>
        <el-button :icon="Close" @click="bindDialog.visible = false">取消</el-button>
        <el-button type="primary" :icon="Select" :loading="saving" @click="saveBind">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.wearables-page {
  min-height: 100%;
  background: var(--c-bg);
}

.panel {
  padding: 20px 20px 0;
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 40px);
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 4px 10px rgba(229, 230, 235, 0.7);
  min-width: 0;
}

.wearables-filter-bar {
  margin-bottom: 20px;
}

.add-btn {
  min-width: 72px;
  height: 32px;
  border-radius: var(--radius-control);
}

.wearables-table {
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

  :deep(.stripe-row) {
    background: #f7f8fa;
  }

  :deep(.cell) {
    line-height: 20px;
  }
}

.status-tag {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 48px;
  height: 24px;
  padding: 0 10px;
  border-radius: 2px;
  font-size: 14px;

  &.online {
    color: #00bc8b;
    background: #e3fcf2;
    border: 1px solid #8cf0d1;
  }

  &.offline {
    color: #364560;
    background: #f7f8fa;
    border: 1px solid #dcdfe6;
  }
}

.power-cell {
  display: inline-flex;
  gap: 6px;
  align-items: center;
}

.battery {
  position: relative;
  width: 16px;
  height: 9px;
  border: 1px solid currentColor;
  color: #00bc8b;

  &::before {
    position: absolute;
    top: 2px;
    right: -3px;
    width: 2px;
    height: 3px;
    background: currentColor;
    content: '';
  }

  &::after {
    position: absolute;
    top: 2px;
    left: 2px;
    width: 9px;
    height: 3px;
    background: currentColor;
    content: '';
  }

  &.middle {
    color: #fc7d28;
  }

  &.low {
    color: #ff3b4a;
  }
}

.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 0 20px;
}

.pager-left {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #364560;
  font-size: 14px;
}

.pager-size {
  width: 64px;

  :deep(.el-select__wrapper) {
    min-height: 32px;
    border-radius: var(--radius-control);
  }
}

.pager-total {
  margin-left: 8px;
}

:deep(.el-pagination) {
  color: #364560;
}

:deep(.device-dialog),
:deep(.bind-dialog) {
  border-radius: 10px;
  box-shadow: 0 4px 8px rgba(38, 43, 51, 0.14);
}

:deep(.device-dialog .el-dialog__header),
:deep(.bind-dialog .el-dialog__header) {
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

.device-form {
  :deep(.el-form-item) {
    margin-bottom: 12px;
  }
}

:deep(.device-dialog .el-dialog__footer),
:deep(.bind-dialog .el-dialog__footer) {
  padding: 16px 20px 20px;

  .el-button {
    min-width: 72px;
    height: 32px;
    border-radius: var(--radius-control);
  }
}

:deep(.bind-dialog .el-dialog__body) {
  padding: 0;
}

.bind-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 49px;
  color: #1e273a;
  font-size: 16px;
  font-weight: 600;
}

.bind-close {
  color: #1e273a;
  cursor: pointer;
}

.bind-body {
  padding: 28px 20px 0;
}

.bind-label {
  display: block;
  height: 32px;
  color: #364560;
  font-size: 14px;
  line-height: 32px;
}

.bind-input {
  display: block;
  width: 360px;

  :deep(.el-input__wrapper) {
    height: 32px;
    border-radius: var(--radius-control);
    box-shadow: 0 0 0 1px #dcdfe6 inset;
  }
}

.user-tree {
  width: 360px;
  height: 196px;
  overflow-y: auto;
  border: 1px solid #dcdfe6;
  border-top: 0;
}

.tree-group {
  color: #364560;
  font-size: 14px;
}

.tree-line,
.tree-user {
  display: block;
  width: calc(100% - 16px);
  height: 32px;
  border: 0;
  background: transparent;
  color: #364560;
  font: inherit;
  line-height: 32px;
  text-align: left;
}

.tree-line {
  margin-left: 16px;
}

.tree-user {
  margin-left: 16px;
  padding-left: 60px;
  border-radius: var(--radius-control);
  cursor: pointer;
}

.tree-user.active {
  color: #2f54eb;
  background: #f2f3f5;
}

.level-2 {
  padding-left: 20px;
}

.level-3 {
  padding-left: 40px;
}

.caret {
  margin-right: 8px;
  color: #364560;
}
</style>
