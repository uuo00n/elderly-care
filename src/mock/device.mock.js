const users = [
  { id: 'elder-001', name: '邓紫薇', room: 'A 座 / 2楼', children: [
    { id: 'elder-001', name: '邓紫薇' },
    { id: 'elder-002', name: '许江' },
  ] },
  { id: 'elder-003', name: '孙发', room: 'A 座 / 3楼', children: [
    { id: 'elder-003', name: '孙发' },
    { id: 'elder-004', name: '吴德顺' },
  ] },
  { id: 'elder-005', name: '许万江', room: 'B 座 / 1楼', children: [
    { id: 'elder-005', name: '许万江' },
    { id: 'elder-006', name: '许江' },
  ] },
]

const names = ['许江', '许万江', '孙发', '吴德顺']
const powers = [86, 5, 43, 86, 86, 86, 86, 86, 86, 86, 86, 86, null, null, null]
const onlineStatus = ['online', 'offline', 'online', 'offline']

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
    userId: `elder-${pad((index % 6) + 1)}`,
    userName,
    bindTime: '2025-10-02 13:02',
    onlineStatus: onlineStatus[index % onlineStatus.length],
    power: powers[index % powers.length],
  }
}

const items = Array.from({ length: 800 }, (_, i) => makeRow(i))
let autoId = 801

function filterList(params) {
  const { userName, bindingStatus, deviceNo, sn } = params
  return items.filter((item) => {
    if (userName && !item.userName.includes(userName)) return false
    if (bindingStatus === 'bound' && !item.userId) return false
    if (bindingStatus === 'unbound' && item.userId) return false
    if (deviceNo && !item.deviceNo.includes(deviceNo)) return false
    if (sn && !item.sn.includes(sn)) return false
    return true
  })
}

export function register(registerMocks) {
  registerMocks('GET', {
    '/api/device/wearables': async ({ params }) => {
      const page = Number(params.page || 1)
      const size = Number(params.size || 15)
      const list = filterList(params)
      const start = (page - 1) * size
      return { total: list.length, items: list.slice(start, start + size), users }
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
      return row
    },
    '/api/device/wearables/:id/unbind': async ({ pathParams }) => {
      const row = items.find((item) => item.id === pathParams.id)
      if (!row) throw Object.assign(new Error('设备不存在'), { code: 404 })
      row.userId = ''
      row.userName = ''
      row.bindTime = ''
      return row
    },
  })

  registerMocks('PUT', {
    '/api/device/wearables': async ({ body }) => {
      const idx = items.findIndex((item) => item.id === body.id)
      if (idx < 0) throw Object.assign(new Error('设备不存在'), { code: 404 })
      items[idx] = { ...items[idx], ...body }
      return items[idx]
    },
  })
}
