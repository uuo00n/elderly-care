<script setup>
// 房间管理 —— 严格对齐 Sketch 画板：
// - C99D6B1A 主页：左侧 240w 楼幢树 + 右侧 ~1672w 主区（楼层分块 / 房间卡 145×80）
// - C91EABC1 添加房间弹窗：所属楼栋 + 所属楼层 + 房间号(+ 批量数量)
// - 67946D13 添加楼幢弹窗：楼幢号 + 最大楼层数
// 主色 #2f54eb，删除红 #ff3b4a，楼层分块背景 #f7f8fa，分隔线 #e5e6eb

import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Edit, Delete, MoreFilled, ArrowDown, Upload, Plus, Select, Close, View } from '@element-plus/icons-vue'
import { roomApi } from '@/api/room'
import ImportDialog from '@/components/common/ImportDialog.vue'

const buildings = ref([])
const currentBuildingCode = ref('')
const rooms = ref([]) // 当前楼栋下的房间扁平数组
const loading = ref(false)
const activeBuildingGroups = ref(['all'])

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
  data: { buildingCode: '', floor: null, roomNo: '' },
})

const floorOptions = computed(() => {
  const b = buildings.value.find((x) => x.code === roomDlg.data.buildingCode)
  if (!b) return []
  return Array.from({ length: b.maxFloor }).map((_, i) => ({ value: i + 1, label: `${i + 1} 楼` }))
})

function openAddRoom() {
  if (!currentBuildingCode.value) {
    ElMessage.warning('请先选择楼幢')
    return
  }
  roomDlg.data = { buildingCode: currentBuildingCode.value, floor: null, roomNo: '' }
  roomDlg.visible = true
}

