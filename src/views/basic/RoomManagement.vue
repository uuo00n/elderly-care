<script setup>
// 房间管理 —— 严格对齐 Sketch 画板：
// - C99D6B1A 主页：左侧 240w 楼幢树 + 右侧 ~1672w 主区（楼层分块 / 房间卡 145×80）
// - C91EABC1 添加房间弹窗：所属楼栋 + 所属楼层 + 房间号(+ 批量数量)
// - 67946D13 添加楼幢弹窗：楼幢号 + 最大楼层数
// 主色 #2f54eb，删除红 #ff3b4a，楼层分块背景 #f7f8fa，分隔线 #e5e6eb

import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete, MoreFilled, ArrowDown, Upload } from '@element-plus/icons-vue'
import FormDialog from '@/components/common/FormDialog.vue'
import { roomApi } from '@/api/room'

const buildings = ref([])
const currentBuildingCode = ref('')
const rooms = ref([]) // 当前楼栋下的房间扁平数组
const loading = ref(false)

const currentBuilding = computed(
  () => buildings.value.find((b) => b.code === currentBuildingCode.value) || null,
)

// 按楼层分组（升序）
const floorGroups = computed(() => {
  const map = new Map()
  for (const r of rooms.value) {
    if (!map.has(r.floor)) map.set(r.floor, [])
    map.get(r.floor).push(r)
  }
  // 按楼层升序，每组房间按 roomNo 升序
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([floor, list]) => ({
      floor,
      rooms: list.slice().sort((a, b) => a.roomNo.localeCompare(b.roomNo, 'zh')),
    }))
})

// ---------- 数据加载 ----------
async function loadBuildings(preferCode) {
  const data = await roomApi.listBuildings()
  buildings.value = Array.isArray(data) ? data : []
  if (!buildings.value.length) {
    currentBuildingCode.value = ''
    rooms.value = []
    return
  }
  const hit = preferCode && buildings.value.find((b) => b.code === preferCode)
  currentBuildingCode.value = hit ? preferCode : buildings.value[0].code
  await loadRooms()
}

async function loadRooms() {
  if (!currentBuildingCode.value) {
    rooms.value = []
    return
  }
  loading.value = true
  try {
    const data = await roomApi.listRooms({ building: currentBuildingCode.value })
    rooms.value = Array.isArray(data) ? data : []
  } finally {
    loading.value = false
  }
}

onMounted(() => loadBuildings())

function selectBuilding(code) {
  if (code === currentBuildingCode.value) return
  currentBuildingCode.value = code
  loadRooms()
}

// ---------- 添加楼幢 ----------
const buildingDlg = reactive({
  visible: false,
  data: { code: '', name: '', maxFloor: 5, area: '东区' },
  fields: [
    { prop: 'code', label: '楼幢号', placeholder: '例如：1 号楼、A 栋' },
    { prop: 'maxFloor', label: '最大楼层数', type: 'number', placeholder: '例如：5 层，只需填写 5 即可', min: 1, max: 99 },
  ],
  rules: {
    code: [{ required: true, message: '请输入楼幢号', trigger: 'blur' }],
    maxFloor: [{ required: true, message: '请输入最大楼层数', trigger: 'blur' }],
  },
})

function openAddBuilding() {
  buildingDlg.data = { code: '', name: '', maxFloor: 5, area: '东区' }
  buildingDlg.visible = true
}

async function submitBuilding(form) {
  const payload = {
    code: form.code,
    name: form.code, // 名称默认与编号一致
    maxFloor: Number(form.maxFloor) || 1,
    area: form.area || '东区',
  }
  await roomApi.createBuilding(payload)
  ElMessage.success('楼幢添加成功')
  buildingDlg.visible = false
  await loadBuildings(payload.code)
}

// ---------- 删除栋号 ----------
async function deleteCurrentBuilding() {
  if (!currentBuilding.value) return
  try {
    await ElMessageBox.confirm(
      `确认删除 “${currentBuilding.value.name}” 及其所有房间？此操作不可恢复。`,
      '删除栋号',
      { type: 'warning', confirmButtonText: '删除', cancelButtonText: '取消' },
    )
  } catch {
    return
  }
  await roomApi.removeBuilding(currentBuilding.value.code)
  ElMessage.success('楼幢已删除')
  await loadBuildings()
}

// ---------- 添加房间 ----------
const roomDlg = reactive({
  visible: false,
  data: { buildingCode: '', floor: null, roomNo: '', count: 1 },
})

const floorOptions = computed(() => {
  const b = buildings.value.find((x) => x.code === roomDlg.data.buildingCode)
  if (!b) return []
  return Array.from({ length: b.maxFloor }).map((_, i) => ({ value: i + 1, label: `${i + 1} 楼` }))
})

