<script setup>
import { computed, reactive, watch } from 'vue'
import { Search, Refresh } from '@element-plus/icons-vue'

const props = defineProps({
  fields: { type: Array, default: () => [] },
  modelValue: { type: Object, default: () => ({}) },
  inline: { type: Boolean, default: true },
  searchText: { type: String, default: '查询' },
  resetText: { type: String, default: '重置' },
})
const emit = defineEmits(['update:modelValue', 'search', 'reset'])

const form = reactive({ ...props.modelValue })

watch(() => props.modelValue, (val) => {
  Object.keys(form).forEach((k) => { if (!(k in val)) delete form[k] })
  Object.assign(form, val)
})

watch(form, (val) => emit('update:modelValue', { ...val }), { deep: true })

function onSearch() { emit('search', { ...form }) }
function onReset() {
  props.fields.forEach((f) => {
    form[f.prop] = f.default ?? (f.type === 'select' ? null : '')
  })
  emit('update:modelValue', { ...form })
  emit('reset', { ...form })
}

const colWidth = computed(() => (props.inline ? 'auto' : '100%'))
</script>

<template>
  <div class="filter-bar" :class="{ inline }">
    <div v-for="f in fields" :key="f.prop" class="field" :style="{ width: colWidth }">
      <label v-if="f.label" class="label">{{ f.label }}</label>
      <template v-if="f.type === 'select'">
        <el-select
          v-model="form[f.prop]"
          :placeholder="f.placeholder || '请选择'"
          clearable
          :multiple="f.multiple"
          style="width: 160px"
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
          clearable
          style="width: 220px"
        />
      </template>
      <template v-else-if="f.type === 'date'">
        <el-date-picker
          v-model="form[f.prop]"
          :type="f.dateType || 'date'"
          :placeholder="f.placeholder || '选择日期'"
          style="width: 180px"
        />
      </template>
      <template v-else-if="f.type === 'daterange'">
        <el-date-picker
          v-model="form[f.prop]"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          style="width: 260px"
        />
      </template>
      <template v-else>
        <el-input
          v-model="form[f.prop]"
          :placeholder="f.placeholder || `请输入${f.label || ''}`"
          clearable
          style="width: 200px"
          @keyup.enter="onSearch"
        />
      </template>
    </div>

    <div class="actions">
      <el-button type="primary" :icon="Search" @click="onSearch">{{ searchText }}</el-button>
      <el-button :icon="Refresh" @click="onReset">{{ resetText }}</el-button>
      <slot name="extra" />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 12px 16px;
  padding: 16px 20px;
  background: #fff;
  border-radius: 4px;
  align-items: flex-end;
  &.inline { align-items: center; }
}
.field {
  display: flex;
  align-items: center;
  gap: 8px;
  .label { font-size: 14px; color: #364560; white-space: nowrap; }
}
.actions { display: flex; gap: 8px; margin-left: auto; }
</style>
