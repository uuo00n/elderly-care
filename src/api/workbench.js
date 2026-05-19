import request from './request'

export function fetchAlarms(params) {
  return request.get('/api/workbench/alarms', params)
}

export function fetchHistory(params) {
  return request.get('/api/workbench/history', params)
}

export function handleAlarm(payload) {
  return request.post('/api/workbench/handle', payload)
}

export function fetchWorkbenchStats() {
  return request.get('/api/workbench/stats')
}
