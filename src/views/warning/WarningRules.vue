<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, Select } from '@element-plus/icons-vue'
import { warningApi } from '@/api/warning'

const loading = ref(false)
const saving = ref(false)
const groups = ref([])
// 折叠状态：以分组 key 为键，true 表示收起
const collapsed = reactive({})

function cloneGroups(list) {
  return JSON.parse(JSON.stringify(list || []))
}

function ensureCollapseState(list) {
  list.forEach((group) => {
    if (typeof collapsed[group.key] !== 'boolean') collapsed[group.key] = false
  })
}

function normalizeGroups(list) {
  const next = cloneGroups(list)
  ensureCollapseState(next)
  return next
}

async function loadRules() {
  loading.value = true
  try {
    groups.value = normalizeGroups(await warningApi.listRules())
  } finally {
    loading.value = false
  }
}

function toggleGroup(key) {
  collapsed[key] = !collapsed[key]
}

// 校验所有带阈值字段：min/max 必须为合法数字且 min <= max
function validateGroups(list) {
  for (const group of list) {
    for (const rule of group.rules || []) {
      for (const field of rule.fields || []) {
        const min = Number(field.min)
        const max = Number(field.max)
        if (Number.isNaN(min) || Number.isNaN(max)) {
          return `请补全「${rule.title}」的 ${field.label} 阈值`
        }
        if (min > max) {
          return `「${rule.title}」的 ${field.label} 最小值不能大于最大值`
        }
      }
    }
  }
  return ''
}

async function saveRules() {
  const message = validateGroups(groups.value)
  if (message) {
    ElMessage.warning(message)
    return
  }
  saving.value = true
  try {
    groups.value = normalizeGroups(await warningApi.saveRules({ groups: groups.value }))
    ElMessage.success('保存成功')
  } finally {
    saving.value = false
  }
}

async function resetRules() {
  await ElMessageBox.confirm('确认重置？将丢弃当前未保存的修改并重新加载服务端规则。', '重置规则', {
    type: 'warning',
    confirmButtonText: '确认重置',
    cancelButtonText: '取消',
  })
  loading.value = true
  try {
    groups.value = normalizeGroups(await warningApi.resetRules())
  } finally {
    loading.value = false
  }
}

onMounted(loadRules)
</script>

<template>
  <div class="warning-rules-page">
    <section class="warning-rules-shell" v-loading="loading">
      <header class="page-head">
        <h1>预警规则设置</h1>
        <div class="page-actions">
          <el-button type="primary" :icon="Select" :loading="saving" @click="saveRules">保存</el-button>
          <el-button :icon="Refresh" @click="resetRules">重置</el-button>
        </div>
      </header>

      <section
        v-for="group in groups"
        :key="group.key"
        class="group-band"
      >
        <div class="group-head" @click="toggleGroup(group.key)">
          <h2>{{ group.title }}</h2>
          <span class="caret" :class="{ collapsed: collapsed[group.key] }" />
        </div>

        <!-- 带阈值布局：三列网格，每卡片标题 + 开关 + 若干 min/max 字段 -->
        <div
          v-show="!collapsed[group.key]"
          v-if="group.layout === 'three'"
          class="group-grid three-col"
        >
          <article v-for="rule in group.rules" :key="rule.id" class="rule-card">
            <div class="rule-card-head">
              <strong>{{ rule.title }}</strong>
              <el-switch v-model="rule.enabled" />
            </div>
            <div class="rule-card-body">
              <div v-for="field in rule.fields" :key="field.label" class="rule-field">
                <span class="field-label">{{ field.label }}</span>
                <div class="range-editor">
                  <el-input-number
                    v-model="field.min"
                    :controls="false"
                    :disabled="!rule.enabled"
                  />
                  <span class="dash">-</span>
                  <el-input-number
                    v-model="field.max"
                    :controls="false"
                    :disabled="!rule.enabled"
                  />
                  <em v-if="field.unit">{{ field.unit }}</em>
                </div>
              </div>
            </div>
          </article>
        </div>

        <!-- 仅开关布局：卡片网格，每卡片只有标题 + 开关 -->
        <div
          v-show="!collapsed[group.key]"
          v-else
          class="group-grid toggle-col"
        >
          <article v-for="rule in group.rules" :key="rule.id" class="toggle-card">
            <strong>{{ rule.title }}</strong>
            <el-switch v-model="rule.enabled" />
          </article>
        </div>
      </section>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.warning-rules-page {
  min-height: 100%;
  padding: 0 4px 4px;
  background: var(--c-bg);
}

