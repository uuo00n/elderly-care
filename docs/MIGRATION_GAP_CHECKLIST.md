# 功能迁移差距清单（elderlycare-front → elderly-care-vue）

> 目标：保留新 UI 仓库 `elderly-care-vue` 的界面与组件骨架不变，把原开发仓库 `elderlycare-front` 的真实业务功能全部迁移进来，**对接真实后端**（`172.22.195.26:8080`，`VITE_USE_MOCK=false`），按功能逐次提交。
>
> 指导原则：**原仓库 `src/api/*.js` 是后端契约的唯一事实来源**；只改新仓库页面的数据来源与交互，保留其 UI/组件/样式；不引入 React/recharts/three/jquery，趋势图统一用 `components/common/TrendDialog.vue`（echarts）。

路径前缀：原 = `elderlycare-front/src/`，新 = `elderly-care-vue/src/`。

---

## ✅ 完成状态（更新于 2026-05-30）

> 发现：新仓库 `api/*.js` 在迁移开始时已约 90% 对接真实后端（含字段映射）。因此工作重心是补齐 RBAC、HTTP 下载、UI 接线（导入/导出/批量/绑定/地图）与去除“演示”占位，而非重写契约。

| 项 | 状态 | 说明 / commit |
| --- | --- | --- |
| 1. RBAC 权限体系 | ✅ 完成 | `permissions.js`/`auth`/`v-permission·v-role`/路由守卫/菜单过滤 — `feat(rbac)` |
| 2. 实时全景楼层平面图 | ✅ 完成（**OpenLayers**） | `RealtimeVitals` 改用 `components/panorama/PanoramaMap.vue`（OpenLayers GeoJSON 楼层平面 + 房间状态卡 + Three.js 3D 人物 + 轨迹回放），替换旧版 CSS 假网格 — `feat(query-panorama)`。轨迹弹窗 `TrackDialog` 仍用 Leaflet 渲染回放小地图；基础查询页保持表格形态 |
| 3. 导入/导出/批量 | ✅ 完成 | `ImportDialog`(含内联结果)/`BatchGenerateDialog`；老人/员工/房间接 import·export·template，床位接 batchGenerate — `feat(basic)` |
| 4. 设备绑定 | ✅ 完成 | 手环→使用人(原已具备)；环境/雷达/AOA/网关→房间 bind·unbind + 绑定列；修复批量删除空操作 — `feat(device)` |
| 5. HTTP 封装增强 | ✅ Blob 下载完成 | `request.js` 触发浏览器下载 + blob 通道 JSON 错误透传 — `feat(request)`。`HttpError`/按状态码跳错误页**从简**（新 UI 走内联 toast，避免回归） |
| 6. 数据/模型层 | ✅ 完成 | VO normalizer 已内联各 `api/*.js`；per-entity store 经评估冗余，沿用 `useResourcePage` |
| 7. utils | ✅ 按需 | 新增 `utils/exportCsv.js`；`date/deviceSort/ipLocation` 当前无消费方，未迁移 |
| 8. 只读详情视图 | ✅ 完成 | 审计/分析/员工已有；本轮补齐老人/床位（`FormDialog` readonly + `openView`）与房间（`el-descriptions` 只读详情）— `feat(basic)` |
| 9. ESLint/Prettier | ⏸ 未做（可选） | 需新增配置并修复全量告警，体量较大，建议单独开 |
| 10. config/enums 集中化 | ⏸ 未做 | 当前散落于 router meta/页面即可，复用度不足以集中 |
| 11. 命名/环境变量 | ✅ 已核对 | 产品名全仓库一致“颐养智善智慧养老”；env 真后端 + dev 代理 `/api`→`172.22.195.26:8080` 正确 |
| 12. 字体资源 | ⏸ 未做（可选） | 视觉还原项，按需 |

**仍为占位/无后端端点（已诚实标注，未伪造）**：设备批量导入/导出（原后端无端点）；实时体征删除 `query.removeRealtime`、告警历史删除 `warning.removeHistory`、规则单项开关 `warning.toggleRule`（无对应端点，前端态，未接线到 UI）。

**本轮补充（更新于 2026-06-01）**：
- 只读详情（项 8）补齐：老人/床位走 `FormDialog` readonly + `useResourcePage.openView`；房间为 `el-descriptions` 只读弹窗 — `feat(basic)`。
- RBAC 设置页对齐原仓库：移除角色页"假成功"的增删改/保存权限、权限页假保存，改为系统预置 RBAC（`utils/permissions.js`）的**只读展示**；`api/settings.js` 删除对应 no-op，保留 `settingUserApi`/`settingAuditApi` 真实接口 — `refactor(settings)`。
- 手环佩戴状态/电量：对接 `POST /bracelet-devices/status`，列表展示佩戴中/未佩戴/离线 + 电量 — `feat(device-wearables)`。
- 规则红线：强制真实后端（禁用 mock）、测试由用户执行、中文回复，已写入 `CLAUDE.md §0`。

