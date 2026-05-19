<script setup>
// 老人信息（基础信息）
// 严格对齐 Sketch 画板 5281598A：顶部筛选条（楼栋/楼层/房间/姓名 + 查询）+ 操作按钮（添加/导入/导出）
// 表格列：序号 / 楼层信息 / 房间信息 / 人员名称 / 性别 / 年龄 / 评级 / 联系电话 / 紧急联系人 / 联系电话 / 操作
import { computed, onMounted, ref } from 'vue'
import { Plus, Upload, Download, ArrowDown } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import FilterBar from '@/components/common/FilterBar.vue'
import DataTable from '@/components/common/DataTable.vue'
import FormDialog from '@/components/common/FormDialog.vue'
import { useResourcePage } from '@/composables/useResourcePage'
import { fetchDicts } from '@/api/dict'
import { elderApi } from '@/api/elder'

const dicts = ref({ building: [], floor: [], careLevel: [], gender: [] })

const defaultForm = {
  id: '',
  name: '',
  gender: 'male',
  birthDate: '',
  age: 70,
  idCard: '',
  phone: '',
  buildingCode: 'A',
  floor: 1,
  roomNo: 101,
  bedNo: 1,
  careLevel: 'self',
  admissionDate: '',
  status: 'living',
  emergencyName: '',
  emergencyPhone: '',
  emergencyRelation: '儿子',
  remark: '',
}

const page = useResourcePage({
  api: elderApi,
  defaultFilters: { name: '', buildingCode: null, floor: null, roomNo: null },
  defaultForm,
  pageSize: 15,
})

// 房间号选项 101-130
const roomOptions = computed(() => {
  return Array.from({ length: 30 }, (_, i) => {
    const no = 101 + i
    return { value: no, label: `${no}` }
  })
})

const filterFields = computed(() => [
  { prop: 'buildingCode', label: '楼栋', type: 'select', options: dicts.value.building, placeholder: 'A栋' },
  { prop: 'floor', label: '楼层', type: 'select', options: dicts.value.floor, placeholder: '1层' },
  { prop: 'roomNo', label: '房间', type: 'select', options: roomOptions.value, placeholder: '102' },
  { prop: 'name', label: '姓名', type: 'input', placeholder: '请填写姓名' },
])

const columns = [
  { prop: 'floorInfo', label: '楼层信息', minWidth: 120 },
  { prop: 'roomInfo', label: '房间信息', minWidth: 130 },
  { prop: 'name', label: '人员名称', minWidth: 100 },
  { prop: 'gender', label: '性别', width: 80, slot: 'gender' },
  { prop: 'age', label: '年龄', width: 80, slot: 'age' },
  { prop: 'careLevel', label: '评级', minWidth: 120, slot: 'careLevel' },
  { prop: 'phone', label: '联系电话', minWidth: 140 },
  { prop: 'emergencyName', label: '紧急联系人', minWidth: 110 },
  { prop: 'emergencyPhone', label: '联系电话', minWidth: 140 },
]

const dialogTitle = computed(() => {
  if (page.dialog.mode === 'create') return '添加老人信息'
  if (page.dialog.mode === 'view') return '查看老人信息'
  return '编辑老人信息'
})

