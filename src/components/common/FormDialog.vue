<script setup>
import { ref, reactive, watch } from 'vue'
import { Close, Select } from '@element-plus/icons-vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  fields: { type: Array, default: () => [] },
  data: { type: Object, default: () => ({}) },
  rules: { type: Object, default: () => ({}) },
  width: { type: String, default: '600px' },
  labelWidth: { type: String, default: '100px' },
  labelPosition: { type: String, default: 'right' },
  readonly: { type: Boolean, default: false },
  submitText: { type: String, default: '保存' },
  cancelText: { type: String, default: '取消' },
  loading: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'update:data', 'submit', 'cancel'])

const visible = ref(props.modelValue)
const formRef = ref(null)
const form = reactive({ ...props.data })

watch(() => props.modelValue, (v) => { visible.value = v })
watch(visible, (v) => emit('update:modelValue', v))
watch(() => props.data, (val) => {
  Object.keys(form).forEach((k) => delete form[k])
  Object.assign(form, val)
}, { deep: true, immediate: true })

watch(form, (val) => emit('update:data', { ...val }), { deep: true })

async function onConfirm() {
  if (props.readonly) { visible.value = false; return }
  if (!formRef.value) return
  try { await formRef.value.validate() } catch { return }
  emit('submit', { ...form })
}

function onCancel() {
  visible.value = false
  emit('cancel')
}
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="title"
    :width="width"
    :close-on-click-modal="false"
    append-to-body
    destroy-on-close
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      :label-width="labelWidth"
      :label-position="labelPosition"
      :disabled="readonly"
    >
      <el-form-item
        v-for="f in fields"
        :key="f.prop"
        :prop="f.prop"
        :label="f.label"
      >
        <slot :name="`field-${f.prop}`" :form="form" :field="f">
          <template v-if="f.type === 'select'">
            <el-select
              v-model="form[f.prop]"
              :placeholder="f.placeholder || '请选择'"
              clearable
              :multiple="f.multiple"
              :filterable="f.filterable"
              :disabled="f.disabled"
              style="width: 100%"
            >
              <el-option v-for="o in f.options || []" :key="o.value" :label="o.label" :value="o.value" />
            </el-select>
          </template>
          <template v-else-if="f.type === 'radio'">
            <el-radio-group v-model="form[f.prop]">
              <el-radio v-for="o in f.options || []" :key="o.value" :value="o.value">{{ o.label }}</el-radio>
            </el-radio-group>
          </template>
          <template v-else-if="f.type === 'checkbox'">
            <el-checkbox-group v-model="form[f.prop]">
              <el-checkbox v-for="o in f.options || []" :key="o.value" :value="o.value">{{ o.label }}</el-checkbox>
            </el-checkbox-group>
          </template>
          <template v-else-if="f.type === 'date'">
            <el-date-picker
              v-model="form[f.prop]"
              :type="f.dateType || 'date'"
              :placeholder="f.placeholder || '选择日期'"
              :value-format="f.valueFormat || 'YYYY-MM-DD'"
              :disabled="f.disabled"
              style="width: 100%"
            />
          </template>
          <template v-else-if="f.type === 'switch'">
            <el-switch
              v-model="form[f.prop]"
              :active-value="f.activeValue ?? true"
              :inactive-value="f.inactiveValue ?? false"
            />
          </template>
          <template v-else-if="f.type === 'textarea'">
            <el-input
              v-model="form[f.prop]"
              type="textarea"
              :rows="f.rows || 3"
              :placeholder="f.placeholder || `请输入${f.label || ''}`"
              :disabled="f.disabled"
            />
          </template>
          <template v-else-if="f.type === 'cascader'">
            <el-cascader
              v-model="form[f.prop]"
              :options="f.options || []"
              :props="f.cascaderProps || { checkStrictly: true }"
              :placeholder="f.placeholder || '请选择'"
              :disabled="f.disabled"
              clearable
              style="width: 100%"
            />
          </template>
          <template v-else-if="f.type === 'number'">
            <el-input-number
              v-model="form[f.prop]"
              :min="f.min"
              :max="f.max"
              :step="f.step || 1"
              :disabled="f.disabled"
              style="width: 100%"
            />
          </template>
          <template v-else>
            <el-input
              v-model="form[f.prop]"
              :placeholder="f.placeholder || `请输入${f.label || ''}`"
              :disabled="f.disabled"
              clearable
            />
          </template>
        </slot>
      </el-form-item>
      <slot name="extra" :form="form" />
    </el-form>

    <template #footer>
      <el-button :icon="Close" @click="onCancel">{{ cancelText }}</el-button>
      <el-button v-if="!readonly" type="primary" :icon="Select" :loading="loading" @click="onConfirm">{{ submitText }}</el-button>
    </template>
  </el-dialog>
</template>

<style lang="scss" scoped>
:deep(.el-dialog) {
  border-radius: var(--radius-dialog);
}

:deep(.el-dialog__header) {
  min-height: 49px;
  padding: 0 20px;
  margin: 0;
  border-bottom: 1px solid var(--c-border);
}

:deep(.el-dialog__title) {
  color: var(--c-text);
  font-size: 16px;
  font-weight: 600;
  line-height: 49px;
}

:deep(.el-dialog__body) {
  padding: 16px 20px 0;
}

:deep(.el-dialog__footer) {
  padding: 16px 20px 20px;
}
</style>
