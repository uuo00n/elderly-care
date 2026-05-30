<script setup>
import { onMounted, reactive, ref, computed } from 'vue'
import { Plus, Delete, Upload, Download } from '@element-plus/icons-vue'
import FilterBar from '@/components/common/FilterBar.vue'
import StatsCards from '@/components/common/StatsCards.vue'
import DataTable from '@/components/common/DataTable.vue'
import FormDialog from '@/components/common/FormDialog.vue'
import ImportDialog from '@/components/common/ImportDialog.vue'
import { useResourcePage } from '@/composables/useResourcePage'
import { fetchDicts } from '@/api/dict'
import staffApi, { fetchStaffStats } from '@/api/staff'

const dicts = reactive({ gender: [], department: [], position: [], careLevel: [] })
const statusOptions = [
  { value: 'active', label: '在职' },
  { value: 'resigned', label: '离职' },
  { value: 'intern', label: '实习' },
]

const defaultFilters = {
  name: '',
  department: null,
  position: null,
  careLevel: null,
  gender: null,
  status: null,
  hireDateRange: [],
}
const defaultForm = {
  id: null,
  staffNo: '',
  name: '',
  gender: 'male',
  birthDate: '',
  idCard: '',
  phone: '',
  hireDate: '',
  department: null,
  position: null,
  careLevel: null,
  status: 'active',
  remark: '',
}

const stats = ref({ total: 0, active: 0, resigned: 0, intern: 0 })

const page = useResourcePage({
  api: staffApi,
  defaultFilters,
  defaultForm,
  pageSize: 10,
})
const { loading, list, selection, filters, pagination, dialog, form } = page

const filterFields = computed(() => [
  { prop: 'name', label: '姓名', placeholder: '请输入姓名' },
  { prop: 'department', label: '部门', type: 'select', options: dicts.department },
  { prop: 'position', label: '职位', type: 'select', options: dicts.position },
  { prop: 'careLevel', label: '护理等级', type: 'select', options: dicts.careLevel },
  { prop: 'gender', label: '性别', type: 'select', options: dicts.gender },
  { prop: 'status', label: '状态', type: 'select', options: statusOptions },
  { prop: 'hireDateRange', label: '入职日期', type: 'daterange' },
])

const formFields = computed(() => [
  { prop: 'staffNo', label: '工号' },
  { prop: 'name', label: '姓名' },
  { prop: 'gender', label: '性别', type: 'select', options: dicts.gender },
  { prop: 'birthDate', label: '出生日期', type: 'date' },
  { prop: 'idCard', label: '身份证号' },
  { prop: 'phone', label: '联系电话' },
  { prop: 'hireDate', label: '入职日期', type: 'date' },
  { prop: 'department', label: '部门', type: 'select', options: dicts.department },
  { prop: 'position', label: '职位', type: 'select', options: dicts.position },
  { prop: 'careLevel', label: '护理等级', type: 'select', options: dicts.careLevel },
  { prop: 'status', label: '状态', type: 'select', options: statusOptions },
  { prop: 'remark', label: '备注', type: 'textarea' },
])

