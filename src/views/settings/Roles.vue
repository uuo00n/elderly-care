<script setup>
import { computed, onMounted, ref } from 'vue'
import { Close, Download } from '@element-plus/icons-vue'
import FilterBar from '@/components/common/FilterBar.vue'
import DataTable from '@/components/common/DataTable.vue'
import { useResourcePage } from '@/composables/useResourcePage'
import { settingPermissionApi, settingRoleApi } from '@/api/settings'
import { exportCsv } from '@/utils/exportCsv'

const defaultFilters = { keyword: '' }

const page = useResourcePage({ api: settingRoleApi, defaultFilters, pageSize: 10 })
const { loading, list, filters, pagination } = page
const permissionLoading = ref(false)
const permissionVisible = ref(false)
const permissionTree = ref([])
const activeRole = ref(null)

const filterFields = computed(() => [
  { prop: 'keyword', label: '关键字', placeholder: '角色名称/编码' },
])

const columns = [
  { prop: 'code', label: '角色编码', minWidth: 150 },
  { prop: 'name', label: '角色名称', minWidth: 140 },
  { prop: 'permissionCount', label: '权限数', width: 100, align: 'center' },
  { prop: 'status', label: '状态', width: 90, slot: 'status' },
  { prop: 'description', label: '角色说明', minWidth: 260 },
]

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
    applyChecked(data?.checkedKeys || [], permissionTree.value)
  } finally {
    permissionLoading.value = false
  }
}

function onExport() {
  exportCsv('角色列表', [
    { prop: 'code', label: '角色编码' },
    { prop: 'name', label: '角色名称' },
    { prop: 'permissionCount', label: '权限数' },
    { prop: 'status', label: '状态', formatter: (v) => (v === 'enabled' ? '启用' : '停用') },
    { prop: 'description', label: '角色说明' },
  ], list.value)
}

onMounted(page.load)
</script>

<template>
  <div class="settings-page">
    <el-alert
      type="info"
      show-icon
      :closable="false"
      title="角色为系统预置（RBAC 由代码定义），不支持新增/编辑/删除。"
    />

    <FilterBar
      :fields="filterFields"
      :model-value="filters"
      surface="boxed"
      @update:model-value="(v) => Object.assign(filters, v)"
      @search="page.search"
      @reset="page.reset"
    />

    <div class="toolbar">
      <el-button :icon="Download" @click="onExport">导出</el-button>
    </div>

    <DataTable
      :columns="columns"
      :data="list"
      :loading="loading"
      :pagination="pagination"
      :actions-width="120"
      @page-change="page.onPageChange"
    >
      <template #status="{ row }">
        <el-tag type="success" effect="light" size="small">
          {{ row.status === 'disabled' ? '停用' : '启用' }}
        </el-tag>
      </template>
      <template #actions="{ row }">
        <el-button type="primary" link size="small" @click="openPermissions(row)">查看权限</el-button>
      </template>
    </DataTable>

    <el-drawer
      v-model="permissionVisible"
      :title="activeRole ? `${activeRole.name} - 权限明细` : '权限明细'"
      size="620px"
      destroy-on-close
    >
      <div v-loading="permissionLoading" class="permission-drawer">
        <el-alert
          type="info"
          show-icon
          :closable="false"
          class="drawer-tip"
          title="权限为系统预置（由代码定义，见 RBAC 配置），此处仅供查看，不支持修改。"
        />
        <el-tree :data="permissionTree" node-key="id" default-expand-all>
          <template #default="{ data, node }">
            <div class="permission-node">
              <div class="node-main">
                <span class="node-title">{{ node.label }}</span>
                <el-tag v-if="data.children?.length" size="small" effect="light">模块</el-tag>
                <el-tag v-else size="small" effect="light" type="info">操作</el-tag>
              </div>
              <el-tag :type="data.enabled ? 'success' : 'info'" effect="light" size="small">
                {{ data.enabled ? '已授权' : '未授权' }}
              </el-tag>
            </div>
          </template>
        </el-tree>
      </div>

      <template #footer>
        <el-button :icon="Close" @click="permissionVisible = false">关闭</el-button>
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

.drawer-tip {
  margin-bottom: 12px;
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
