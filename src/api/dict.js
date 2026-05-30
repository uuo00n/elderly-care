import request from './request'
import { pageParams } from './backend'

const cache = new Map()

const staticDicts = {
  gender: [
    { value: 'M', label: '男' },
    { value: 'F', label: '女' },
    { value: 'male', label: '男' },
    { value: 'female', label: '女' },
  ],
  careLevel: [
    { value: 'self', label: '自理' },
    { value: 'semi', label: '半护理' },
    { value: 'full', label: '全护理' },
    { value: 'special', label: '特护' },
  ],
  department: [
    { value: '护理部', label: '护理部' },
    { value: '医务部', label: '医务部' },
    { value: '设备部', label: '设备部' },
    { value: '运营部', label: '运营部' },
  ],
  position: [
    { value: '护士', label: '护士' },
    { value: '护理员', label: '护理员' },
    { value: '医生', label: '医生' },
    { value: '设备维护', label: '设备维护' },
    { value: '管理员', label: '管理员' },
  ],
  onlineStatus: [
    { value: 'online', label: '在线' },
    { value: 'offline', label: '离线' },
  ],
  bindStatus: [
    { value: '', label: '全部' },
    { value: 'bound', label: '已绑定' },
    { value: 'unbound', label: '未绑定' },
  ],
}

async function buildingDict() {
  const rows = await request.get('/building/list')
  return (rows || []).map((item) => ({
    value: item.buildingCode,
    label: item.buildingName || item.buildingCode,
    buildingId: item.buildingId,
    totalFloors: item.totalFloors,
  }))
}

async function floorDict() {
  const buildings = await buildingDict()
  const max = Math.max(6, ...buildings.map((item) => Number(item.totalFloors) || 0))
  return Array.from({ length: max }, (_, i) => ({ value: i + 1, label: `${i + 1}层` }))
}

async function staffDict() {
  const rows = await request.get('/staff/list', pageParams({ page: 1, pageSize: 100 }))
  return (Array.isArray(rows) ? rows : rows?.records || []).map((item) => ({
    value: item.staffId,
    label: item.staffName,
  }))
}

export async function fetchDict(name) {
  if (cache.has(name)) return cache.get(name)
  let data
  if (name === 'building') data = await buildingDict()
  else if (name === 'floor') data = await floorDict()
  else if (name === 'staff') data = await staffDict()
  else data = staticDicts[name] || []
  cache.set(name, data)
  return data
}

export async function fetchDicts(names = []) {
  const list = await Promise.all(names.map((n) => fetchDict(n)))
  return Object.fromEntries(names.map((n, i) => [n, list[i]]))
}

export function clearDictCache(name) {
  if (name) cache.delete(name)
  else cache.clear()
}
