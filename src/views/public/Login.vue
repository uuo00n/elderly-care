<template>
  <div class="login-page">
    <!-- 左侧品牌介绍区 -->
    <section class="brand-panel">
      <div class="brand-inner">
        <header class="brand-header">
          <h1 class="brand-title">颐养智善智慧养老</h1>
          <p class="brand-subtitle-en">Elderly Care Intelligent Platform</p>
          <p class="brand-tagline">AI 赋能的医养结合智慧照护平台</p>
        </header>

        <ul class="feature-list">
          <li class="feature-item">
            <div class="feature-icon">
              <el-icon :size="22"><Aim /></el-icon>
            </div>
            <div class="feature-text">
              <h3>实时监控</h3>
              <p>覆盖生命体征 / 环境 / 行为的全维度感知</p>
            </div>
          </li>
          <li class="feature-item">
            <div class="feature-icon">
              <el-icon :size="22"><User /></el-icon>
            </div>
            <div class="feature-text">
              <h3>健康管理</h3>
              <p>个性化健康档案与照护计划</p>
            </div>
          </li>
          <li class="feature-item">
            <div class="feature-icon">
              <el-icon :size="22"><Bell /></el-icon>
            </div>
            <div class="feature-text">
              <h3>智能预警</h3>
              <p>异常自动识别与多渠道通知</p>
            </div>
          </li>
        </ul>

        <footer class="brand-footer">
          <span>© {{ year }} 颐养智善 · 智慧养老</span>
        </footer>
      </div>
    </section>

    <!-- 右侧登录卡片区 -->
    <section class="form-panel">
      <div class="login-card">
        <div class="login-card-header">
          <h2 class="login-title">欢迎登录</h2>
          <p class="login-desc">使用您的账号密码进入系统</p>
        </div>

        <el-form
          ref="formRef"
          :model="form"
          :rules="rules"
          label-position="top"
          size="large"
          @keyup.enter="onSubmit"
        >
          <el-form-item label="用户名" prop="username">
            <el-input
              v-model="form.username"
              placeholder="请输入用户名"
              :prefix-icon="User"
              clearable
              autocomplete="username"
            />
          </el-form-item>

          <el-form-item label="密码" prop="password">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码"
              :prefix-icon="Lock"
              show-password
              autocomplete="current-password"
            />
          </el-form-item>

          <el-form-item>
            <el-button
              type="primary"
              size="large"
              :loading="loading"
              style="width: 100%"
              @click="onSubmit"
            >
              登录
            </el-button>
          </el-form-item>
        </el-form>

        <div class="login-footer">
          <span>还没账号？</span>
          <router-link class="register-link" to="/register">立即注册</router-link>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Aim, User, Lock, Bell } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const formRef = ref(null)
const loading = ref(false)
const form = reactive({ username: '', password: '' })

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 4, message: '密码至少 4 位', trigger: 'blur' },
  ],
}

const year = computed(() => new Date().getFullYear())

async function onSubmit() {
  if (!formRef.value) return
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  loading.value = true
  try {
    await auth.login({ ...form })
    ElMessage.success('登录成功')
    const redirect = route.query.redirect && typeof route.query.redirect === 'string'
      ? route.query.redirect
      : '/workbench'
    router.replace(redirect)
  } catch {
    // 错误提示由 request.js 拦截器统一处理
  } finally {
    loading.value = false
  }
}
</script>

<style lang="scss" scoped>
.login-page {
  display: flex;
  min-height: 100vh;
  width: 100%;
  background: var(--c-bg);
}

/* ===== 左侧品牌区 ===== */
.brand-panel {
  position: relative;
  flex: 0 0 60%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 64px 56px;
  color: #ffffff;
  background: linear-gradient(135deg, #2f54eb 0%, #4368ef 60%, #5b7cf7 100%);
  overflow: hidden;

  &::before,
  &::after {
    content: '';
    position: absolute;
    border-radius: 50%;
    background: rgba(255, 255, 255, 0.08);
    pointer-events: none;
  }

  &::before {
    width: 480px;
    height: 480px;
    left: -160px;
    bottom: -180px;
  }

  &::after {
    width: 280px;
    height: 280px;
    right: -80px;
    top: -100px;
    background: rgba(255, 255, 255, 0.06);
  }
}

.brand-inner {
  position: relative;
  z-index: 1;
  width: 100%;
  max-width: 520px;
  display: flex;
  flex-direction: column;
  gap: 48px;
}

.brand-header {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.brand-title {
  font-size: 40px;
  font-weight: 700;
  letter-spacing: 2px;
  margin: 0;
  line-height: 1.2;
}

.brand-subtitle-en {
  font-size: 16px;
  letter-spacing: 1px;
  color: rgba(255, 255, 255, 0.78);
  margin: 0;
}

.brand-tagline {
  font-size: 16px;
  line-height: 1.6;
  color: rgba(255, 255, 255, 0.88);
  margin: 8px 0 0;
}

.feature-list {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.feature-item {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.feature-icon {
  flex: 0 0 44px;
  width: 44px;
  height: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.16);
  color: #ffffff;
  backdrop-filter: blur(6px);
}

.feature-text {
  h3 {
    font-size: 16px;
    font-weight: 600;
    margin: 0 0 4px;
    color: #ffffff;
  }
  p {
    font-size: 13px;
    margin: 0;
    line-height: 1.55;
    color: rgba(255, 255, 255, 0.78);
  }
}

.brand-footer {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.6);
}

/* ===== 右侧表单区 ===== */
.form-panel {
  flex: 0 0 40%;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px;
  background: var(--c-bg);
}

.login-card {
  width: 420px;
  max-width: 100%;
  padding: 40px 32px;
  background: var(--c-bg-elevated);
  border-radius: 12px;
  box-shadow: var(--shadow-elevated);
}

.login-card-header {
  margin-bottom: 28px;
  text-align: left;
}

.login-title {
  font-size: 24px;
  font-weight: 700;
  color: var(--c-text);
  margin: 0 0 8px;
}

.login-desc {
  font-size: 13px;
  color: var(--c-text-secondary);
  margin: 0;
}

.login-footer {
  margin-top: 8px;
  text-align: center;
  font-size: 13px;
  color: var(--c-text-secondary);
}

.register-link {
  margin-left: 4px;
  color: var(--brand-primary);
  text-decoration: none;
  font-weight: 500;

  &:hover {
    text-decoration: underline;
  }
}

/* ===== 响应式：< 960px 隐藏左侧 ===== */
@media (max-width: 960px) {
  .brand-panel {
    display: none;
  }
  .form-panel {
    flex: 1 1 100%;
    padding: 24px;
  }
}
</style>