const roomFields = computed(() => [
  {
    prop: 'buildingCode',
    label: '所属楼栋',
    type: 'select',
    placeholder: '请选择楼栋',
    options: buildings.value.map((b) => ({
      value: b.code,
      label: b.area ? `${b.area} - ${b.name}` : b.name,
    })),
  },
  {
    prop: 'floor',
    label: '所属楼层',
    type: 'select',
    placeholder: '请选择楼层',
    options: floorOptions.value,
  },
  { prop: 'roomNo', label: '房间号', placeholder: '请输入房间号（如 101）' },
  { prop: 'count', label: '批量数量', type: 'number', min: 1, max: 50 },
])

const roomRules = {
  buildingCode: [{ required: true, message: '请选择楼栋', trigger: 'change' }],
  floor: [{ required: true, message: '请选择楼层', trigger: 'change' }],
  roomNo: [{ required: true, message: '请输入房间号', trigger: 'blur' }],
}

function openAddRoom() {
  if (!currentBuildingCode.value) {
    ElMessage.warning('请先选择楼幢')
    return
  }
  roomDlg.data = { buildingCode: currentBuildingCode.value, floor: 1, roomNo: '', count: 1 }
  roomDlg.visible = true
}

async function submitRoom(form) {
  const payload = {
    buildingCode: form.buildingCode,
    floor: Number(form.floor),
    roomNo: form.roomNo,
    count: Number(form.count) || 1,
  }
  await roomApi.createRoom(payload)
  ElMessage.success('房间已添加')
  roomDlg.visible = false
  if (payload.buildingCode !== currentBuildingCode.value) {
    await loadBuildings(payload.buildingCode)
  } else {
    await loadRooms()
  }
}

// ---------- 房间卡片操作 ----------
async function removeOneRoom(room) {
  try {
    await ElMessageBox.confirm(`确认删除房间 ${room.label}？`, '删除房间', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  await roomApi.removeRoom(room.id)
  ElMessage.success('已删除')
  await loadRooms()
}

const editing = reactive({ visible: false, data: { id: null, roomNo: '' } })
function editRoom(room) {
  editing.data = { id: room.id, roomNo: room.roomNo.replace(/室$/, '') }
  editing.visible = true
}
async function submitEditRoom(form) {
  const target = rooms.value.find((r) => r.id === editing.data.id)
  if (!target) return
  await roomApi.updateRoom({
    id: target.id,
    buildingCode: target.buildingCode,
    floor: target.floor,
    roomNo: `${form.roomNo}室`,
  })
  ElMessage.success('已更新')
  editing.visible = false
  await loadRooms()
}

// ---------- 楼幢条目下拉操作 ----------
function onBuildingMenu(code, key) {
  selectBuilding(code)
  if (key === 'add-room') openAddRoom()
  else if (key === 'remove') deleteCurrentBuilding()
}

// 导入（占位）
function onImport(key) {
  ElMessage.info(`导入功能开发中：${key === 'excel' ? 'Excel 文件' : '其它格式'}`)
}
</script>

<template>
  <div class="room-page">
    <!-- 左侧楼幢树 -->
    <aside class="room-aside">
      <div class="aside-head">
        <span class="aside-title">楼幢</span>
        <div class="aside-actions">
          <el-button type="primary" link class="btn-add" @click="openAddBuilding">
            <el-icon><Plus /></el-icon>添加
          </el-button>
          <el-dropdown trigger="click" @command="onImport">
            <span class="btn-import">
              导入<el-icon class="caret"><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="excel">
                  <el-icon><Upload /></el-icon>Excel 导入
                </el-dropdown-item>
                <el-dropdown-item command="template">下载模板</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>

      <ul class="building-list">
        <li
          v-for="b in buildings"
          :key="b.code"
          class="building-item"
          :class="{ active: b.code === currentBuildingCode }"
          @click="selectBuilding(b.code)"
        >
          <span class="bi-name">{{ b.name }}</span>
          <el-dropdown
            trigger="click"
            placement="bottom-end"
            @command="(k) => onBuildingMenu(b.code, k)"
            @click.stop
          >
            <el-icon class="bi-more" @click.stop><MoreFilled /></el-icon>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="add-room">添加房间</el-dropdown-item>
                <el-dropdown-item command="remove" divided>
                  <span style="color: var(--c-alert)">删除栋号</span>
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </li>
        <li v-if="!buildings.length" class="building-empty">暂无楼幢</li>
      </ul>
    </aside>

    <!-- 右侧主区域 -->
    <section class="room-main">
      <header class="main-head">
        <h2 class="main-title">{{ currentBuilding ? currentBuilding.name : '请选择楼幢' }}</h2>
        <div class="main-actions">
          <el-button type="primary" :icon="Plus" @click="openAddRoom">添加房间</el-button>
          <el-button class="btn-danger-line" plain :icon="Delete" @click="deleteCurrentBuilding">
            删除栋号
          </el-button>
        </div>
      </header>

      <div v-loading="loading" class="floor-grid">
        <div v-for="g in floorGroups" :key="g.floor" class="floor-block">
          <div class="floor-title">{{ g.floor }} 楼</div>
          <div class="rooms-grid">
            <div v-for="r in g.rooms" :key="r.id" class="room-card">
              <span class="room-no">{{ r.label }}</span>
              <div class="room-tools">
                <el-icon class="room-tool" @click.stop="editRoom(r)"><Edit /></el-icon>
                <el-icon class="room-tool tool-del" @click.stop="removeOneRoom(r)"><Delete /></el-icon>
              </div>
            </div>
          </div>
        </div>

        <el-empty v-if="!loading && !floorGroups.length" description="该楼幢暂无房间" />
      </div>
    </section>

    <!-- 添加楼幢弹窗 -->
    <FormDialog
      v-model="buildingDlg.visible"
      v-model:data="buildingDlg.data"
      title="添加楼幢"
      width="400px"
      label-width="90px"
      :fields="buildingDlg.fields"
      :rules="buildingDlg.rules"
      @submit="submitBuilding"
    />

    <!-- 添加房间弹窗 -->
    <FormDialog
      v-model="roomDlg.visible"
      v-model:data="roomDlg.data"
      title="添加房间"
      width="400px"
      label-width="90px"
      :fields="roomFields"
      :rules="roomRules"
      @submit="submitRoom"
    />

    <!-- 编辑房间号弹窗 -->
    <FormDialog
      v-model="editing.visible"
      v-model:data="editing.data"
      title="编辑房间号"
      width="380px"
      label-width="90px"
      :fields="[{ prop: 'roomNo', label: '房间号', placeholder: '请输入房间号' }]"
      :rules="{ roomNo: [{ required: true, message: '请输入房间号', trigger: 'blur' }] }"
      @submit="submitEditRoom"
    />
  </div>
</template>

<style scoped lang="scss">
.room-page {
  display: flex;
  gap: 20px;
  padding: 20px;
  background: var(--c-bg);
  min-height: calc(100vh - var(--h-header) - var(--h-tabs));
}

// ---------- 左侧 ----------
.room-aside {
  width: 240px;
  flex: 0 0 240px;
  background: #fff;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  padding: 12px 0 20px;
  display: flex;
  flex-direction: column;
}

.aside-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px 12px;
  border-bottom: 1px solid var(--c-border);
}

.aside-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--c-text);
}

