import request from './request'
import { clean, downloadConfig, normalizePage, pageParams } from './backend'

function genderToBackend(value) {
  if (value === 'male') return 'M'
  if (value === 'female') return 'F'
  return value
}

function genderToView(value) {
  if (value === 'M') return 'male'
  if (value === 'F') return 'female'
  return value
}

function mapElder(row = {}) {
  return {
    ...row,
    id: row.elderId,
    name: row.elderName,
    gender: genderToView(row.gender),
    phone: row.phone || row.phoneNumber,
    floorInfo: row.buildingInfo,
    roomInfo: row.roomInfo,
    emergencyName: row.emergencyContact,
    emergencyPhone: row.emergencyContactPhone || row.emergencyPhone,
    careLevel: row.grade || row.careLevel,
  }
}

async function resolveBed(payload = {}) {
  if (payload.bedId || payload.roomId || payload.buildingId) return payload
  const rooms = await request.get('/rooms/list')
  const roomNo = `${payload.roomNo || payload.roomNumber || ''}`.replace(/室$/, '')
  const room = (rooms || []).find((item) => (
    (!payload.floor || Number(item.floorNumber) === Number(payload.floor))
    && `${item.roomNumber}`.replace(/室$/, '') === roomNo
  ))
  return { ...payload, roomId: room?.roomId, buildingId: room?.buildingId }
}

export async function fetchElderList(params = {}) {
  const res = await request.get('/person', pageParams({
    buildingName: params.buildingName || params.buildingCode,
    floor: params.floor,
    roomName: params.roomName || params.roomNo,
    elderName: params.elderName || params.name,
    page: params.page,
    pageSize: params.pageSize,
  }))
  return normalizePage(res, mapElder)
}

export async function fetchElderStats() {
  const res = await fetchElderList({ page: 1, pageSize: 1 })
  return { total: res.total, active: res.total }
}

export function fetchElderDetail(id) {
  return request.get('/person', { elderId: id }).then((res) => mapElder(res?.records?.[0] || res))
}

export async function createElder(payload) {
  const resolved = await resolveBed(payload)
  return request.post('/person', clean({
    bedId: resolved.bedId,
    roomId: resolved.roomId,
    buildingId: resolved.buildingId,
    elderName: payload.elderName || payload.name,
    idCard: payload.idCard,
    gender: genderToBackend(payload.gender),
    age: payload.age,
    phoneNumber: payload.phoneNumber || payload.phone,
    emergencyContact: payload.emergencyContact || payload.emergencyName,
    emergencyPhone: payload.emergencyPhone,
    admissionDate: payload.admissionDate,
    careLevel: payload.careLevel,
  }))
}

export async function updateElder(payload) {
  const resolved = await resolveBed(payload)
  return request.post('/person/edit', clean({
    elderId: payload.elderId || payload.id,
    bedId: resolved.bedId,
    roomId: resolved.roomId,
    buildingId: resolved.buildingId,
    elderName: payload.elderName || payload.name,
    idCard: payload.idCard,
    gender: genderToBackend(payload.gender),
    age: payload.age,
    phoneNumber: payload.phoneNumber || payload.phone,
    emergencyContact: payload.emergencyContact || payload.emergencyName,
    emergencyPhone: payload.emergencyPhone,
    admissionDate: payload.admissionDate,
    careLevel: payload.careLevel,
  }))
}

export function removeElder(id) {
  return request.delete(`/person/${id}`)
}

export function importElders(formData) {
  return request.post('/person/import', formData)
}

export function exportElders() {
  return request.get('/person/export', undefined, downloadConfig('elders.xlsx'))
}

export function downloadElderTemplate() {
  return request.get('/person/template', undefined, downloadConfig('elders-template.xlsx'))
}

export const elderApi = {
  list: fetchElderList,
  create: createElder,
  update: updateElder,
  remove: removeElder,
  import: importElders,
  export: exportElders,
  template: downloadElderTemplate,
}
