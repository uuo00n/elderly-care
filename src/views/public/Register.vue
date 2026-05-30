<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock, Phone, ArrowLeft } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()

const formRef = ref(null)
const loading = ref(false)
const form = reactive({
  username: '',
  password: '',
  confirmPassword: '',
  phone: '',
})

const validatePass2 = (rule, value, cb) => {
  if (value !== form.password) cb(new Error('两次输入的密码不一致'))
  else cb()
}

const rules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '长度 3-20 个字符', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9_]+$/, message: '仅支持字母、数字、下划线', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, message: '至少 6 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    { validator: validatePass2, trigger: 'blur' },
  ],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' },
  ],
}

async function onSubmit() {
  try {
    await formRef.value.validate()
  } catch {
    return
  }
  loading.value = true
  try {
    await auth.register({
      username: form.username,
      password: form.password,
      confirmPassword: form.confirmPassword,
      phone: form.phone,
      type: 3,
    })
    ElMessage.success('注册成功，请登录')
    router.replace('/login')
  } catch {
    /* 错误由 request 拦截器统一处理 */
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="register-page">
    <!-- 左侧品牌引导区 -->
    <aside class="brand-panel">
      <div class="brand-inner">
        <div class="brand-header">
          <div class="brand-title">颐养智善智慧养老</div>
          <div class="brand-sub">Elderly Care Intelligent Platform</div>
        </div>

        <div class="brand-tagline">
          <h1>用科技守护<br />每一位长者</h1>
          <p>从床位到家属的闭环数字化照护，全面整合健康监测、行为感知与环境监控。</p>
        </div>

        <ul class="brand-features">
          <li>
            <span class="dot" />
            <div>
              <strong>实时监控</strong>
              <em>体征 / 环境 / 行为 24h 全时在线</em>
            </div>
          </li>
          <li>
            <span class="dot" />
            <div>
              <strong>健康管理</strong>
              <em>个性化照护档案与趋势分析</em>
            </div>
          </li>
          <li>
            <span class="dot" />
            <div>
              <strong>智能预警</strong>
              <em>跌倒、异常体征自动告警闭环</em>
            </div>
          </li>
        </ul>

        <div class="brand-footer">© {{ new Date().getFullYear() }} 颐养智善智慧养老</div>
      </div>
    </aside>

    <!-- 右侧注册卡片 -->
    <section class="form-panel">
      <div class="back-link">
        <router-link to="/welcome">
          <el-icon><ArrowLeft /></el-icon>
          <span>返回首页</span>
        </router-link>
      </div>

      <div class="register-card">
        <header class="card-header">
          <h2>创建账号</h2>
          <p>加入智慧颐养，开启数字化照护</p>
        </header>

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
              show-password
              placeholder="请输入密码（至少 6 位）"
              :prefix-icon="Lock"
              autocomplete="new-password"
            />
          </el-form-item>

          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input
              v-model="form.confirmPassword"
              type="password"
              show-password
              placeholder="请再次输入密码"
              :prefix-icon="Lock"
              autocomplete="new-password"
            />
          </el-form-item>

          <el-form-item label="手机号" prop="phone">
            <el-input
              v-model="form.phone"
              placeholder="请输入 11 位手机号"
              :prefix-icon="Phone"
              maxlength="11"
              clearable
            />
          </el-form-item>

          <el-button
            type="primary"
            size="large"
            :loading="loading"
            style="width: 100%; margin-top: 4px"
            @click="onSubmit"
          >
            注册
          </el-button>
        </el-form>

        <div class="card-footer">
          <span>已有账号？</span>
          <router-link to="/login" class="login-link">返回登录</router-link>
        </div>
      </div>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.register-page {
  min-height: 100vh;
  display: flex;
  background: var(--c-bg);
}

/* ---- 左侧品牌区 ---- */
.brand-panel {
  flex: 0 0 60%;
  position: relative;
  background:
    radial-gradient(circle at 20% 20%, rgba(255, 255, 255, 0.12), transparent 60%),
    radial-gradient(circle at 80% 80%, rgba(255, 255, 255, 0.08), transparent 60%),
    linear-gradient(135deg, #2f54eb 0%, #4368ef 60%, #5b7cf7 100%);
  color: #ffffff;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    background-image:
      linear-gradient(transparent 95%, rgba(255, 255, 255, 0.06) 95%),
      linear-gradient(90deg, transparent 95%, rgba(255, 255, 255, 0.06) 95%);
    background-size: 32px 32px;
    pointer-events: none;
  }
}

.brand-inner {
  position: relative;
  z-index: 1;
  height: 100%;
  padding: 56px 64px;
  display: flex;
  flex-direction: column;
  gap: 48px;
}

.brand-header {
  .brand-title {
    font-size: 22px;
    font-weight: 600;
    letter-spacing: 0.5px;
  }
  .brand-sub {
    margin-top: 6px;
    font-size: 12px;
    letter-spacing: 1px;
    opacity: 0.75;
  }
}

.brand-tagline {
  margin-top: auto;
  h1 {
    margin: 0;
    font-size: 40px;
    line-height: 1.3;
    font-weight: 600;
  }
  p {
    margin: 16px 0 0;
    font-size: 15px;
    line-height: 1.8;
    opacity: 0.88;
    max-width: 480px;
  }
}

.brand-features {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 18px;

  li {
    display: flex;
    align-items: flex-start;
    gap: 14px;

    .dot {
      flex-shrink: 0;
      width: 10px;
      height: 10px;
      margin-top: 7px;
      border-radius: 50%;
      background: #ffffff;
      box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.22);
    }

    strong {
      display: block;
      font-size: 15px;
      font-weight: 600;
    }
    em {
      display: block;
      margin-top: 2px;
      font-size: 13px;
      font-style: normal;
      opacity: 0.78;
    }
  }
}

.brand-footer {
  margin-top: auto;
  font-size: 12px;
  opacity: 0.7;
}

/* ---- 右侧表单区 ---- */
.form-panel {
  flex: 1;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 40px 24px;
  background: var(--c-bg-elevated);
}

.back-link {
  position: absolute;
  top: 24px;
  left: 24px;

  a {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: var(--c-text-secondary);
    font-size: 13px;
    transition: color 0.2s;
  }
  a:hover {
    color: var(--brand-primary);
  }
}

.register-card {
  width: 420px;
  max-width: 100%;
  padding: 40px 32px;
  background: var(--c-bg-elevated);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}

.card-header {
  margin-bottom: 24px;
  text-align: center;

  h2 {
    margin: 0;
    font-size: 24px;
    font-weight: 600;
    color: var(--c-text);
  }
  p {
    margin: 8px 0 0;
    font-size: 13px;
    color: var(--c-text-secondary);
  }
}

.card-footer {
  margin-top: 20px;
  text-align: center;
  font-size: 13px;
  color: var(--c-text-secondary);

  .login-link {
    margin-left: 4px;
    color: var(--brand-primary);
    font-weight: 500;
  }
  .login-link:hover {
    opacity: 0.85;
  }
}

:deep(.el-form-item) {
  margin-bottom: 18px;
}
:deep(.el-form-item__label) {
  padding-bottom: 4px;
  font-size: 13px;
  color: var(--c-text-regular);
}

/* ---- 响应式：<960px 隐藏左侧品牌区 ---- */
@media (max-width: 960px) {
  .brand-panel {
    display: none;
  }
  .form-panel {
    flex: 1;
    background: linear-gradient(135deg, var(--brand-primary-soft) 0%, #ffffff 100%);
  }
}
</style>
