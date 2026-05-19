# 智慧颐养系统 (elderly-care-vue)

Vue 3 + Vite + Element Plus + Pinia 前端工程，对应后端 `elderly-care-backend`。

## 启动

```bash
npm install
npm run dev      # 端口 5173，默认走本地 mock
npm run build
npm run preview
```

## 环境变量

| 变量 | 说明 |
| --- | --- |
| `VITE_API_BASE` | 后端 API 基地址，默认 `/api` |
| `VITE_USE_MOCK` | `true` 走本地 mock；`false` 通过 Vite proxy 转发到 `VITE_API_BASE` |

Mock 演示账号：`admin / admin`。

## 路由模式

使用 `createWebHistory`，部署到 Nginx/CDN 需要配置 SPA fallback 到 `index.html`。

## 目录约定

- `src/views/*` 页面，按业务模块分目录
- `src/components/layout/*` 顶部/侧栏/标签栏
- `src/components/common/*` 跨页面复用组件
- `src/api/*` 接口封装，统一通过 `request.js` 调用
- `src/mock/*` 本地 mock，由 `VITE_USE_MOCK` 开关
- `src/stores/*` Pinia store
- `src/styles/*` 全局样式与 Element Plus 主题覆盖