const formFields = computed(() => [
  { prop: 'name', label: '姓名' },
  { prop: 'gender', label: '性别', type: 'select', options: dicts.value.gender },
  { prop: 'birthDate', label: '出生日期', type: 'date' },
  { prop: 'age', label: '年龄', type: 'number', min: 50, max: 120 },
  { prop: 'idCard', label: '身份证号' },
  { prop: 'phone', label: '联系电话' },
  { prop: 'buildingCode', label: '楼栋', type: 'select', options: dicts.value.building },
  { prop: 'floor', label: '楼层', type: 'select', options: dicts.value.floor },
  { prop: 'roomNo', label: '房间号', type: 'number', min: 101, max: 999 },
  { prop: 'bedNo', label: '床位号', type: 'number', min: 1, max: 8 },
  { prop: 'careLevel', label: '评级', type: 'select', options: dicts.value.careLevel },
  { prop: 'admissionDate', label: '入住日期', type: 'date' },
  { prop: 'status', label: '在住状态', type: 'select', options: [
    { value: 'living', label: '在住' },
    { value: 'leave', label: '请假' },
    { value: 'exited', label: '已退住' },
  ] },
  { prop: 'emergencyName', label: '紧急联系人' },
  { prop: 'emergencyPhone', label: '紧急联系电话' },
  { prop: 'emergencyRelation', label: '关系', type: 'select', options: [
    { value: '儿子', label: '儿子' }, { value: '女儿', label: '女儿' },
    { value: '配偶', label: '配偶' }, { value: '兄弟', label: '兄弟' },
    { value: '姐妹', label: '姐妹' }, { value: '侄子', label: '侄子' },
    { value: '孙子', label: '孙子' },
  ] },
  { prop: 'remark', label: '备注', type: 'textarea' },
])

const formRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [{ pattern: /^1\d{10}$/, message: '请输入有效手机号', trigger: 'blur' }],
}

function genderLabel(val) {
  return dicts.value.gender.find((x) => x.value === val)?.label || val
}
function careLevelLabel(val) {
  return dicts.value.careLevel.find((x) => x.value === val)?.label || val
}

function onImportSelect(cmd) {
  ElMessage.info(`导入：${cmd === 'excel' ? 'Excel' : '下载模板'}（演示）`)
}
function onExport() { ElMessage.success('正在导出 Excel') }

onMounted(async () => {
  dicts.value = await fetchDicts(['building', 'floor', 'careLevel', 'gender'])
  page.load()
})
</script>

<template>
  <div class="elder-page">
    <FilterBar
      :fields="filterFields"
      v-model="page.filters"
      @search="page.search"
      @reset="page.reset"
    >
      <template #extra>
        <el-button type="primary" :icon="Plus" @click="page.openCreate()">添加</el-button>
        <el-dropdown trigger="click" @command="onImportSelect">
          <el-button type="primary">
            <el-icon style="margin-right: 4px"><Upload /></el-icon>
            导入<el-icon style="margin-left: 4px"><ArrowDown /></el-icon>
          </el-button>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="excel">导入 Excel</el-dropdown-item>
              <el-dropdown-item command="template">下载模板</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-button type="primary" @click="onExport">
          <el-icon style="margin-right: 4px"><Download /></el-icon>导出
        </el-button>
      </template>
    </FilterBar>

    <DataTable
      :columns="columns"
      :data="page.list.value"
      :loading="page.loading.value"
      :pagination="page.pagination"
      @page-change="page.onPageChange"
    >
      <template #gender="{ row }">{{ genderLabel(row.gender) }}</template>
      <template #age="{ row }">{{ row.age }}岁</template>
      <template #careLevel="{ row }">{{ careLevelLabel(row.careLevel) }}</template>

      <template #actions="{ row }">
        <el-button link type="primary" size="small" @click="page.openEdit(row)">编辑</el-button>
        <el-button link type="danger" size="small" @click="page.remove(row, row.name)">删除</el-button>
      </template>
    </DataTable>

    <FormDialog
      v-model="page.dialog.visible"
      :title="dialogTitle"
      :fields="formFields"
      :data="page.form"
      :rules="formRules"
      :readonly="page.dialog.mode === 'view'"
      :loading="page.dialog.loading"
      width="720px"
      label-width="110px"
      @submit="page.save"
    />
  </div>
</template>

<style lang="scss" scoped>
.elder-page {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  background: var(--c-bg);
  min-height: 100%;
}

:deep(.el-table) {
  --el-table-header-bg-color: #fafbfd;
  --el-table-header-text-color: var(--c-text);
  font-size: 14px;
}

:deep(.el-table th.el-table__cell) {
  font-weight: 500;
  color: var(--c-text);
}
</style>
