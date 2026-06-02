<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { currentUser, updateProfile } from '@/api/auth'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()

const loading = ref(false)
const submitting = ref(false)
const formRef = ref(null)

// 当前资料（只读展示用）
const profile = reactive({
  id: null,
  username: '',
  staffName: '',
  email: '',
  phoneNumber: '',
  roles: [],
})

// 可编辑表单（仅 username/email/phoneNumber 会提交）
const form = reactive({
  username: '',
  email: '',
  phoneNumber: '',
})

const avatarUrl = computed(() => (
  auth.user?.avatar ||
  auth.user?.avatarUrl ||
  auth.user?.headImg ||
  auth.user?.photo ||
  auth.user?.profilePicture ||
  ''
))

// 头像兜底首字：优先姓名，再用户名
const avatarText = computed(() => {
  const base = profile.staffName || profile.username || auth.user?.username || '用'
  return base.trim().charAt(0)
})

const roleText = computed(() => {
  if (profile.roles && profile.roles.length) return profile.roles.join('、')
  return auth.role || '—'
})

const roleTags = computed(() => {
  if (profile.roles && profile.roles.length) return profile.roles
  return auth.role ? [auth.role] : []
})

const validateEmail = (rule, value, callback) => {
  if (!value) return callback()
  const re = /^[\w.+-]+@[\w-]+(\.[\w-]+)+$/
  return re.test(value) ? callback() : callback(new Error('请输入正确的邮箱格式'))
}

const formRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  email: [{ validator: validateEmail, trigger: 'blur' }],
  phoneNumber: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的 11 位手机号', trigger: 'blur' },
  ],
}

function fillFromData(data = {}) {
  profile.id = data.id ?? null
  profile.username = data.username ?? ''
  profile.staffName = data.staffName ?? ''
  profile.email = data.email ?? ''
  profile.phoneNumber = data.phoneNumber ?? ''
  profile.roles = Array.isArray(data.roles) ? data.roles : []

  form.username = profile.username
  form.email = profile.email
  form.phoneNumber = profile.phoneNumber
}

function resetForm() {
  form.username = profile.username
  form.email = profile.email
  form.phoneNumber = profile.phoneNumber
  formRef.value?.clearValidate()
}

async function onSubmit() {
  if (!formRef.value) return
  await formRef.value.validate()
  submitting.value = true
  try {
    await updateProfile({
      username: form.username,
      email: form.email,
      phoneNumber: form.phoneNumber,
    })
    ElMessage.success('资料已更新')
    await auth.fetchUserInfo()
    // 用最新值回填：优先全局 store 用户态，回退到本地表单值
    fillFromData({
      id: profile.id,
      username: auth.user?.username ?? form.username,
      staffName: profile.staffName,
      email: auth.user?.email ?? form.email,
      phoneNumber: auth.user?.phoneNumber ?? form.phoneNumber,
      roles: profile.roles,
    })
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const me = await currentUser()
    if (me) fillFromData(me)
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="profile-page" v-loading="loading">
    <!-- 顶部资料卡 -->
    <el-card class="hero-card" shadow="never">
      <div class="hero">
        <el-avatar :size="72" :src="avatarUrl" class="hero-avatar">
          {{ avatarText }}
        </el-avatar>
        <div class="hero-info">
          <div class="hero-name">{{ profile.staffName || profile.username || '—' }}</div>
          <div class="hero-tags">
            <el-tag
              v-for="r in roleTags"
              :key="r"
              size="small"
              effect="light"
              type="primary"
              class="role-tag"
            >
              {{ r }}
            </el-tag>
            <el-tag v-if="!roleTags.length" size="small" effect="light" type="info">
              暂无角色
            </el-tag>
          </div>
          <div class="hero-sub">用户名：{{ profile.username || '—' }}</div>
        </div>
      </div>
    </el-card>

    <div class="content">
      <!-- 资料概览 -->
      <el-card class="panel" shadow="never">
        <template #header>
          <span class="panel-title">基本资料</span>
        </template>
        <el-descriptions :column="1" border>
          <el-descriptions-item label="用户名">
            {{ profile.username || '—' }}
          </el-descriptions-item>
          <el-descriptions-item label="姓名">
            {{ profile.staffName || '—' }}
          </el-descriptions-item>
          <el-descriptions-item label="邮箱">
            {{ profile.email || '—' }}
          </el-descriptions-item>
          <el-descriptions-item label="手机号">
            {{ profile.phoneNumber || '—' }}
          </el-descriptions-item>
          <el-descriptions-item label="角色">
            {{ roleText }}
          </el-descriptions-item>
        </el-descriptions>
      </el-card>

      <!-- 编辑资料 -->
      <el-card class="panel" shadow="never">
        <template #header>
          <span class="panel-title">编辑资料</span>
        </template>
        <el-form
          ref="formRef"
          :model="form"
          :rules="formRules"
          label-width="88px"
          class="edit-form"
        >
          <el-form-item label="用户名" prop="username">
            <el-input v-model="form.username" placeholder="请输入用户名" maxlength="32" />
          </el-form-item>
          <el-form-item label="邮箱" prop="email">
            <el-input v-model="form.email" placeholder="请输入邮箱（选填）" maxlength="64" />
          </el-form-item>
          <el-form-item label="手机号" prop="phoneNumber">
            <el-input v-model="form.phoneNumber" placeholder="请输入 11 位手机号" maxlength="11" />
          </el-form-item>
          <el-form-item label="姓名">
            <el-input :model-value="profile.staffName || '—'" disabled />
          </el-form-item>
          <el-form-item label="角色">
            <el-input :model-value="roleText" disabled />
          </el-form-item>
          <el-form-item class="form-actions">
            <el-button type="primary" :loading="submitting" @click="onSubmit">保存修改</el-button>
            <el-button :disabled="submitting" @click="resetForm">重置</el-button>
          </el-form-item>
        </el-form>
      </el-card>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.profile-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
  min-height: 100%;
  padding: 16px 20px 24px;
  background: var(--c-bg);
}

.hero-card {
  border: none;
  border-radius: var(--radius-lg);
  background: var(--c-bg-elevated);
  box-shadow: var(--shadow-card);
}

.hero {
  display: flex;
  align-items: center;
  gap: 20px;
}

.hero-avatar {
  background: var(--brand-primary);
  color: #fff;
  font-size: 28px;
  font-weight: 600;
  flex-shrink: 0;
}

.hero-info {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;
}

.hero-name {
  font-size: 20px;
  font-weight: 600;
  color: var(--c-text);
}

.hero-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.hero-sub {
  font-size: 13px;
  color: var(--c-text-secondary);
}

.content {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
}

.panel {
  border: none;
  border-radius: var(--radius-lg);
  background: var(--c-bg-elevated);
  box-shadow: var(--shadow-card);
}

.panel-title {
  font-size: 15px;
  font-weight: 600;
  color: var(--c-text);
}

.edit-form {
  max-width: 520px;
}

.form-actions :deep(.el-form-item__content) {
  gap: 8px;
}

@media (max-width: 992px) {
  .content {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
