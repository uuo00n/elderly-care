<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Close, Refresh, Select } from '@element-plus/icons-vue'
import { settingPermissionApi, settingRoleApi } from '@/api/settings'

const loading = ref(false)
const saving = ref(false)
const permissions = ref([])
const roles = ref([])
const activeRoleId = ref('')
const roleLoading = ref(false)
const roleSaving = ref(false)
const roleVisible = ref(false)
const roleTreeRef = ref(null)
const defaultProps = { children: 'children', label: 'label' }

const enabledCount = computed(() => {
  let count = 0
  function walk(items) {
    items.forEach((item) => {
      if (item.enabled) count += 1
      if (item.children?.length) walk(item.children)
    })
  }
  walk(permissions.value)
  return count
})

const totalCount = computed(() => {
  let count = 0
  function walk(items) {
    items.forEach((item) => {
      count += 1
      if (item.children?.length) walk(item.children)
    })
  }
  walk(permissions.value)
  return count
})

async function load() {
  loading.value = true
  try {
    const [tree, roleOptions] = await Promise.all([
      settingPermissionApi.tree(),
      settingRoleApi.options(),
    ])
    permissions.value = tree
    roles.value = roleOptions || []
    if (!activeRoleId.value && roles.value.length) activeRoleId.value = String(roles.value[0].id || roles.value[0].value || '')
  } finally {
    loading.value = false
  }
}

function setEnabled(item, value) {
  item.enabled = value
  if (item.children?.length) {
    item.children.forEach((child) => setEnabled(child, value))
  }
}

function syncParentState(items) {
  items.forEach((item) => {
    if (item.children?.length) {
      syncParentState(item.children)
      item.enabled = item.children.some((child) => child.enabled)
    }
  })
}

function onNodeSwitch(data, value) {
  setEnabled(data, value)
  syncParentState(permissions.value)
}

async function save() {
  saving.value = true
  try {
    permissions.value = await settingPermissionApi.update({ items: permissions.value })
    ElMessage.success('权限配置已保存')
  } finally {
    saving.value = false
  }
}

function collectChecked(ids = []) {
  const checked = ids.map(String)
  const halfChecked = roleTreeRef.value?.getHalfCheckedKeys?.().map(String) || []
  return Array.from(new Set([...checked, ...halfChecked]))
}

async function openRolePermission() {
  if (!activeRoleId.value) {
    ElMessage.warning('请选择角色')
    return
  }
  roleVisible.value = true
  roleLoading.value = true
  try {
    const res = await settingPermissionApi.role(activeRoleId.value)
    const checked = res?.checkedKeys || []
    await nextTick()
    roleTreeRef.value?.setCheckedKeys(checked)
  } finally {
    roleLoading.value = false
  }
}

