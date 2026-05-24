# 智慧颐养系统前端

![Vue](https://img.shields.io/badge/Vue-3.5-42b883?logo=vuedotjs&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-5.4-646cff?logo=vite&logoColor=white)
![Element Plus](https://img.shields.io/badge/Element%20Plus-2.8-409eff?logo=element&logoColor=white)
![Pinia](https://img.shields.io/badge/Pinia-2.2-f7d336)
![JavaScript](https://img.shields.io/badge/JavaScript-ESM-f7df1e?logo=javascript&logoColor=222)
![Sass](https://img.shields.io/badge/SCSS-1.81-cc6699?logo=sass&logoColor=white)
![License](https://img.shields.io/badge/license-Private-lightgrey)

智慧颐养系统前端工程，面向养老机构的日常运营、设备监测、老人信息管理、预警规则与告警处理等场景。项目基于 Vue 3、Vite、Element Plus、Pinia、axios、echarts 构建，默认支持本地 Mock 数据，便于独立开发和演示。

## 功能模块

- 工作台：机构运营概览、实时告警、历史处理与快捷入口
- 查询中心：老人生命体征、基础环境数据与趋势弹窗
- 分析看板：实时 Dashboard、离线分析 Dashboard
- 预警管理：预警规则设置、历史预警查询
- 基础信息：房间、床位、老人、工作人员管理
- 设备信息：健康手环、环境检测、跌倒雷达、定位基站、蓝牙网关管理
- 系统设置：用户、角色、权限、登录审计、操作审计
- 公共页面：欢迎页、登录、注册、错误页

## 技术栈

| 类型 | 方案 |
| --- | --- |
| 核心框架 | Vue 3 + Vite |
| UI 组件 | Element Plus + `@element-plus/icons-vue` |
| 状态管理 | Pinia + `pinia-plugin-persistedstate` |
| 路由 | Vue Router 4，`createWebHistory` |
| 网络请求 | axios，统一封装于 `src/api/request.js` |
| 图表 | echarts + vue-echarts |
| 样式 | SCSS，全局变量与 Element Plus 主题覆盖 |
| 工具库 | dayjs、@vueuse/core、leaflet |

## 快速开始

```bash
npm install
npm run dev
```

开发服务默认运行在 `http://localhost:5173`。本地 Mock 默认开启，可使用演示账号登录：

```text
admin / admin
```

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动 Vite 开发服务 |
| `npm run build` | 构建生产产物到 `dist/` |
| `npm run preview` | 本地预览生产构建，端口 `5173` |

## 环境变量

开发环境配置位于 `.env.development`。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `VITE_APP_TITLE` | `颐养智善智慧养老` | 浏览器标题后缀 |
| `VITE_API_BASE` | `/api` | 后端 API 基地址或代理目标 |
| `VITE_USE_MOCK` | `true` | `true` 使用本地 Mock；`false` 通过 Vite proxy 转发请求 |

当 `VITE_USE_MOCK=false` 时，Vite 会将 `/api` 请求代理到 `VITE_API_BASE`，默认后端地址为 `http://localhost:8080`。

## 项目结构

```text
elderly-care-vue
├── public/                 # 静态资源
├── src/
│   ├── api/                # 接口封装，统一通过 request.js 调用
│   ├── assets/             # 图片、图标等工程资源
│   ├── components/
│   │   ├── common/         # 跨页面通用组件
│   │   └── layout/         # 顶栏、侧栏、标签栏等布局组件
│   ├── composables/        # 组合式逻辑
│   ├── layouts/            # 页面布局
│   ├── mock/               # 本地 Mock 数据
│   ├── router/             # 路由配置与鉴权守卫
│   ├── stores/             # Pinia store
│   ├── styles/             # 全局样式、变量、Element Plus 主题覆盖
│   ├── utils/              # 通用工具方法
│   └── views/              # 业务页面
├── index.html
├── vite.config.js
└── package.json
```

## 路由与权限

项目使用 `createWebHistory`。公共页面包括欢迎页、登录、注册和错误页；业务页面默认需要登录态。路由守卫会根据本地存储中的 `token` 判断访问权限，并自动设置浏览器标题。

生产部署到 Nginx、CDN 或对象存储时，需要配置 SPA fallback，将未命中的前端路由回退到 `index.html`。

## 开发约定

- 组件统一使用 Vue 3 `<script setup>`
- 页面按业务模块放在 `src/views/{module}/`
- 接口按模块放在 `src/api/`，请求统一经过 `@/api/request`
- Mock 数据按模块放在 `src/mock/`，由 `VITE_USE_MOCK` 控制
- 字典数据统一走 `@/api/dict`
- 颜色、间距、圆角优先使用 `src/styles/variables.scss`
- Element Plus 组件自动按需引入，函数式 API 需要显式导入

## 构建与部署

```bash
npm run build
npm run preview
```

构建产物输出到 `dist/`。部署时请确认：

- 静态资源目录指向 `dist/`
- 后端接口代理或网关与 `VITE_API_BASE` 保持一致
- 前端路由已配置 fallback 到 `index.html`
- 生产环境按需关闭 Mock：`VITE_USE_MOCK=false`

