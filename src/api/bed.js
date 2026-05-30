import request from './request'
import { clean, normalizePage, pageParams } from './backend'

async function resolveBuildingId(value) {
  if (!value) return value
  const buildings = await request.get('/building/list')
  return (buildings || []).find((item) => item.buildingId === value || item.buildingCode === value)?.buildingId || value
}

function mapBed(row = {}) {
  return {
    ...row,
    id: row.bedId,
    buildingCode: row.buildingNumber,
    buildingName: row.buildingNumber,
    floor: row.floorNumber,
    roomNo: row.roomNumber,
    bedNo: row.bedNumber,
  }
}

async function resolveRoomId(payload = {}) {
  if (payload.roomId) return payload.roomId
  const buildingId = await resolveBuildingId(payload.buildingId || payload.buildingCode)
  const rooms = await request.get('/rooms/list')
  const roomNo = `${payload.roomNumber || payload.roomNo || ''}`.replace(/室$/, '')
  return (rooms || []).find((room) => (
    (!buildingId || room.buildingId === buildingId)
    && Number(room.floorNumber) === Number(payload.floorNumber || payload.floor)
    && `${room.roomNumber}`.replace(/室$/, '') === roomNo
  ))?.roomId
}

export async function fetchBedList(params = {}) {
  const buildingId = await resolveBuildingId(params.buildingId || params.building || params.buildingCode)
  const res = await request.get('/bed/page', pageParams({
    ...params,
    buildingId,
    floorNumber: params.floorNumber || params.floor,
    roomNumber: params.roomNumber || params.roomNo,
    bedNumber: params.bedNumber || params.bedNo,
  }))
  return normalizePage(res, mapBed)
}

export async function createBed(payload) {
  const roomId = await resolveRoomId(payload)
  return request.post('/bed', clean({
    roomId,
    bedNumber: payload.bedNumber || payload.bedNo,
    bedType: payload.bedType || 'normal',
    bedSize: payload.bedSize,
    hasGuardrail: payload.hasGuardrail,
    canAdjust: payload.canAdjust,
    specialFeatures: payload.specialFeatures,
    maintenanceRecord: payload.maintenanceRecord,
    nextMaintenanceDate: payload.nextMaintenanceDate,
    purchaseDate: payload.purchaseDate,
    warrantyPeriod: payload.warrantyPeriod,
    status: payload.status ?? 0,
    notes: payload.notes || payload.remark,
  }))
}

export function updateBed(payload) {
  return request.put('/bed', clean({
    bedId: payload.bedId || payload.id,
    bedNumber: payload.bedNumber || payload.bedNo,
    bedType: payload.bedType || 'normal',
    bedSize: payload.bedSize,
    hasGuardrail: payload.hasGuardrail,
    canAdjust: payload.canAdjust,
    specialFeatures: payload.specialFeatures,
    maintenanceRecord: payload.maintenanceRecord,
    nextMaintenanceDate: payload.nextMaintenanceDate,
    purchaseDate: payload.purchaseDate,
    warrantyPeriod: payload.warrantyPeriod,
    status: payload.status ?? 0,
    notes: payload.notes || payload.remark,
  }))
}

export function removeBed(id) {
  return request.delete(`/bed/${id}`)
}

export function batchGenerateBeds(payload) {
  return request.post('/bed/batchGenerate', payload)
}

export const bedApi = {
  list: fetchBedList,
  create: createBed,
  update: updateBed,
  remove: removeBed,
  batchGenerate: batchGenerateBeds,
}
