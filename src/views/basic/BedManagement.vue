<script setup>
// 床位管理 —— 视觉/字段严格对齐 Sketch 画板 E8F301EF（主页）+ CE9895C5（新建弹窗）
// 主要区块：顶部筛选 + 操作行 + 数据表格 + 分页 + 新建/编辑弹窗

import { ref, reactive, onMounted, computed } from 'vue'
import { Plus, Delete, Upload, Download } from '@element-plus/icons-vue'
import FilterBar from '@/components/common/FilterBar.vue'
import DataTable from '@/components/common/DataTable.vue'
import FormDialog from '@/components/common/FormDialog.vue'
import { useResourcePage } from '@/composables/useResourcePage'
import { fetchDict } from '@/api/dict'
import { bedApi } from '@/api/bed'

const buildingOpts = ref([])
const floorOpts = ref([])

const BED_TYPES = [
  { value: 'normal', label: '普通床位' },
  { value: 'nursing', label: '护理床位' },
  { value: 'special', label: '特殊床位' },
]

const STATUS_OPTS = [
  { value: 'idle', label: '空闲' },
  { value: 'occupied', label: '已占用' },
]

// 房间选项按筛选/弹窗内楼栋+楼层动态生成（mock 中房间号格式为 `{floor}{seq}室`）
function roomsByFloor(floor) {
  if (!floor) return []
  return Array.from({ length: 4 }).map((_, i) => {
    const r = `${floor}${String(i + 1).padStart(2, '0')}室`
    return { value: r, label: r }
  })
}

const page = useResourcePage({
  api: bedApi,
  defaultFilters: { building: null, floor: null, room: null, bedNo: '', status: null },
  defaultForm: {
    id: null,
    buildingCode: null,
    floor: null,
    roomNo: null,
    bedNo: '',
    bedType: 'normal',
  },
  pageSize: 15,
})

const filterFields = computed(() => [
  {
    prop: 'building',
    label: '楼幢信息',
    type: 'select',
    options: buildingOpts.value,
    placeholder: '请选择楼幢',
  },
  {
    prop: 'floor',
    label: '楼层信息',
    type: 'select',
    options: floorOpts.value,
    placeholder: '请选择楼层',
  },
  {
    prop: 'room',
    label: '房间号',
    type: 'select',
    options: roomsByFloor(page.filters.floor),
    placeholder: '请选择房间',
  },
  { prop: 'bedNo', label: '床位号', type: 'input', placeholder: '请输入床位号' },
  {
    prop: 'status',
    label: '状态',
    type: 'select',
    options: STATUS_OPTS,
    placeholder: '全部',
  },
])

const columns = [
  { prop: 'buildingName', label: '所属楼栋', minWidth: 110, align: 'center' },
  {
    prop: 'floor',
    label: '所属楼层',
    minWidth: 110,
    align: 'center',
    formatter: (v) => `${v}楼`,
  },
  { prop: 'roomNo', label: '所属房间', minWidth: 110, align: 'center' },
  { prop: 'bedNo', label: '床位号', minWidth: 100, align: 'center' },
  { prop: 'bedTypeLabel', label: '床位类型', minWidth: 110, align: 'center' },
  { prop: 'status', label: '状态', minWidth: 90, align: 'center', slot: 'status' },
  { prop: 'elderName', label: '入住老人', minWidth: 110, align: 'center' },
  { prop: 'createdAt', label: '创建时间', minWidth: 170, align: 'center' },
]

const dialogTitle = computed(() => (page.dialog.mode === 'edit' ? '编辑床位' : '添加床位'))

