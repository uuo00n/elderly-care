<script setup>
import { onMounted, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { warningApi } from '@/api/warning'

const groups = ref([])
const loading = ref(false)
const saving = ref(false)

async function loadRules() {
  loading.value = true
  try {
    groups.value = await warningApi.listRules()
  } finally {
    loading.value = false
  }
}

async function onToggle(rule) {
  await warningApi.toggleRule(rule.id, rule.enabled)
}

async function saveRules() {
  saving.value = true
  try {
    groups.value = await warningApi.saveRules({ groups: groups.value })
    ElMessage.success('保存成功')
  } finally {
    saving.value = false
  }
}

async function resetRules() {
  groups.value = await warningApi.resetRules()
  ElMessage.success('已恢复默认')
}

onMounted(loadRules)
</script>

<template>
  <div class="warning-rules-page" v-loading="loading">
    <section class="rules-panel">
      <header class="panel-head">
        <h1>预警规则设置</h1>
        <div class="panel-actions">
          <el-button type="primary" :loading="saving" @click="saveRules">保存</el-button>
          <el-button @click="resetRules">恢复默认</el-button>
        </div>
      </header>

      <div class="rule-groups">
        <section
          v-for="group in groups"
          :key="group.key"
          class="rule-group"
          :class="`layout-${group.layout}`"
        >
          <div class="group-title">
            <span>{{ group.title }}</span>
            <span class="collapse-caret"></span>
          </div>

          <div class="rule-grid">
            <article v-for="rule in group.rules" :key="rule.id" class="rule-card">
              <div class="rule-card-head">
                <strong>{{ rule.title }}</strong>
                <el-switch
                  v-model="rule.enabled"
                  size="small"
                  active-color="#2f54eb"
                  @change="onToggle(rule)"
                />
              </div>

              <div v-if="rule.fields.length" class="rule-fields" :class="{ double: rule.fields.length > 1 }">
                <div v-for="field in rule.fields" :key="field.label" class="rule-field">
                  <label>{{ field.label }}</label>
                  <div class="range-editor">
                    <el-input v-model="field.min" />
                    <span>-</span>
                    <el-input v-model="field.max" />
                    <em>{{ field.unit }}</em>
                  </div>
                </div>
              </div>
              <div v-else class="empty-rule"></div>
            </article>
          </div>
        </section>
      </div>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.warning-rules-page {
  padding: 4px;
  background: var(--c-bg);
  min-height: 100%;
}

.rules-panel {
  min-height: 1216px;
  padding: 0 20px 28px;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 4px 10px rgba(229, 230, 235, 0.7);
}

.panel-head {
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: space-between;

  h1 {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
    color: #1e273a;
    line-height: 64px;
  }
}

.panel-actions {
  display: flex;
  gap: 20px;

  :deep(.el-button) {
    width: 90px;
    height: 32px;
    border-radius: 2px;
    margin: 0;
  }
}

.rule-groups {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.rule-group {
  background: #f7f8fa;
  border-radius: 10px;
  padding: 0 20px 20px;

  &.layout-three {
    min-height: 256px;
  }

  &.layout-three:nth-child(2) {
    min-height: 456px;
  }

  &.layout-two {
    width: calc((100% - 20px) / 2);
    min-height: 276px;
    display: inline-flex;
    flex-direction: column;
  }
}

.rule-group.layout-two + .rule-group.layout-two {
  margin-left: 20px;
  margin-top: -296px;
  align-self: flex-end;
}

.group-title {
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 16px;
  font-weight: 600;
  color: #1e273a;
}

.collapse-caret {
  width: 0;
  height: 0;
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-bottom: 8px solid #8f99a6;
}

.rule-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
}

.layout-two .rule-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.rule-card {
  height: 180px;
  padding: 0 20px;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 8px 18px rgba(30, 39, 58, 0.08);
}

.layout-two .rule-card {
  height: 200px;
}

.rule-card-head {
  height: 56px;
  border-bottom: 1px solid #e5e6eb;
  display: flex;
  align-items: center;
  justify-content: space-between;

  strong {
    font-size: 16px;
    color: #1e273a;
  }
}

.rule-fields {
  padding-top: 22px;
  display: grid;
  grid-template-columns: 1fr;
  gap: 28px;

  &.double {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.rule-field label {
  display: block;
  margin-bottom: 16px;
  font-size: 14px;
  color: #364560;
}

.range-editor {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #1e273a;
  font-size: 14px;

  :deep(.el-input) {
    width: 90px;
  }

  :deep(.el-input__wrapper) {
    height: 32px;
    border-radius: 2px;
    box-shadow: 0 0 0 1px #d8dee8 inset;
  }

  em {
    font-style: normal;
    white-space: nowrap;
  }
}

.empty-rule {
  height: 124px;
}
</style>