.warning-rules-shell {
  padding: 0 var(--space-page-x) 24px;
  background: var(--c-bg-elevated);
  border-radius: var(--radius-dialog);
  box-shadow: var(--shadow-panel);
}

.page-head {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;

  h1 {
    margin: 0;
    font-size: 20px;
    line-height: 1;
    color: var(--c-text);
    font-weight: 600;
  }
}

.page-actions {
  display: flex;
  gap: 16px;
  justify-content: flex-end;
  flex-wrap: wrap;
  margin-left: auto;

  :deep(.el-button) {
    min-width: 90px;
    height: var(--h-control);
    margin: 0;
    border-radius: var(--radius-control);
  }
}

.group-band {
  position: relative;
  padding: 0 var(--space-panel) var(--space-panel);
  margin-bottom: var(--space-panel);
  background: var(--c-table-stripe);
  border-radius: var(--radius-dialog);
}

.group-head {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  user-select: none;

  h2 {
    margin: 0;
    font-size: 16px;
    line-height: 1;
    color: var(--c-text);
    font-weight: 600;
  }
}

.caret {
  display: inline-block;
  width: 0;
  height: 0;
  border-left: 7px solid transparent;
  border-right: 7px solid transparent;
  border-bottom: 8px solid var(--c-text-placeholder);
  transition: transform 0.15s ease;

  &.collapsed {
    transform: rotate(180deg);
  }
}

.group-grid {
  display: grid;
  gap: var(--space-panel);

  &.three-col {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  &.toggle-col {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

@media (max-width: 1280px) {
  .group-grid.three-col {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .group-grid.toggle-col {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 900px) {
  .group-grid.three-col,
  .group-grid.toggle-col {
    grid-template-columns: 1fr;
  }
}

.rule-card {
  min-height: 160px;
  padding: 0 var(--space-panel) var(--space-panel);
  background: var(--c-panel-bg);
  border-radius: var(--radius-dialog);
  box-shadow: var(--shadow-card);
}

.rule-card-head {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid var(--c-border);

  strong {
    font-size: 16px;
    color: var(--c-text);
    font-weight: 600;
  }
}

.rule-card-body {
  padding-top: 20px;
  display: grid;
  grid-template-columns: 1fr;
  gap: 20px;
}

.rule-field {
  min-width: 0;
}

.field-label {
  display: block;
  margin-bottom: 12px;
  font-size: 14px;
  line-height: 20px;
  color: var(--c-text-secondary);
}

.range-editor {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 14px;
  color: var(--c-text);

  :deep(.el-input-number) {
    width: 90px;
  }

  :deep(.el-input__wrapper) {
    height: var(--h-control);
    border-radius: var(--radius-control);
  }
}

.dash {
  width: 9px;
  text-align: center;
  color: var(--c-text-secondary);
}

em {
  font-style: normal;
  white-space: nowrap;
  color: var(--c-text-secondary);
}

.toggle-card {
  height: 56px;
  padding: 0 var(--space-panel);
  display: flex;
  align-items: center;
  justify-content: space-between;
  background: var(--c-panel-bg);
  border-radius: var(--radius-dialog);
  box-shadow: var(--shadow-card);

  strong {
    font-size: 14px;
    color: var(--c-text);
    font-weight: 600;
  }
}

:deep(.el-switch.is-checked .el-switch__core) {
  background-color: var(--brand-primary);
  border-color: var(--brand-primary);
}
</style>
