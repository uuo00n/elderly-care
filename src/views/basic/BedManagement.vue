<script setup>
import { ref, computed, onMounted } from 'vue'
import { ArrowDown, Plus } from '@element-plus/icons-vue'
import FilterBar from '@/components/common/FilterBar.vue'
import DataTable from '@/components/common/DataTable.vue'
import FormDialog from '@/components/common/FormDialog.vue'
import BatchGenerateDialog from '@/components/common/BatchGenerateDialog.vue'
import { useResourcePage } from '@/composables/useResourcePage'
import { fetchDict } from '@/api/dict'
import { bedApi } from '@/api/bed'

const buildingOpts = ref([])
const floorOpts = ref([])
const defaultFilters = {
  building: 'A',
  floor: 1,
  bedNo: '',
}
const defaultForm = {
  id: null,
  buildingCode: '',
  floor: null,
  roomNo: '',
  bedNo: '',
}

const page = useResourcePage({
  api: bedApi,
  defaultFilters,
  defaultForm,
  pageSize: 15,
})
const { loading, list, filters, pagination, dialog, form } = page

const rules = {
  buildingCode: [{ required: true, message: '请选择所属楼栋', trigger: 'change' }],
  floor: [{ required: true, message: '请选择所属楼层', trigger: 'change' }],
  roomNo: [{ required: true, message: '请选择所属房间', trigger: 'change' }],
  bedNo: [{ required: true, message: '请输入床位号', trigger: 'blur' }],
}

const dialogTitle = computed(() =>
  dialog.mode === 'view' ? '查看床位' : dialog.mode === 'edit' ? '编辑床位' : '添加床位',
)

const filterFields = computed(() => [
  { prop: 'building', label: '楼幢信息', type: 'select', options: buildingOpts.value, width: '296px' },
  { prop: 'floor', label: '楼层信息', type: 'select', options: floorOpts.value, width: '296px' },
  {
    prop: 'bedNo',
    label: '床位号',
    type: 'select',
    options: Array.from({ length: 9 }, (_, i) => {
      const value = String(i + 1).padStart(2, '0')
      return { value, label: value }
    }),
    width: '265px',
  },
])

const columns = [
  { prop: 'buildingName', label: '所属楼栋', minWidth: 310 },
  { prop: 'floor', label: '所属楼层', minWidth: 310, formatter: (v) => `${v}楼` },
  { prop: 'roomNo', label: '房间号', minWidth: 300 },
  { prop: 'bedNo', label: '床位号', minWidth: 270 },
]

const roomOptions = computed(() => {
  const floor = form.floor || filters.floor
  if (!floor) return []
  return Array.from({ length: 5 }).map((_, i) => {
    const roomNo = `${floor}${String(i + 1).padStart(2, '0')}室`
    return { value: roomNo, label: roomNo }
  })
})

const formFields = computed(() => [
  { prop: 'buildingCode', label: '所属楼栋', type: 'select', options: buildingOpts.value },
  { prop: 'floor', label: '所属楼层', type: 'select', options: floorOpts.value },
  { prop: 'roomNo', label: '所属房间', type: 'select', options: roomOptions.value },
  { prop: 'bedNo', label: '床位号' },
])

function openCreate() {
  page.openCreate({
    buildingCode: filters.building || '',
    floor: filters.floor || null,
  })
}

function openEdit(row) {
  page.openEdit(row)
}

function openView(row) {
  page.openView(row)
}

function save(payload) {
  return page.save({ ...payload, bedType: 'normal' })
}

async function remove(row) {
  await page.remove(row, row.bedNo)
}

const batchVisible = ref(false)
function onBatchCommand() {
  batchVisible.value = true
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
  page.load()
})
</script>

