<script setup>
import { Monitor } from '@element-plus/icons-vue'

defineProps({
  title: { type: String, default: '页面' },
  description: { type: String, default: '本页面将在后续阶段完成。' },
})
</script>

<template>
  <div class="placeholder">
    <el-empty :description="description">
      <template #image>
        <el-icon :size="72" color="#2f54eb"><Monitor /></el-icon>
      </template>
      <h2>{{ title }}</h2>
      <p class="tip">该路由已注册，等待 Phase 2 落地业务页面。</p>
    </el-empty>
  </div>
</template>

<style lang="scss" scoped>
.placeholder {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - var(--h-topnav) - var(--h-tabs) - 48px);
  h2 {
    color: var(--c-text);
    margin: 12px 0 4px;
  }
  .tip {
    color: var(--c-text-secondary);
    margin: 0;
  }
}
</style>
