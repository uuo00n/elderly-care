<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { queryApi } from '@/api/query'

const loading = ref(false)
const rows = ref([])
const total = ref(0)
const filters = reactive({ building: 'A', floor: 1, room: 102, name: '张三' })
const pagination = reactive({ page: 1, size: 15 })
const trend = reactive({ visible: false, loading: false, data: null, row: null })

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pagination.size)))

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
  load()
}

async function openTrend(row) {
  trend.visible = true
  trend.loading = true
  trend.row = row
  try {
    trend.data = await queryApi.trend({ id: row.id, name: row.name })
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

onMounted(load)
</script>

<template>
  <div class="query-page">
    <section class="query-card" v-loading="loading">
      <div class="filter-row list-filter">
        <label>
          <span>楼栋</span>
          <select v-model="filters.building">
            <option value="A">A栋</option>
            <option value="B">B栋</option>
            <option value="C">C栋</option>
            <option value="D">D栋</option>
          </select>
        </label>
        <label>
          <span>楼层</span>
          <select v-model="filters.floor">
            <option v-for="n in 5" :key="n" :value="n">{{ n }}层</option>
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
        <div class="page-size">每页 <select v-model="pagination.size" @change="search"><option :value="15">15</option><option :value="20">20</option></select> 条</div>
        <span class="total">共 {{ total }} 条</span>
        <div class="page-list">
          <button :disabled="pagination.page === 1" @click="changePage(pagination.page - 1)">‹</button>
          <button class="active">1</button>
          <button>2</button>
          <button>3</button>
          <button>4</button>
          <button>5</button>
          <span>…</span>
          <button>23</button>
          <button @click="changePage(pagination.page + 1)">›</button>
          <span>前往</span>
          <input :value="pagination.page" @change="changePage(Number($event.target.value) || 1)">
          <span>页</span>
        </div>
      </div>
    </section>

    <div v-if="trend.visible" class="modal-mask">
      <div class="trend-modal" v-loading="trend.loading">
        <header>
          <h3>血压趋势分析</h3>
          <button @click="trend.visible = false">×</button>
        </header>
        <div class="trend-filter">
          <label><span>时间粒度</span><select><option>小时</option></select></label>
          <label class="time"><span>时间</span><input value="2026-02-03  00:00:00  →  2026-02-03  00:00:00" readonly></label>
          <button class="primary-btn">查询</button>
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
  padding: 0 10px;
  color: #364560;
  background: #fff;
  outline: none;
}
.primary-btn,
.plain-btn {
  width: 60px;
  height: 32px;
  border-radius: 2px;
  font-size: 14px;
  cursor: pointer;
}
.primary-btn {
  border: 0;
  color: #fff;
  background: #2f54eb;
}
.plain-btn {
  color: #364560;
  background: #fff;
  border: 1px solid #b9c2cb;
}
.table-wrap {
  margin-top: 20px;
  height: calc(49px * 16);
  overflow: hidden;
}
table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  color: #364560;
  font-size: 14px;
}
th {
  height: 49px;
  color: #1e273a;
  font-weight: 600;
  text-align: left;
}
td {
  height: 49px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
tbody tr:nth-child(odd) { background: #f7f8fa; }
tbody tr:nth-child(even) { background: #fff; }
.seq { width: 70px; padding-left: 20px; }
.operate { width: 86px; text-align: left; }
.metric,
.link {
  color: #2f54eb;
}
.link,
.danger-link {
  border: 0;
  padding: 0;
  background: transparent;
  font-size: 14px;
  cursor: pointer;
}
.danger-link { color: #ff3b4a; }
.pager {
  display: flex;
  align-items: center;
  height: 28px;
  margin-top: 27px;
  color: #364560;
}
.page-size {
  display: flex;
  align-items: center;
  gap: 8px;
}
.page-size select {
  width: 60px;
  height: 28px;
}
.total { margin-left: 26px; }
.page-list {
  display: flex;
  align-items: center;
  gap: 22px;
  margin-left: auto;
}
.page-list button {
  min-width: 16px;
  border: 0;
  color: #364560;
  background: transparent;
  font-size: 14px;
}
.page-list button.active { color: #2f54eb; }
.page-list input {
  width: 60px;
  height: 28px;
  text-align: center;
}
.modal-mask {
  position: fixed;
  inset: 0;
  z-index: 2000;
  background: rgba(38, 43, 51, 0.6);
}
.trend-modal {
  position: fixed;
  left: 50%;
  top: 190px;
  width: 764px;
  height: 540px;
  transform: translateX(-50%);
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 4px 8px rgba(38, 43, 51, 0.14);
  overflow: hidden;
}
.trend-modal header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 48px;
  padding: 0 20px;
  border-bottom: 1px solid #e5e6eb;
}
.trend-modal h3 {
  margin: 0;
  color: #1e273a;
  font-size: 16px;
  font-weight: 600;
}
.trend-modal header button {
  border: 0;
  background: transparent;
  color: #1e273a;
  font-size: 24px;
  cursor: pointer;
}
.trend-filter {
  display: flex;
  align-items: center;
  gap: 40px;
  height: 53px;
  padding: 10px 20px 11px;
}
.trend-filter select { width: 100px; }
.trend-filter .time input { width: 380px; }
.trend-filter .time span { width: 28px; }
.chart-legend {
  display: flex;
  justify-content: center;
  gap: 14px;
  height: 24px;
  color: #364560;
  font-size: 12px;
}
.chart-legend i {
  width: 14px;
  height: 8px;
  margin-top: 4px;
  border-top: 2px solid currentColor;
}
.chart-legend .blue { color: #1f78ff; }
.chart-legend .green { color: #00bc8b; margin-left: 24px; }
.trend-chart {
  display: block;
  width: 699px;
  height: 225px;
  margin: 0 32px;
}
.grid line { stroke: #ececec; stroke-width: 1; }
.axis-text text {
  fill: #364560;
  font-size: 12px;
}
.trend-table {
  width: 724px;
  margin: 26px 20px 0;
  font-size: 12px;
  table-layout: fixed;
}
.trend-table th,
.trend-table td {
  height: 39px;
  text-align: center;
  font-weight: 400;
}
.trend-table tbody tr:first-child { background: #f7f8fa; }
</style>