**本轮补充（更新于 2026-06-02）**：
- 实时全景（项 2）改用 OpenLayers：新增 `components/panorama/`（`PanoramaMap` GeoJSON 楼层平面 + 房间状态卡 + Three.js 3D 人物 + 轨迹回放），替换旧 Leaflet 假网格 — `feat(query-panorama)`。
- 预警规则/告警历史接真实后端：规则分组阈值编辑 + 保存/重置；历史筛选/CSV 导出/处理回执弹窗 — `feat(warning)`。
- 新增个人中心页 `/profile`：经 `GET/PUT /auth/me` 查看与编辑用户名/邮箱/手机号，顶栏「个人中心」入口接入 — `feat(profile)`。

---

## P0 — 不补无法当“真系统”用

### 1. RBAC 权限体系 `[L]`
- [ ] `utils/permissions.js`：迁移 `PERMISSIONS / ROLES(1–8) / ROLE_NAMES / ROLE_PERMISSIONS / getRolePermissions / checkRole / checkPermission`（源 `utils/permissions.js`）
- [ ] `stores/auth.js`：扩展 `permissions[] / roleId` + `hasPermission() / hasRole()`；`login()` 解析后端 token/roleId/permissions；后端未返回权限时用 `ROLE_PERMISSIONS[roleId]` 本地推导；补 `fetchUserInfo()`（`GET /api/auth/me`）
- [ ] `directives/permission.js`：新建 `v-permission` / `v-role`，在 `main.js` 注册
- [ ] `router/index.js`：守卫在 token 校验后增加 `requiredRoles` / `requiredPermissions` 校验
- [ ] 路由 `meta`：按权限矩阵补 `requiredRoles` / `requiredPermissions`
- [ ] 菜单过滤：`stores/menu.js` + `Sidebar.vue` 按 `hasRole/hasPermission` 只渲染有权项
- 验收：非授权角色访问受限页被拦截并提示；无权限按钮/菜单自动隐藏

**路由权限矩阵**（roleId：1管理员/2老人/3工作人员/4运营/5管理/6医护/7护理/8设备维护）

| 路由 | requiredRoles | requiredPermissions |
| --- | --- | --- |
| `/workbench` | 1,3,4,5,6,7 | — |
| `/query/realtime-vitals`、`/query/realtime-environment` | 1,3,4,5,6,7 | — |
| `/analysis/realtime-dashboard` | 1,3,4,5,6,7 | analysis:view |
| `/analysis/offline-dashboard` | 1,4,5 | analysis:view |
| `/warning/rules` | 1,3,4 | warning:manage |
| `/warning/history` | 1,3,4,5,6,7 | warning:view |
| `/basic/room-management`、`/bed-management`、`/staff-management` | 1 | — |
| `/basic/elder-management` | 1,3,4,5,6 | elder:view |
| `/device/*`（5 页） | 1,4,8 | device:view |
| `/settings/users` | 1 | user:view |
| `/settings/roles` | 1 | role:assign |
| `/settings/permissions` | 1 | permission:manage |
| `/settings/audit-login`、`/audit-operations` | 1,4 | audit:view |

### 2. 实时全景 / 楼层平面地图（采用 OpenLayers，轨迹弹窗用 Leaflet） `[L]`
- [ ] `package.json` 加回 `ol`
- [x] 改为新建 `components/panorama/PanoramaMap.vue`（OpenLayers，配 `RoomCard`/`PersonCard`/`MetricBubble`）；未沿用原仓库 `FloorPlanMap.vue`/`FloorPlanMapWithButtons.vue`
- [ ] `views/query/RealtimeVitals.vue`：真实平面图替换 CSS 假网格 + 点位 + 点击老人 → 轨迹回放（`POST /api/panorama/trajectory`）+ 体征趋势（`TrendDialog` / `POST /api/panorama/trend`）
- [ ] `views/query/RealtimeEnvironment.vue`：同套地图 + 环境指标/趋势
- [ ] 复用 `components/common/TrackDialog.vue` 做轨迹弹窗
- 验收：可切楼栋/楼层、显示老人/照护/环境点位、点击查看、轨迹回放

