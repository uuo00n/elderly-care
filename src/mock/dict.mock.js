// 通用字典 mock：楼栋/楼层/部门/职位/护理等级/性别/告警级别/在线状态/绑定状态

const buildings = [
  { value: 'A', label: 'A 栋' },
  { value: 'B', label: 'B 栋' },
  { value: 'C', label: 'C 栋' },
  { value: 'D', label: 'D 栋' },
  { value: 'E', label: 'E 栋' },
]

const floors = [
  { value: 1, label: '1 楼' },
  { value: 2, label: '2 楼' },
  { value: 3, label: '3 楼' },
  { value: 4, label: '4 楼' },
  { value: 5, label: '5 楼' },
]

const departments = [
  { value: 'nursing', label: '护理部' },
  { value: 'medical', label: '医务部' },
  { value: 'logistics', label: '后勤部' },
  { value: 'admin', label: '行政部' },
  { value: 'security', label: '安保部' },
]

const positions = [
  { value: 'director', label: '主任' },
  { value: 'head_nurse', label: '护士长' },
  { value: 'nurse', label: '护士' },
  { value: 'aide', label: '护理员' },
  { value: 'doctor', label: '医生' },
  { value: 'guard', label: '保安' },
]

const careLevels = [
  { value: 'self', label: '自理' },
  { value: 'half', label: '半自理' },
  { value: 'full', label: '完全照护' },
  { value: 'special', label: '特殊照护' },
]

const genders = [
  { value: 'male', label: '男' },
  { value: 'female', label: '女' },
]

const alarmLevels = [
  { value: 'high', label: '高危', color: '#ff3b4a' },
  { value: 'medium', label: '中危', color: '#fc7d28' },
  { value: 'low', label: '低危', color: '#1ec997' },
]

const onlineStatus = [
  { value: 'online', label: '在线', color: '#1ec997' },
  { value: 'offline', label: '离线', color: '#ff3b4a' },
]

const bindStatus = [
  { value: 'bound', label: '已绑定', color: '#2f54eb' },
  { value: 'unbound', label: '未绑定', color: '#677280' },
]

const dicts = {
  building: buildings,
  floor: floors,
  department: departments,
  position: positions,
  careLevel: careLevels,
  gender: genders,
  alarmLevel: alarmLevels,
  onlineStatus,
  bindStatus,
}

export function register(registerMocks) {
  registerMocks('GET', {
    '/api/dict/:name': async ({ pathParams }) => {
      const name = pathParams?.name
      return dicts[name] || []
    },
  })
}
