// 权限指令（迁移自 elderlycare-front/src/directives/permission.js）
// v-permission="'user:view'" / v-permission="['user:view','user:edit']"
// v-role="1" / v-role="[1,4]"
import { useAuthStore } from '@/stores/auth'

function removeEl(el) {
  el.parentNode?.removeChild(el)
}

export const vPermission = {
  mounted(el, binding) {
    const { value } = binding
    const auth = useAuthStore()
    // 未知身份（无 roleId）不做按钮级限制，避免误隐藏
    if (auth.roleId == null) return
    if (value == null || value === '') return
    if (!auth.hasPermission(value)) removeEl(el)
  },
}

export const vRole = {
  mounted(el, binding) {
    const { value } = binding
    const auth = useAuthStore()
    if (auth.roleId == null) return
    if (value == null) return
    if (!auth.hasRole(value)) removeEl(el)
  },
}

export default { vPermission, vRole }
