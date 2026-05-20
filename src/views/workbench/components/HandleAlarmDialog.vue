<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Close, Select } from '@element-plus/icons-vue'
import { formatDateTime } from '@/utils/format'
import { handleAlarm } from '@/api/workbench'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  alarm: { type: Object, default: null },
})
const emit = defineEmits(['update:modelValue', 'handled'])

const visible = computed({
  get: () => props.modelValue,
  set: (v) => emit('update:modelValue', v),
})

const remark = ref('')
const loading = ref(false)

watch(visible, (v) => {
  if (v) remark.value = ''
})

const levelMap = { high: '高危', medium: '中危', low: '低危' }

async function onSubmit() {
  if (!props.alarm?.id) return
  loading.value = true
  try {
    await handleAlarm({ id: props.alarm.id, remark: remark.value })
    ElMessage.success('处理完成')
    emit('handled', props.alarm)
    visible.value = false
  } catch {
    /* 拦截器已 toast */
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <el-dialog
    v-model="visible"
    title="处理告警"
    width="520px"
    :close-on-click-modal="false"
    destroy-on-close
  >
    <div v-if="alarm" class="info">
      <div class="row"><label>类型</label><span>{{ alarm.typeLabel }} （{{ levelMap[alarm.level] || alarm.level }}）</span></div>
      <div v-if="alarm.elderName" class="row"><label>涉及人员</label><span>{{ alarm.elderName }}</span></div>
      <div class="row"><label>位置</label><span>{{ alarm.location }}</span></div>
      <div class="row"><label>时间</label><span>{{ formatDateTime(alarm.time) }}</span></div>
      <div class="row"><label>告警内容</label><span>{{ alarm.message }}</span></div>
    </div>
    <el-form label-position="top" class="form">
      <el-form-item label="处理备注">
        <el-input
          v-model="remark"
          type="textarea"
          :rows="4"
          placeholder="请输入处理过程与结果，例如：已到场查看，老人状态平稳"
          maxlength="200"
          show-word-limit
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :icon="Close" @click="visible = false">关闭</el-button>
      <el-button type="primary" :icon="Select" :loading="loading" @click="onSubmit">保存处理</el-button>
    </template>
  </el-dialog>
</template>

<style lang="scss" scoped>
.info {
  background: var(--c-bg);
  border-radius: var(--radius-md);
  padding: 12px 16px;
  margin-bottom: 16px;
  .row {
    display: flex; padding: 4px 0;
    font-size: 13px;
    label { width: 88px; color: var(--c-text-secondary); flex-shrink: 0; }
    span { color: var(--c-text); flex: 1; }
  }
}
.form { margin: 0; }
</style>
