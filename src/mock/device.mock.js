const users = [
  { id: 'elder-001', name: '邓紫薇', room: '老人 / A 座 / 2楼', children: [
    { id: 'elder-001', name: '邓紫薇' },
    { id: 'elder-002', name: '许江' },
  ] },
  { id: 'elder-003', name: '孙发', room: '老人 / A 座 / 3楼', children: [
    { id: 'elder-003', name: '孙发' },
    { id: 'elder-004', name: '吴德顺' },
  ] },
  { id: 'elder-005', name: '许万江', room: '老人 / B 座 / 1楼', children: [
    { id: 'elder-005', name: '许万江' },
    { id: 'elder-006', name: '许江' },
  ] },
]

const names = ['许江', '许万江', '孙发', '吴德顺']
const powers = [86, 5, 43, 86, 86, 86, 86, 86, 86, 86, 86, 86, null, null, null]
const onlineStatus = ['online', 'offline', 'online', 'offline']
const bindStatus = ['bound', 'unbound', 'bound', 'unbound']

function pad(n) {
  return String(n).padStart(2, '0')
}

function makeRow(index) {
  const i = index + 1
  const userName = names[index % names.length]
  return {
    id: `wearable-${pad(i)}`,
    deviceNo: 'hw098282913',
    sn: 'hw098282913',
    model: 'HW - 102',
    purchaseDate: '2025-10-02',
    userId: bindStatus[index % bindStatus.length] === 'bound' ? `elder-${pad((index % 6) + 1)}` : '',
    userName: bindStatus[index % bindStatus.length] === 'bound' ? userName : '',
    bindTime: bindStatus[index % bindStatus.length] === 'bound' ? '2025-10-02 13:02' : '',
    onlineStatus: onlineStatus[index % onlineStatus.length],
    power: powers[index % powers.length],
    bindStatus: bindStatus[index % bindStatus.length],
  }
}

const items = Array.from({ length: 800 }, (_, i) => makeRow(i))
let autoId = 801

const resourceMeta = {
  'environment-sensors': { prefix: 'ENV', name: '环境监测', model: 'EM - 204', metric: '温湿度 / CO₂ / PM2.5' },
  'fall-detection': { prefix: 'RAD', name: '跌倒雷达', model: 'RD - 301', metric: '跌倒 / 离床 / 久坐' },
  'location-sensors': { prefix: 'AOA', name: '定位基站', model: 'AOA - 108', metric: '蓝牙 AOA 定位' },
  bindings: { prefix: 'GW', name: '蓝牙网关', model: 'GW - 206', metric: '蓝牙网关接入' },
}

const resourceStore = Object.fromEntries(Object.entries(resourceMeta).map(([key, meta]) => [
  key,
  Array.from({ length: 80 }, (_, i) => ({
    id: `${key}-${i + 1}`,
    deviceNo: `${meta.prefix}${String(98282913 + i).padStart(8, '0')}`,
    sn: `${meta.prefix}-SN-${String(10000 + i)}`,
    model: meta.model,
    deviceName: `${meta.name}${String((i % 16) + 1).padStart(2, '0')}`,
    location: ['A1-101', 'A1-102', 'B1-201', 'C2-207'][i % 4],
    installDate: `2025-10-${String((i % 27) + 1).padStart(2, '0')}`,
    onlineStatus: onlineStatus[i % onlineStatus.length],
    battery: key === 'bindings' ? null : powers[i % powers.length],
    metric: meta.metric,
    remark: i % 3 === 0 ? '重点房间设备' : '',
  })),
]))

let resourceAutoId = 1000

function filterList(params) {
  const { userName, bindingStatus, deviceNo, sn } = params
  return items.filter((item) => {
    if (userName && !item.userName.includes(userName)) return false
    if (bindingStatus === 'bound' && item.bindStatus !== 'bound') return false
    if (bindingStatus === 'unbound' && item.bindStatus !== 'unbound') return false
    if (deviceNo && !item.deviceNo.includes(deviceNo)) return false
    if (sn && !item.sn.includes(sn)) return false
    return true
  })
}

function cloneUsers() {
  return users.map((group) => ({
    ...group,
    children: group.children.map((child) => ({ ...child })),
  }))
}

