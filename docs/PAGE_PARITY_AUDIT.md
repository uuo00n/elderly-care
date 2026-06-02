# 页面对照核查报告（elderlycare-front → elderly-care-vue）

> 目的：回答"新 UI 项目对照旧项目**缺少哪些页面**"。结论先行——**页面无缺失、功能弹窗也无缺失**，全部差异均为架构重构（合并/抽公共组件），不是功能丢失。
>
> 核查日期：2026-06-01（2026-06-02 补充：实时全景已改用 OpenLayers 重写，并新增 `/profile` 个人中心页）
> 对照对象：旧 = `elderlycare-front/src/`（与 `../old/elderlycare-front` 内容一致），新 = `elderly-care-vue/src/`
> 核查方法：以**路由配置**为页面权威来源逐条比对（旧为 `router/modules/*.js` 8 个模块，新为 `router/index.js` 单文件），再核对各页面引用的弹窗/子组件与功能文案。
> 互补文档：迁移"待办"视角见 [`MIGRATION_GAP_CHECKLIST.md`](./MIGRATION_GAP_CHECKLIST.md)；本文是"事后验收/对照"视角。

---

## 一、总结论

| 维度 | 结论 |
| --- | --- |
| 路由页面 | **25/25 全部齐全**，路径 1:1 对应，无缺失 |
| 业务弹窗 | 旧项目 17 个专用弹窗 + 工作台告警弹窗，新项目**全部有对应实现**（多数收敛为 `components/common/` 通用组件） |
| 只读详情 | 四类基础信息（房/床/老人/员工）**均已实现**（详见第四节，且**比 05-30 迁移清单记录的更完整**） |
| 导入结果回执 | 旧独立 `ImportResultDialog` 已**合并进**通用 `ImportDialog`（含失败明细表） |
| 唯一可记差异 | 导入结果的**视觉呈现风格**不同（非功能缺失，见第六节） |

---

## 二、路由页面 1:1 对照（25 条）

| 模块 | 路由路径 | 旧项目组件 | 新项目组件 | 状态 |
| --- | --- | --- | --- | --- |
| 公共 | `/welcome` | `welcome/NothingLanding.vue` | `public/Welcome.vue` | ✅ |
| 公共 | `/login` | `auth/Login.vue` | `public/Login.vue` | ✅ |
| 公共 | `/register` | `auth/Register.vue` | `public/Register.vue` | ✅ |
| 公共 | `/errors/:code` | `errors/Status.vue` | `public/ErrorPage.vue` | ✅ |
| 工作台 | `/workbench` | `workbench/Index.vue` | `workbench/Workbench.vue` | ✅ |
| 查询 | `/query/realtime-vitals` | `query/RealtimePanoramaQuery.vue` | `query/RealtimeVitals.vue` | ✅ |
| 查询 | `/query/realtime-environment` | `query/BasicQuery.vue` | `query/RealtimeEnvironment.vue` | ✅ |
| 分析 | `/analysis/realtime-dashboard` | `analysis/RealtimeDashboard.vue` | `analysis/AnalysisDashboard.vue`（`type=realtime`） | ✅ |
| 分析 | `/analysis/offline-dashboard` | `analysis/OfflineDashboard.vue` | `analysis/AnalysisDashboard.vue`（`type=offline`） | ✅ |
| 预警 | `/warning/rules` | `warning/RuleSettings.vue` | `warning/WarningRules.vue` | ✅ |
| 预警 | `/warning/history` | `warning/HistoryWarnings.vue` | `warning/WarningHistory.vue` | ✅ |
| 基础 | `/basic/room-management` | `basic/RoomManage.vue` | `basic/RoomManagement.vue` | ✅ |
| 基础 | `/basic/bed-management` | `basic/BedManage.vue` | `basic/BedManagement.vue` | ✅ |
| 基础 | `/basic/elder-management` | `basic/ElderManage.vue` | `basic/ElderManagement.vue` | ✅ |
| 基础 | `/basic/staff-management` | `basic/Staff.vue` | `basic/StaffManagement.vue` | ✅ |
| 设备 | `/device/wearables` | `device/BraceletManage.vue` | `device/Wearables.vue` | ✅ |
| 设备 | `/device/environment-sensors` | `device/EnvironmentDeviceManage.vue` | `device/EnvironmentSensors.vue` | ✅ |
| 设备 | `/device/location-sensors` | `device/AoaDeviceManage.vue` | `device/LocationSensors.vue` | ✅ |
| 设备 | `/device/fall-detection` | `device/RadarDeviceManage.vue` | `device/FallDetection.vue` | ✅ |
| 设备 | `/device/bindings` | `device/BluetoothGatewayManage.vue` | `device/BluetoothGateways.vue` | ✅ |
| 设置 | `/settings/users` | `settings/Users.vue` | `settings/Users.vue` | ✅ |
| 设置 | `/settings/roles` | `settings/Roles.vue` | `settings/Roles.vue` | ✅ |
| 设置 | `/settings/permissions` | `settings/Permissions.vue` | `settings/Permissions.vue` | ✅ |
| 设置 | `/settings/audit-login` | `settings/LoginAudit.vue` | `settings/AuditLogin.vue` | ✅ |
| 设置 | `/settings/audit-operations` | `settings/OperationAudit.vue` | `settings/AuditOperations.vue` | ✅ |

