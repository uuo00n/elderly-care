<script setup>
import { computed, reactive, watch } from 'vue'
import { Search, Refresh } from '@element-plus/icons-vue'

const props = defineProps({
  fields: { type: Array, default: () => [] },
  modelValue: { type: Object, default: () => ({}) },
  inline: { type: Boolean, default: true },
  loading: { type: Boolean, default: false },
  searchText: { type: String, default: '查询' },
  resetText: { type: String, default: '重置' },
  showReset: { type: Boolean, default: true },
  showSearch: { type: Boolean, default: true },
  surface: { type: String, default: 'plain' },
})
const emit = defineEmits(['update:modelValue', 'search', 'reset'])

const form = reactive({ ...props.modelValue })

watch(() => props.modelValue, (val) => {
  Object.keys(form).forEach((k) => { if (!(k in val)) delete form[k] })
  Object.assign(form, val)
}, { deep: true })

watch(form, (val) => emit('update:modelValue', { ...val }), { deep: true })

function onSearch() { emit('search', { ...form }) }
function onReset() {
  props.fields.forEach((f) => {
    if (f.default !== undefined) form[f.prop] = f.default
    else if (f.type === 'daterange') form[f.prop] = []
    else if (['select', 'cascader'].includes(f.type)) form[f.prop] = null
    else form[f.prop] = ''
  })
  emit('update:modelValue', { ...form })
  emit('reset', { ...form })
}

const defaultFieldWidth = computed(() => (props.inline ? null : '100%'))

function sizeValue(value) {
  return typeof value === 'number' ? `${value}px` : value
}

function controlWidth(field, fallback) {
  return sizeValue(field.width) || fallback
}

function controlStyle(field, fallback) {
  return {
    width: controlWidth(field, fallback),
    minWidth: sizeValue(field.minWidth),
  }
}

function fieldWidth(field) {
  return sizeValue(field.fieldWidth) || defaultFieldWidth.value
}
</script>

<template>
  <div class="filter-bar" :class="[surface, { inline }]">
    <div v-for="f in fields" :key="f.prop" class="field" :style="{ width: fieldWidth(f) }">
      <label v-if="f.label" class="label">{{ f.label }}</label>
      <slot :name="`field-${f.prop}`" :form="form" :field="f">
      <template v-if="f.type === 'select'">
        <el-select
          v-model="form[f.prop]"
          :placeholder="f.placeholder || '请选择'"
          :disabled="f.disabled"
          :filterable="f.filterable"
          clearable
          :multiple="f.multiple"
          :style="controlStyle(f, '160px')"
        >
          <el-option
            v-for="o in f.options || []"
            :key="o.value"
            :label="o.label"
            :value="o.value"
          />
        </el-select>
      </template>
      <template v-else-if="f.type === 'cascader'">
        <el-cascader
          v-model="form[f.prop]"
          :options="f.options || []"
          :props="f.cascaderProps || { checkStrictly: true }"
          :placeholder="f.placeholder || '请选择'"
          :disabled="f.disabled"
          :filterable="f.filterable"
          clearable
          :style="controlStyle(f, '220px')"
        />
      </template>
      <template v-else-if="f.type === 'date'">
        <el-date-picker
          v-model="form[f.prop]"
          :type="f.dateType || 'date'"
          :placeholder="f.placeholder || '选择日期'"
          :value-format="f.valueFormat || 'YYYY-MM-DD'"
          :disabled="f.disabled"
          :style="controlStyle(f, '180px')"
        />
      </template>
      <template v-else-if="f.type === 'number'">
        <el-input-number
          v-model="form[f.prop]"
          :min="f.min"
          :max="f.max"
          :step="f.step || 1"
          :placeholder="f.placeholder"
          :disabled="f.disabled"
          :style="controlStyle(f, '160px')"
        />
      </template>
      <template v-else-if="f.type === 'daterange'">
        <el-date-picker
          v-model="form[f.prop]"
          type="daterange"
          range-separator="至"
          :start-placeholder="f.startPlaceholder || '开始日期'"
          :end-placeholder="f.endPlaceholder || '结束日期'"
          :value-format="f.valueFormat || 'YYYY-MM-DD'"
          :disabled="f.disabled"
          :style="controlStyle(f, '260px')"
        />
      </template>
      <template v-else>
        <el-input
          v-model="form[f.prop]"
          :placeholder="f.placeholder || `请输入${f.label || ''}`"
          :disabled="f.disabled"
          clearable
          :style="controlStyle(f, '200px')"
          @keyup.enter="onSearch"
        />
      </template>
      </slot>
    </div>

    <div class="actions">
      <slot name="prepend-actions" :form="form" />
      <el-button v-if="showSearch" type="primary" :icon="Search" :loading="loading" @click="onSearch">{{ searchText }}</el-button>
      <el-button v-if="showReset" :icon="Refresh" @click="onReset">{{ resetText }}</el-button>
    </div>

    <div v-if="$slots.extra" class="extra-actions">
      <slot name="extra" :form="form" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 20px;
  padding: 0;
  background: var(--c-panel-bg);
  border-radius: var(--radius-sm);
  align-items: flex-end;
  border: 0;
  box-shadow: none;
  &.inline { align-items: center; }
  &.boxed {
    padding: 16px 20px;
    border: 1px solid var(--c-border-soft);
    box-shadow: var(--shadow-card);
  }
}
.field {
  display: flex;
  align-items: center;
  flex: 0 1 auto;
  gap: 10px;
  min-width: 0;
  min-height: var(--h-control);

  .label {
    flex: 0 0 auto;
    min-width: max-content;
    color: #364560;
    font-size: 14px;
    line-height: var(--h-control);
    white-space: nowrap;
    word-break: keep-all;
  }

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-cascader),
  :deep(.el-date-editor),
  :deep(.el-input-number) {
    max-width: 100%;
    min-width: 0;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper),
  :deep(.el-input-number),
  :deep(.el-date-editor.el-input__wrapper),
  :deep(.el-date-editor .el-input__wrapper) {
    min-height: var(--h-control);
    height: var(--h-control);
    border-radius: var(--radius-control);
    box-shadow: 0 0 0 1px #dcdfe6 inset;
  }

  :deep(.el-input__inner),
  :deep(.el-select__placeholder) {
    color: var(--c-text-secondary);
    font-size: 14px;
  }

  :deep(.el-input__inner::placeholder) {
    color: #c9cdd4;
  }

  :deep(.el-select__wrapper),
  :deep(.el-select__selection),
  :deep(.el-select__selected-item) {
    min-width: 0;
  }

  :deep(.el-select__selected-item) {
    overflow: hidden;
  }

  :deep(.el-select__selected-item span),
  :deep(.el-select__placeholder span) {
    display: block;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}
.actions {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  margin-left: auto;

  > :deep(.el-button) {
    min-width: 72px;
    height: var(--h-control);
  }
}
.extra-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: wrap;
}
</style>
