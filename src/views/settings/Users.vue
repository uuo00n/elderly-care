<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Download, Plus } from '@element-plus/icons-vue'
import FilterBar from '@/components/common/FilterBar.vue'
import DataTable from '@/components/common/DataTable.vue'
import FormDialog from '@/components/common/FormDialog.vue'
import { useResourcePage } from '@/composables/useResourcePage'
import { fetchDicts } from '@/api/dict'
import { settingRoleApi, settingUserApi } from '@/api/settings'
import { exportCsv } from '@/utils/exportCsv'

const roleOptions = ref([])
const dicts = reactive({ department: [] })
const statusOptions = [
  { value: 'enabled', label: '启用' },
  { value: 'disabled', label: '停用' },
]

const defaultFilters = { keyword: '', department: null, role: null, status: null }
const defaultForm = {
  id: null,
  username: '',
  name: '',
  phone: '',
  department: '',
  roles: [],
  status: 'enabled',
  remark: '',
}

const page = useResourcePage({ api: settingUserApi, defaultFilters, defaultForm, pageSize: 10 })
const { loading, list, selection, filters, pagination, dialog, form } = page

const filterFields = computed(() => [
  { prop: 'keyword', label: '关键字', placeholder: '用户名/姓名/电话' },
  { prop: 'department', label: '部门', type: 'select', options: dicts.department },
  { prop: 'role', label: '角色', type: 'select', options: roleOptions.value },
  { prop: 'status', label: '状态', type: 'select', options: statusOptions },
])

const formFields = computed(() => [
  { prop: 'username', label: '用户名' },
  { prop: 'name', label: '姓名' },
  { prop: 'phone', label: '联系电话' },
  { prop: 'department', label: '部门', type: 'select', options: dicts.department },
  { prop: 'roles', label: '角色', type: 'select', multiple: true, options: roleOptions.value },
  { prop: 'status', label: '状态', type: 'select', options: statusOptions },
  { prop: 'remark', label: '备注', type: 'textarea' },
])

const formRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [{ required: true, message: '请输入联系电话', trigger: 'blur' }],
  department: [{ required: true, message: '请选择部门', trigger: 'change' }],
  roles: [{ required: true, message: '请选择角色', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
}

const columns = computed(() => [
  { prop: 'username', label: '用户名', minWidth: 120 },
  { prop: 'name', label: '姓名', minWidth: 100 },
  { prop: 'phone', label: '联系电话', minWidth: 130 },
  { prop: 'department', label: '部门', minWidth: 100, formatter: (v) => labelOf(dicts.department, v) },
  { prop: 'roles', label: '角色', minWidth: 180, slot: 'roles' },
  { prop: 'status', label: '状态', width: 90, slot: 'status' },
  { prop: 'lastLoginAt', label: '最近登录时间', minWidth: 170 },
  { prop: 'createdAt', label: '创建时间', minWidth: 170 },
])

function roleLabel(value) {
  return roleOptions.value.find((item) => item.value === value)?.label || value
}

function labelOf(opts, val) {
  return opts?.find((item) => item.value === val)?.label || val || '-'
}

function statusMeta(status) {
  return status === 'enabled' ? { label: '启用', type: 'success' } : { label: '停用', type: 'info' }
}

async function resetPassword(row) {
  await ElMessageBox.confirm(`确认重置 ${row.name} 的登录密码？`, '重置密码', {
    type: 'warning',
    confirmButtonText: '重置',
    cancelButtonText: '取消',
  })
  const res = await settingUserApi.resetPassword(row.id)
  ElMessage.success(`密码已重置为 ${res.password || '初始密码'}`)
}

async function onRemove(row) {
  await page.remove(row, row.name)
}

function onExport() {
  exportCsv('用户列表', [
    { prop: 'username', label: '用户名' },
    { prop: 'name', label: '姓名' },
    { prop: 'phone', label: '联系电话' },
    { prop: 'department', label: '部门', formatter: (v) => labelOf(dicts.department, v) },
    { prop: 'roles', label: '角色', formatter: (v) => (v || []).map(roleLabel).join(' / ') },
    { prop: 'status', label: '状态', formatter: (v) => (v === 'enabled' ? '启用' : '停用') },
    { prop: 'lastLoginAt', label: '最近登录时间' },
    { prop: 'createdAt', label: '创建时间' },
  ], list.value)
}

onMounted(async () => {
  const [d, roles] = await Promise.all([
    fetchDicts(['department']),
    settingRoleApi.options(),
  ])
  Object.assign(dicts, d)
  roleOptions.value = roles || []
  await page.load()
})
</script>

<template>
  <div class="settings-page">
    <FilterBar
      :fields="filterFields"
      :model-value="filters"
      surface="boxed"
      @update:model-value="(v) => Object.assign(filters, v)"
      @search="page.search"
      @reset="page.reset"
    />

    <div class="toolbar">
      <el-button type="primary" :icon="Plus" @click="page.openCreate()">新增用户</el-button>
      <el-button :icon="Delete" :disabled="!selection.length" @click="page.batchRemove">批量删除</el-button>
      <el-button :icon="Download" @click="onExport">导出</el-button>
    </div>

    <DataTable
      :columns="columns"
      :data="list"
      :loading="loading"
      :pagination="pagination"
      selectable
      :actions-width="210"
      @page-change="page.onPageChange"
      @selection-change="(rows) => (page.selection.value = rows)"
    >
      <template #roles="{ row }">
        <el-tag v-for="role in row.roles" :key="role" size="small" effect="light" class="role-tag">
          {{ roleLabel(role) }}
        </el-tag>
      </template>
      <template #status="{ row }">
        <el-tag :type="statusMeta(row.status).type" effect="light" size="small">
          {{ statusMeta(row.status).label }}
        </el-tag>
      </template>
      <template #actions="{ row }">
        <el-button type="primary" link size="small" @click="page.openEdit(row)">编辑</el-button>
        <el-button type="primary" link size="small" @click="resetPassword(row)">重置</el-button>
        <el-button type="danger" link size="small" @click="onRemove(row)">删除</el-button>
      </template>
    </DataTable>

    <FormDialog
      v-model="dialog.visible"
      :title="dialog.mode === 'create' ? '新增用户' : '编辑用户'"
      :fields="formFields"
      :data="form"
      :rules="formRules"
      :loading="dialog.loading"
      width="680px"
      label-width="96px"
      @submit="page.save"
    />
  </div>
</template>

<style lang="scss" scoped>
.settings-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
  padding: 16px 20px 24px;
  background: var(--c-bg);
}

.toolbar {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 8px;
  padding: 12px 20px;
  background: var(--c-bg-elevated);
  border-radius: var(--radius-lg);
}

.role-tag {
  margin-right: 6px;
}
</style>
