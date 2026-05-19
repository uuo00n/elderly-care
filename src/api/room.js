import request from './request'

// 楼栋（楼幢）列表
export function fetchBuildings() {
  return request.get('/api/room/buildings')
}

export function createBuilding(payload) {
  return request.post('/api/room/buildings', payload)
}

export function removeBuilding(code) {
  return request.delete(`/api/room/buildings/${code}`)
}

// 房间列表（按楼栋）—— 返回扁平数组 [{ id, buildingCode, floor, roomNo, label }]
export function fetchRooms(params) {
  return request.get('/api/room/rooms', params)
}

// 新建房间，支持批量（count + startNo）
export function createRoom(payload) {
  return request.post('/api/room/rooms', payload)
}

export function removeRoom(id) {
  return request.delete(`/api/room/rooms/${id}`)
}

export function updateRoom(payload) {
  return request.put(`/api/room/rooms/${payload.id}`, payload)
}

export const roomApi = {
  listBuildings: fetchBuildings,
  createBuilding,
  removeBuilding,
  listRooms: fetchRooms,
  createRoom,
  updateRoom,
  removeRoom,
}