> 注：旧项目 `query/nothing/实时全景查询API接口文档.md` 是文档不是页面，不计入。
>
> 注：新 UI 额外新增 `/profile` 个人中心页（顶栏「个人中心」入口，`GET/PUT /auth/me`），原项目无对应页面，属新增能力，不计入 1:1 对照。

---

## 三、弹窗 / 子组件对照（旧专用弹窗 → 新去向）

旧项目把弹窗散落在各页 `components/` 子目录；新项目收敛进 `components/common/` 或页面内联实现。

### 基础信息（旧 `views/basic/components/`）

| 旧弹窗 | 新去向 | 状态 |
| --- | --- | --- |
| `BedDialog` / `RoomDialog` / `ElderDialog` / `StaffDialog` | 通用 `components/common/FormDialog.vue` | ✅ |
| `BedDetailDialog` / `ElderDetailDialog` / `StaffDetailDialog` | `FormDialog` 只读模式（`mode='view'` + `:readonly`） | ✅ |
| `RoomDetailDialog` | `RoomManagement.vue` 内置 `el-descriptions` 详情弹窗 | ✅ |
| `BatchGenerateDialog` | `components/common/BatchGenerateDialog.vue` | ✅ |
| `ImportDialog` | `components/common/ImportDialog.vue` | ✅ |
| `ImportResultDialog` | **合并进** `components/common/ImportDialog.vue`（结果 + 失败明细） | ✅ |

### 设备信息（旧 `views/device/components/`）

| 旧弹窗 | 新去向 | 状态 |
| --- | --- | --- |
| `WearableDialog` | `Wearables.vue` 内表单弹窗 | ✅ |
| `WearableBindUserDialog`（手环→使用人） | `Wearables.vue` 绑定/解绑 | ✅ |
| `BindRoomDialog` / `AoaBindRoomDialog`（设备→房间） | 统一为 `components/common/BindRoomDialog.vue` | ✅ |
| `EnvironmentSensorDialog` / `RadarDeviceDialog` | `DeviceResourcePage.vue` + `FormDialog` | ✅ |

### 工作台（旧 `views/workbench/`）

| 旧弹窗 | 新去向 | 状态 |
| --- | --- | --- |
| `AlarmHandleDialog` | `views/workbench/components/HandleAlarmDialog.vue` | ✅ |

### 新项目额外增强（旧项目没有的能力）

`components/common/` 下新增：`DataTable`、`FilterBar`、`StatsCards`（通用表格/筛选/统计基建）、`TrendDialog`（echarts 趋势）、`TrackDialog`（Leaflet 轨迹回放弹窗）、`PagePlaceholder`；`components/panorama/` 下新增 `PanoramaMap`（OpenLayers 楼层平面图 + 房间状态卡 + Three.js 3D 人物 + 轨迹回放）与 `RoomCard`/`PersonCard`/`MetricBubble`。

