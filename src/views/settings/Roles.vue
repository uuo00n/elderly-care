<script setup>
import { computed, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Close, Download, Plus, Select } from '@element-plus/icons-vue'
import FilterBar from '@/components/common/FilterBar.vue'
import DataTable from '@/components/common/DataTable.vue'
import FormDialog from '@/components/common/FormDialog.vue'
import { useResourcePage } from '@/composables/useResourcePage'
import { settingPermissionApi, settingRoleApi } from '@/api/settings'
import { exportCsv } from '@/utils/exportCsv'

const statusOptions = [
  { value: 'enabled', label: '启用' },
  { value: 'disabled', label: '停用' },
]

const defaultFilters = { keyword: '', status: null }
const defaultForm = {
  id: null,
  code: '',
  name: '',
  status: 'enabled',
  description: '',
}

const page = useResourcePage({ api: settingRoleApi, defaultFilters, defaultForm, pageSize: 10 })
const { loading, list, filters, pagination, dialog, form } = page
const permissionLoading = ref(false)
const permissionSaving = ref(false)
const permissionVisible = ref(false)
const permissionTree = ref([])
const activeRole = ref(null)
const checkedKeys = ref([])

const filterFields = computed(() => [
  { prop: 'keyword', label: '关键字', placeholder: '角色名称/编码' },
  { prop: 'status', label: '状态', type: 'select', options: statusOptions },
])

const formFields = computed(() => [
  { prop: 'code', label: '角色编码' },
  { prop: 'name', label: '角色名称' },
  { prop: 'status', label: '状态', type: 'select', options: statusOptions },
  { prop: 'description', label: '角色说明', type: 'textarea', rows: 4 },
])

const formRules = {
  code: [{ required: true, message: '请输入角色编码', trigger: 'blur' }],
  name: [{ required: true, message: '请输入角色名称', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
}

const columns = [
  { prop: 'code', label: '角色编码', minWidth: 150 },
  { prop: 'name', label: '角色名称', minWidth: 140 },
  { prop: 'memberCount', label: '用户数', width: 100, align: 'center' },
  { prop: 'permissionCount', label: '权限数', width: 100, align: 'center' },
  { prop: 'status', label: '状态', width: 90, slot: 'status' },
  { prop: 'description', label: '角色说明', minWidth: 260 },
  { prop: 'createdAt', label: '创建时间', minWidth: 170 },
]

function statusMeta(status) {
  return status === 'enabled' ? { label: '启用', type: 'success' } : { label: '停用', type: 'info' }
}

function collectLeafIds(items = []) {
  const ids = []
  const walk = (nodes) => {
    nodes.forEach((node) => {
      if (node.children?.length) walk(node.children)
      else ids.push(node.id)
    })
  }
  walk(items)
  return ids
}

function applyChecked(ids, items) {
  const set = new Set(ids.map(String))
  const walk = (nodes) => {
    nodes.forEach((node) => {
      node.enabled = set.has(String(node.id))
      if (node.children?.length) walk(node.children)
    })
  }
  walk(items)
}

async function openPermissions(row) {
  activeRole.value = row
  permissionVisible.value = true
  permissionLoading.value = true
  try {
    const [tree, data] = await Promise.all([
      settingPermissionApi.tree(),
      settingRoleApi.permissions(row.id),
    ])
    permissionTree.value = tree || []
    checkedKeys.value = data?.checkedKeys || []
    applyChecked(checkedKeys.value, permissionTree.value)
  } finally {
    permissionLoading.value = false
  }
}

function setChecked(item, value) {
  item.enabled = value
  if (item.children?.length) item.children.forEach((child) => setChecked(child, value))
}

function syncCheckedFromTree() {
  checkedKeys.value = collectLeafIds(permissionTree.value).filter((id) => {
    let checked = false
    const walk = (nodes) => {
      nodes.forEach((node) => {
        if (String(node.id) === String(id)) checked = !!node.enabled
        if (node.children?.length) walk(node.children)
      })
    }
    walk(permissionTree.value)
    return checked
  })
}

async function savePermissions() {
  if (!activeRole.value) return
  permissionSaving.value = true
  try {
    syncCheckedFromTree()
    const res = await settingRoleApi.updatePermissions({
      roleId: activeRole.value.id,
      checkedKeys: checkedKeys.value,
    })
    activeRole.value.permissionCount = res.checkedKeys?.length || checkedKeys.value.length
    ElMessage.success('角色权限已保存')
    permissionVisible.value = false
    await page.load()
  } finally {
    permissionSaving.value = false
  }
}

function onExport() {
  exportCsv('角色列表', [
    { prop: 'code', label: '角色编码' },
    { prop: 'name', label: '角色名称' },
    { prop: 'memberCount', label: '用户数' },
    { prop: 'permissionCount', label: '权限数' },
    { prop: 'status', label: '状态', formatter: (v) => (v === 'enabled' ? '启用' : '停用') },
    { prop: 'description', label: '角色说明' },
    { prop: 'createdAt', label: '创建时间' },
  ], list.value)
}

onMounted(page.load)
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
      <el-button type="primary" :icon="Plus" @click="page.openCreate()">新增角色</el-button>
      <el-button :icon="Download" @click="onExport">导出</el-button>
    </div>

    <DataTable
      :columns="columns"
      :data="list"
      :loading="loading"
      :pagination="pagination"
      :actions-width="168"
      @page-change="page.onPageChange"
    >
      <template #status="{ row }">
        <el-tag :type="statusMeta(row.status).type" effect="light" size="small">
          {{ statusMeta(row.status).label }}
        </el-tag>
      </template>
      <template #actions="{ row }">
        <el-button type="primary" link size="small" @click="page.openEdit(row)">编辑</el-button>
        <el-button type="primary" link size="small" @click="openPermissions(row)">权限</el-button>
        <el-button type="danger" link size="small" @click="page.remove(row, row.name)">删除</el-button>
      </template>
    </DataTable>

    <FormDialog
      v-model="dialog.visible"
      :title="dialog.mode === 'create' ? '新增角色' : '编辑角色'"
      :fields="formFields"
      :data="form"
      :rules="formRules"
      :loading="dialog.loading"
      width="640px"
      label-width="96px"
      @submit="page.save"
    />

    <el-drawer
      v-model="permissionVisible"
      :title="activeRole ? `${activeRole.name} - 权限配置` : '权限配置'"
      size="620px"
      destroy-on-close
    >
      <div v-loading="permissionLoading" class="permission-drawer">
        <el-tree :data="permissionTree" node-key="id" default-expand-all>
          <template #default="{ data, node }">
            <div class="permission-node">
              <div class="node-main">
                <span class="node-title">{{ node.label }}</span>
                <el-tag v-if="data.children?.length" size="small" effect="light">模块</el-tag>
                <el-tag v-else size="small" effect="light" type="info">操作</el-tag>
              </div>
              <el-switch v-model="data.enabled" @change="(value) => setChecked(data, value)" />
            </div>
          </template>
        </el-tree>
      </div>

      <template #footer>
        <el-button :icon="Close" @click="permissionVisible = false">取消</el-button>
        <el-button type="primary" :icon="Select" :loading="permissionSaving" @click="savePermissions">保存权限</el-button>
      </template>
    </el-drawer>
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

.permission-drawer {
  min-height: 240px;
}

.permission-node {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 40px;
  padding-right: 12px;
}

.node-main {
  display: flex;
  align-items: center;
  gap: 8px;
}

.node-title {
  min-width: 120px;
  color: var(--c-text);
}
</style>
