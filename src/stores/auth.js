import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { login as loginApi, logout as logoutApi, register as registerApi } from '@/api/auth'
import { storage } from '@/utils/storage'

export const useAuthStore = defineStore(
  'auth',
  () => {
    const token = ref(storage.get('token') || '')
    const user = ref(storage.get('user') || null)
    const role = ref(storage.get('role') || null)

    const isLogged = computed(() => !!token.value)

    async function login(form) {
      const data = await loginApi(form)
      token.value = data.token
      user.value = data.userVO || data.user || null
      role.value = data.role || data.userVO?.role || data.userVO?.roles?.[0] || data.user?.role
      storage.set('token', data.token)
      storage.set('user', user.value)
      storage.set('role', role.value)
      return data
    }

    async function register(form) {
      return registerApi(form)
    }

    async function logout() {
      try {
        await logoutApi()
      } catch {
        /* ignore */
      }
      token.value = ''
      user.value = null
      role.value = null
      storage.remove('token')
      storage.remove('user')
      storage.remove('role')
    }

    return { token, user, role, isLogged, login, register, logout }
  },
  {
    persist: {
      key: 'ec_auth',
      paths: ['token', 'user', 'role'],
    },
  }
)
