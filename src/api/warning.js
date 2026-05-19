import request from './request'

export function fetchWarningRules() {
  return request.get('/api/warning/rules')
}

export function saveWarningRules(payload) {
  return request.put('/api/warning/rules', payload)
}

export function resetWarningRules() {
  return request.post('/api/warning/rules/reset')
}

export function toggleWarningRule(id, enabled) {
  return request.put(`/api/warning/rules/${id}/toggle`, { enabled })
}

export function fetchWarningHistory(params) {
  return request.get('/api/warning/history', params)
}

export function resolveWarning(id, payload) {
  return request.put(`/api/warning/history/${id}/resolve`, payload)
}

export function removeWarningHistory(id) {
  return request.delete(`/api/warning/history/${id}`)
}

export const warningApi = {
  listRules: fetchWarningRules,
  saveRules: saveWarningRules,
  resetRules: resetWarningRules,
  toggleRule: toggleWarningRule,
  listHistory: fetchWarningHistory,
  resolveHistory: resolveWarning,
  removeHistory: removeWarningHistory,
}
