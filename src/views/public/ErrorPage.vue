<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const code = computed(() => route.params.code || '404')
const message = computed(() => {
  const map = { 403: '抱歉，您没有权限访问此页面', 404: '抱歉，您访问的页面不存在', 500: '服务器出错了，请稍后再试' }
  return map[code.value] || '页面异常'
})
</script>

<template>
  <div class="error-page">
    <div class="code">{{ code }}</div>
    <div class="msg">{{ message }}</div>
    <div class="actions">
      <el-button type="primary" @click="router.push('/workbench')">返回首页</el-button>
      <el-button @click="router.back()">返回上一页</el-button>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.error-page {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: var(--c-bg);
  .code { font-size: 96px; font-weight: 700; color: var(--brand-primary); line-height: 1; }
  .msg { color: var(--c-text-regular); margin: 12px 0 24px; }
  .actions { display: flex; gap: 12px; }
}
</style>
