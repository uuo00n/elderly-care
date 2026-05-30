<script setup>
// 批量生成床位弹窗：选择楼栋/楼层/每室床位数 → 预览 → 确认生成
// 用法：<BatchGenerateDialog v-model="visible" @success="reload" />
import { onMounted, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { batchGenerateBeds } from '@/api/bed'
import { fetchBuildings } from '@/api/room'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
})
const emit = defineEmits(['update:modelValue', 'success'])

const visible = ref(props.modelValue)
const buildings = ref([])
const previewInfo = ref('')
const loading = ref(false)
const form = ref({ buildingId: '', floorNumber: 1, bedsPerRoom: 2 })

const bedsPerRoomOptions = [
  { label: '1 个床位', value: 1 },
  { label: '2 个床位', value: 2 },
  { label: '3 个床位', value: 3 },
]

async function loadBuildings() {
  try {
    const list = await fetchBuildings()
    buildings.value = (list || []).map((b) => ({ value: b.id, label: `${b.code || ''} - ${b.name || b.code || ''}` }))
  } catch {
    buildings.value = []
  }
}

watch(() => props.modelValue, (v) => {
  visible.value = v
  if (v) {
    form.value = { buildingId: '', floorNumber: 1, bedsPerRoom: 2 }
    previewInfo.value = ''
    if (!buildings.value.length) loadBuildings()
  }
})
watch(visible, (v) => emit('update:modelValue', v))

async function onPreview() {
  if (!form.value.buildingId) return ElMessage.warning('请先选择楼栋')
  loading.value = true
  try {
    const res = await batchGenerateBeds({ ...form.value, confirmCreate: false })
    previewInfo.value = res?.message || `将为该楼层生成 ${res?.willCreateCount ?? 0} 个床位`
  } finally {
    loading.value = false
  }
}

async function onConfirm() {
  if (!previewInfo.value) return ElMessage.warning('请先预览生成信息')
  loading.value = true
  try {
    await batchGenerateBeds({ ...form.value, confirmCreate: true })
    ElMessage.success('批量生成成功')
    emit('success')
    visible.value = false
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  if (props.modelValue) loadBuildings()
})
</script>

<template>
  <el-dialog v-model="visible" title="批量生成床位" width="480px" :close-on-click-modal="false" append-to-body destroy-on-close>
    <el-form :model="form" label-width="110px">
      <el-form-item label="选择楼栋" required>
        <el-select v-model="form.buildingId" placeholder="请选择楼栋" style="width: 100%" @change="previewInfo = ''">
          <el-option v-for="b in buildings" :key="b.value" :label="b.label" :value="b.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="选择楼层" required>
        <el-input-number v-model="form.floorNumber" :min="1" :max="99" style="width: 100%" @change="previewInfo = ''" />
      </el-form-item>
      <el-form-item label="每室床位数" required>
        <el-select v-model="form.bedsPerRoom" style="width: 100%" @change="previewInfo = ''">
          <el-option v-for="o in bedsPerRoomOptions" :key="o.value" :label="o.label" :value="o.value" />
        </el-select>
      </el-form-item>
      <el-alert v-if="previewInfo" :title="previewInfo" type="info" show-icon :closable="false" />
    </el-form>

    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button :loading="loading" @click="onPreview">预览</el-button>
      <el-button type="primary" :loading="loading" :disabled="!previewInfo" @click="onConfirm">确认生成</el-button>
    </template>
  </el-dialog>
</template>
