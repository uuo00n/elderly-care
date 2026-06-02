# CLAUDE.md — 智慧颐养系统前端项目规则

本文档是 Claude Code 在本仓库工作时**必须遵守**的强约束。读完再动手。

## 0. 数据与协作红线（最高优先级，覆盖其余所有条目）

- **强制真实数据 / 真实后端**：开发与联调一律对接真实后端（`VITE_USE_MOCK=false`，经 dev 代理 `/api` → `API_PROXY_TARGET`）。**禁止以 mock 模式开发、启动或验证**（不得 `VITE_USE_MOCK=true npm run dev`，不得为"跑通"临时改 mock）。`src/mock/*` 仅作历史保留，不作为功能验收依据。
- **测试由用户亲自执行**：Claude **只负责写代码并说明改动**，不替用户做应用级测试——不启动 dev server，不用 `mcp__chrome-devtools__*` 导航 / 截图 / 点按来"验收"。需要验证时，用清单把"改了什么、对应路由、点哪些按钮、预期现象"告诉用户，由用户在真实后端环境自测。
- **Claude 必须做的自检**：`npm run build` 通过（编译 / 导入无错）；并对改动文件静态自审（模板引用的 `<script setup>` 变量 / 函数均已定义、`api/*.js` 端点与原仓库 `elderlycare-front/src/api/*` 契约一致、复用 `common/` 组件、无硬编码色值）。静态自检不算"代测"，仍须执行。
- **回复语言**：与用户交流一律用**中文**。

## 1. 视觉一致 + 组件优先（最高优先级）

**所有页面以 Element Plus 通用组件 + `src/components/common/` 为骨架；Sketch 原型作为视觉参考，提供配色、字号、间距、语义、关键分区结构。禁止为了 100% 像素还原而绕开通用组件自己手写表格、筛选、弹窗。**

### 1.1 工作流程（每个页面/组件落地前的必经步骤）

1. **取截图**：调用 `mcp__sketch__run_code` 选中目标画板，再调用 `mcp__sketch__get_selection_as_image` 拿到画板视觉截图。**未取得截图前不得编写该页代码**。截图作为视觉参考（配色、分区、关键锚点），不再作为像素级验收基准。
2. **盘点组件**：先确认 `src/components/common/` 已有哪些可复用（FilterBar / DataTable / StatsCards / FormDialog / TrendDialog / TrackDialog），并列出本页要用的 Element Plus 组件清单。**禁止自己手写已有通用组件的等效轮子**。
3. **逐区拆解**：把截图划分为顶部 / 筛选区 / 统计区 / 表格区 / 弹窗等区块，**为每个区块指定使用的通用组件或 EP 组件**；保留 Sketch 的语义色、字号、间距 token 取值，但布局尺寸交给 EP 默认形态 + token。
4. **Context7 查阅**：遇到 EP / Pinia / echarts 等用法疑问，按 §5 走 Context7 MCP；新引入的 EP 组件（如 `el-segmented`、`el-statistic` 等较新组件）必须先查官方用法再用。
5. **实现并比对**：写完后用 `mcp__chrome-devtools__navigate_page` + `take_screenshot` 把页面截图，与 Sketch 截图比对。验收基准为**语义、分区、配色、关键交互一致**；EP 默认控件形态、栅格行高、抗锯齿等差异允许保留。
6. **冲突时**：Sketch 与 EP 默认形态冲突时，**优先保留 EP 组件默认行为**，仅在 token 层（CSS 变量、`variables.scss`）做必要覆盖；Sketch 与文档 (`docs/FRONTEND_LAYOUT_PROTOTYPE_REDESIGN_BRIEF.md`) 不一致时，以 Sketch 为准提供视觉参考，文档作为字段补充。

### 1.2 Sketch 画板 ID 速查