async function submitRoom(form) {
  if (!form.buildingCode || !form.floor || !form.roomNo) {
    ElMessage.warning('请完整填写房间信息')
    return
  }
  const payload = {
    buildingCode: form.buildingCode,
    floor: Number(form.floor),
    roomNo: form.roomNo,
    count: 1,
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
  if (!form.roomNo) {
    ElMessage.warning('请输入房间号')
    return
  }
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

// ---------- 房间详情（只读） ----------
const detailDlg = reactive({ visible: false, data: null })

const roomTypeLabels = {
  standard: '标准间',
  single: '单人间',
  double: '双人间',
  suite: '套间',
}
const orientationLabels = {
  south: '朝南',
  north: '朝北',
  east: '朝东',
  west: '朝西',
  southeast: '东南',
  southwest: '西南',
  northeast: '东北',
  northwest: '西北',
}
const roomStatusLabels = {
  0: '可用',
  1: '已满',
  2: '维护中',
  3: '停用',
}

function dash(v) {
  return v === undefined || v === null || v === '' ? '-' : v
}
function mapLabel(map, v) {
  if (v === undefined || v === null || v === '') return '-'
  return map[v] ?? v
}
function boolText(v) {
  if (v === undefined || v === null || v === '') return '-'
  return v ? '是' : '否'
}

function openRoomDetail(room) {
  detailDlg.data = room
  detailDlg.visible = true
}

// ---------- 楼幢条目下拉操作 ----------
function onBuildingMenu(code, key) {
  selectBuilding(code)
  if (key === 'add-room') openAddRoom()
  else if (key === 'remove') deleteCurrentBuilding()
}

// 批量导入房间
const importVisible = ref(false)
const importColumns = [
  { index: 1, name: '楼栋编号', required: true, example: 'A' },
  { index: 2, name: '楼层', required: true, example: '1' },
  { index: 3, name: '房间号', required: true, example: '101' },
  { index: 4, name: '房间类型', required: false, example: '标准间' },
  { index: 5, name: '最大床位数', required: false, example: '2' },
]

function onImport(key) {
  if (key === 'template') return roomApi.downloadRoomTemplate()
  importVisible.value = true
}

async function onImported() {
  await loadBuildings(currentBuildingCode.value)
}

function selectedBuildingLabel(code) {
  const b = buildings.value.find((x) => x.code === code)
  if (!b) return ''
  return b.area ? `${b.area} - ${b.name}` : b.name
}
</script>

<template>
  <div class="room-page">
    <section class="room-shell">
      <aside class="room-aside">
        <div class="aside-head">
          <span class="aside-title">楼幢</span>
          <div class="aside-actions">
            <el-button type="primary" link :icon="Plus" class="btn-add" @click="openAddBuilding">添加</el-button>
            <el-dropdown trigger="click" @command="onImport">
              <span class="btn-import">
                <el-icon><Upload /></el-icon>导入<el-icon class="caret"><ArrowDown /></el-icon>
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

        <el-collapse
          v-model="activeBuildingGroups"
          class="building-collapse"
          expand-icon-position="left"
        >
          <el-collapse-item name="all">
            <template #title>
              <span class="building-root-title">全部楼幢</span>
            </template>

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
          </el-collapse-item>
        </el-collapse>
      </aside>

      <section class="room-main">
        <header class="main-head">
          <h2 class="main-title">{{ currentBuilding ? currentBuilding.name : '请选择楼幢' }}</h2>
          <div class="main-actions">
            <el-button type="primary" :icon="Plus" class="btn-primary-fixed" @click="openAddRoom">添加房间</el-button>
            <el-button :icon="Delete" class="btn-danger-line" plain @click="deleteCurrentBuilding">删除栋号</el-button>
          </div>
        </header>

        <div v-loading="loading" class="floor-grid">
          <div v-for="g in floorGroups" :key="g.floor" class="floor-block">
            <div class="floor-title">{{ g.floor }} 楼</div>
            <div class="rooms-grid">
              <div v-for="r in g.rooms" :key="r.id" class="room-card">
                <span class="room-no">{{ r.label }}</span>
                <div class="room-tools">
                  <el-icon class="room-tool" @click.stop="openRoomDetail(r)"><View /></el-icon>
                  <el-icon class="room-tool" @click.stop="editRoom(r)"><Edit /></el-icon>
                  <el-icon class="room-tool tool-del" @click.stop="removeOneRoom(r)"><Delete /></el-icon>
                </div>
              </div>
            </div>
          </div>

          <el-empty v-if="!loading && !floorGroups.length" description="该楼幢暂无房间" />
        </div>
      </section>
    </section>

    <el-dialog
      v-model="buildingDlg.visible"
      title="添加楼幢"
      width="400px"
      modal-class="sketch-room-modal"
      class="sketch-room-dialog"
      append-to-body
      destroy-on-close
    >
      <el-form class="sketch-form" :model="buildingDlg.data">
        <el-form-item label="楼幢号">
          <el-input v-model="buildingDlg.data.code" placeholder="例如：1 号楼、A 栋" />
        </el-form-item>
        <el-form-item label="最大楼层数">
          <el-input-number v-model="buildingDlg.data.maxFloor" :min="1" :max="99" controls-position="right" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :icon="Close" @click="buildingDlg.visible = false">取消</el-button>
        <el-button type="primary" :icon="Select" @click="submitBuilding(buildingDlg.data)">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="roomDlg.visible"
      title="添加房间"
      width="400px"
      modal-class="sketch-room-modal"
      class="sketch-room-dialog"
      append-to-body
      destroy-on-close
    >
      <el-form class="sketch-form" :model="roomDlg.data">
        <el-form-item label="所属楼栋">
          <div class="readonly-field">{{ selectedBuildingLabel(roomDlg.data.buildingCode) }}</div>
        </el-form-item>
        <el-form-item label="所属楼层">
          <el-select v-model="roomDlg.data.floor" placeholder="请选择楼层">
            <el-option v-for="o in floorOptions" :key="o.value" :label="o.label" :value="o.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="房间号">
          <el-input v-model="roomDlg.data.roomNo" placeholder="请输入房间号" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :icon="Close" @click="roomDlg.visible = false">取消</el-button>
        <el-button type="primary" :icon="Select" @click="submitRoom(roomDlg.data)">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="editing.visible"
      title="编辑房间号"
      width="400px"
      modal-class="sketch-room-modal"
      class="sketch-room-dialog"
      append-to-body
      destroy-on-close
    >
      <el-form class="sketch-form" :model="editing.data">
        <el-form-item label="房间号">
          <el-input v-model="editing.data.roomNo" placeholder="请输入房间号" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :icon="Close" @click="editing.visible = false">取消</el-button>
        <el-button type="primary" :icon="Select" @click="submitEditRoom(editing.data)">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="detailDlg.visible"
      title="房间详情"
      width="560px"
      modal-class="sketch-room-modal"
      class="sketch-room-dialog"
      append-to-body
      destroy-on-close
    >
      <el-descriptions v-if="detailDlg.data" :column="2" border>
        <el-descriptions-item label="楼栋">
          {{ dash(selectedBuildingLabel(detailDlg.data.buildingCode) || detailDlg.data.buildingCode) }}
        </el-descriptions-item>
        <el-descriptions-item label="楼层">
          {{ detailDlg.data.floor != null ? `${detailDlg.data.floor} 楼` : '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="房间号">{{ dash(detailDlg.data.roomNo) }}</el-descriptions-item>
        <el-descriptions-item label="房间类型">{{ mapLabel(roomTypeLabels, detailDlg.data.roomType) }}</el-descriptions-item>
        <el-descriptions-item label="面积">
          {{ detailDlg.data.areaSize != null && detailDlg.data.areaSize !== '' ? `${detailDlg.data.areaSize} ㎡` : '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="最大床位">{{ dash(detailDlg.data.maxBedCount) }}</el-descriptions-item>
        <el-descriptions-item label="朝向">{{ mapLabel(orientationLabels, detailDlg.data.orientation) }}</el-descriptions-item>
        <el-descriptions-item label="窗户">{{ boolText(detailDlg.data.hasWindow) }}</el-descriptions-item>
        <el-descriptions-item label="卫浴">{{ boolText(detailDlg.data.hasBathroom) }}</el-descriptions-item>
        <el-descriptions-item label="状态">{{ mapLabel(roomStatusLabels, detailDlg.data.status) }}</el-descriptions-item>
        <el-descriptions-item label="描述" :span="2">{{ dash(detailDlg.data.description) }}</el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button :icon="Close" @click="detailDlg.visible = false">关闭</el-button>
      </template>
    </el-dialog>

    <ImportDialog
      v-model="importVisible"
      entity-name="房间"
      :columns="importColumns"
      :import-fn="roomApi.importRooms"
      :template-fn="roomApi.downloadRoomTemplate"
      @success="onImported"
    />
  </div>
</template>

<style scoped lang="scss">
.room-page {
  display: flex;
  min-width: 0;
  padding: 20px;
  background: var(--c-bg);
  min-height: calc(100vh - var(--h-header) - var(--h-tabs));
}

.room-shell {
  display: flex;
  flex: 1;
  width: 100%;
  min-width: 0;
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 72px);
  overflow: hidden;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 4px 10px rgba(229, 230, 235, 0.7);
}

.room-aside {
  width: 240px;
  flex: 0 0 240px;
  padding: 0;
  display: flex;
  flex-direction: column;
  border-right: 1px solid #e5e6eb;
}

.aside-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  padding: 0 20px;
  border-bottom: 1px solid #e5e6eb;
}

.aside-title {
  font-size: 16px;
  font-weight: 700;
  color: #1e273a;
}

.aside-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.btn-add {
  height: 32px;
  font-size: 14px;
  color: #2f54eb;
  padding: 0;
}

.btn-import {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 32px;
  border-radius: var(--radius-control);
  font-size: 14px;
  color: #2f54eb;
  cursor: pointer;
  padding: 0 4px;
  user-select: none;

  &:hover {
    background: var(--brand-primary-soft);
    color: var(--brand-primary);
  }

  .caret {
    font-size: 12px;
  }
}

.building-collapse {
  --el-collapse-header-height: 40px;
  --el-collapse-header-bg-color: transparent;
  --el-collapse-content-bg-color: transparent;
  --el-collapse-border-color: transparent;
  border: 0;

  :deep(.el-collapse-item__header) {
    height: 40px;
    padding: 0 20px;
    border: 0;
    color: #364560;
    font-size: 14px;
    line-height: 40px;
  }

  :deep(.el-collapse-item__arrow) {
    margin: 0 8px 0 0;
    color: #364560;
    font-size: 12px;
  }

  :deep(.el-collapse-item__wrap) {
    border: 0;
  }

  :deep(.el-collapse-item__content) {
    padding: 0;
  }
}

.building-root-title {
  color: #364560;
  font-size: 14px;
  font-weight: 400;
}

.building-list {
  list-style: none;
  margin: 0;
  padding: 0 20px;
}

.building-item {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 8px 0 21px;
  border-radius: var(--radius-control);
  cursor: pointer;
  color: #364560;
  font-size: 14px;
  transition: background 0.15s, color 0.15s;

  &:hover {
    background: #f2f3f5;
  }

  &.active {
    background: #f2f3f5;
    color: #364560;
    font-weight: 400;
  }
}

.bi-more {
  font-size: 16px;
  color: #2f54eb;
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

.room-main {
  flex: 1;
  padding: 0 20px 20px;
  display: flex;
  flex-direction: column;
  min-width: 0;
  overflow: hidden;
}

.main-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 56px;
  margin: 0;
}

.main-title {
  font-size: 16px;
  font-weight: 700;
  color: #1e273a;
  margin: 0;
}

.main-actions {
  display: flex;
  flex-shrink: 0;
  gap: 20px;
}

.btn-primary-fixed,
.btn-danger-line {
  width: 112px;
  height: 32px;
  border-radius: var(--radius-control);
  font-size: 14px;
}

.btn-danger-line {
  color: #ff3b4a;
  border-color: #ff3b4a;
  background: #fff;

  &:hover {
    color: #fff;
    background: #ff3b4a;
    border-color: #ff3b4a;
  }
}

.floor-grid {
  display: grid;
  flex: 1;
  min-height: 0;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  align-content: start;
  overflow: auto;
  padding-bottom: 8px;
}

.floor-block {
  min-width: 0;
  background: #f7f8fa;
  border-radius: 4px;
  min-height: 356px;
  padding: 0 20px 20px;
}

.floor-title {
  height: 56px;
  line-height: 56px;
  font-size: 16px;
  font-weight: 700;
  color: #1e273a;
}

.rooms-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(145px, 1fr));
  gap: 20px;
  align-content: start;
}

.room-card {
  width: 100%;
  max-width: 182px;
  height: 80px;
  background: #e3ecf2;
  border: 0;
  border-radius: 4px;
  padding: 10px 15px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  transition: box-shadow 0.15s;

  &:hover {
    box-shadow: 0 2px 8px rgba(47, 84, 235, 0.08);
  }
}

.room-no {
  font-size: 24px;
  line-height: 33px;
  font-weight: 700;
  color: #444c59;
}

.room-tools {
  display: flex;
  justify-content: flex-end;
  gap: 14px;
}

.room-tool {
  font-size: 14px;
  color: #2f54eb;
  cursor: pointer;
  padding: 2px;
  border-radius: 4px;

  &:hover {
    background: rgba(47, 84, 235, 0.08);
  }

  &.tool-del {
    color: #ff3b4a;
  }

  &.tool-del:hover {
    background: #fff1f0;
  }
}

.readonly-field {
  height: 32px;
  line-height: 32px;
  color: #1e273a;
  font-size: 14px;
}

.sketch-form {
  :deep(.el-form-item) {
    display: block;
    margin-bottom: 16px;
  }

  :deep(.el-form-item__label) {
    display: block;
    height: 32px;
    line-height: 32px;
    padding: 0;
    color: #364560;
    font-size: 14px;
    text-align: left;
  }

  :deep(.el-input),
  :deep(.el-select),
  :deep(.el-input-number) {
    width: 100%;
    max-width: 100%;
    box-sizing: border-box;
  }

  :deep(.el-input-number .el-input) {
    width: 100%;
  }

  :deep(.el-input__wrapper),
  :deep(.el-select__wrapper) {
    min-height: 32px;
    border-radius: var(--radius-control);
    box-shadow: 0 0 0 1px #dcdfe6 inset;
  }
}

:global(.sketch-room-modal) {
  background: rgba(38, 43, 51, 0.6);
}

:global(.sketch-room-dialog.el-dialog) {
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 16px rgba(20, 30, 60, 0.08);
}

:global(.sketch-room-dialog .el-dialog__header) {
  height: 49px;
  padding: 0 20px;
  margin: 0;
  border-bottom: 1px solid #e5e6eb;
}

:global(.sketch-room-dialog .el-dialog__title) {
  line-height: 48px;
  color: #1e273a;
  font-size: 16px;
  font-weight: 700;
}

:global(.sketch-room-dialog .el-dialog__headerbtn) {
  top: 0;
  width: 48px;
  height: 48px;
}

:global(.sketch-room-dialog .el-dialog__body) {
  padding: 22px 20px 20px;
}

:global(.sketch-room-dialog .el-dialog__footer) {
  padding: 0 20px 20px;
}

:global(.sketch-room-dialog .el-dialog__footer .el-button) {
  min-width: 72px;
  height: 32px;
  border-radius: var(--radius-control);
}

@media (max-width: 1500px) {
  .floor-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 1280px) {
  .main-actions {
    gap: 10px;
  }
}
</style>
