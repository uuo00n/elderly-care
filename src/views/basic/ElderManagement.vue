<script setup>
import { computed, onMounted, ref } from 'vue'
import { ArrowDown, Download, Plus, Search, Upload } from '@element-plus/icons-vue'
import DataTable from '@/components/common/DataTable.vue'
import FormDialog from '@/components/common/FormDialog.vue'
import ImportDialog from '@/components/common/ImportDialog.vue'
import { useResourcePage } from '@/composables/useResourcePage'
import { fetchDicts } from '@/api/dict'
import { elderApi } from '@/api/elder'

const dicts = ref({ building: [], floor: [], careLevel: [], gender: [] })
const defaultFilters = {
  buildingCode: 'A',
  floor: 1,
  roomNo: 102,
  name: '',
}

const defaultForm = {
  id: '',
  name: '',
  gender: 'male',
  birthDate: '',
  age: 78,
  idCard: '',
  phone: '13688889999',
  buildingCode: 'A',
  floor: 1,
  roomNo: 102,
  bedNo: 1,
  careLevel: 'full',
  admissionDate: '',
  status: 'living',
  emergencyName: '',
  emergencyPhone: '13688889999',
  emergencyRelation: '儿子',
  remark: '',
}

const page = useResourcePage({
  api: elderApi,
  defaultFilters,
  defaultForm,
  pageSize: 15,
})
const { loading, list: rows, filters: queryForm, pagination, dialog, form } = page

const roomOptions = computed(() => {
  return Array.from({ length: 30 }, (_, i) => {
    const no = 101 + i
    return { value: no, label: `${no}` }
  })
})

const columns = [
  { prop: 'floorInfo', label: '楼层信息', width: 200 },
  { prop: 'roomInfo', label: '房间信息', width: 180 },
  { prop: 'name', label: '人员名称', width: 150 },
  { prop: 'genderLabel', label: '性别', width: 90 },
  { prop: 'ageText', label: '年龄', width: 100 },
  { prop: 'careLevelLabel', label: '评级', width: 160 },
  { prop: 'phone', label: '联系电话', width: 180 },
  { prop: 'emergencyName', label: '紧急联系人', width: 150 },
  { prop: 'emergencyPhone', label: '联系电话', width: 180 },
]

const dialogTitle = computed(() =>
  dialog.mode === 'view' ? '查看老人信息' : dialog.mode === 'edit' ? '编辑老人信息' : '添加老人信息',
)

const formFields = computed(() => [
  { prop: 'name', label: '姓名' },
  { prop: 'gender', label: '性别', type: 'select', options: dicts.value.gender },
  { prop: 'birthDate', label: '出生日期', type: 'date' },
  { prop: 'age', label: '年龄', type: 'number', min: 50, max: 120 },
  { prop: 'idCard', label: '身份证号' },
  { prop: 'phone', label: '联系电话' },
  { prop: 'buildingCode', label: '楼栋', type: 'select', options: dicts.value.building },
  { prop: 'floor', label: '楼层', type: 'select', options: dicts.value.floor },
  { prop: 'roomNo', label: '房间号', type: 'number', min: 101, max: 999 },
  { prop: 'bedNo', label: '床位号', type: 'number', min: 1, max: 8 },
  { prop: 'careLevel', label: '评级', type: 'select', options: dicts.value.careLevel },
  { prop: 'admissionDate', label: '入住日期', type: 'date' },
  {
    prop: 'status',
    label: '在住状态',
    type: 'select',
    options: [
      { value: 'living', label: '在住' },
      { value: 'leave', label: '请假' },
      { value: 'exited', label: '已退住' },
    ],
  },
  { prop: 'emergencyName', label: '紧急联系人' },
  { prop: 'emergencyPhone', label: '紧急联系电话' },
  {
    prop: 'emergencyRelation',
    label: '关系',
    type: 'select',
    options: [
      { value: '儿子', label: '儿子' },
      { value: '女儿', label: '女儿' },
      { value: '配偶', label: '配偶' },
      { value: '兄弟', label: '兄弟' },
      { value: '姐妹', label: '姐妹' },
      { value: '侄子', label: '侄子' },
      { value: '孙子', label: '孙子' },
    ],
  },
  { prop: 'remark', label: '备注', type: 'textarea' },
])

const formRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [{ pattern: /^1\d{10}$/, message: '请输入有效手机号', trigger: 'blur' }],
}

function genderLabel(val) {
  return dicts.value.gender.find((x) => x.value === val)?.label || (val === 'male' ? '男' : '女')
}

function careLevelLabel(val) {
  return dicts.value.careLevel.find((x) => x.value === val)?.label || val
}

const tableRows = computed(() => {
  return rows.value.map((row, index) => ({
    ...row,
    seq: (pagination.page - 1) * pagination.size + index + 1,
    genderLabel: genderLabel(row.gender),
    ageText: `${row.age}岁`,
    careLevelLabel: careLevelLabel(row.careLevel),
  }))
})

function search() {
  page.search({ ...queryForm })
}

function openCreate() {
  page.openCreate()
}

function openEdit(row) {
  page.openEdit(row)
}

function openView(row) {
  page.openView(row)
}

async function save(payload) {
  await page.save(payload)
}

async function remove(row) {
  await page.remove(row, row.name)
}

const importVisible = ref(false)
const importColumns = [
  { index: 1, name: '姓名', required: true, example: '张三' },
  { index: 2, name: '性别', required: true, example: '男 / 女' },
  { index: 3, name: '年龄', required: false, example: '78' },
  { index: 4, name: '身份证号', required: true, example: '110101...' },
  { index: 5, name: '联系电话', required: false, example: '13688889999' },
  { index: 6, name: '楼栋', required: true, example: 'A' },
  { index: 7, name: '楼层', required: true, example: '1' },
  { index: 8, name: '房间号', required: true, example: '102' },
  { index: 9, name: '床位号', required: false, example: '1' },
  { index: 10, name: '护理评级', required: false, example: '全护理' },
]

function onImportSelect(cmd) {
  if (cmd === 'template') return elderApi.template()
  importVisible.value = true
}

function onExport() {
  return elderApi.export()
}

onMounted(async () => {
  dicts.value = await fetchDicts(['building', 'floor', 'careLevel', 'gender'])
  await page.load()
})
</script>

<template>
  <div class="elder-page">
    <section class="elder-panel">
      <div class="filter-row">
        <label class="filter-item">
          <span class="filter-label">楼栋</span>
          <el-select v-model="queryForm.buildingCode" class="filter-control" placeholder="A栋">
            <el-option
              v-for="item in dicts.building"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </label>

        <label class="filter-item">
          <span class="filter-label">楼层</span>
          <el-select v-model="queryForm.floor" class="filter-control" placeholder="1层">
            <el-option
              v-for="item in dicts.floor"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </label>

        <label class="filter-item">
          <span class="filter-label">房间</span>
          <el-select v-model="queryForm.roomNo" class="filter-control" placeholder="102">
            <el-option
              v-for="item in roomOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </label>

        <label class="filter-item">
          <span class="filter-label">姓名</span>
          <el-input v-model="queryForm.name" class="filter-control" placeholder="请填写姓名" />
        </label>

        <el-button type="primary" :icon="Search" class="query-button" @click="search">查询</el-button>

        <div class="action-buttons page-actions">
          <el-button type="primary" :icon="Plus" @click="openCreate">添加</el-button>
          <el-dropdown trigger="click" @command="onImportSelect">
            <el-button type="primary" :icon="Upload">
              导入
              <el-icon class="button-caret"><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="excel">导入 Excel</el-dropdown-item>
                <el-dropdown-item command="template">下载模板</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button type="primary" :icon="Download" @click="onExport">导出</el-button>
        </div>
      </div>

      <DataTable
        class="elder-table"
        :columns="columns"
        :data="tableRows"
        :loading="loading"
        :pagination="{ ...pagination, pageSizes: [15, 20, 50], layout: 'sizes, total, prev, pager, next, jumper' }"
        :actions-width="172"
        :max-height="680"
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
      :rules="formRules"
      :readonly="dialog.mode === 'view'"
      :loading="dialog.loading"
      width="720px"
      label-width="110px"
      @submit="save"
    />

    <ImportDialog
      v-model="importVisible"
      entity-name="老人信息"
      :columns="importColumns"
      :import-fn="elderApi.import"
      :template-fn="elderApi.template"
      @success="page.load"
    />
  </div>
