import request from './request'
import { clean, downloadConfig, normalizePage, pageParams } from './backend'

function mapBuilding(row = {}) {
  return {
    ...row,
    id: row.buildingId,
    code: row.buildingCode,
    name: row.buildingName || row.buildingCode,
    maxFloor: row.totalFloors || 1,
    area: row.buildingType || '',
  }
}

function mapRoom(row = {}) {
  const roomNo = row.roomNumber || row.roomNo || ''
  return {
    ...row,
    id: row.roomId,
    buildingCode: row.buildingCode,
    floor: row.floorNumber,
    roomNo,
    label: `${roomNo}`.endsWith('室') ? roomNo : `${roomNo}室`,
  }
}

async function resolveBuildingId(value) {
  if (!value) return value
  const buildings = await fetchBuildings()
  return buildings.find((item) => item.buildingId === value || item.code === value || item.name === value)?.buildingId || value
}

export async function fetchBuildings(params = {}) {
  const data = await request.get('/building/list', clean({ buildingCode: params.buildingCode || params.code }))
  return (data || []).map(mapBuilding)
}

export function fetchBuildingPage(params) {
  return request.get('/building/page', pageParams(params)).then((res) => normalizePage(res, mapBuilding))
}

export function createBuilding(payload) {
  return request.post('/building', clean({
    buildingName: payload.buildingName || payload.name || payload.code,
    buildingCode: payload.buildingCode || payload.code,
    buildingType: payload.buildingType || payload.area,
    totalFloors: Number(payload.totalFloors || payload.maxFloor || 1),
    constructionYear: payload.constructionYear,
    elevatorCount: payload.elevatorCount,
    facilities: payload.facilities,
    description: payload.description,
    status: payload.status ?? 0,
  }))
}

export function updateBuilding(payload) {
  return request.put('/building', clean({
    buildingId: payload.buildingId || payload.id,
    buildingName: payload.buildingName || payload.name || payload.code,
    buildingCode: payload.buildingCode || payload.code,
    buildingType: payload.buildingType || payload.area,
    totalFloors: Number(payload.totalFloors || payload.maxFloor || 1),
    status: payload.status ?? 0,
  }))
}

export async function removeBuilding(id) {
  const buildingId = await resolveBuildingId(id)
  return request.delete(`/building/${buildingId}`)
}

export async function fetchRooms(params = {}) {
  const buildingId = await resolveBuildingId(params.buildingId || params.building || params.buildingCode)
  const data = params.page
    ? await request.get('/rooms/page', pageParams({ ...params, buildingId, floorNumber: params.floorNumber || params.floor }))
    : await request.get('/rooms/list')
  if (params.page) return normalizePage(data, mapRoom)
  return (data || [])
    .filter((room) => !buildingId || room.buildingId === buildingId)
    .filter((room) => !params.floor && !params.floorNumber || Number(room.floorNumber) === Number(params.floor || params.floorNumber))
    .map(mapRoom)
}

export async function createRoom(payload) {
  const buildingId = await resolveBuildingId(payload.buildingId || payload.buildingCode)
  return request.post('/rooms', clean({
    buildingId,
    roomNumber: `${payload.roomNumber || payload.roomNo || ''}`.replace(/室$/, ''),
    floorNumber: Number(payload.floorNumber || payload.floor),
    roomType: payload.roomType || 'standard',
    areaSize: payload.areaSize,
    maxBedCount: payload.maxBedCount || 2,
    orientation: payload.orientation,
    hasWindow: payload.hasWindow,
    hasBathroom: payload.hasBathroom,
    status: payload.status ?? 0,
    description: payload.description,
  }))
}

export async function updateRoom(payload) {
  const buildingId = await resolveBuildingId(payload.buildingId || payload.buildingCode)
  return request.put('/rooms', clean({
    roomId: payload.roomId || payload.id,
    buildingId,
    roomNumber: `${payload.roomNumber || payload.roomNo || ''}`.replace(/室$/, ''),
    floorNumber: Number(payload.floorNumber || payload.floor),
    roomType: payload.roomType || 'standard',
    maxBedCount: payload.maxBedCount || 2,
    status: payload.status ?? 0,
  }))
}

export function removeRoom(id) {
  return request.delete(`/rooms/${id}`)
}

export function importRooms(formData) {
  return request.post('/rooms/import', formData)
}

export function exportRooms(params) {
  return request.get('/rooms/export', params, downloadConfig('rooms.xlsx'))
}

export function downloadRoomTemplate() {
  return request.get('/rooms/template', undefined, downloadConfig('rooms-template.xlsx'))
}

export const roomApi = {
  listBuildings: fetchBuildings,
  createBuilding,
  updateBuilding,
  removeBuilding,
  listRooms: fetchRooms,
  createRoom,
  updateRoom,
  removeRoom,
  importRooms,
  exportRooms,
  downloadRoomTemplate,
}
