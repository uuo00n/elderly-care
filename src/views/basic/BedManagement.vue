<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ArrowDown } from '@element-plus/icons-vue'
import { fetchDict } from '@/api/dict'
import { bedApi } from '@/api/bed'

const buildingOpts = ref([])
const floorOpts = ref([])
const loading = ref(false)
const saving = ref(false)
const tableData = ref([])

const filters = reactive({
  building: 'A',
  floor: 1,
  bedNo: '',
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

const formRef = ref(null)
const form = reactive({
  id: null,
  buildingCode: '',
  floor: null,
  roomNo: '',
  bedNo: '',
})

const rules = {
  buildingCode: [{ required: true, message: '请选择所属楼栋', trigger: 'change' }],
  floor: [{ required: true, message: '请选择所属楼层', trigger: 'change' }],
  roomNo: [{ required: true, message: '请选择所属房间', trigger: 'change' }],
  bedNo: [{ required: true, message: '请输入床位号', trigger: 'blur' }],
}

const dialogTitle = computed(() => (dialog.mode === 'edit' ? '编辑床位' : '添加床位'))

const roomOptions = computed(() => {
  const floor = form.floor || filters.floor
  if (!floor) return []
  return Array.from({ length: 5 }).map((_, i) => {
    const roomNo = `${floor}${String(i + 1).padStart(2, '0')}室`
    return { value: roomNo, label: roomNo }
  })
})

async function loadData() {
  loading.value = true
  try {
    const res = await bedApi.list({
      building: filters.building,
      floor: filters.floor,
      bedNo: filters.bedNo,
      page: pagination.page,
      size: pagination.size,
    })
    const items = Array.isArray(res) ? res : res?.items || res?.list || []
    tableData.value = items
    pagination.total = Array.isArray(res) ? items.length : res?.total ?? items.length
  } finally {
    loading.value = false
  }
}

function search() {
  pagination.page = 1
  loadData()
}

function onPageChange(page) {
  pagination.page = page
  loadData()
}

function onSizeChange(size) {
  pagination.size = size
  pagination.page = 1
  loadData()
}

function resetForm(row = {}) {
  Object.assign(form, {
    id: row.id || null,
    buildingCode: row.buildingCode || filters.building || '',
    floor: row.floor || filters.floor || null,
    roomNo: row.roomNo || '',
    bedNo: row.bedNo || '',
  })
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
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  saving.value = true
  try {
    const payload = { ...form, bedType: 'normal' }
    if (dialog.mode === 'edit') {
      await bedApi.update(payload)
    } else {
      await bedApi.create(payload)
    }
    dialog.visible = false
    await loadData()
  } finally {
    saving.value = false
  }
}

async function remove(row) {
  await bedApi.remove(row.id)
  await loadData()
}

function onBatchCommand() {
  openCreate()
}

onMounted(async () => {
  const [buildings, floors] = await Promise.all([fetchDict('building'), fetchDict('floor')])
  buildingOpts.value = (buildings || []).map((it) => ({ value: it.value, label: it.label }))
  floorOpts.value = (floors || []).map((it) => ({ value: Number(it.value), label: it.label }))
  if (!buildingOpts.value.some((it) => it.value === filters.building)) {
    filters.building = buildingOpts.value[0]?.value || ''
  }
  if (!floorOpts.value.some((it) => Number(it.value) === Number(filters.floor))) {
    filters.floor = floorOpts.value[0]?.value || null
  }
  loadData()
})
</script>

<template>
  <div class="bed-management">
    <section class="bed-panel">
      <div class="filter-row">
        <div class="filter-item building-filter">
          <span class="filter-label">楼幢信息</span>
          <el-select v-model="filters.building" class="filter-control" placeholder="请选择楼幢">
            <el-option v-for="item in buildingOpts" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </div>
        <div class="filter-item floor-filter">
          <span class="filter-label">楼层信息</span>
          <el-select v-model="filters.floor" class="filter-control" placeholder="请选择楼层">
            <el-option v-for="item in floorOpts" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </div>
        <div class="filter-item bed-filter">
          <span class="filter-label">床位号</span>
          <el-select v-model="filters.bedNo" class="filter-control" placeholder="请选择床位号" clearable>
            <el-option v-for="n in 9" :key="n" :label="String(n).padStart(2, '0')" :value="String(n).padStart(2, '0')" />
          </el-select>
        </div>
        <el-button class="search-button" type="primary" @click="search">查询</el-button>
        <div class="action-buttons">
          <el-button class="add-button" type="primary" @click="openCreate">添加床位</el-button>
          <el-dropdown trigger="click" @command="onBatchCommand">
            <el-button class="batch-button" type="primary">
              批量添加<el-icon class="batch-icon"><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="add">批量添加</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <el-table
        v-loading="loading"
        class="bed-table"
        :data="tableData"
        stripe
        :row-style="{ height: '49px' }"
        :cell-style="{ padding: '0' }"
        :header-cell-style="{ height: '48px', padding: '0' }"
      >
        <el-table-column type="index" label="序号" width="70" />
        <el-table-column prop="buildingName" label="所属楼栋" min-width="310" />
        <el-table-column label="所属楼层" min-width="310">
          <template #default="{ row }">{{ row.floor }}楼</template>
        </el-table-column>
        <el-table-column prop="roomNo" label="房间号" min-width="300" />
        <el-table-column prop="bedNo" label="床位号" min-width="270" />
        <el-table-column label="操作" width="190">
          <template #default="{ row }">
            <el-button link type="primary" class="table-link" @click="openEdit(row)">编辑</el-button>
            <el-button link type="danger" class="table-link delete-link" @click="remove(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-row">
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
      :title="dialogTitle"
      width="400px"
      class="bed-dialog"
      append-to-body
      destroy-on-close
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="rules" label-position="top">
        <el-form-item label="所属楼栋" prop="buildingCode">
          <el-select v-model="form.buildingCode" placeholder="请选择楼幢">
            <el-option v-for="item in buildingOpts" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="所属楼层" prop="floor">
          <el-select v-model="form.floor" placeholder="请选择楼层">
            <el-option v-for="item in floorOpts" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="所属房间" prop="roomNo">
          <el-select v-model="form.roomNo" placeholder="请选择房间">
            <el-option v-for="item in roomOptions" :key="item.value" :label="item.label" :value="item.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="床位号" prop="bedNo">
          <el-input v-model="form.bedNo" placeholder="请选择" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button class="dialog-cancel" @click="dialog.visible = false">取消</el-button>
        <el-button class="dialog-save" type="primary" :loading="saving" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style lang="scss" scoped>
.bed-management {
  box-sizing: border-box;
  height: calc(100vh - var(--h-header) - var(--h-tabs));
  padding: 20px;
  background: #f2f3f5;
}

.bed-panel {
  position: relative;
  height: 100%;
  min-height: 944px;
  padding: 20px;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 4px 8px rgba(38, 43, 51, 0.08);
}

.filter-row {
  display: flex;
  align-items: center;
  height: 32px;
}

.filter-item {
  display: flex;
  align-items: center;
  height: 32px;
}

.building-filter {
  margin-right: 96px;
}

.floor-filter {
  margin-right: 96px;
}

.bed-filter {
  margin-right: 55px;
}

.filter-label {
  flex: 0 0 auto;
  margin-right: 10px;
  font-size: 14px;
  line-height: 32px;
  color: #364560;
}

.filter-control {
  width: 200px;
}

.search-button {
  width: 60px;
  height: 32px;
  padding: 0;
  border-radius: 2px;
  font-size: 14px;
}

.action-buttons {
  display: flex;
  gap: 20px;
  margin-left: auto;
}

.add-button,
.batch-button {
  height: 32px;
  padding: 0;
  border-radius: 2px;
  font-size: 14px;
}

.add-button {
  width: 90px;
}

.batch-button {
  width: 100px;
}

.batch-icon {
  margin-left: 4px;
  font-size: 14px;
}

.bed-table {
  width: 100%;
  margin-top: 20px;
  font-size: 14px;
  color: #1e273a;
}

.table-link {
  padding: 0;
  font-size: 14px;
}

.delete-link {
  margin-left: 22px;
}

.pagination-row {
  position: absolute;
  right: 20px;
  bottom: 33px;
  left: 20px;
  height: 28px;
  display: flex;
  align-items: center;
}

:deep(.el-select__wrapper),
:deep(.el-input__wrapper) {
  min-height: 32px;
  border-radius: 2px;
  box-shadow: 0 0 0 1px #dcdfe6 inset;
}

:deep(.el-select__placeholder),
:deep(.el-input__inner::placeholder) {
  color: #c9cdd4;
}

:deep(.el-table) {
  --el-table-header-bg-color: #fff;
  --el-table-row-hover-bg-color: #f7f8fa;
  --el-table-tr-bg-color: #fff;
  --el-table-border-color: #e5e6eb;
}

:deep(.el-table .el-table__cell) {
  border-bottom: none;
}

:deep(.el-table th.el-table__cell) {
  color: #1e273a;
  font-weight: 600;
  background: #fff;
}

:deep(.el-table th.el-table__cell .cell),
:deep(.el-table td.el-table__cell .cell) {
  padding: 0 20px;
  line-height: 49px;
}

:deep(.el-table th.el-table__cell .cell) {
  line-height: 48px;
}

:deep(.el-table--striped .el-table__body tr.el-table__row--striped td.el-table__cell) {
  background: #f7f8fa;
}

:deep(.el-table__inner-wrapper::before) {
  height: 0;
}

:deep(.pagination-row .el-pagination) {
  width: 100%;
  font-size: 14px;
  color: #364560;
}

:deep(.pagination-row .el-pagination__sizes) {
  margin-right: 12px;
}

:deep(.pagination-row .el-pagination__total) {
  margin-right: auto;
}

:deep(.pagination-row .el-select) {
  width: 60px;
}

:deep(.pagination-row .el-pager li),
:deep(.pagination-row .btn-prev),
:deep(.pagination-row .btn-next) {
  min-width: 40px;
  height: 28px;
  background: transparent;
  color: #364560;
}

:deep(.pagination-row .el-pager li.is-active) {
  color: #2f54eb;
  font-weight: 400;
}

:deep(.pagination-row .el-pagination__jump) {
  margin-left: 18px;
}

:deep(.pagination-row .el-pagination__editor.el-input) {
  width: 60px;
}
</style>

<style lang="scss">
.bed-dialog {
  height: 460px;
  margin-top: 180px !important;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 8px rgba(38, 43, 51, 0.14);

  .el-dialog__header {
    height: 49px;
    padding: 0 20px;
    margin: 0;
    border-bottom: 1px solid #e5e6eb;
    display: flex;
    align-items: center;
  }

  .el-dialog__title {
    font-size: 16px;
    line-height: 48px;
    color: #1e273a;
    font-weight: 600;
  }

  .el-dialog__headerbtn {
    top: 0;
    right: 16px;
    width: 40px;
    height: 48px;
  }

  .el-dialog__body {
    padding: 22px 20px 0;
  }

  .el-form-item {
    margin-bottom: 16px;
  }

  .el-form-item__label {
    height: 32px;
    padding: 0;
    line-height: 32px;
    font-size: 14px;
    color: #364560;
  }

  .el-select,
  .el-input {
    width: 360px;
  }

  .el-select__wrapper,
  .el-input__wrapper {
    min-height: 32px;
    border-radius: 2px;
    box-shadow: 0 0 0 1px #dcdfe6 inset;
  }

  .el-dialog__footer {
    position: absolute;
    right: 20px;
    bottom: 20px;
    padding: 0;
  }

  .dialog-cancel,
  .dialog-save {
    width: 60px;
    height: 32px;
    padding: 0;
    border-radius: 2px;
    font-size: 14px;
  }

  .dialog-cancel {
    border-color: #b9c2cb;
    color: #364560;
  }

  .dialog-save {
    margin-left: 8px;
  }
}
</style>