### 3. 导入 / 导出 / 批量生成 `[M]`
- [ ] `components/common/ImportDialog.vue` + `ImportResultDialog.vue`（源 `views/basic/components/`）：模板说明 + 文件上传到真实导入端点 + 结果/错误明细
- [ ] 批量生成弹窗（源 `BatchGenerateDialog.vue`）替换 `BedManagement.vue` 占位下拉
- [ ] 导出用 `backend.js` 的 `downloadConfig(filename)` 走真实 blob，替换各页 `（演示）` toast
- [ ] `composables/useResourcePage.js` 增加通用 `importRows / exportRows` 钩子
- 验收：导入产生真实数据并展示明细；导出产出真实文件；批量生成按规则建多条床位

### 4. 设备绑定 `[M]`
- [ ] 重构 `api/device.js`：按 `type` 路由到各设备真实端点（含 `bind/unbind/status`）
- [ ] `Wearables.vue`：手环→使用人真实绑定/解绑（源 `WearableBindUserDialog`）
- [ ] 其余设备页（环境/雷达/定位/网关）：迁移 `BindRoomDialog`/`AoaBindRoomDialog`，`DeviceResourcePage` 增加绑定/解绑行操作 + 绑定状态列
- 验收：各设备类型可绑定/解绑房间或使用人，列表反映绑定状态

---

## P1 — 健壮、好维护

### 5. HTTP 封装增强 `[M]`
- [ ] `api/request.js` 增加：`HttpError` 类、按状态码跳 `/errors/:code`、blob/arraybuffer 直通、可选全局 loading（源 `utils/http.js`），保留 mock 旁路与 401 跳转

### 6. 数据/模型层 `[M]`
- [ ] 迁移用到的 `models/*` VO normalizer（设备/告警/老人/床位/房间/员工）
- [ ] 按需迁移按实体 Pinia store，或确认 `useResourcePage` 局部状态足够

### 7. utils 能力补齐 `[S~M]`
- [ ] `date.js`、`deviceSort.js`、`ipLocation.js`、`listFormat.js`、`constants.js`、（按需）`notify.js`/`confirm.js`

### 8. 只读详情视图 `[S]`
- [ ] 基础信息四类补只读详情（`FormDialog` 已支持 `readonly`，必要时迁移 `*DetailDialog` 排版）

---

## P2 — 工程化收尾

### 9. 工程规范 `[S]`
- [ ] 加回 ESLint + Prettier 配置与 `lint` / `format` 脚本

### 10. 配置/枚举集中化 `[S]`
- [ ] 按需引入 `config/`（alarm-types/icons）与 `enums/`

### 11. 环境变量与命名对齐 `[S]`
- [ ] 统一产品名（以新仓库“颐养智善”为准）；核对 env 变量

### 12. 字体/视觉资源（按需）`[S]`
- [ ] 如需视觉还原，迁移 HarmonyOS_Sans 字体

---

## 不迁移（已确认）
- ❌ `react/TrendChart.jsx` + recharts + React → 用 echarts `TrendDialog`
- ❌ `services/geminiService.ts`（原仓库未被引用，疑预研）→ 跳过
- ✅ 分析看板：原仓库为 12 行占位，新仓库 `AnalysisDashboard.vue` 已更完整 → 仅把数据源接真实后端，不回迁占位

---

## API 契约对齐对照表

| 新仓库 api | 原仓库来源 | 关键端点 |
| --- | --- | --- |
| `api/auth.js` | `api/auth.js` | `POST /api/auth/login\|register\|logout`、`GET /api/auth/me\|profile`、`PUT /api/auth/me` |
| `api/elder.js` | `api/elder.js` | 老人分页/增删改查 |
| `api/room.js` | `api/room.js` | 房间/楼栋 |
| `api/bed.js` | `api/bed.js` | 床位 + 批量生成 |
| `api/staff.js` | `api/staff.js` | 工作人员 |
| `api/device.js` | `bracelet/environmentDevice/radarDevice/locationSensor/bluetoothGateway.js` | `*-devices/page`、`POST/PUT`、`DELETE/{id}`、`bind/unbind/status` |
| `api/warning.js` | `api/warning.js` | `GET/PUT /api/alarm/rule`、`GET /api/alarm/message/page` |
| `api/workbench.js` | `api/alarm.js` | `GET /api/alarm/message/{elderly\|environment\|device}`、`.../{cat}/handled`、`POST .../{id}/handle`、`POST .../view`、`GET .../unread` |
| `api/query.js` | `api/panorama.js` | `POST /api/panorama/trajectory\|trend` + 楼层/点位查询 |
| `api/settings.js` | `userManagement.js` + `audit.js` | 用户/角色/权限 + 登录/操作审计 |
| `api/dict.js` | building/staff 取数 | 核对 `/building/list`、`/staff/list` 与真实后端一致 |
