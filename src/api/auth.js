import request from './request'

export function login(payload) {
  return request.post('/auth/login', payload)
}

export function register(payload) {
  return request.post('/auth/register', payload)
}

export function logout() {
  return request.post('/auth/logout')
}

export function profile() {
  return request.get('/auth/profile')
}

export function currentUser() {
  return request.get('/auth/me')
}

export default { login, register, logout, profile, currentUser }
