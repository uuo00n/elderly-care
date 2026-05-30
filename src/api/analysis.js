import request from './request'

function buildDashboard(metrics = {}, system = {}, offline = {}, faults = {}) {
  const stats = [
    { label: '在线率', value: `${Math.round(metrics.onlineRate ?? system.onlineRate ?? 0)}%`, color: 'var(--brand-primary)' },
    { label: '离线设备', value: metrics.offlineCount ?? system.offlineDevices ?? 0, color: 'var(--c-text-secondary)' },
    { label: '低电量', value: metrics.lowBatteryCount ?? 0, color: 'var(--c-elder)' },
    { label: '故障数', value: metrics.faultCount ?? faults.totalFaults ?? 0, color: 'var(--c-alert)' },
  ]
  const distribution = [
    { name: '在线', value: system.onlineDevices ?? 0, color: '#2f54eb' },
    { name: '离线', value: system.offlineDevices ?? offline.totalOfflineCount ?? 0, color: '#c9cdd4' },
    { name: '故障', value: metrics.faultCount ?? faults.totalFaults ?? 0, color: '#ff3b4a' },
  ]
  return {
    stats,
    trend: {
      labels: ['当前'],
      series: [
        { name: '在线设备', data: [system.onlineDevices ?? 0] },
        { name: '离线设备', data: [system.offlineDevices ?? 0] },
      ],
    },
    distribution,
    table: {
      items: [
        {
          room: system.systemName || '系统',
          elderName: '设备概览',
          heartRate: system.onlineDevices ?? 0,
          oxygen: Math.round(metrics.onlineRate ?? system.onlineRate ?? 0),
          temperature: metrics.faultCount ?? 0,
          status: (metrics.faultCount ?? 0) > 0 ? 'warning' : 'normal',
          updatedAt: system.timestamp ? new Date(system.timestamp).toLocaleString() : '',
          period: '当前',
          warningCount: metrics.faultCount ?? 0,
          avgHeartRate: system.onlineDevices ?? 0,
          avgOxygen: Math.round(metrics.onlineRate ?? system.onlineRate ?? 0),
          activeHours: Math.round((system.uptimeSeconds ?? 0) / 3600),
          riskLevel: (metrics.faultCount ?? 0) > 0 ? '中' : '低',
        },
      ],
      total: 1,
    },
  }
}

async function fetchDashboard() {
  const [system, offline, faults, metrics] = await Promise.all([
    request.get('/dashboard/system-status'),
    request.get('/dashboard/offline-distribution'),
    request.get('/dashboard/fault-by-type'),
    request.get('/dashboard/device-metrics'),
  ])
  return buildDashboard(metrics, system, offline, faults)
}

export const analysisApi = {
  realtime: fetchDashboard,
  offline: fetchDashboard,
}
