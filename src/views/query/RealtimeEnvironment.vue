<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { fetchDicts } from '@/api/dict'
import { queryApi } from '@/api/query'

const loading = ref(false)
const dicts = ref({ building: [], floor: [] })
const rows = ref([])
const total = ref(0)
const filters = reactive({ building: 'A', floor: 1, room: 102, name: '张三' })
const pagination = reactive({ page: 1, size: 15 })
const trend = reactive({ visible: false, loading: false, data: null, row: null, grain: '小时', range: ['2026-02-03 00:00:00', '2026-02-03 00:00:00'] })

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pagination.size)))
const pageItems = computed(() => {
  const pages = totalPages.value
  const current = pagination.page
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const items = [1]
  if (current > 3) items.push('...')
  const start = Math.max(2, current - 1)
  const end = Math.min(pages - 1, current + 1)
  for (let p = start; p <= end; p += 1) items.push(p)
  if (current < pages - 2) items.push('...')
  items.push(pages)
  return items
})

async function loadDicts() {
  const res = await fetchDicts(['building', 'floor'])
  dicts.value = { building: res.building || [], floor: res.floor || [] }
}

async function load() {
  loading.value = true
  try {
    const res = await queryApi.realtimeList({ ...filters, page: pagination.page, size: pagination.size })
    rows.value = res.items || []
    total.value = res.total || 0
  } finally {
    loading.value = false
  }
}

function search() {
  pagination.page = 1
  load()
}

function reset() {
  filters.building = 'A'
  filters.floor = 1
  filters.room = 102
  filters.name = '张三'
  search()
}

function changePage(page) {
  if (page < 1 || page > totalPages.value) return
  pagination.page = page
  load()
}

async function removeRow(row) {
  await queryApi.removeRealtime(row.id)
  if (rows.value.length === 1 && pagination.page > 1) pagination.page -= 1
  load()
}

async function openTrend(row) {
  trend.visible = true
  trend.loading = true
  trend.row = row
  try {
    trend.data = await queryApi.trend({ id: row.id, name: row.name, grain: trend.grain, range: trend.range })
  } finally {
    trend.loading = false
  }
}

const chartPoints = computed(() => {
  const data = trend.data || { systolic: [], diastolic: [] }
  return {
    systolic: makePoints(data.systolic),
    diastolic: makePoints(data.diastolic),
  }
})

function makePoints(values) {
  const max = 250
  const min = 0
  return values.map((value, index) => {
    const x = 56 + index * 111
    const y = 196 - ((value - min) / (max - min)) * 178
    return `${x},${y}`
  }).join(' ')
}

watch(() => pagination.size, search)

onMounted(async () => {
  await loadDicts()
  await load()
})
</script>