.aside-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-add {
  color: var(--brand-primary);
  font-size: 14px;
  padding: 0 4px;
}

.btn-import {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  font-size: 14px;
  color: var(--c-text-regular);
  cursor: pointer;
  padding: 4px 6px;
  border-radius: var(--radius-sm);
  user-select: none;

  &:hover {
    background: var(--brand-primary-soft);
    color: var(--brand-primary);
  }

  .caret {
    font-size: 12px;
  }
}

.building-list {
  list-style: none;
  margin: 8px 0 0;
  padding: 0 8px;
}

.building-item {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  border-radius: var(--radius-md);
  cursor: pointer;
  color: var(--c-text-regular);
  font-size: 14px;
  transition: background 0.15s, color 0.15s;

  &:hover {
    background: #f2f3f5;
  }

  &.active {
    background: var(--brand-primary-soft);
    color: var(--brand-primary);
    font-weight: 600;
  }
}

.bi-more {
  font-size: 16px;
  color: var(--c-text-secondary);
  padding: 4px;
  border-radius: 4px;

  &:hover {
    background: rgba(47, 84, 235, 0.08);
    color: var(--brand-primary);
  }
}

.building-empty {
  padding: 20px;
  text-align: center;
  color: var(--c-text-placeholder);
  font-size: 13px;
}

// ---------- 右侧 ----------
.room-main {
  flex: 1;
  background: #fff;
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  padding: 20px 24px;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.main-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.main-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--c-text);
  margin: 0;
}

.main-actions {
  display: flex;
  gap: 12px;
}

.btn-danger-line {
  color: var(--c-alert);
  border-color: var(--c-alert);
  background: #fff;

  &:hover {
    color: #fff;
    background: var(--c-alert);
    border-color: var(--c-alert);
  }
}

.floor-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  align-content: start;
}

.floor-block {
  background: #f7f8fa;
  border-radius: var(--radius-lg);
  padding: 16px 20px 20px;
}

.floor-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--c-text);
  margin-bottom: 12px;
}

.rooms-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
  gap: 12px;
}

.room-card {
  height: 80px;
  background: #fff;
  border: 1px solid var(--c-border);
  border-radius: var(--radius-md);
  padding: 10px 12px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: box-shadow 0.15s, border-color 0.15s;

  &:hover {
    border-color: var(--brand-primary);
    box-shadow: 0 2px 8px rgba(47, 84, 235, 0.08);
  }
}

.room-no {
  font-size: 16px;
  font-weight: 600;
  color: var(--c-text);
}

.room-tools {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.room-tool {
  font-size: 14px;
  color: var(--c-text-secondary);
  cursor: pointer;
  padding: 2px;
  border-radius: 4px;

  &:hover {
    color: var(--brand-primary);
    background: var(--brand-primary-soft);
  }

  &.tool-del:hover {
    color: var(--c-alert);
    background: #fff1f0;
  }
}
</style>
