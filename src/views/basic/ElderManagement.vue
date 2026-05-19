<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ArrowDown } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import FormDialog from '@/components/common/FormDialog.vue'
import { fetchDicts } from '@/api/dict'
import { elderApi } from '@/api/elder'

const dicts = ref({ building: [], floor: [], careLevel: [], gender: [] })
const loading = ref(false)
const rows = ref([])

const queryForm = reactive({
  buildingCode: 'A',
  floor: 1,
  roomNo: 102,
  name: '',
})

const pagination = reactive({
  page: 1,
  size: 15,
  total: 0,
})

const dialog = reactive({
  visible: false,
  mode: 'create',
  loading: false,
})

const defaultForm = {
  id: '',
  name: '',
  gender: 'male',
  birthDate: '',
  age: 78,
  idCard: '',
  phone: '13688889999',
  buildingCode: 'A',
  floor: 1,
  roomNo: 102,
  bedNo: 1,
  careLevel: 'full',
  admissionDate: '',
  status: 'living',
  emergencyName: '',
  emergencyPhone: '13688889999',
  emergencyRelation: '儿子',
  remark: '',
}
const form = reactive({ ...defaultForm })

const roomOptions = computed(() => {
  return Array.from({ length: 30 }, (_, i) => {
    const no = 101 + i
    return { value: no, label: `${no}` }
  })
})

const columns = [
  { prop: 'seq', label: '序号', width: 70 },
  { prop: 'floorInfo', label: '楼层信息', width: 200 },
  { prop: 'roomInfo', label: '房间信息', width: 180 },
  { prop: 'name', label: '人员名称', width: 150 },
  { prop: 'genderLabel', label: '性别', width: 80 },
  { prop: 'ageText', label: '年龄', width: 100 },
  { prop: 'careLevelLabel', label: '评级', width: 160 },
  { prop: 'phone', label: '联系电话', width: 180 },
  { prop: 'emergencyName', label: '紧急联系人', width: 140 },
  { prop: 'emergencyPhone', label: '联系电话', width: 180 },
  { prop: 'actions', label: '操作', width: 172 },
]

const dialogTitle = computed(() => (dialog.mode === 'edit' ? '编辑老人信息' : '添加老人信息'))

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
  {
    prop: 'status',
    label: '在住状态',
    type: 'select',
    options: [
      { value: 'living', label: '在住' },
      { value: 'leave', label: '请假' },
      { value: 'exited', label: '已退住' },
    ],
  },
  { prop: 'emergencyName', label: '紧急联系人' },
  { prop: 'emergencyPhone', label: '紧急联系电话' },
  {
    prop: 'emergencyRelation',
    label: '关系',
    type: 'select',
    options: [
      { value: '儿子', label: '儿子' },
      { value: '女儿', label: '女儿' },
      { value: '配偶', label: '配偶' },
      { value: '兄弟', label: '兄弟' },
      { value: '姐妹', label: '姐妹' },
      { value: '侄子', label: '侄子' },
      { value: '孙子', label: '孙子' },
    ],
  },
  { prop: 'remark', label: '备注', type: 'textarea' },
])

const formRules = {
  name: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  phone: [{ pattern: /^1\d{10}$/, message: '请输入有效手机号', trigger: 'blur' }],
}

const pageCount = computed(() => Math.max(1, Math.ceil(pagination.total / pagination.size)))

const pagerItems = computed(() => {
  if (pageCount.value <= 7) return Array.from({ length: pageCount.value }, (_, i) => i + 1)
  return [1, 2, 3, 4, 5, 'ellipsis', pageCount.value]
})

function genderLabel(val) {
  return dicts.value.gender.find((x) => x.value === val)?.label || (val === 'male' ? '男' : '女')
}

function careLevelLabel(val) {
  return dicts.value.careLevel.find((x) => x.value === val)?.label || val
}

function displayRows() {
  return rows.value.map((row, index) => ({
    ...row,
    seq: (pagination.page - 1) * pagination.size + index + 1,
    genderLabel: genderLabel(row.gender),
    ageText: `${row.age}岁`,
    careLevelLabel: careLevelLabel(row.careLevel),
  }))
}

async function load(params = {}) {
  loading.value = true
  try {
    const res = await elderApi.list({
      page: pagination.page,
      size: pagination.size,
      ...params,
    })
    rows.value = res?.items || res?.list || []
    pagination.total = res?.total ?? rows.value.length
  } finally {
    loading.value = false
  }
}

function search() {
  pagination.page = 1
  load({ ...queryForm })
}

function changePage(page) {
  if (page === 'ellipsis' || page < 1 || page > pageCount.value || page === pagination.page) return
  pagination.page = page
  load()
}

function changePageSize(size) {
  pagination.size = Number(size) || 15
  pagination.page = 1
  load()
}

