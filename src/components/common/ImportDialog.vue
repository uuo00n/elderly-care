<script setup>
// 通用批量导入弹窗：模板说明 + 下载模板 + 选择文件上传 + 导入结果
// 用法：<ImportDialog v-model="visible" entity-name="老人信息" :columns="cols" :import-fn="api.import" :template-fn="api.template" @success="reload" />
import { computed, ref, watch } from 'vue'
import { Upload, Download } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  entityName: { type: String, default: '数据' },
  instructions: { type: Array, default: () => [] },
  // [{ index, name, required, example }]
  columns: { type: Array, default: () => [] },
  accept: { type: String, default: '.xlsx,.xls' },
  importFn: { type: Function, default: null },
  templateFn: { type: Function, default: null },
})
const emit = defineEmits(['update:modelValue', 'success'])

const visible = ref(props.modelValue)
const file = ref(null)
const loading = ref(false)
const result = ref(null) // { total, success, failed, errors: [] }

watch(() => props.modelValue, (v) => {
  visible.value = v
  if (v) {
    file.value = null
    result.value = null
  }
})
watch(visible, (v) => emit('update:modelValue', v))

const dialogTitle = computed(() => props.title || `批量导入${props.entityName}`)
const defaultInstructions = computed(() =>
  props.instructions.length
    ? props.instructions
    : [
        `请先下载导入模板，按照模板格式填写${props.entityName}`,
        '支持 .xlsx / .xls 格式的 Excel 文件',
        '所有必填字段不能为空',
      ],
)

function onFileChange(uploadFile) {
  file.value = uploadFile?.raw || null
}

async function onDownloadTemplate() {
  if (!props.templateFn) return
  try {
    await props.templateFn()
  } catch {
    /* 错误提示由 request 拦截器统一处理 */
  }
}

async function onSubmit() {
  if (!props.importFn) return
  if (!file.value) {
    ElMessage.warning('请先选择要导入的文件')
    return
  }
  const formData = new FormData()
  formData.append('file', file.value)
  loading.value = true
  try {
    const res = await props.importFn(formData)
    // 兼容多种返回结构
    result.value = {
      total: res?.total ?? res?.totalCount ?? null,
      success: res?.success ?? res?.successCount ?? res?.imported ?? null,
      failed: res?.failed ?? res?.failCount ?? (Array.isArray(res?.errors) ? res.errors.length : null),
      errors: res?.errors || res?.failures || [],
    }
    ElMessage.success('导入完成')
    emit('success', res)
  } finally {
    loading.value = false
  }
}

function close() {
  visible.value = false
}
</script>

<template>
  <el-dialog v-model="visible" :title="dialogTitle" width="720px" :close-on-click-modal="false" append-to-body destroy-on-close>
    <template v-if="!result">
      <el-alert type="info" :closable="false" show-icon class="import-tip">
        <template #title>导入说明</template>
        <ul class="tip-list">
          <li v-for="(tip, i) in defaultInstructions" :key="i">{{ tip }}</li>
        </ul>
      </el-alert>

      <div v-if="columns.length" class="import-cols">
        <div class="cols-title">Excel 模板字段说明</div>
        <el-table :data="columns" size="small" border>
          <el-table-column prop="index" label="列序号" width="80" align="center" />
          <el-table-column prop="name" label="字段名称" min-width="140" />
          <el-table-column label="必填" width="80" align="center">
            <template #default="{ row }">
              <el-tag :type="row.required ? 'danger' : 'info'" effect="plain" size="small">
                {{ row.required ? '是' : '否' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="example" label="示例值" min-width="160" />
        </el-table>
      </div>

      <el-upload
        class="import-upload"
        drag
        :auto-upload="false"
        :limit="1"
        :accept="accept"
        :on-change="onFileChange"
        :on-exceed="(files) => onFileChange({ raw: files[0] })"
      >
        <el-icon class="upload-icon"><Upload /></el-icon>
        <div class="upload-text">将文件拖到此处，或<em>点击选择</em></div>
        <template #tip>
          <div class="upload-hint">仅支持 {{ accept }} 文件，单次一个</div>
        </template>
      </el-upload>
    </template>

    <template v-else>
      <el-result :icon="result.failed ? 'warning' : 'success'" :title="`导入完成`">
        <template #sub-title>
          共 {{ result.total ?? '-' }} 条，成功 {{ result.success ?? '-' }} 条<span v-if="result.failed"> ，失败 {{ result.failed }} 条</span>
        </template>
      </el-result>
      <el-table v-if="result.errors?.length" :data="result.errors" size="small" border max-height="240">
        <el-table-column type="index" label="#" width="56" align="center" />
        <el-table-column prop="row" label="行号" width="80" align="center" />
        <el-table-column label="错误信息" min-width="220">
          <template #default="{ row }">{{ row.message || row.error || row.reason || row }}</template>
        </el-table-column>
      </el-table>
    </template>

    <template #footer>
      <el-button v-if="templateFn && !result" :icon="Download" @click="onDownloadTemplate">下载模板</el-button>
      <el-button @click="close">{{ result ? '关闭' : '取消' }}</el-button>
      <el-button v-if="!result" type="primary" :icon="Upload" :loading="loading" @click="onSubmit">开始导入</el-button>
    </template>
  </el-dialog>
</template>

<style lang="scss" scoped>
.import-tip {
  margin-bottom: 16px;
}
.tip-list {
  margin: 4px 0 0;
  padding-left: 18px;
  line-height: 1.7;
  font-size: 13px;
}
.import-cols {
  margin-bottom: 16px;
}
.cols-title {
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 600;
  color: var(--c-text);
}
.import-upload {
  margin-top: 4px;
}
.upload-icon {
  font-size: 40px;
  color: var(--c-text-secondary);
}
.upload-text {
  font-size: 14px;
  color: var(--c-text-secondary);
  em {
    color: var(--brand-primary, #2f54eb);
    font-style: normal;
  }
}
.upload-hint {
  margin-top: 6px;
  font-size: 12px;
  color: var(--c-text-secondary);
}
</style>