<template>
  <div class="bed-management">
    <section class="bed-panel">
      <FilterBar
        :fields="filterFields"
        :model-value="filters"
        :loading="loading"
        :show-reset="false"
        class="bed-filter-bar"
        @update:model-value="(v) => Object.assign(filters, v)"
        @search="page.search"
      >
        <template #extra>
          <div class="action-buttons page-actions">
            <el-button type="primary" :icon="Plus" @click="openCreate">添加床位</el-button>
            <el-dropdown trigger="click" @command="onBatchCommand">
              <el-button type="primary" :icon="Plus">
                批量添加<el-icon class="batch-icon"><ArrowDown /></el-icon>
              </el-button>
              <template #dropdown>
                <el-dropdown-menu>
                  <el-dropdown-item command="add">批量添加</el-dropdown-item>
                </el-dropdown-menu>
              </template>
            </el-dropdown>
          </div>
        </template>
      </FilterBar>

      <DataTable
        class="bed-table"
        :columns="columns"
        :data="list"
        :loading="loading"
        :pagination="{ ...pagination, pageSizes: [15, 20, 50, 100], layout: 'sizes, total, prev, pager, next, jumper' }"
        :actions-width="190"
        @page-change="page.onPageChange"
      >
        <template #actions="{ row }">
          <el-button link type="primary" class="table-link" @click="openView(row)">查看</el-button>
          <el-button link type="primary" class="table-link" @click="openEdit(row)">编辑</el-button>
          <el-button link type="danger" class="table-link delete-link" @click="remove(row)">删除</el-button>
        </template>
      </DataTable>
    </section>

    <FormDialog
      v-model="dialog.visible"
      :title="dialogTitle"
      :fields="formFields"
      :data="form"
      :rules="rules"
      :readonly="dialog.mode === 'view'"
      :loading="dialog.loading"
      width="400px"
      class="bed-dialog"
      label-position="top"
      label-width="0"
      @submit="save"
    />

    <BatchGenerateDialog v-model="batchVisible" @success="page.load" />
  </div>
</template>

<style lang="scss" scoped>
.bed-management {
  display: flex;
  min-width: 0;
  box-sizing: border-box;
  min-height: calc(100vh - var(--h-header) - var(--h-tabs));
  padding: 20px;
  background: #f2f3f5;
}

.bed-panel {
  position: relative;
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 72px);
  padding: 20px;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 4px 8px rgba(38, 43, 51, 0.08);
}

.action-buttons {
  gap: 12px;
}

.batch-icon {
  margin-left: 4px;
  font-size: 14px;
}

.bed-table {
  flex: 1;
  width: 100%;
  min-width: 0;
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

.bed-table :deep(.pagination-wrap) {
  height: 28px;
  display: flex;
  align-items: center;
  padding: 14px 0 0;
}

.bed-dialog .el-select__wrapper,
.bed-dialog .el-input__wrapper {
  min-height: 32px;
  border-radius: var(--radius-control);
  box-shadow: 0 0 0 1px #dcdfe6 inset;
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

.bed-table :deep(.el-pagination) {
  width: 100%;
  font-size: 14px;
  color: #364560;
}

.bed-table :deep(.el-pagination__sizes) {
  margin-right: 12px;
}

.bed-table :deep(.el-pagination__total) {
  margin-right: auto;
}

.bed-table :deep(.el-pagination .el-select) {
  width: 60px;
}

.bed-table :deep(.el-pager li),
.bed-table :deep(.btn-prev),
.bed-table :deep(.btn-next) {
  min-width: 40px;
  height: 28px;
  background: transparent;
  color: #364560;
}

.bed-table :deep(.el-pager li.is-active) {
  color: #2f54eb;
  font-weight: 400;
}

.bed-table :deep(.el-pagination__jump) {
  margin-left: 18px;
}

.bed-table :deep(.el-pagination__editor.el-input) {
  width: 60px;
}

@media (max-width: 1180px) {
  .bed-filter-bar {
    height: auto;
  }

  .bed-filter-bar :deep(.extra-actions) {
    width: 100%;
  }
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
    border-radius: var(--radius-control);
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
    min-width: 72px;
    height: 32px;
    padding: 0;
    border-radius: var(--radius-control);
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
