<script setup>
import { useRouter } from 'vue-router'
import { Monitor, Aim, Bell } from '@element-plus/icons-vue'

const router = useRouter()
</script>

<template>
  <div class="welcome">
    <header class="top">
      <div class="brand">
        <el-icon :size="28" color="#2f54eb"><Monitor /></el-icon>
        <div class="brand-text">
          <div class="cn">颐养智善智慧养老</div>
          <div class="en">Elderly Care Intelligent Platform</div>
        </div>
      </div>
      <nav class="links">
        <a href="#" target="_blank">关于我们</a>
        <a href="#" target="_blank">联系咨询</a>
      </nav>
    </header>

    <main class="hero">
      <div class="badge">医养结合 · 智慧照护示范单位</div>
      <h1>用科技守护每一位长者</h1>
      <p class="en">A platform for real-time monitoring, health management, and intelligent alerts.</p>
      <p class="sub">全面整合健康监测、行为感知与环境监控，构建从床位到家属的闭环。</p>
      <div class="actions">
        <el-button type="primary" size="large" @click="router.push('/login')">进入智慧系统</el-button>
        <el-button size="large" plain @click="router.push('/login')">预约参观</el-button>
      </div>
    </main>

    <section class="stats">
      <div class="stat"><Aim class="icon" /><div><strong>24h</strong><span>全时照护</span></div></div>
      <div class="stat"><Bell class="icon" /><div><strong>120+</strong><span>专业医护</span></div></div>
      <div class="stat"><Monitor class="icon" /><div><strong>ISO</strong><span>环境认证</span></div></div>
    </section>

    <footer class="copy">© {{ new Date().getFullYear() }} 颐养智善智慧养老</footer>
  </div>
</template>

<style lang="scss" scoped>
.welcome {
  min-height: 100vh;
  background: linear-gradient(135deg, #EDF1FF 0%, #FFFFFF 60%, #F5F7FA 100%);
  display: flex;
  flex-direction: column;
  padding: 32px 64px;
}
.top { display: flex; justify-content: space-between; align-items: center; }
.brand { display: flex; align-items: center; gap: 12px; }
.brand-text .cn { font-size: 20px; font-weight: 600; color: var(--brand-primary); }
.brand-text .en { font-size: 12px; color: #909399; letter-spacing: 1px; }
.links a { color: #606266; margin-left: 24px; }
.links a:hover { color: var(--brand-primary); }
.hero {
  flex: 1;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  text-align: center;
  max-width: 720px;
  margin: 0 auto;
  .badge {
    display: inline-block; padding: 4px 14px; border-radius: 20px;
    background: rgba(47,84,235,0.1); color: var(--brand-primary); font-size: 13px; margin-bottom: 20px;
  }
  h1 { font-size: 44px; margin: 0 0 12px; color: #303133; }
  .en { color: #909399; margin: 0 0 8px; }
  .sub { color: #606266; margin: 0 0 36px; line-height: 1.7; }
  .actions { display: flex; gap: 16px; }
}
.stats {
  display: flex;
  justify-content: center;
  gap: 80px;
  margin: 40px 0 24px;
  .stat {
    display: flex; align-items: center; gap: 12px; color: #606266;
    .icon { width: 28px; color: var(--brand-primary); }
    strong { font-size: 22px; color: #303133; display: block; }
    span { font-size: 13px; color: #909399; }
  }
}
.copy { text-align: center; color: #909399; font-size: 12px; }
</style>
