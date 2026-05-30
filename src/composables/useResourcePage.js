// 通用资源页状态管理：筛选 + 分页 + 表格 + 弹窗
// 用法：const page = useResourcePage({ api, defaultFilters, defaultForm })

import { reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { clampPageSize } from '@/api/backend'

export function useResourcePage(options = {}) {
  const {
    api,
    defaultFilters = {},
    defaultForm = {},
    pageSize = 10,
    transformQuery = (q) => q,
  } = options

  const loading = ref(false)
  const list = ref([])
  const total = ref(0)
  const selection = ref([])

  const filters = reactive({ ...defaultFilters })
  const pagination = reactive({ page: 1, size: pageSize, total: 0 })
  const sort = reactive({ prop: '', order: '' })

  const dialog = reactive({ visible: false, mode: 'create', loading: false })
  const form = reactive({ ...defaultForm })

  async function load() {
    if (!api?.list) return
    loading.value = true
    try {
      pagination.size = clampPageSize(pagination.size, pageSize)
      const query = transformQuery({
        ...filters,
        page: pagination.page,
        pageSize: pagination.size,
        sort: sort.prop,
        order: sort.order,
      })
      const res = await api.list(query)
      const items = Array.isArray(res) ? res : res?.records || res?.items || res?.list || []
      const tot = Array.isArray(res) ? items.length : res?.total ?? items.length
      list.value = items
      total.value = tot
      pagination.total = tot
      if (res?.current) pagination.page = Number(res.current) || 1
    } finally {
      loading.value = false
    }
  }

  function search(payload) {
    Object.assign(filters, payload || {})
    pagination.page = 1
    load()
  }

  function reset() {
    Object.keys(filters).forEach((k) => delete filters[k])
    Object.assign(filters, defaultFilters)
    pagination.page = 1
    load()
  }

  function onPageChange({ page, size }) {
    pagination.page = Number(page) || 1
    pagination.size = clampPageSize(size, pageSize)
    load()
  }

  function onSortChange({ prop, order }) {
    sort.prop = prop || ''
    sort.order = order || ''
    load()
  }

  function openCreate(initial = {}) {
    Object.keys(form).forEach((k) => delete form[k])
    Object.assign(form, defaultForm, initial)
    dialog.mode = 'create'
    dialog.visible = true
  }

  function openEdit(row) {
    Object.keys(form).forEach((k) => delete form[k])
    Object.assign(form, defaultForm, row)
    dialog.mode = 'edit'
    dialog.visible = true
  }

  function openView(row) {
    Object.keys(form).forEach((k) => delete form[k])
    Object.assign(form, defaultForm, row)
    dialog.mode = 'view'
    dialog.visible = true
  }

  async function save(payload) {
    dialog.loading = true
    try {
      if (dialog.mode === 'create') {
        await api.create?.(payload)
        ElMessage.success('新增成功')
      } else if (dialog.mode === 'edit') {
        await api.update?.(payload)
        ElMessage.success('保存成功')
      }
      dialog.visible = false
      load()
    } finally {
      dialog.loading = false
    }
  }

  async function remove(row, name = '此项') {
    if (!api?.remove) return
    await ElMessageBox.confirm(`确认删除${name}？此操作不可恢复。`, '提示', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
    })
    await api.remove(row.id ?? row)
    ElMessage.success('删除成功')
    load()
  }

  async function batchRemove() {
    if (!selection.value.length) return ElMessage.warning('请选择要删除的项')
    await ElMessageBox.confirm(`确认删除选中的 ${selection.value.length} 项？`, '提示', { type: 'warning' })
    const ids = selection.value.map((r) => r.id)
    if (api.batchRemove) {
      await api.batchRemove(ids)
    } else if (api.remove) {
      await Promise.all(ids.map((id) => api.remove(id)))
    }
    ElMessage.success('删除成功')
    selection.value = []
    load()
  }

  return {
    loading, list, total, selection, filters, pagination, sort, dialog, form,
    load, search, reset, onPageChange, onSortChange,
    openCreate, openEdit, openView, save, remove, batchRemove,
  }
}
