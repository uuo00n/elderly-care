<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { Close } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { wearableApi } from '@/api/device'

const filters = reactive({
  userName: '',
  bindingStatus: '',
  deviceNo: '',
  sn: '',
})
const pagination = reactive({ page: 1, size: 15, total: 0 })
const loading = ref(false)
const rows = ref([])
const users = ref([])

const editDialog = reactive({
  visible: false,
  mode: 'create',
  data: {
    id: '',
    deviceNo: '',
    sn: '',
    model: 'HW - 102',
    purchaseDate: '2025-10-02',
    onlineStatus: 'online',
    power: 86,
  },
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
  if (!keyword) return users.value
  return users.value
    .map((group) => ({
      ...group,
      children: group.children.filter((child) => child.name.includes(keyword)),
    }))
    .filter((group) => group.children.length)
})

function resetEditData() {
  editDialog.data = {
    id: '',
    deviceNo: '',
    sn: '',
    model: 'HW - 102',
    purchaseDate: '2025-10-02',
    onlineStatus: 'online',
    power: 86,
  }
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
    pagination.total = res.total || 0
    users.value = res.users || users.value
  } finally {
    loading.value = false
  }
}

function search() {
  pagination.page = 1
  load()
}

function openCreate() {
  resetEditData()
  editDialog.mode = 'create'
  editDialog.visible = true
}

function openEdit(row) {
  editDialog.mode = 'edit'
  editDialog.data = { ...row }
  editDialog.visible = true
}

async function saveDevice() {
  if (!editDialog.data.deviceNo || !editDialog.data.sn) {
    ElMessage.warning('请填写手环编号和手环SN')
    return
  }
  if (editDialog.mode === 'create') {
    await wearableApi.create(editDialog.data)
    ElMessage.success('添加成功')
  } else {
    await wearableApi.update(editDialog.data)
    ElMessage.success('保存成功')
  }
  editDialog.visible = false
  load()
}

function openBind(row) {
  bindDialog.row = row
  bindDialog.keyword = row.userName || '邓紫薇'
  bindDialog.selectedUserId = row.userId || 'elder-001'
  bindDialog.selectedUserName = row.userName || '邓紫薇'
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
  await wearableApi.bindUser(bindDialog.row.id, {
    userId: bindDialog.selectedUserId,
    userName: bindDialog.selectedUserName,
  })
  bindDialog.visible = false
  ElMessage.success('绑定成功')
  load()
}

async function unbind(row) {
  await ElMessageBox.confirm(`确认解绑 ${row.deviceNo} 的使用人？`, '解绑', {
    type: 'warning',
    confirmButtonText: '解绑',
    cancelButtonText: '取消',
  })
  await wearableApi.unbindUser(row.id)
  ElMessage.success('解绑成功')
  load()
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

function statusText(value) {
  return value === 'online' ? '在线' : '离线'
}

function powerClass(power) {
  if (power == null) return 'none'
  if (power <= 10) return 'low'
  if (power <= 50) return 'middle'
  return 'high'
}

onMounted(load)
</script>

<template>
  <div class="wearables-page">
    <section class="wearables-card">
      <div class="toolbar">
        <label class="filter-item user-filter">
          <span>使用人</span>
          <el-input v-model="filters.userName" placeholder="请输入" clearable @keyup.enter="search" />
        </label>
        <label class="filter-item status-filter">
          <span>绑定状态</span>
          <el-select v-model="filters.bindingStatus" placeholder="全部" clearable>
            <el-option label="全部" value="" />
            <el-option label="已绑定" value="bound" />
            <el-option label="未绑定" value="unbound" />
          </el-select>
        </label>
        <label class="filter-item device-filter">
          <span>设备编号</span>
          <el-input v-model="filters.deviceNo" placeholder="请输入" clearable @keyup.enter="search" />
        </label>
        <label class="filter-item sn-filter">
          <span>设备SN</span>
          <el-input v-model="filters.sn" placeholder="请输入" clearable @keyup.enter="search" />
        </label>
        <el-button type="primary" class="query-btn" @click="search">查询</el-button>
        <el-button type="primary" class="add-btn" @click="openCreate">添加</el-button>
      </div>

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
        <el-table-column label="当前电量" width="140">
          <template #default="{ row }">
            <span v-if="row.power == null">未获取</span>
            <span v-else class="power-cell">
              <i class="battery" :class="powerClass(row.power)" />
              {{ row.power }}%
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="190" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
            <el-button link type="primary" @click="openBind(row)">绑定使用人</el-button>
            <el-button link type="danger" @click="unbind(row)">解绑</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="pagination.page"
          v-model:page-size="pagination.size"
          layout="sizes, total, prev, pager, next, jumper"
          :page-sizes="[15, 30, 50, 100]"
          :total="pagination.total"
          @size-change="onSizeChange"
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
        <el-button @click="editDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="saveDevice">保存</el-button>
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
          <el-icon @click="bindDialog.visible = false"><Close /></el-icon>
        </div>
      </template>
      <div class="bind-body">
        <label class="bind-label">绑定使用人</label>
        <el-input v-model="bindDialog.keyword" class="bind-input" />
        <div class="user-tree">
          <div v-for="group in bindTree" :key="group.room" class="tree-group">
            <div class="tree-line level-1"><span class="caret">⌄</span>老人</div>
            <div class="tree-line level-2"><span class="caret">⌄</span>{{ group.room.split(' / ')[0] }}</div>
            <div class="tree-line level-3"><span class="caret">⌄</span>{{ group.room.split(' / ')[1] }}</div>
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
        <el-button @click="bindDialog.visible = false">取消</el-button>
        <el-button type="primary" @click="saveBind">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.wearables-page {
  min-height: 100%;
  padding: 20px;
  background: var(--c-bg);
}

.wearables-card {
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 40px);
  padding: 20px;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 4px 10px rgba(229, 230, 235, 0.7);
}

.toolbar {
  display: grid;
  grid-template-columns: 252px 266px 266px 257px 60px 1fr 70px;
  column-gap: 70px;
  align-items: center;
  height: 32px;
  margin-bottom: 20px;
}

.filter-item {
  display: grid;
  align-items: center;
  color: #364560;
  font-size: 14px;
  line-height: 32px;

  span {
    text-align: right;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    height: 32px;
    min-height: 32px;
    border-radius: 2px;
    box-shadow: 0 0 0 1px #dcdfe6 inset;
  }
}

.user-filter {
  grid-template-columns: 42px 200px;
  gap: 10px;
}

.status-filter,
.device-filter {
  grid-template-columns: 56px 200px;
  gap: 10px;
}

.sn-filter {
  grid-template-columns: 47px 200px;
  gap: 10px;
}

.query-btn,
.add-btn {
  width: 60px;
  height: 32px;
  border-radius: 2px;
}

.add-btn {
  width: 70px;
  justify-self: end;
}

.wearables-table {
  --el-table-header-bg-color: #fff;
  --el-table-header-text-color: #1e273a;
  --el-table-row-hover-bg-color: #f7f8fa;
  height: calc(100vh - var(--h-header) - var(--h-tabs) - 168px);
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
  justify-content: flex-end;
  padding-top: 20px;

  :deep(.el-pagination) {
    width: 100%;
  }

  :deep(.el-pagination__sizes) {
    margin-right: 16px;
  }

  :deep(.el-pagination__total) {
    margin-right: auto;
  }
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
    width: 60px;
    height: 32px;
    border-radius: 2px;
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

  .el-icon {
    color: #1e273a;
    cursor: pointer;
  }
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
    border-radius: 2px;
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
  width: 328px;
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
