<script setup>
import { computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { formatDateTime } from '@/utils/format'

const props = defineProps({
  stats: {
    type: Object,
    default: () => ({ beds: 1080, bedsUsed: 783, bedsFree: 297 }),
  },
})

const auth = useAuthStore()
const userName = computed(() => auth.user?.name || auth.user?.username || '超级管理员')
const role = computed(() => auth.role || '超级管理员')
const lastLogin = computed(() => formatDateTime(auth.user?.lastLoginAt, 'YYYY-MM-DD  HH:mm:ss'))
const lastIp = computed(() => auth.user?.lastLoginIp || '192.168.1.1')

const cards = computed(() => [
  { key: 'beds', label: '床位数', value: props.stats?.beds ?? 0, valueColor: '#2f54eb', cardBg: '#f0f5ff', iconBg: '#2f54eb' },
  { key: 'used', label: '已使用', value: props.stats?.bedsUsed ?? 0, valueColor: '#00bc8b', cardBg: 'rgba(227,252,242,0.9)', iconBg: '#1ec997' },
  { key: 'free', label: '未使用', value: props.stats?.bedsFree ?? 0, valueColor: '#8f99a6', cardBg: '#f8fcff', iconBg: '#8f99a6' },
])
</script>

<template>
  <section class="welcome-bar">
    <div class="left">
      <div class="avatar" aria-hidden="true">
        <div class="face">
          <span class="hair left" />
          <span class="hair right" />
          <span class="brow left" />
          <span class="brow right" />
          <span class="eye left" />
          <span class="eye right" />
          <span class="mouth" />
        </div>
      </div>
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
          <svg width="22" height="20" viewBox="0 0 25 22" xmlns="http://www.w3.org/2000/svg">
            <path d="M3 0h19a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V2a2 2 0 0 1 2-2zm1 4v3h17V4H4zm0 5v3h17V9H4zm0 5v3h17v-3H4z" fill="#fff"/>
          </svg>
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
  padding: 0 20px 0 18px;
}
.left { display: flex; align-items: center; gap: 14px; }
.avatar {
  width: 84px; height: 84px; border-radius: 50%;
  border: 2px solid #2f54eb;
  background: #fff;
  display: flex; align-items: center; justify-content: center;
  flex-shrink: 0;
  overflow: hidden;
}
.face {
  position: relative;
  width: 70px;
  height: 70px;
  border-radius: 50%;
  background: linear-gradient(180deg, #f7c4a5 0%, #f4b18f 100%);
}
.hair {
  position: absolute;
  top: 9px;
  width: 24px;
  height: 26px;
  border-radius: 50% 50% 48% 52%;
  background: #7a402a;
}
.hair.left { left: 10px; transform: rotate(-12deg); }
.hair.right { right: 10px; transform: rotate(12deg); }
.brow,
.eye,
.mouth {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
}
.brow {
  top: 28px;
  width: 24px;
  height: 4px;
  border-radius: 999px;
  background: #5c2f20;
}
.brow.left { margin-left: -13px; }
.brow.right { margin-left: 13px; }
.eye {
  top: 34px;
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #5c2f20;
}
.eye.left { margin-left: -12px; }
.eye.right { margin-left: 12px; }
.mouth {
  top: 48px;
  width: 12px;
  height: 7px;
  border-bottom: 2px solid #d16d5a;
  border-radius: 0 0 12px 12px;
}
.info { display: flex; flex-direction: column; gap: 2px; margin-top: -1px; }
.hello { font-size: 20px; color: #1e273a; line-height: 28px; letter-spacing: 0; strong { color: #1e273a; margin: 0 2px; } }
.role { font-size: 14px; color: #677280; line-height: 20px; }
.meta { font-size: 14px; color: #677280; line-height: 20px; }

.cards { display: flex; gap: 40px; padding-right: 2px; }
.stat {
  width: 180px; height: 100px; border-radius: 4px;
  display: flex; align-items: center; gap: 10px;
  padding: 0 16px;
  .icon {
    width: 50px; height: 50px; border-radius: 8px;
    display: flex; align-items: center; justify-content: center;
    flex-shrink: 0;
  }
  .text { display: flex; flex-direction: column; gap: 2px; }
  .lab { font-size: 14px; color: #677280; line-height: 20px; }
  .val { font-size: 30px; font-weight: 600; line-height: 38px; }
}
</style>