function openCreate() {
  Object.keys(form).forEach((key) => delete form[key])
  Object.assign(form, defaultForm)
  dialog.mode = 'create'
  dialog.visible = true
}

function openEdit(row) {
  Object.keys(form).forEach((key) => delete form[key])
  Object.assign(form, defaultForm, row)
  dialog.mode = 'edit'
  dialog.visible = true
}

async function save(payload) {
  dialog.loading = true
  try {
    if (dialog.mode === 'edit') {
      await elderApi.update(payload)
      ElMessage.success('保存成功')
    } else {
      await elderApi.create(payload)
      ElMessage.success('新增成功')
    }
    dialog.visible = false
    await load()
  } finally {
    dialog.loading = false
  }
}

async function remove(row) {
  await elderApi.remove(row.id)
  ElMessage.success('删除成功')
  await load()
}

function onImportSelect(cmd) {
  ElMessage.info(`导入：${cmd === 'excel' ? 'Excel' : '下载模板'}（演示）`)
}

function onExport() {
  ElMessage.success('正在导出 Excel')
}

onMounted(async () => {
  dicts.value = await fetchDicts(['building', 'floor', 'careLevel', 'gender'])
  await load()
})
</script>

<template>
  <div class="elder-page">
    <section class="elder-panel">
      <div class="filter-row">
        <label class="filter-item">
          <span class="filter-label">楼栋</span>
          <el-select v-model="queryForm.buildingCode" class="filter-control" placeholder="A栋">
            <el-option
              v-for="item in dicts.building"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </label>

        <label class="filter-item">
          <span class="filter-label">楼层</span>
          <el-select v-model="queryForm.floor" class="filter-control" placeholder="1层">
            <el-option
              v-for="item in dicts.floor"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </label>

        <label class="filter-item">
          <span class="filter-label">房间</span>
          <el-select v-model="queryForm.roomNo" class="filter-control" placeholder="102">
            <el-option
              v-for="item in roomOptions"
              :key="item.value"
              :label="item.label"
              :value="item.value"
            />
          </el-select>
        </label>

        <label class="filter-item">
          <span class="filter-label">姓名</span>
          <el-input v-model="queryForm.name" class="filter-control" placeholder="请填写姓名" />
        </label>

        <el-button type="primary" class="query-button" @click="search">查询</el-button>

        <div class="action-buttons">
          <el-button type="primary" class="top-button add-button" @click="openCreate">添加</el-button>
          <el-dropdown trigger="click" @command="onImportSelect">
            <el-button type="primary" class="top-button import-button">
              导入
              <el-icon class="button-caret"><ArrowDown /></el-icon>
            </el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="excel">导入 Excel</el-dropdown-item>
                <el-dropdown-item command="template">下载模板</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
          <el-button type="primary" class="top-button export-button" @click="onExport">导出</el-button>
        </div>
      </div>

      <div class="table-wrap" v-loading="loading">
        <table class="elder-table">
          <colgroup>
            <col v-for="col in columns" :key="col.prop" :style="{ width: `${col.width}px` }">
          </colgroup>
          <thead>
            <tr>
              <th v-for="col in columns" :key="col.prop">{{ col.label }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in displayRows()" :key="row.id">
              <td>{{ row.seq }}</td>
              <td>{{ row.floorInfo }}</td>
              <td>{{ row.roomInfo }}</td>
              <td>{{ row.name }}</td>
              <td>{{ row.genderLabel }}</td>
              <td>{{ row.ageText }}</td>
              <td>{{ row.careLevelLabel }}</td>
              <td>{{ row.phone }}</td>
              <td>{{ row.emergencyName }}</td>
              <td>{{ row.emergencyPhone }}</td>
              <td>
                <button class="link edit" type="button" @click="openEdit(row)">编辑</button>
                <button class="link delete" type="button" @click="remove(row)">删除</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <div class="pager-left">
          <span>每页</span>
          <el-select
            :model-value="pagination.size"
            class="page-size"
            popper-class="elder-page-size-popper"
            @change="changePageSize"
          >
            <el-option :value="15" label="15" />
            <el-option :value="20" label="20" />
            <el-option :value="50" label="50" />
          </el-select>
          <span>条</span>
          <span class="total">共 {{ pagination.total }} 条</span>
        </div>

        <div class="pager-right">
          <button class="pager-arrow prev" type="button" @click="changePage(pagination.page - 1)" />
          <button
            v-for="item in pagerItems"
            :key="item"
            class="pager-num"
            :class="{ active: item === pagination.page, ellipsis: item === 'ellipsis' }"
            type="button"
            @click="changePage(item)"
          >
            {{ item === 'ellipsis' ? '...' : item }}
          </button>
          <button class="pager-arrow next" type="button" @click="changePage(pagination.page + 1)" />
          <span class="goto-label">前往</span>
          <el-input-number
            :model-value="pagination.page"
            class="goto-input"
            :min="1"
            :max="pageCount"
            :controls="false"
            @change="changePage"
          />
          <span>页</span>
        </div>
      </div>
    </section>

    <FormDialog
      v-model="dialog.visible"
      :title="dialogTitle"
      :fields="formFields"
      :data="form"
      :rules="formRules"
      :loading="dialog.loading"
      width="720px"
      label-width="110px"
      @submit="save"
    />
  </div>
</template>

<style lang="scss" scoped>
.elder-page {
  min-height: 100%;
  padding: 20px;
  background: var(--c-bg);
}

.elder-panel {
  width: calc(100vw - 248px);
  min-width: 1200px;
  height: 944px;
  padding: 20px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 4px 10px rgba(229, 230, 235, 0.7);
}

.filter-row {
  display: flex;
  align-items: center;
  height: 32px;
}

.filter-item {
  display: flex;
  align-items: center;
  margin-right: 62px;
}

.filter-label {
  width: 28px;
  margin-right: 10px;
  color: #364560;
  font-size: 14px;
  line-height: 32px;
  text-align: right;
}

.filter-control {
  width: 200px;
  height: 32px;
}

.query-button {
  width: 60px;
  height: 32px;
  margin-left: -8px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: #2f54eb;
  font-size: 14px;
}

.action-buttons {
  display: flex;
  gap: 10px;
  margin-left: auto;
}

.top-button {
  height: 32px;
  padding: 0;
  border: none;
  border-radius: 4px;
  background: #2f54eb;
  font-size: 14px;
}

.add-button,
.export-button {
  width: 70px;
}

.import-button {
  width: 80px;
}

.button-caret {
  margin-left: 8px;
  font-size: 14px;
}

.table-wrap {
  width: 1632px;
  height: 784px;
  margin-top: 20px;
}

.elder-table {
  width: 1632px;
  table-layout: fixed;
  border-spacing: 0;
  border-collapse: collapse;
  color: #364560;
  font-size: 14px;
}

.elder-table th {
  height: 49px;
  padding: 0 20px;
  border-bottom: 1px solid #ebeef5;
  background: #fff;
  color: #1e273a;
  font-weight: 600;
  line-height: 49px;
  text-align: left;
}

.elder-table td {
  height: 49px;
  padding: 0 20px;
  overflow: hidden;
  line-height: 49px;
  text-align: left;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.elder-table tbody tr:nth-child(odd) td {
  background: #f7f8fa;
}

.elder-table tbody tr:nth-child(even) td {
  background: #fff;
}

.link {
  padding: 0;
  border: 0;
  background: transparent;
  font: inherit;
  line-height: 49px;
  cursor: pointer;
}

.link + .link {
  margin-left: 20px;
}

.link.edit {
  color: #2f54eb;
}

.link.delete {
  color: #ff3b4a;
}

.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 28px;
  margin-top: 27px;
  color: #364560;
  font-size: 14px;
}

.pager-left,
.pager-right {
  display: flex;
  align-items: center;
}

.pager-left {
  gap: 7px;
}

.page-size {
  width: 60px;
  height: 28px;
}

.total {
  margin-left: 20px;
}

.pager-right {
  gap: 24px;
}

.pager-num,
.pager-arrow {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 16px;
  height: 28px;
  padding: 0;
  border: 0;
  background: transparent;
  color: #364560;
  font: inherit;
  cursor: pointer;
}

.pager-num.active {
  color: #2f54eb;
}

.pager-num.ellipsis {
  cursor: default;
}

.pager-arrow {
  position: relative;
  width: 16px;
}

.pager-arrow::before {
  width: 8px;
  height: 8px;
  border-top: 2px solid currentColor;
  border-right: 2px solid currentColor;
  content: '';
}

.pager-arrow.prev {
  color: #c9cdd4;
}

.pager-arrow.prev::before {
  transform: rotate(-135deg);
}

.pager-arrow.next::before {
  transform: rotate(45deg);
}

.goto-label {
  margin-left: 8px;
}

.goto-input {
  width: 60px;
  height: 28px;
}

:deep(.el-input__wrapper) {
  min-height: 32px;
  border-radius: 0;
  box-shadow: 0 0 0 1px #dcdfe6 inset;
}

:deep(.filter-control .el-input__wrapper) {
  height: 32px;
  padding: 0 8px;
}

:deep(.filter-control .el-input__inner) {
  color: #364560;
  font-size: 14px;
}

:deep(.filter-control .el-input__inner::placeholder) {
  color: #c9cdd4;
}

:deep(.page-size .el-input__wrapper),
:deep(.goto-input .el-input__wrapper) {
  min-height: 28px;
  height: 28px;
  padding: 0 10px;
}

:deep(.page-size .el-input__inner),
:deep(.goto-input .el-input__inner) {
  color: #364560;
  font-size: 14px;
}
</style>