</template>

<style lang="scss" scoped>
.elder-page {
  display: flex;
  min-width: 0;
  min-height: 100%;
  padding: 20px;
  background: var(--c-bg);
}

.elder-panel {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;
  height: calc(100vh - var(--h-header) - var(--h-tabs) - 72px);
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 72px);
  padding: 20px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 10px rgba(229, 230, 235, 0.7);
}

.filter-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 12px 28px;
  min-height: 32px;
}

.filter-item {
  display: flex;
  align-items: center;
  min-width: 0;
  margin-right: 0;
}

.filter-label {
  flex: 0 0 auto;
  min-width: max-content;
  margin-right: 10px;
  color: #364560;
  font-size: 14px;
  line-height: 32px;
  text-align: right;
  white-space: nowrap;
  word-break: keep-all;
}

.filter-control {
  width: 200px;
  height: 32px;
}

.query-button {
  min-width: 72px;
  height: 32px;
  margin-left: 0;
  padding: 0;
  border: none;
  border-radius: var(--radius-control);
  background: #2f54eb;
  font-size: 14px;
}

.action-buttons {
  gap: 10px;
  margin-left: auto;
}

.button-caret {
  margin-left: 8px;
  font-size: 14px;
}

.elder-table {
  flex: 1;
  width: 100%;
  min-width: 0;
  min-height: 0;
  margin-top: 20px;
  color: #364560;
  font-size: 14px;
}

.table-link {
  padding: 0;
  font-size: 14px;
}

.delete-link {
  margin-left: 20px;
}

:deep(.elder-table .el-table) {
  --el-table-header-bg-color: #fff;
  --el-table-row-hover-bg-color: #f7f8fa;
  --el-table-tr-bg-color: #fff;
  --el-table-border-color: #e5e6eb;
}

:deep(.elder-table .el-table .el-table__cell) {
  border-bottom: none;
}

:deep(.elder-table .el-table th.el-table__cell) {
  color: #1e273a;
  font-weight: 600;
  background: #fff;
}

:deep(.elder-table .el-table th.el-table__cell .cell),
:deep(.elder-table .el-table td.el-table__cell .cell) {
  padding: 0 20px;
  line-height: 49px;
}

:deep(.elder-table .el-table--striped .el-table__body tr.el-table__row--striped td.el-table__cell) {
  background: #f7f8fa;
}

:deep(.elder-table .el-table__inner-wrapper::before) {
  height: 0;
}

:deep(.elder-table .pagination-wrap) {
  min-height: 56px;
  padding: 14px 0 0;
  display: flex;
  justify-content: flex-end;
  align-items: center;
}

:deep(.elder-table .el-pagination) {
  width: 100%;
  font-size: 14px;
  color: #364560;
}

:deep(.elder-table .el-pagination__total) {
  margin-right: auto;
}

:deep(.elder-table .el-pager li),
:deep(.elder-table .btn-prev),
:deep(.elder-table .btn-next) {
  min-width: 40px;
  height: 28px;
  background: transparent;
  color: #364560;
}

:deep(.elder-table .el-pagination .el-select),
:deep(.elder-table .el-pagination__editor.el-input) {
  width: 60px;
}

:deep(.el-input__wrapper) {
  min-height: 32px;
  border-radius: var(--radius-control);
  box-shadow: 0 0 0 1px #dcdfe6 inset;
}

:deep(.filter-control .el-input__wrapper) {
  height: 32px;
  padding: 0 8px;
}

:deep(.filter-control .el-input__inner) {
  color: #364560;
  font-size: 14px;
}

:deep(.filter-control .el-input__inner::placeholder) {
  color: #c9cdd4;
}

@media (max-width: 1360px) {
  .action-buttons {
    width: 100%;
    margin-left: auto;
  }
}
</style>