export function register(registerMocks) {
  registerMocks('GET', {
    '/api/device/wearables': async ({ params }) => {
      const page = Number(params.page || 1)
      const size = Number(params.size || 15)
      const list = filterList(params)
      const start = (page - 1) * size
      return { total: list.length, items: list.slice(start, start + size), users: cloneUsers() }
    },
    '/api/device/:type': async ({ params, pathParams }) => {
      const type = pathParams.type
      const source = resourceStore[type] || []
      const page = Number(params.page || 1)
      const size = Number(params.size || 10)
      const filtered = source.filter((item) => {
        if (params.deviceNo && !item.deviceNo.includes(params.deviceNo)) return false
        if (params.location && !item.location.includes(params.location)) return false
        if (params.onlineStatus && item.onlineStatus !== params.onlineStatus) return false
        return true
      })
      const start = (page - 1) * size
      return { total: filtered.length, items: filtered.slice(start, start + size) }
    },
    '/api/device/:type/export': async ({ params, pathParams }) => {
      const source = resourceStore[pathParams.type] || []
      const filtered = source.filter((item) => {
        if (params.deviceNo && !item.deviceNo.includes(params.deviceNo)) return false
        if (params.location && !item.location.includes(params.location)) return false
        if (params.onlineStatus && item.onlineStatus !== params.onlineStatus) return false
        return true
      })
      return { exported: filtered.length, fileName: `${pathParams.type}-devices.xlsx` }
    },
  })

  registerMocks('POST', {
    '/api/device/wearables': async ({ body }) => {
      const row = {
        id: `wearable-${pad(autoId++)}`,
        deviceNo: body.deviceNo || 'hw098282913',
        sn: body.sn || body.deviceNo || 'hw098282913',
        model: body.model || 'HW - 102',
        purchaseDate: body.purchaseDate || '2025-10-02',
        userId: '',
        userName: '',
        bindTime: '',
        onlineStatus: body.onlineStatus || 'online',
        power: body.power ?? 86,
        bindStatus: 'unbound',
      }
      items.unshift(row)
      return row
    },
    '/api/device/wearables/:id/bind': async ({ pathParams, body }) => {
      const row = items.find((item) => item.id === pathParams.id)
      if (!row) throw Object.assign(new Error('设备不存在'), { code: 404 })
      row.userId = body.userId
      row.userName = body.userName
      row.bindTime = '2025-10-02 13:02'
      row.bindStatus = 'bound'
      return row
    },
    '/api/device/wearables/:id/unbind': async ({ pathParams }) => {
      const row = items.find((item) => item.id === pathParams.id)
      if (!row) throw Object.assign(new Error('设备不存在'), { code: 404 })
      row.userId = ''
      row.userName = ''
      row.bindTime = ''
      row.bindStatus = 'unbound'
      return row
    },
    '/api/device/:type': async ({ body, pathParams }) => {
      const type = pathParams.type
      const meta = resourceMeta[type] || resourceMeta['environment-sensors']
      const row = {
        id: `${type}-${resourceAutoId++}`,
        deviceNo: body.deviceNo || `${meta.prefix}${resourceAutoId}`,
        sn: body.sn || `${meta.prefix}-SN-${resourceAutoId}`,
        model: body.model || meta.model,
        deviceName: body.deviceName || `${meta.name}${resourceAutoId}`,
        location: body.location || 'A1-101',
        installDate: body.installDate || '2025-10-02',
        onlineStatus: body.onlineStatus || 'online',
        battery: body.battery ?? 86,
        metric: body.metric || meta.metric,
        remark: body.remark || '',
      }
      resourceStore[type] = resourceStore[type] || []
      resourceStore[type].unshift(row)
      return row
    },
    '/api/device/:type/batch-delete': async ({ body, pathParams }) => {
      const ids = Array.isArray(body?.ids) ? body.ids : []
      const list = resourceStore[pathParams.type] || []
      const idSet = new Set(ids)
      resourceStore[pathParams.type] = list.filter((item) => !idSet.has(item.id))
      return { removed: list.length - resourceStore[pathParams.type].length }
    },
    '/api/device/:type/import': async ({ body, pathParams }) => {
      const type = pathParams.type
      const meta = resourceMeta[type] || resourceMeta['environment-sensors']
      const count = Number(body?.count || 3)
      const created = Array.from({ length: count }, () => {
        const id = resourceAutoId++
        return {
          id: `${type}-${id}`,
          deviceNo: `${meta.prefix}${id}`,
          sn: `${meta.prefix}-SN-${id}`,
          model: meta.model,
          deviceName: `${meta.name}${id}`,
          location: 'A1-101',
          installDate: '2025-10-02',
          onlineStatus: 'online',
          battery: type === 'bindings' ? null : 86,
          metric: meta.metric,
          remark: '导入设备',
        }
      })
      resourceStore[type] = resourceStore[type] || []
      resourceStore[type].unshift(...created)
      return { imported: created.length }
    },
  })

  registerMocks('PUT', {
    '/api/device/wearables': async ({ body }) => {
      const idx = items.findIndex((item) => item.id === body.id)
      if (idx < 0) throw Object.assign(new Error('设备不存在'), { code: 404 })
      items[idx] = { ...items[idx], ...body }
      items[idx].bindStatus = items[idx].userId ? 'bound' : 'unbound'
      return items[idx]
    },
    '/api/device/:type': async ({ body, pathParams }) => {
      const list = resourceStore[pathParams.type] || []
      const idx = list.findIndex((item) => item.id === body.id)
      if (idx < 0) throw Object.assign(new Error('设备不存在'), { code: 404 })
      list[idx] = { ...list[idx], ...body }
      return list[idx]
    },
  })

  registerMocks('DELETE', {
    '/api/device/wearables/:id': async ({ pathParams }) => {
      const index = items.findIndex((item) => item.id === pathParams.id)
      if (index < 0) throw Object.assign(new Error('设备不存在'), { code: 404 })
      items.splice(index, 1)
      return { ok: true }
    },
    '/api/device/:type/:id': async ({ pathParams }) => {
      const list = resourceStore[pathParams.type] || []
      const before = list.length
      resourceStore[pathParams.type] = list.filter((item) => item.id !== pathParams.id)
      return { ok: resourceStore[pathParams.type].length < before }
    },
  })

}
