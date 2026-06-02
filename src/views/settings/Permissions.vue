<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import { settingPermissionApi, settingRoleApi } from '@/api/settings'

const loading = ref(false)
const permissions = ref([])
const roles = ref([])
const activeRoleId = ref('')
const checkedSet = ref(new Set())

const enabledCount = computed(() => checkedSet.value.size)

const totalCount = computed(() => {
  let count = 0
  function walk(items) {
    items.forEach((item) => {
      if (!item.children?.length) count += 1
      else walk(item.children)
    })
  }
  walk(permissions.value)
  return count
})

function isChecked(row) {
  if (row.children?.length) return row.children.every((child) => isChecked(child))
  return checkedSet.value.has(String(row.id))
}

async function loadRolePermissions() {
  if (!activeRoleId.value) {
    checkedSet.value = new Set()
    return
  }
  const res = await settingPermissionApi.role(activeRoleId.value)
  checkedSet.value = new Set((res?.checkedKeys || []).map(String))
}

async function load() {
  loading.value = true
  try {
    const [tree, roleOptions] = await Promise.all([
      settingPermissionApi.tree(),
      settingRoleApi.options(),
    ])
    permissions.value = tree
    roles.value = roleOptions || []
    if (!activeRoleId.value && roles.value.length) {
      activeRoleId.value = String(roles.value[0].id || roles.value[0].value || '')
    }
    await loadRolePermissions()
  } finally {
    loading.value = false
  }
}

watch(activeRoleId, loadRolePermissions)

onMounted(load)
</script>

<template>
  <div class="permissions-page">
    <el-alert
      type="info"
      show-icon
      :closable="false"
      title="权限为系统预置（由代码定义，见 RBAC 配置），此处仅供查看，不支持修改。"
    />

    <section class="summary-panel">
      <div>
        <h3>权限管理</h3>
        <p>按业务模块查看菜单与操作权限，权限范围由系统角色（RBAC）预置。</p>
      </div>
      <div class="summary-count">
        <strong>{{ enabledCount }}</strong>
        <span>/ {{ totalCount }} 已授权</span>
      </div>
    </section>

    <section class="summary-panel role-panel">
      <div class="role-head">
        <span>角色权限查看</span>
        <el-select v-model="activeRoleId" class="role-select" placeholder="选择角色">
          <el-option v-for="item in roles" :key="item.id || item.value" :label="item.name || item.label" :value="String(item.id || item.value)" />
        </el-select>
      </div>
      <div class="head-actions">
        <el-button :icon="Refresh" @click="load">刷新</el-button>
      </div>
    </section>

    <section class="permission-panel" v-loading="loading">
      <div class="panel-head">
        <span>权限明细</span>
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
        <el-table-column label="授权状态" width="160" align="center">
          <template #default="{ row }">
            <el-tag :type="isChecked(row) ? 'success' : 'info'" effect="light" size="small">
              {{ isChecked(row) ? '已授权' : '未授权' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
    </section>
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
</style>
