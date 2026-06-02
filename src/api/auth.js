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

// 修改当前登录用户资料：PUT /api/auth/me（UserProfileUpdateDTO：username/email/phoneNumber）
export function updateProfile(payload) {
  return request.put('/auth/me', {
    username: payload.username,
    email: payload.email,
    phoneNumber: payload.phoneNumber,
  })
}

export default { login, register, logout, profile, currentUser, updateProfile }