---

## 四、疑点核查（曾怀疑缺失的两类弹窗）

### 疑点 1：详情查看弹窗 → ✅ 已实现

| 页面 | 实现方式 | 证据（文件:行） |
| --- | --- | --- |
| 工作人员 | `FormDialog` 只读 | `StaffManagement.vue:207`（查看按钮）、`:216`（标题三态）、`:220`（`:readonly`） |
| 床位 | `FormDialog` 只读 | `BedManagement.vue:43`（标题三态）、`:165`（查看按钮）、`:178`（`:readonly`） |
| 老人 | `FormDialog` 只读 | `ElderManagement.vue:68`（标题三态）、`:265`（查看按钮）、`:278`（`:readonly`） |
| 房间 | 独立 `el-descriptions` 只读详情弹窗 | `RoomManagement.vue:199`（`detailDlg`）、`:237-238`（打开）、`:441-469`（详情渲染） |

### 疑点 2：导入结果对话框 → ✅ 已实现（合并）

旧 `views/basic/components/ImportResultDialog.vue`（317 行：成功/失败统计卡片 + 失败明细）功能，已合并进通用 `components/common/ImportDialog.vue`：

- 职责注释：`模板说明 + 下载模板 + 选择文件上传 + 导入结果`（`ImportDialog.vue:2`）
- 结果状态 `result = { total, success, failed, errors }`（`:24`、`:71-78`）
- `el-result` 展示"共 X 条，成功 Y 条，失败 Z 条"（`:133-137`）
- `el-table` 列出失败明细 `result.errors`（`:138-147`）

各导入页均已传入真实导入函数与模板函数：

| 页面 | `import-fn` | `template-fn` | 证据 |
| --- | --- | --- | --- |
| 工作人员 | `staffApi.import` | `staffApi.template` | `StaffManagement.vue:226-231` |
| 老人 | `elderApi.import` | `elderApi.template` | `ElderManagement.vue:285-290` |
| 房间 | `roomApi.importRooms` | `roomApi.downloadRoomTemplate` | `RoomManagement.vue:473-478` |

> 床位页新旧均无导入功能（仅"批量生成/添加"），属预期一致，非缺失。

---

## 五、架构性差异说明（非缺失）

1. **分析双看板合并**：旧 `RealtimeDashboard.vue` + `OfflineDashboard.vue` 两文件 → 新 `AnalysisDashboard.vue` 单组件，靠路由 `props.type`（`realtime`/`offline`）区分。
2. **设备页抽公共组件**：新项目 `EnvironmentSensors`/`FallDetection`/`LocationSensors`/`BluetoothGateways` 各仅 13 行，是薄包装，统一复用 `DeviceResourcePage.vue`（含增删改/绑定/导入）；仅 `Wearables.vue`（698 行）独立实现。
3. **弹窗收敛**：旧 17 个专用弹窗 → 新 `components/common/` 通用组件（`FormDialog`/`DataTable`/`FilterBar`/`ImportDialog`/`BatchGenerateDialog`/`BindRoomDialog` 等）。

---

## 六、唯一可记差异（呈现风格，非功能缺失）

旧 `ImportResultDialog`（317 行）用**大数字统计卡片** + "恭喜！所有记录都已成功导入！"等丰富文案；新版用 `el-result` + `el-table`，更简洁克制。若产品希望保留旧版那种更醒目的导入结果视觉，可在 `ImportDialog.vue` 的结果区做样式增强——但这是视觉取舍，不影响功能完整性。

---

## 七、附带发现：迁移清单状态需同步

`MIGRATION_GAP_CHECKLIST.md`（更新于 2026-05-30）"完成状态表"第 8 项"只读详情视图"标注为 **◐ 部分**，备注"老人/房间/床位暂未补"。但本次（2026-06-01）核查代码现状显示：**老人、房间、床位三类只读详情均已实现**（见第四节证据）。即文档滞后于代码，建议把第 8 项更新为 **✅ 完成**。
