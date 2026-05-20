<script setup>
import { computed } from 'vue'

const props = defineProps({
  columns: { type: Array, required: true },
  data: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  showIndex: { type: Boolean, default: true },
  pagination: { type: Object, default: null },
  selectable: { type: Boolean, default: false },
  rowKey: { type: String, default: 'id' },
  emptyText: { type: String, default: '暂无数据' },
  actionsWidth: { type: [Number, String], default: 180 },
  actionLabel: { type: String, default: '操作' },
  border: { type: Boolean, default: false },
  stripe: { type: Boolean, default: true },
  tableHeight: { type: [Number, String], default: null },
  maxHeight: { type: [Number, String], default: null },
  fit: { type: Boolean, default: true },
  scrollbarAlwaysOn: { type: Boolean, default: true },
  actionsFixed: { type: [Boolean, String], default: 'right' },
})

const emit = defineEmits(['page-change', 'sort', 'selection-change', 'row-click'])

const pageSizes = computed(() => props.pagination?.pageSizes || [10, 20, 50, 100])
const actionsWidth = computed(() => props.actionsWidth || 180)
const normalizedColumns = computed(() => props.columns.map((c) => ({
  ...c,
  showOverflowTooltip: c.showOverflowTooltip ?? c.tooltip !== false,
})))

function onSizeChange(size) {
  emit('page-change', { page: 1, size })
}
function onPageChange(page) {
  emit('page-change', { page, size: props.pagination?.size || 10 })
}
function onSortChange({ prop, order }) {
  emit('sort', { prop, order })
}
function onSelectionChange(rows) {
  emit('selection-change', rows)
}
function onRowClick(row, col, evt) {
  emit('row-click', row, col, evt)
}
</script>

<template>
  <div class="data-table" v-loading="loading">
    <el-table
      :data="data"
      :row-key="rowKey"
      :stripe="stripe"
      :border="border"
      :height="tableHeight"
      :max-height="maxHeight"
      :fit="fit"
      :scrollbar-always-on="scrollbarAlwaysOn"
      style="width: 100%"
      :empty-text="emptyText"
      @sort-change="onSortChange"
      @selection-change="onSelectionChange"
      @row-click="onRowClick"
    >
      <el-table-column v-if="selectable" type="selection" width="44" align="center" />
      <el-table-column v-if="showIndex" type="index" label="序号" width="64" align="center" />
      <el-table-column
        v-for="c in normalizedColumns"
        :key="c.prop || c.label"
        :prop="c.prop"
        :label="c.label"
        :width="c.width"
        :min-width="c.minWidth"
        :align="c.align || 'left'"
        :header-align="c.headerAlign || c.align || 'left'"
        :fixed="c.fixed"
        :sortable="c.sortable"
        :show-overflow-tooltip="c.showOverflowTooltip"
      >
        <template v-if="c.slot || c.formatter" #default="scope">
          <slot v-if="c.slot" :name="c.slot" v-bind="scope" />
          <template v-else>{{ c.formatter(scope.row[c.prop], scope.row) }}</template>
        </template>
      </el-table-column>
      <el-table-column v-if="$slots.actions" :label="actionLabel" :width="actionsWidth" align="center" :fixed="actionsFixed">
        <template #default="scope">
          <slot name="actions" v-bind="scope" />
        </template>
      </el-table-column>
    </el-table>

    <div v-if="pagination" class="pagination-wrap">
      <el-pagination
        background
        :layout="pagination.layout || 'total, sizes, prev, pager, next, jumper'"
        :total="pagination.total || 0"
        :page-size="pagination.size || 10"
        :current-page="pagination.page || 1"
        :page-sizes="pageSizes"
        @current-change="onPageChange"
        @size-change="onSizeChange"
      />
    </div>
  </div>
</template>

<style lang="scss" scoped>
.data-table {
  min-width: 0;
  overflow: hidden;
  background: var(--c-panel-bg);
  border-radius: var(--radius-sm);
  padding: 0 0 8px;
  border: 1px solid var(--c-border-soft);
  box-shadow: var(--shadow-card);

  :deep(.el-table__header th) {
    height: var(--h-table-row);
    background: var(--c-table-header);
    color: var(--c-text);
    font-weight: 600;
  }

  :deep(.el-table__row) {
    height: var(--h-table-row);
  }

  :deep(.el-table__empty-block) {
    min-height: 220px;
  }

  :deep(.el-table__header-wrapper),
  :deep(.el-table__body-wrapper),
  :deep(.el-scrollbar) {
    overflow: hidden;
  }
}
.pagination-wrap {
  min-height: var(--h-pagination);
  padding: 12px 16px;
  display: flex;
  justify-content: flex-end;
  align-items: center;
  overflow-x: auto;

  :deep(.el-pagination) {
    min-width: max-content;
  }
}
</style>
