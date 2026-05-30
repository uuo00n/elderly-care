<script setup>
// 设备绑定房间弹窗：楼栋 → 房间 → 绑定
// 用法：<BindRoomDialog v-model="visible" :device-id="row.id" :bind-fn="api.bindRoom" @success="reload" />
import { ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { fetchBuildings, fetchRooms } from '@/api/room'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  deviceId: { type: [String, Number], default: '' },
  // (deviceId, roomId) => Promise
  bindFn: { type: Function, default: null },
})
const emit = defineEmits(['update:modelValue', 'success'])

const visible = ref(props.modelValue)
const buildings = ref([])
const rooms = ref([])
const buildingCode = ref('')
const roomId = ref('')
const loading = ref(false)
const roomsLoading = ref(false)

async function loadBuildings() {
  try {
    const list = await fetchBuildings()
    buildings.value = (list || []).map((b) => ({ value: b.code, label: b.name || b.code }))
  } catch {
    buildings.value = []
  }
}

async function loadRooms() {
  if (!buildingCode.value) {
    rooms.value = []
    return
  }
  roomsLoading.value = true
  try {
    const list = await fetchRooms({ building: buildingCode.value })
    rooms.value = (list || []).map((r) => ({ value: r.id, label: `${r.floor} 楼 · ${r.label}` }))
  } finally {
    roomsLoading.value = false
  }
}

watch(
  () => props.modelValue,
  (v) => {
    visible.value = v
    if (v) {
      buildingCode.value = ''
      roomId.value = ''
      rooms.value = []
      if (!buildings.value.length) loadBuildings()
    }
  },
)
watch(visible, (v) => emit('update:modelValue', v))
watch(buildingCode, () => {
  roomId.value = ''
  loadRooms()
})

async function onConfirm() {
  if (!roomId.value) return ElMessage.warning('请选择要绑定的房间')
  if (!props.bindFn || !props.deviceId) return
  loading.value = true
  try {
    await props.bindFn(props.deviceId, roomId.value)
    ElMessage.success('绑定成功')
    emit('success')
    visible.value = false
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <el-dialog v-model="visible" title="绑定房间" width="420px" :close-on-click-modal="false" append-to-body destroy-on-close>
    <el-form label-width="90px">
      <el-form-item label="所属楼栋" required>
        <el-select v-model="buildingCode" placeholder="请选择楼栋" style="width: 100%">
          <el-option v-for="b in buildings" :key="b.value" :label="b.label" :value="b.value" />
        </el-select>
      </el-form-item>
      <el-form-item label="绑定房间" required>
        <el-select
          v-model="roomId"
          :loading="roomsLoading"
          :disabled="!buildingCode"
          placeholder="请选择房间"
          style="width: 100%"
        >
          <el-option v-for="r in rooms" :key="r.value" :label="r.label" :value="r.value" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="loading" @click="onConfirm">确认绑定</el-button>
    </template>
  </el-dialog>
</template>
