import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import request from '@/api/request'
import { storage } from '@/utils/storage'

export const useAuthStore = defineStore(
  'auth',
  () => {
    const token = ref(storage.get('token') || '')
    const user = ref(storage.get('user') || null)
    const role = ref(storage.get('role') || null)

    const isLogged = computed(() => !!token.value)

    async function login(form) {
      const data = await request.post('/api/auth/login', form)
      token.value = data.token
      user.value = data.user
      role.value = data.role || data.user?.role
      storage.set('token', data.token)
      storage.set('user', data.user)
      storage.set('role', role.value)
      return data
    }

    async function register(form) {
      return request.post('/api/auth/register', form)
    }

    async function logout() {
      try {
        await request.post('/api/auth/logout', {})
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
