<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, Select } from '@element-plus/icons-vue'
import { warningApi } from '@/api/warning'

const loading = ref(false)
const saving = ref(false)
const groups = ref([])
const collapsed = reactive({})

const cardClassMap = {
  three: 'three-col',
  two: 'two-col',
}

function cloneRules(list) {
  return JSON.parse(JSON.stringify(list))
}

function ensureCollapseState(list) {
  list.forEach((group) => {
    if (typeof collapsed[group.key] !== 'boolean') collapsed[group.key] = false
  })
}

function normalizeGroups(list) {
  const next = cloneRules(list || [])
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

async function onToggle(rule) {
  const previous = !rule.enabled
  try {
    await warningApi.toggleRule(rule.id, rule.enabled)
  } catch (err) {
    rule.enabled = previous
    throw err
  }
}

function validateGroups(list) {
  for (const group of list) {
    for (const rule of group.rules || []) {
      for (const field of rule.fields || []) {
        const min = Number(field.min)
        const max = Number(field.max)
        if (Number.isNaN(min) || Number.isNaN(max)) return `请补全 ${rule.title} 的数值`
        if (min > max) return `${rule.title} 的最小值不能大于最大值`
      }
    }
  }
  return ''
}

function normalizeNumberFields(list) {
  return list.map((group) => ({
    ...group,
    rules: (group.rules || []).map((rule) => ({
      ...rule,
      fields: (rule.fields || []).map((field) => ({
        ...field,
        min: Number(field.min),
        max: Number(field.max),
      })),
    })),
  }))
}

async function saveRules() {
  const message = validateGroups(groups.value)
  if (message) {
    ElMessage.warning(message)
    return
  }
  saving.value = true
  try {
    groups.value = normalizeGroups(await warningApi.saveRules({ groups: normalizeNumberFields(groups.value) }))
    ElMessage.success('保存成功')
  } finally {
    saving.value = false
  }
}

async function resetRules() {
  await ElMessageBox.confirm('确认恢复默认预警规则？当前未保存修改将丢失。', '恢复默认', {
    type: 'warning',
    confirmButtonText: '恢复默认',
    cancelButtonText: '取消',
  })
  groups.value = normalizeGroups(await warningApi.resetRules())
  ElMessage.success('已恢复默认')
}

function toggleGroup(key) {
  collapsed[key] = !collapsed[key]
}

const visibleGroups = computed(() => groups.value)

onMounted(loadRules)
</script>

<template>
  <div class="warning-rules-page">
    <section class="warning-rules-shell" v-loading="loading">
      <header class="page-head">
        <h1>预警规则设置</h1>
        <div class="page-actions">
          <el-button type="primary" :icon="Select" :loading="saving" @click="saveRules">保存</el-button>
          <el-button :icon="Refresh" @click="resetRules">恢复默认</el-button>
        </div>
      </header>

      <section
        v-for="group in visibleGroups"
        :key="group.key"
        class="group-band"
        :class="cardClassMap[group.layout]"
      >
        <div class="group-head">
          <h2>{{ group.title }}</h2>
          <button class="collapse-btn" type="button" @click="toggleGroup(group.key)">
            <span class="caret" :class="{ collapsed: collapsed[group.key] }" />
          </button>
        </div>

        <div v-show="!collapsed[group.key]" class="group-grid">
          <article v-for="rule in group.rules" :key="rule.id" class="rule-card">
            <div class="rule-card-head">
              <strong>{{ rule.title }}</strong>
              <el-switch
                v-model="rule.enabled"
                size="small"
                :active-color="'#2f54eb'"
                @change="onToggle(rule)"
              />
            </div>
            <div class="rule-card-body" :class="{ 'is-single': rule.fields.length === 1 }">
              <div v-for="field in rule.fields" :key="field.label" class="rule-field">
                <span class="field-label">{{ field.label }}</span>
                <div class="range-editor">
                  <el-input-number v-model="field.min" :controls="false" />
                  <span class="dash">-</span>
                  <el-input-number v-model="field.max" :controls="false" />
                  <em>{{ field.unit }}</em>
                </div>
              </div>
            </div>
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
  min-height: 1216px;
  padding: 0 20px 24px;
  background: var(--c-bg-elevated);
  border-radius: 10px;
  box-shadow: 0 4px 10px rgba(229, 230, 235, 0.7);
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
  gap: 20px;
  justify-content: flex-end;
  flex-wrap: wrap;
  margin-left: auto;

  :deep(.el-button) {
    min-width: 90px;
    height: 32px;
    margin: 0;
    border-radius: var(--radius-control);
  }
}

.group-band {
  position: relative;
  padding: 0 20px 20px;
  margin-bottom: 20px;
  background: #f7f8fa;
  border-radius: 10px;

  &.two-col {
    min-height: 456px;
  }
}

.group-head {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;

  h2 {
    margin: 0;
    font-size: 16px;
    line-height: 1;
    color: var(--c-text);
    font-weight: 600;
  }
}

.collapse-btn {
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}

.caret {
  display: inline-block;
  width: 0;
  height: 0;
  border-left: 7px solid transparent;
  border-right: 7px solid transparent;
  border-bottom: 8px solid #8f99a6;
  transition: transform 0.15s ease;

  &.collapsed {
    transform: rotate(180deg);
  }
}

.group-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.two-col .group-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.rule-card {
  min-height: 180px;
  padding: 0 20px 16px;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 4px 10px rgba(229, 230, 235, 0.7);
}

.two-col .rule-card {
  min-height: 180px;
}

.rule-card-head {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #e5e6eb;

  strong {
    font-size: 16px;
    color: var(--c-text);
    font-weight: 600;
  }
}

.rule-card-body {
  padding-top: 24px;
  display: grid;
  grid-template-columns: 1fr;
  gap: 28px;

  &.is-single {
    padding-top: 40px;
  }
}

.rule-field {
  min-width: 0;
}

.field-label {
  display: block;
  margin-bottom: 18px;
  font-size: 14px;
  line-height: 20px;
  color: #364560;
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
    height: 32px;
    border-radius: var(--radius-control);
    box-shadow: 0 0 0 1px #dcdfe6 inset;
  }
}

.dash {
  width: 9px;
  text-align: center;
}

em {
  font-style: normal;
  white-space: nowrap;
}

:deep(.el-switch.is-checked .el-switch__core) {
  background-color: #2f54eb;
  border-color: #2f54eb;
}
</style>
