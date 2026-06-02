<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { Refresh, Search, VideoPause, VideoPlay } from '@element-plus/icons-vue'

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  personId: { type: [String, Number], default: null },
  title: { type: String, default: '轨迹回放' },
  fetcher: { type: Function, default: null },
  width: { type: String, default: '900px' },
})
const emit = defineEmits(['update:modelValue'])

const visible = ref(props.modelValue)
const loading = ref(false)
const mapRef = ref(null)
const points = ref([])
const playing = ref(false)
const currentIdx = ref(0)
const speed = ref(1)
const source = ref('RADAR')
const timeRange = ref([])

const sourceOptions = [
  { label: '蓝牙', value: 'BLUETOOTH' },
  { label: '雷达', value: 'RADAR' },
  { label: 'GPS', value: 'GPS' },
]

let leafletMod = null
let map = null
let pathLayer = null
let markerLayer = null
let intervalId = null

watch(() => props.modelValue, (v) => { visible.value = v })
watch(visible, async (v) => {
  emit('update:modelValue', v)
  if (v) {
    if (!Array.isArray(timeRange.value) || timeRange.value.length !== 2) {
      const now = Date.now()
      timeRange.value = [new Date(now - 30 * 60 * 1000), new Date(now)]
    }
    await loadLeaflet()
    setTimeout(() => { initMap(); loadTrack() }, 80)
  } else {
    stop()
    destroyMap()
  }
})

function rangeMs() {
  const r = timeRange.value
  if (Array.isArray(r) && r.length === 2 && r[0] && r[1]) {
    return { startTime: new Date(r[0]).getTime(), endTime: new Date(r[1]).getTime() }
  }
  const now = Date.now()
  return { startTime: now - 30 * 60 * 1000, endTime: now }
}

async function loadTrack() {
  if (!props.fetcher) {
    points.value = []
    drawAll()
    return
  }
  loading.value = true
  try {
    const { startTime, endTime } = rangeMs()
    const res = await props.fetcher({ personId: props.personId, trackSource: source.value, startTime, endTime })
    points.value = res?.points || []
    drawAll()
  } catch {
    points.value = []
    drawAll()
  } finally {
    loading.value = false
  }
}

function query() {
  stop()
  loadTrack()
}

async function loadLeaflet() {
  if (leafletMod) return
  await import('leaflet/dist/leaflet.css')
  leafletMod = await import('leaflet')
}

function initMap() {
  if (!mapRef.value || map) return
  const L = leafletMod.default || leafletMod
  map = L.map(mapRef.value, { crs: L.CRS.Simple, minZoom: -2, attributionControl: false }).setView([0, 0], 0)
}

function destroyMap() {
  if (map) { map.remove(); map = null }
  pathLayer = null
  markerLayer = null
}

function drawAll() {
  if (!map || !leafletMod) return
  const L = leafletMod.default || leafletMod
  if (pathLayer) pathLayer.remove()
  if (markerLayer) markerLayer.remove()
  const latlngs = points.value.map((p) => [p.y, p.x])
  if (!latlngs.length) {
    currentIdx.value = 0
    return
  }
  pathLayer = L.polyline(latlngs, { color: '#2f54eb', weight: 3 }).addTo(map)
  markerLayer = L.circleMarker(latlngs[0], { radius: 6, fillColor: '#ff3b4a', color: '#fff', fillOpacity: 1 }).addTo(map)
  map.fitBounds(pathLayer.getBounds(), { padding: [20, 20] })
  currentIdx.value = 0
}

function play() {
  if (playing.value || !points.value.length) return
  playing.value = true
  intervalId = setInterval(() => {
    if (currentIdx.value >= points.value.length - 1) { stop(); return }
    currentIdx.value += 1
    const p = points.value[currentIdx.value]
    markerLayer?.setLatLng([p.y, p.x])
  }, 800 / speed.value)
}

function stop() {
  playing.value = false
  if (intervalId) { clearInterval(intervalId); intervalId = null }
}

function reset() {
  stop()
  currentIdx.value = 0
  if (points.value[0]) markerLayer?.setLatLng([points.value[0].y, points.value[0].x])
}

onBeforeUnmount(() => { stop(); destroyMap() })
</script>

<template>
  <el-dialog
    v-model="visible"
    :title="title"
    :width="width"
    :close-on-click-modal="false"
    append-to-body
    destroy-on-close
  >
    <div class="query-row">
      <span class="lbl">轨迹来源</span>
      <el-select v-model="source" style="width: 120px" @change="query">
        <el-option v-for="o in sourceOptions" :key="o.value" :label="o.label" :value="o.value" />
      </el-select>
      <span class="lbl">时间范围</span>
      <el-date-picker
        v-model="timeRange"
        type="datetimerange"
        range-separator="至"
        start-placeholder="开始时间"
        end-placeholder="结束时间"
        style="width: 360px"
      />
      <el-button type="primary" :icon="Search" @click="query">查询轨迹</el-button>
    </div>
    <div class="controls">
      <el-button v-if="!playing" type="primary" :icon="VideoPlay" :disabled="!points.length" @click="play">播放</el-button>
      <el-button v-else :icon="VideoPause" @click="stop">暂停</el-button>
      <el-button :icon="Refresh" :disabled="!points.length" @click="reset">重置</el-button>
      <span class="lbl">速度</span>
      <el-slider v-model="speed" :min="0.5" :max="4" :step="0.5" style="width: 160px" />
      <span class="idx">{{ currentIdx + 1 }} / {{ points.length }}</span>
    </div>
    <div class="map-wrap">
      <div ref="mapRef" v-loading="loading" class="map" />
      <el-empty v-if="!loading && !points.length" class="empty" description="暂无轨迹数据" />
    </div>
  </el-dialog>
</template>

<style lang="scss" scoped>
.controls { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; .lbl { font-size: 13px; color: #364560; white-space: nowrap; word-break: keep-all; } .idx { color: #677280; font-size: 12px; } }
.query-row { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; flex-wrap: wrap; .lbl { font-size: 13px; color: #364560; white-space: nowrap; word-break: keep-all; } }
.map-wrap { position: relative; height: 420px; }
.map { width: 100%; height: 420px; background: #f5f7fa; border-radius: 4px; }
.empty {
  position: absolute;
  inset: 0;
  background: rgba(245, 247, 250, 0.9);
}
</style>