const dialogFields = computed(() => [
  {
    prop: 'buildingCode',
    label: '所属楼栋',
    type: 'select',
    options: buildingOpts.value,
    placeholder: '请选择楼幢',
  },
  {
    prop: 'floor',
    label: '所属楼层',
    type: 'select',
    options: floorOpts.value,
    placeholder: '请选择楼层',
  },
  {
    prop: 'roomNo',
    label: '所属房间',
    type: 'select',
    options: roomsByFloor(page.form.floor),
    placeholder: '请选择房间',
  },
  { prop: 'bedNo', label: '床位号', type: 'input', placeholder: '请选择' },
  {
    prop: 'bedType',
    label: '床位类型',
    type: 'select',
    options: BED_TYPES,
    placeholder: '请选择',
  },
])

const dialogRules = {
  buildingCode: [{ required: true, message: '请选择所属楼栋', trigger: 'change' }],
  floor: [{ required: true, message: '请选择所属楼层', trigger: 'change' }],
  roomNo: [{ required: true, message: '请选择所属房间', trigger: 'change' }],
  bedNo: [{ required: true, message: '请输入床位号', trigger: 'blur' }],
  bedType: [{ required: true, message: '请选择床位类型', trigger: 'change' }],
}

function onSelectionChange(rows) {
  page.selection.value = rows
}

onMounted(async () => {
  const [b, f] = await Promise.all([fetchDict('building'), fetchDict('floor')])
  buildingOpts.value = (b || []).map((it) => ({ value: it.value, label: it.label }))
  floorOpts.value = (f || []).map((it) => ({ value: it.value, label: it.label }))
  page.load()
})
</script>

<template>
  <div class="bed-management">
    <FilterBar
      v-model="page.filters"
      :fields="filterFields"
      @search="page.search"
      @reset="page.reset"
    />

    <div class="toolbar">
      <div class="left">
        <el-button type="primary" :icon="Plus" @click="page.openCreate()">添加床位</el-button>
        <el-button type="primary" plain :icon="Plus">批量添加</el-button>
        <el-button :icon="Delete" :disabled="!page.selection.value.length" @click="page.batchRemove()">批量删除</el-button>
      </div>
      <div class="right">
        <el-button :icon="Upload">导入</el-button>
        <el-button :icon="Download">导出</el-button>
      </div>
    </div>

    <DataTable
      :columns="columns"
      :data="page.list.value"
      :loading="page.loading.value"
      :pagination="page.pagination"
      :page-sizes="[15, 20, 50, 100]"
      selectable
      :actions-width="160"
      @page-change="page.onPageChange"
      @selection-change="onSelectionChange"
    >
      <template #status="{ row }">
        <el-tag
          :type="row.status === 'idle' ? 'success' : 'warning'"
          effect="light"
          round
        >
          {{ row.status === 'idle' ? '空闲' : '已占用' }}
        </el-tag>
      </template>
      <template #actions="{ row }">
        <el-button link type="primary" @click="page.openEdit(row)">编辑</el-button>
        <el-button link type="danger" @click="page.remove(row, `床位 ${row.roomNo}-${row.bedNo}`)">删除</el-button>
      </template>
    </DataTable>

    <FormDialog
      v-model="page.dialog.visible"
      :title="dialogTitle"
      :fields="dialogFields"
      :data="page.form"
      :rules="dialogRules"
      :loading="page.dialog.loading"
      width="480px"
      label-width="96px"
      @submit="page.save"
    />
  </div>
</template>

<style lang="scss" scoped>
.bed-management {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  background: var(--c-bg);
  min-height: 100%;
}

.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  background: #fff;
  border-radius: var(--radius-sm);
  .left, .right {
    display: flex;
    gap: 8px;
  }
}

:deep(.el-tag.el-tag--success) {
  --el-tag-bg-color: rgba(30, 201, 151, 0.12);
  --el-tag-border-color: rgba(30, 201, 151, 0.24);
  --el-tag-text-color: var(--c-env, #1ec997);
}
:deep(.el-tag.el-tag--warning) {
  --el-tag-bg-color: rgba(252, 125, 40, 0.12);
  --el-tag-border-color: rgba(252, 125, 40, 0.24);
  --el-tag-text-color: var(--c-elder, #fc7d28);
}
</style>
