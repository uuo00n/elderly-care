import { createApp } from 'vue'
import App from './App.vue'
import router from './router'
import pinia from './stores'
import { vPermission, vRole } from './directives/permission'

// Element Plus 样式由 unplugin-vue-components 按需注入；
// 函数式组件不会出现在模板里，样式需要全局补齐。
import 'element-plus/theme-chalk/el-message.css'
import 'element-plus/theme-chalk/el-message-box.css'
import 'element-plus/theme-chalk/el-overlay.css'
// 引入全局重置与变量
import './styles/index.scss'

const app = createApp(App)
app.use(pinia)
app.use(router)
app.directive('permission', vPermission)
app.directive('role', vRole)
app.mount('#app')
