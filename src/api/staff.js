import request from './request'
import { clean, downloadConfig, normalizePage, pageParams } from './backend'

function statusToBackend(value) {
  if (value === 'active') return 0
  if (value === 'resigned') return 1
  return value
}

function statusToView(value) {
  if (value === 0) return 'active'
  if (value === 1) return 'resigned'
  return value
}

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

function mapStaff(row = {}) {
  return {
    ...row,
    id: row.staffId,
    staffNo: row.staffId,
    name: row.staffName,
    gender: genderToView(row.gender),
    phone: row.phoneNumber,
    hireDate: row.employmentDate,
    careLevel: row.qualification,
    status: statusToView(row.status),
    remark: row.notes,
  }
}

function toStaffDto(payload = {}) {
  return clean({
    staffId: payload.staffId || payload.id,
    staffName: payload.staffName || payload.name,
    idCard: payload.idCard,
    gender: genderToBackend(payload.gender),
    age: payload.age,
    birthDate: payload.birthDate,
    phoneNumber: payload.phoneNumber || payload.phone,
    email: payload.email,
    position: payload.position,
    department: payload.department,
    qualification: payload.qualification || payload.careLevel,
    specialization: payload.specialization,
    workShift: payload.workShift,
    employmentDate: payload.employmentDate || payload.hireDate,
    employmentType: payload.employmentType,
    assignedBuildings: payload.assignedBuildings,
    assignedRooms: payload.assignedRooms,
    assignedElders: payload.assignedElders,
    emergencyContact: payload.emergencyContact,
    emergencyPhone: payload.emergencyPhone,
    status: statusToBackend(payload.status) ?? 0,
    notes: payload.notes || payload.remark,
  })
}

export function fetchStaffList(params = {}) {
  return request.get('/staff/page', pageParams({
    ...params,
    staffName: params.staffName || params.name,
    status: statusToBackend(params.status),
  })).then((res) => normalizePage(res, mapStaff))
}

export async function fetchStaffStats() {
  const res = await request.get('/staff/list', pageParams({ page: 1, pageSize: 100 }))
  const rows = (Array.isArray(res) ? res : res?.records || []).map(mapStaff)
  return {
    total: rows.length,
    active: rows.filter((row) => row.status === 'active').length,
    resigned: rows.filter((row) => row.status === 'resigned').length,
    intern: rows.filter((row) => row.status === 'intern').length,
  }
}

export function createStaff(payload) {
  return request.post('/staff', toStaffDto(payload))
}

export function updateStaff(payload) {
  return request.put('/staff', toStaffDto(payload))
}

export function removeStaff(id) {
  return request.delete(`/staff/${id}`)
}

export function importStaff(formData) {
  return request.post('/staff/import', formData)
}

export function exportStaff(params) {
  return request.get('/staff/export', params, downloadConfig('staff.xlsx'))
}

export function downloadStaffTemplate() {
  return request.get('/staff/template', undefined, downloadConfig('staff-template.xlsx'))
}

export default {
  list: fetchStaffList,
  stats: fetchStaffStats,
  create: createStaff,
  update: updateStaff,
  remove: removeStaff,
  import: importStaff,
  export: exportStaff,
  template: downloadStaffTemplate,
}