const formRules = {
  staffNo: [{ required: true, message: '请输入工号', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  gender: [{ required: true, message: '请选择性别', trigger: 'change' }],
  phone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  department: [{ required: true, message: '请选择部门', trigger: 'change' }],
  position: [{ required: true, message: '请选择职位', trigger: 'change' }],
  hireDate: [{ required: true, message: '请选择入职日期', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
}

const columns = computed(() => [
  { prop: 'staffNo', label: '工号', minWidth: 130 },
  { prop: 'name', label: '姓名', minWidth: 100 },
  { prop: 'gender', label: '性别', width: 80, formatter: (v) => labelOf(dicts.gender, v) },
  { prop: 'department', label: '部门', minWidth: 110, formatter: (v) => labelOf(dicts.department, v) },
  { prop: 'position', label: '职位', minWidth: 110, formatter: (v) => labelOf(dicts.position, v) },
  { prop: 'careLevel', label: '护理等级', minWidth: 120, formatter: (v) => labelOf(dicts.careLevel, v) },
  { prop: 'hireDate', label: '入职日期', minWidth: 120 },
  { prop: 'phone', label: '联系电话', minWidth: 130 },
  { prop: 'status', label: '状态', minWidth: 100, slot: 'status' },
])

const statsItems = computed(() => [
  { label: '总人数', value: stats.value.total, color: 'var(--brand-primary)' },
  { label: '在职', value: stats.value.active, color: 'var(--c-env-strong)' },
  { label: '离职', value: stats.value.resigned, color: 'var(--c-text-secondary)' },
  { label: '实习', value: stats.value.intern, color: 'var(--c-elder)' },
])

function labelOf(opts, val) {
  return opts?.find((o) => o.value === val)?.label || val || '-'
}

function statusMeta(v) {
  if (v === 'active') return { label: '在职', type: 'success' }
  if (v === 'resigned') return { label: '离职', type: 'info' }
  if (v === 'intern') return { label: '实习', type: 'warning' }
  return { label: v || '-', type: '' }
}

async function loadStats() {
  stats.value = await fetchStaffStats()
}

async function onSubmit(payload) {
  await page.save(payload)
  await loadStats()
}

async function onRemove(row) {
  await page.remove(row, row.name)
  await loadStats()
}

async function onBatchRemove() {
  await page.batchRemove()
  await loadStats()
}

const importVisible = ref(false)
const importColumns = [
  { index: 1, name: '工号', required: true, example: 'S001' },
  { index: 2, name: '姓名', required: true, example: '李护工' },
  { index: 3, name: '性别', required: true, example: '男 / 女' },
  { index: 4, name: '身份证号', required: true, example: '110101...' },
  { index: 5, name: '联系电话', required: true, example: '13700000000' },
  { index: 6, name: '部门', required: true, example: '护理部' },
  { index: 7, name: '职位', required: true, example: '护理员' },
  { index: 8, name: '入职日期', required: true, example: '2024-01-01' },
]

function onImport() {
  importVisible.value = true
}

function onExport() {
  return staffApi.export()
}

async function onImported() {
  await Promise.all([page.load(), loadStats()])
}

onMounted(async () => {
  const d = await fetchDicts(['gender', 'department', 'position', 'careLevel'])
  Object.assign(dicts, d)
  await Promise.all([page.load(), loadStats()])
})
</script>

<template>
  <div class="staff-page">
    <FilterBar
      :fields="filterFields"
      :model-value="filters"
      surface="boxed"
      @update:model-value="(v) => Object.assign(filters, v)"
      @search="page.search"
      @reset="page.reset"
    />

    <StatsCards :items="statsItems" class="stats" />

    <section class="table-section">
      <div class="toolbar">
        <el-button type="primary" :icon="Plus" @click="page.openCreate()">新增</el-button>
        <el-button :icon="Delete" :disabled="!selection?.length" @click="onBatchRemove">批量删除</el-button>
        <el-button :icon="Upload" @click="onImport">导入</el-button>
        <el-button :icon="Download" @click="onExport">导出</el-button>
      </div>

      <DataTable
        :columns="columns"
        :data="list"
        :loading="loading"
        :pagination="pagination"
        selectable
        @page-change="page.onPageChange"
        @selection-change="(rows) => (page.selection.value = rows)"
      >
        <template #status="{ row }">
          <el-tag :type="statusMeta(row.status).type" effect="light" size="small">
            {{ statusMeta(row.status).label }}
          </el-tag>
        </template>
        <template #actions="{ row }">
          <el-button type="primary" link size="small" @click="page.openView(row)">查看</el-button>
          <el-button type="primary" link size="small" @click="page.openEdit(row)">编辑</el-button>
          <el-button type="danger" link size="small" @click="onRemove(row)">删除</el-button>
        </template>
      </DataTable>
    </section>

    <FormDialog
      v-model="dialog.visible"
      :title="dialog.mode === 'create' ? '新增工作人员' : dialog.mode === 'edit' ? '编辑工作人员' : '查看工作人员'"
      :fields="formFields"
      :data="form"
      :rules="formRules"
      :readonly="dialog.mode === 'view'"
      :loading="dialog.loading"
      width="720px"
      @submit="onSubmit"
    />

    <ImportDialog
      v-model="importVisible"
      entity-name="工作人员"
      :columns="importColumns"
      :import-fn="staffApi.import"
      :template-fn="staffApi.template"
      @success="onImported"
    />
  </div>
</template>

<style lang="scss" scoped>
.staff-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-width: 0;
  padding: 16px 20px 24px;
  background: var(--c-bg);
  min-height: 100%;
}

.stats { margin: 0; }

.table-section {
  min-width: 0;
  overflow: hidden;
  background: var(--c-panel-bg);
  border: 1px solid var(--c-border-soft);
  border-radius: var(--radius-sm);
  box-shadow: var(--shadow-card);
}

.toolbar {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 24px 14px;
  background: var(--c-panel-bg);
  border-bottom: 1px solid var(--c-border-soft);
}

.staff-page :deep(.filter-bar),
.table-section :deep(.data-table) {
  min-width: 0;
}

.table-section :deep(.data-table) {
  border: 0;
  border-radius: 0;
  box-shadow: none;
}
</style>