<template>
  <div class="query-page">
    <section class="query-card" v-loading="loading">
      <div class="filter-row list-filter">
        <label>
          <span>楼栋</span>
          <select v-model="filters.building">
            <option v-for="item in dicts.building" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
        </label>
        <label>
          <span>楼层</span>
          <select v-model="filters.floor">
            <option v-for="item in dicts.floor" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
        </label>
        <label>
          <span>房间</span>
          <select v-model="filters.room">
            <option :value="102">102</option>
            <option :value="103">103</option>
            <option :value="104">104</option>
          </select>
        </label>
        <label>
          <span>姓名</span>
          <select v-model="filters.name">
            <option value="张三">张三</option>
            <option value="许江">许江</option>
            <option value="许万江">许万江</option>
            <option value="孙发">孙发</option>
            <option value="吴德顺">吴德顺</option>
          </select>
        </label>
        <button class="primary-btn" @click="search">查询</button>
        <button class="plain-btn" @click="reset">重置</button>
      </div>

      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th class="seq">序号</th>
              <th>楼层信息</th>
              <th>房间信息</th>
              <th>人员名称</th>
              <th>性别</th>
              <th>年龄</th>
              <th>血压</th>
              <th>血氧</th>
              <th>心率</th>
              <th>行动轨迹</th>
              <th>室内温度</th>
              <th>室内湿度</th>
              <th>二氧化碳浓度</th>
              <th>甲醛浓度</th>
              <th class="operate">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, index) in rows" :key="row.id">
              <td class="seq">{{ (pagination.page - 1) * pagination.size + index + 1 }}</td>
              <td>{{ row.floorInfo }}</td>
              <td>{{ row.roomInfo }}</td>
              <td>{{ row.name }}</td>
              <td>{{ row.gender }}</td>
              <td>{{ row.age }}</td>
              <td><button class="link" @click="openTrend(row)">{{ row.bloodPressure }}</button></td>
              <td class="metric">{{ row.oxygen }}</td>
              <td class="metric">{{ row.pulse }}</td>
              <td><button class="link">点击查看</button></td>
              <td class="metric">{{ row.temperature }}</td>
              <td class="metric">{{ row.humidity }}</td>
              <td class="metric">{{ row.co2 }}</td>
              <td class="metric">{{ row.formaldehyde }}</td>
              <td class="operate"><button class="danger-link" @click="removeRow(row)">删除</button></td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="pager">
        <div class="page-size">每页 <select v-model="pagination.size"><option :value="15">15</option><option :value="20">20</option></select> 条</div>
        <span class="total">共 {{ total }} 条</span>
        <div class="page-list">
          <button :disabled="pagination.page === 1" @click="changePage(pagination.page - 1)">‹</button>
          <button
            v-for="item in pageItems"
            :key="item"
            :class="{ active: item === pagination.page }"
            :disabled="item === '...'"
            @click="typeof item === 'number' && changePage(item)"
          >{{ item }}</button>
          <button :disabled="pagination.page === totalPages" @click="changePage(pagination.page + 1)">›</button>
          <span>前往</span>
          <input :value="pagination.page" @change="changePage(Number($event.target.value) || 1)">
          <span>页</span>
        </div>
      </div>
    </section>

    <div v-if="trend.visible" class="modal-mask" @click.self="trend.visible = false">
      <div class="trend-modal" v-loading="trend.loading">
        <header>
          <h3>血压趋势分析</h3>
          <button @click="trend.visible = false">×</button>
        </header>
        <div class="trend-filter">
          <label><span>时间粒度</span><select v-model="trend.grain"><option value="小时">小时</option></select></label>
          <label class="time"><span>时间</span><input :value="`${trend.range[0]}  →  ${trend.range[1]}`" readonly></label>
          <button class="primary-btn" @click="openTrend(trend.row)">查询</button>
        </div>
        <div class="chart-legend">
          <i class="blue"></i>舒张压 <i class="green"></i>收缩压
        </div>
        <svg class="trend-chart" viewBox="0 0 699 225" aria-label="血压趋势图">
          <g class="grid">
            <line v-for="y in [18,54,90,126,162,196]" :key="y" x1="30" :y1="y" x2="699" :y2="y" />
          </g>
          <g class="axis-text">
            <text x="0" y="22">250</text><text x="0" y="58">200</text><text x="0" y="94">150</text>
            <text x="0" y="130">100</text><text x="7" y="166">50</text><text x="14" y="202">0</text>
            <text v-for="(m, i) in (trend.data?.labels || [])" :key="m" :x="70 + i * 111" y="218">{{ m }}</text>
          </g>
          <polyline :points="chartPoints.systolic" fill="none" stroke="#1f78ff" stroke-width="1.5" />
          <polyline :points="chartPoints.diastolic" fill="none" stroke="#00bc8b" stroke-width="1.5" />
          <g>
            <circle v-for="p in chartPoints.systolic.split(' ')" :key="`s-${p}`" :cx="p.split(',')[0]" :cy="p.split(',')[1]" r="2.5" fill="#fff" stroke="#1f78ff" />
            <circle v-for="p in chartPoints.diastolic.split(' ')" :key="`d-${p}`" :cx="p.split(',')[0]" :cy="p.split(',')[1]" r="2.5" fill="#fff" stroke="#00bc8b" />
          </g>
        </svg>
        <table class="trend-table">
          <thead>
            <tr><th></th><th v-for="m in (trend.data?.labels || [])" :key="m">{{ m }}</th></tr>
          </thead>
          <tbody>
            <tr><td>舒张压</td><td v-for="(v, i) in (trend.data?.table?.systolic || [])" :key="i">{{ v }}</td></tr>
            <tr><td>收缩压</td><td v-for="(v, i) in (trend.data?.table?.diastolic || [])" :key="i">{{ v }}</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.query-page {
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 32px);
  margin: 4px;
}
.query-card {
  min-height: calc(100vh - var(--h-header) - var(--h-tabs) - 40px);
  background: #fff;
  border-radius: 10px;
  padding: 20px;
}
.filter-row {
  display: grid;
  align-items: center;
  column-gap: 10px;
}
.list-filter {
  grid-template-columns: 238px 1fr 238px 1fr 238px 1fr 238px 1fr 60px 60px;
}
label {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #364560;
  font-size: 14px;
}
label span {
  width: 28px;
  text-align: right;
}
select,
input {
  width: 200px;
  height: 32px;
  border: 1px solid #d9dee8;
  border-radius: 2px;
  color: #364560;
  background: #fff;
  outline: none;
}
button {
  height: 32px;
  border-radius: 2px;
  border: 0;
  cursor: pointer;
}
.primary-btn {
  width: 60px;
  color: #fff;
  background: #2f54eb;
}
.plain-btn {
  width: 60px;
  color: #364560;
  background: #fff;
  border: 1px solid #b9c2cb;
}
.table-wrap {
  margin-top: 16px;
  overflow: auto;
}
table {
  width: 100%;
  border-collapse: collapse;
  color: #364560;
  font-size: 14px;
}
th,
td {
  height: 49px;
  border-bottom: 1px solid #e5e6eb;
  text-align: center;
  white-space: nowrap;
}
th {
  color: #1e273a;
  font-weight: 600;
  background: #fff;
}
.seq,
.operate {
  width: 50px;
}
.metric {
  color: #364560;
}
.link,
.danger-link {
  background: transparent;
  border: 0;
  padding: 0;
  color: #2f54eb;
}
.danger-link {
  color: #ff3b4a;
}
.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 54px;
  margin-top: 10px;
  color: #364560;
}
.page-list {
  display: flex;
  align-items: center;
  gap: 8px;
}
.page-list button {
  width: 32px;
  background: #fff;
  border: 1px solid #d9dee8;
}
.page-list .active {
  background: #2f54eb;
  color: #fff;
  border-color: #2f54eb;
}
.trend-modal {
  width: 760px;
  padding: 20px;
  background: #fff;
}
</style>