async function saveRolePermission() {
  roleSaving.value = true
  try {
    const res = await settingPermissionApi.updateRole({
      roleId: activeRoleId.value,
      checkedKeys: collectChecked(roleTreeRef.value?.getCheckedKeys(false) || []),
    })
    roleTreeRef.value?.setCheckedKeys(res?.checkedKeys || [])
    ElMessage.success('角色权限已保存')
    roleVisible.value = false
  } finally {
    roleSaving.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="permissions-page">
    <section class="summary-panel">
      <div>
        <h3>权限管理</h3>
        <p>按业务模块维护菜单与操作权限，停用父级权限会同步停用其子权限。</p>
      </div>
      <div class="summary-count">
        <strong>{{ enabledCount }}</strong>
        <span>/ {{ totalCount }} 已启用</span>
      </div>
    </section>

    <section class="summary-panel role-panel">
      <div class="role-head">
        <span>角色权限联动</span>
        <el-select v-model="activeRoleId" class="role-select" placeholder="选择角色">
          <el-option v-for="item in roles" :key="item.id || item.value" :label="item.name || item.label" :value="String(item.id || item.value)" />
        </el-select>
      </div>
      <div class="head-actions">
        <el-button :icon="Refresh" @click="load">刷新</el-button>
        <el-button type="primary" :icon="Select" @click="openRolePermission">配置角色权限</el-button>
      </div>
    </section>

    <section class="permission-panel" v-loading="loading">
      <div class="panel-head">
        <span>权限配置</span>
        <div class="head-actions">
          <el-button :icon="Refresh" @click="load">刷新</el-button>
          <el-button type="primary" :icon="Select" :loading="saving" @click="save">保存配置</el-button>
        </div>
      </div>

      <el-table
        :data="permissions"
        row-key="id"
        default-expand-all
        stripe
        class="permission-table"
        :tree-props="{ children: 'children' }"
      >
        <el-table-column prop="label" label="权限名称" min-width="320" show-overflow-tooltip />
        <el-table-column label="类型" width="140" align="center">
          <template #default="{ row }">
            <el-tag v-if="row.children?.length" size="small" effect="light">模块</el-tag>
            <el-tag v-else size="small" effect="light" type="info">操作</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="120" align="center">
          <template #default="{ row }">
            <el-tag :type="row.enabled ? 'success' : 'info'" effect="light" size="small">
              {{ row.enabled ? '已启用' : '已停用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="220" align="center" fixed="right">
          <template #default="{ row }">
            <div class="permission-actions">
              <span class="switch-label disabled">停用</span>
              <el-switch
                v-model="row.enabled"
                @change="(value) => onNodeSwitch(row, value)"
              />
              <span class="switch-label enabled">启用</span>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </section>

    <el-drawer v-model="roleVisible" :title="'角色权限配置'" size="520px" destroy-on-close>
      <div v-loading="roleLoading" class="role-permission-drawer">
        <el-tree
          ref="roleTreeRef"
          :data="permissions"
          node-key="id"
          show-checkbox
          default-expand-all
          :props="defaultProps"
        />
      </div>
      <template #footer>
        <el-button :icon="Close" @click="roleVisible = false">取消</el-button>
        <el-button type="primary" :icon="Select" :loading="roleSaving" @click="saveRolePermission">保存</el-button>
      </template>
    </el-drawer>
  </div>
</template>

<style lang="scss" scoped>
.permissions-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
  padding: 16px 20px 24px;
  background: var(--c-bg);
}

.summary-panel,
.permission-panel {
  background: var(--c-bg-elevated);
  border-radius: var(--radius-lg);
}

.summary-panel {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px;

  h3 {
    margin: 0 0 6px;
    font-size: 18px;
    font-weight: 600;
    color: var(--c-text);
  }

  p {
    margin: 0;
    font-size: 14px;
    color: var(--c-text-secondary);
  }
}

.role-panel {
  gap: 12px;
  flex-wrap: wrap;
}

.role-head {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 16px;
  font-weight: 600;
  color: var(--c-text);
}

.role-select {
  width: 220px;
}

.role-permission-drawer {
  min-height: 240px;
}

.summary-count {
  display: flex;
  align-items: baseline;
  gap: 6px;
  color: var(--c-text-secondary);

  strong {
    font-size: 28px;
    color: var(--brand-primary);
  }
}

.permission-panel {
  padding: 0 20px 16px;
  overflow: hidden;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  border-bottom: 1px solid var(--c-border);
  font-size: 16px;
  font-weight: 600;
  color: var(--c-text);
}

.head-actions {
  display: flex;
  gap: 8px;
  margin-left: auto;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.permission-table {
  width: 100%;
  min-width: 0;
  border: 1px solid var(--c-border-soft);
  border-radius: var(--radius-sm);
  overflow: hidden;

  :deep(.el-table__header th) {
    height: var(--h-table-row);
    background: var(--c-table-header);
    color: var(--c-text);
    font-weight: 600;
  }

  :deep(.el-table__row) {
    height: var(--h-table-row);
  }

  :deep(.el-table .el-table__cell) {
    border-bottom: none;
  }

  :deep(.el-table th.el-table__cell .cell),
  :deep(.el-table td.el-table__cell .cell) {
    padding: 0 20px;
    line-height: var(--h-table-row);
  }

  :deep(.el-table--striped .el-table__body tr.el-table__row--striped td.el-table__cell) {
    background: var(--c-table-stripe);
  }

  :deep(.el-table__inner-wrapper::before) {
    height: 0;
  }

  :deep(.el-table__header-wrapper),
  :deep(.el-table__body-wrapper),
  :deep(.el-scrollbar) {
    overflow: hidden;
  }
}

.permission-actions {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-width: 160px;
}

.switch-label {
  font-size: 14px;
  font-weight: 600;

  &.disabled {
    color: var(--c-text);
  }

  &.enabled {
    color: var(--brand-primary);
  }
}
</style>
