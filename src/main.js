import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import pinia from './stores'

// Element Plus 样式由 unplugin-vue-components 按需注入；
// 仅需引入全局重置与变量
import './styles/index.scss'

const app = createApp(App)
app.use(pinia)
app.use(router)
app.mount('#app')
