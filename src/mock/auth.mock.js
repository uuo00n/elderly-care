// Auth 模块 mock：登录 / 注册 / 注销
// handler 返回的对象会被自动包装成 { code:0, data, message }
// 显式返回 { code, message } 用于错误流程

export function register(registerMocks /*, { delay } */) {
  registerMocks('POST', {
    '/api/auth/login': async ({ body }) => {
      if (!body || !body.username) {
        return { code: 400, message: '用户名不能为空' }
      }
      const { username, password } = body
      const isAdmin = username === 'admin' && password === 'admin'
      const isOther = username !== 'admin' && password && password.length >= 4
      if (isAdmin || isOther) {
        return {
          token: 'mock-token-' + Date.now(),
          user: {
            id: 1,
            name: username,
            username,
            lastLoginAt: new Date().toISOString(),
            lastLoginIp: '192.168.1.10',
            lastLoginAddr: '上海·徐汇',
          },
          role: isAdmin ? '系统管理员' : '护理员',
        }
      }
      return { code: 401, message: '用户名或密码错误' }
    },
    '/api/auth/register': async ({ body }) => {
      if (!body?.username || !body?.password) {
        return { code: 400, message: '用户名或密码不能为空' }
      }
      return { ok: true }
    },
    '/api/auth/logout': async () => ({ ok: true }),
  })
}
