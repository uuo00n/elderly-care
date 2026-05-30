<script setup>
import { computed } from 'vue'
import { Grid, House, UserFilled, WalletFilled } from '@element-plus/icons-vue'
import { useAuthStore } from '@/stores/auth'
import { formatDateTime } from '@/utils/format'

const props = defineProps({
  stats: {
    type: Object,
    default: () => ({ beds: 1080, bedsUsed: 783, bedsFree: 297 }),
  },
})

const auth = useAuthStore()
const currentUser = computed(() => props.stats?.user || auth.user || {})
const avatarUrl = computed(() => (
  currentUser.value?.avatar ||
  currentUser.value?.avatarUrl ||
  currentUser.value?.headImg ||
  currentUser.value?.photo ||
  currentUser.value?.profilePicture ||
  ''
))
const userName = computed(() => currentUser.value?.name || currentUser.value?.username || '管理员')
const role = computed(() => currentUser.value?.roleName || currentUser.value?.role || auth.role || '管理员')
const lastLogin = computed(() => formatDateTime(currentUser.value?.lastLoginAt, 'YYYY-MM-DD  HH:mm:ss') || '暂无数据')
const lastIp = computed(() => currentUser.value?.lastLoginIp || '暂无数据')

const cards = computed(() => [
  { key: 'beds', label: '床位数', value: props.stats?.beds ?? 0, valueColor: '#2f54eb', cardBg: '#f0f5ff', iconBg: '#2f54eb', icon: House },
  { key: 'used', label: '已使用', value: props.stats?.bedsUsed ?? 0, valueColor: '#00bc8b', cardBg: 'rgba(227,252,242,0.9)', iconBg: '#1ec997', icon: WalletFilled },
  { key: 'free', label: '未使用', value: props.stats?.bedsFree ?? 0, valueColor: '#8f99a6', cardBg: '#f8fcff', iconBg: '#8f99a6', icon: Grid },
])
</script>

<template>
  <section class="welcome-bar">
    <div class="left">
      <el-avatar :size="84" class="avatar" :src="avatarUrl">
        <el-icon :size="42"><UserFilled /></el-icon>
      </el-avatar>
      <div class="info">
        <div class="hello">您好，<strong>{{ userName }}</strong>，欢迎回来！！</div>
        <div class="role">{{ role }}</div>
        <div class="meta">最近登录：{{ lastLogin }}　　　　IP 地址：{{ lastIp }}　　内网 IP</div>
      </div>
    </div>
    <div class="cards">
      <div
        v-for="c in cards"
        :key="c.key"
        class="stat"
        :style="{ background: c.cardBg }"
      >
        <div class="icon" :style="{ background: c.iconBg }">
          <el-icon :size="24"><component :is="c.icon" /></el-icon>
        </div>
        <div class="text">
          <div class="lab">{{ c.label }}</div>
          <div class="val" :style="{ color: c.valueColor }">{{ c.value }}</div>
        </div>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.welcome-bar {
  height: 140px;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  padding: 0 20px 0 18px;
  min-width: 0;
}
.left {
  display: flex;
  align-items: center;
  gap: 14px;
  min-width: 0;
}
.avatar {
  border: 2px solid #2f54eb;
  background: #f0f5ff;
  color: #2f54eb;
  flex-shrink: 0;
}
.info {
  display: flex;
  flex-direction: column;
  gap: 2px;
  margin-top: -1px;
  min-width: 0;
}
.hello,
.role,
.meta {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.hello { font-size: 20px; color: #1e273a; line-height: 28px; letter-spacing: 0; strong { color: #1e273a; margin: 0 2px; } }
.role { font-size: 14px; color: #677280; line-height: 20px; }
.meta { font-size: 14px; color: #677280; line-height: 20px; }

.cards {
  display: grid;
  grid-template-columns: repeat(3, 180px);
  gap: 24px;
  flex-shrink: 0;
  padding-right: 2px;
}
.stat {
  width: 180px; height: 100px; border-radius: 4px;
  display: flex; align-items: center; gap: 10px;
  padding: 0 16px;
  .icon {
    width: 50px; height: 50px; border-radius: 8px;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
    color: #fff;
  }
  .text { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
  .lab { font-size: 14px; color: #677280; line-height: 20px; }
  .val { font-size: 30px; font-weight: 600; line-height: 38px; }
}
@media (max-width: 1320px) {
  .welcome-bar {
    height: auto;
    min-height: 140px;
    align-items: flex-start;
    flex-direction: column;
    padding: 20px;
  }
  .cards {
    width: 100%;
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  .stat {
    width: auto;
  }
}
</style>