| 路由 | 画板名 | id |
| --- | --- | --- |
| `/workbench` | 01工作台 | `99E4EB56-5768-4D23-A710-1229A2356CE1` |
| `/query/realtime-vitals` | 02查询-实时全景查询 | `4AD2C087-3563-4C06-9932-7699AA786931` |
| `/query/realtime-environment` | 02查询-基础查询 | `1CF74EA6-6DEB-4A5B-836D-00EC2D431A96` |
| `/query/realtime-environment` 趋势弹窗 | 02查询-基础查询-血压趋势 | `7F6AF882-CEDB-432D-87FE-3FE6C24669C6` |
| `/basic/room-management` | 03基础信息-房间管理 | `C99D6B1A-E3FB-4EB9-93F4-963607E8AA01` |
| `/basic/room-management` 添加房间 | 03基础信息-房间管理-添加房间 | `C91EABC1-D28B-4F5F-AC0B-38AFD3B7BE86` |
| `/basic/room-management` 添加楼幢 | 03基础信息-房间管理-添加楼幢 | `67946D13-9A9B-49ED-8B8A-DDD04210D86F` |
| `/basic/bed-management` | 03基础信息-床位管理 | `E8F301EF-E459-4BF4-9743-1C3BD066DD6D` |
| `/basic/bed-management` 新建 | 03基础信息-床位管理-新建 | `CE9895C5-86DA-43B1-A806-208E9D5C21E7` |
| `/basic/elder-management` | 03基础信息-老人信息 | `5281598A-B21B-410A-8BCF-9F7F0D97B597` |
| `/device/wearables` | 04设备信息 | `5563941F-B34E-414B-878F-3A14481F5A20` |
| `/device/wearables` 手环绑定 | 04设备信息-手环绑定 | `A03CA61B-F019-44F9-A796-5FC79A7BF9E4` |
| `/warning/rules` | 05预警-预警规则设置 | `848B9AAB-76D6-465F-9D91-EE2C80A2E7D0` |
| `/warning/history` | 05预警-告警历史查询 | `BDD59373-891D-4FFE-B9E0-A7AFEDFD6B75` |

无 Sketch 画板的路由（`/basic/staff-management`、设备 4 子页、设置 5 页、分析 2 页）才允许参考"同模块画板 + 文档"推断。

### 1.3 不允许的事

- ❌ 仅凭 `FRONTEND_LAYOUT_PROTOTYPE_REDESIGN_BRIEF.md` 文字描述写页面（文档不带视觉细节）
- ❌ 把 Sketch 画板里的"任务类型备份"理解为表格列（它通常是筛选/Tag chip）
- ❌ 把工作台的"老人实时告警"做成左右分栏的卡片网格（Sketch 里它是横向滚动条带状区域）
- ❌ 自行发明配色、卡片圆角、按钮位置；色值与圆角必须取 `src/styles/variables.scss` 里的 CSS 变量
- ❌ 业务页自己手写 `<el-table>` + 分页 + 筛选 DOM，而不复用 `common/DataTable.vue` 与 `common/FilterBar.vue`
- ❌ 在业务页内硬编码色值、间距、圆角；必须取 `src/styles/variables.scss` 的 CSS 变量
- ❌ Subagent 启动后不读 Sketch（取视觉参考）或不盘点已有 `common/` 组件就开始写代码
- ❌ 为了 100% 像素还原 Sketch 而拒绝使用 Element Plus 通用组件、自己造轮子

## 2. 技术栈与目录约定

- Vue 3 + Vite + JavaScript（不引 TypeScript）+ SCSS（不引 Tailwind）
- UI：Element Plus + `unplugin-vue-components` 自动按需引入；图标 `@element-plus/icons-vue`
- 允许引入必要的 Vue 3 三方包，但必须解决真实问题、与现有栈兼容，并先按第 5 节使用 Context7 MCP 查明用法
- 路由：vue-router 4，`createWebHistory`
- 状态：Pinia + `pinia-plugin-persistedstate@^3.2.3`（4.x 与 pinia 2 不兼容，固定 3.x）
- 网络：axios，统一通过 `@/api/request` 调用；`VITE_USE_MOCK` 仅为历史机制，按 §0 一律 `false`、禁用 mock
- 时间：dayjs；图表：echarts + vue-echarts；通用工具：@vueuse/core

目录树以现状为准，新增模块按 `views/{module}/`、`api/{module}.js`、`mock/{module}.mock.js` 三件套放置。

## 3. 代码风格

- 单文件组件统一 `<script setup>`；不使用 Options API
- 模板里 Element Plus 组件直接用（已自动注册），但 `ElMessage` / `ElMessageBox` 这类函数式调用要 `import { ElMessage } from 'element-plus'`
- 错误提示交给 `@/api/request` 的响应拦截器统一 toast，**不要**在业务页 catch 里再 `ElMessage.error`
- 字典（楼栋/楼层/部门/职位/护理等级）一律走 `@/api/dict`，禁止页面本地写死
- 颜色、间距、圆角从 `src/styles/variables.scss` 取，不硬编码
- 不写大段注释解释 WHAT；只在 WHY 不显而易见时加一行注释

## 4. Subagent 并行开发约束

- 多页面/多模块开发必须使用 subagent 并行拆分；主会话负责共享上下文、任务边界、最终集成和验收
- Subagent 启动前，主会话必须明确：路由、Sketch 画板 ID、目标文件、API/mock 边界、可写范围、验收标准
- Subagent **只写自己负责的 view + api**（真实数据下不再要求新增 mock，见 §0），不修改 router/stores/layout/共享组件/全局样式等共享代码
- Subagent 启动后第一步必须用 Sketch MCP 取目标画板截图，并读取关键图层 frame/style/text（见第 1 节）
- Subagent 交付时必须说明：使用的 Sketch 画板 ID、读取的关键视觉数据、修改文件范围、是否需要共享代码支持
- 如 Subagent 发现需要扩展共享组件或改共享代码，必须挂起该部分改动、交回主会话处理

## 5. Context7 MCP 强制约束

- 遇到 Vue、Vite、Element Plus、Pinia、axios、echarts、vue-echarts 或任何新增三方包的开发问题时，必须使用 Context7 MCP 查询官方用法
- Context7 可用时，先解析目标库，再读取对应文档；不得仅凭记忆、旧经验或博客内容处理框架/三方包问题
- 如果当前环境没有可调用的 Context7 MCP，相关框架/三方包问题必须标记为阻塞并上报，不允许改用官方文档、本地源码或经验兜底绕过
- 不涉及框架/三方包用法的问题，可继续按仓库现有代码和 Sketch 原型推进

## 6. 验收要求

职责划分见 §0：**Claude 负责写码与自检，用户负责应用级测试**。

每次交付前，Claude 必须满足：

1. `npm run build` 通过，无编译 / 导入报错
2. 静态自审：模板引用的变量 / 函数都已在 `<script setup>` 定义；`api/*.js` 端点与原仓库 `elderlycare-front/src/api/*` 契约一致；错误提示交给 `request` 拦截器统一处理
3. **复用率自检**：本页若含筛选区 / 表格 / 弹窗 / 统计卡片，确认已用 `common/` 对应组件，无未授权的轮子
4. 与对应 Sketch 截图比对语义、分区、配色、关键交互（EP 默认控件形态、栅格行高、抗锯齿差异允许保留）；差异超过 token 能力时在 commit 描述里记录原因
5. 交付时给用户一份**自测清单**：改动文件、涉及路由、关键交互步骤（搜索/分页/新增/编辑/删除/弹窗）、预期现象——由用户在真实后端环境（`VITE_USE_MOCK=false`）亲自验证

> 不再由 Claude 用 `mcp__chrome-devtools__*` 启动 / 导航 / 截图做应用级验收；如需排查可读代码与构建产物，但运行态测试归用户（见 §0）。

## 7. 阶段化交付与 Git 提交节奏

- 每完成一个**可独立验收的阶段**（一个页面重构完成、一组规则修改完成、一次 bug 修复完成），必须 `git commit` 提交保存，不允许长时间堆积工作目录改动
- 提交信息遵循 Conventional Commits：`feat(<scope>):` / `fix(<scope>):` / `refactor(<scope>):` / `chore:` / `docs:`；scope 用模块或页面名（如 `feat(device-wearables):`、`refactor(query-vitals):`）
- 不允许把多个不相关页面的改动堆在同一次 commit；多页面重构按页面分次提交；同一模块的强相关多文件改动（如 view + 对应 mock）可合并
- 每次 commit 前必须保证 §6 全部满足；commit 时不跳过 hooks、不绕过 GPG 签名
- 提交允许使用中文 commit 消息；保持简短、聚焦"为什么"
