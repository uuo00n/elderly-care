<script setup>
// 楼层平面图（Leaflet CRS.Simple，与 TrackDialog 同一套地图栈）
// 坐标空间固定 [0,100]×[0,100]；marker.x / marker.y 为百分比定位（屏幕坐标，y 向下）
import { onBeforeUnmount, onMounted, nextTick, watch } from 'vue'

const props = defineProps({
  markers: { type: Array, default: () => [] },
  cols: { type: Number, default: 5 },
  rows: { type: Number, default: 2 },
  floor: { type: [Number, String], default: 1 },
})
const emit = defineEmits(['marker-click'])

const SPAN = 100
let leafletMod = null
let map = null
let gridLayer = null
let markerLayer = null
let rootEl = null

function setRoot(el) {
  rootEl = el
}

function L() {
  return leafletMod.default || leafletMod
}

async function loadLeaflet() {
  if (leafletMod) return
  await import('leaflet/dist/leaflet.css')
  leafletMod = await import('leaflet')
}

// 屏幕 y 向下、Leaflet lat 向上 → lat = SPAN - y
function toLatLng(x, y) {
  return [SPAN - Number(y), Number(x)]
}

function initMap() {
  if (!rootEl || map) return
  const l = L()
  map = l
    .map(rootEl, {
      crs: l.CRS.Simple,
      minZoom: -3,
      maxZoom: 4,
      zoomControl: false,
      attributionControl: false,
    })
    .fitBounds([
      [0, 0],
      [SPAN, SPAN],
    ])
  map.invalidateSize()
  drawGrid()
  drawMarkers()
}

function destroyMap() {
  if (map) {
    map.remove()
    map = null
  }
  gridLayer = null
  markerLayer = null
}

function drawGrid() {
  if (!map) return
  const l = L()
  if (gridLayer) gridLayer.remove()
  gridLayer = l.layerGroup().addTo(map)
  const cw = SPAN / props.cols
  const ch = SPAN / props.rows
  let n = 0
  for (let r = 0; r < props.rows; r += 1) {
    for (let c = 0; c < props.cols; c += 1) {
      n += 1
      const x0 = c * cw
      const y0 = r * ch
      l.rectangle(
        [
          [SPAN - y0, x0],
          [SPAN - (y0 + ch), x0 + cw],
        ],
        { color: '#ccd3df', weight: 1, fillColor: '#ffffff', fillOpacity: 0.6 },
      ).addTo(gridLayer)
      const label = Number(props.floor) > 0 ? Number(props.floor) * 100 + n : 100 + n
      l.marker([SPAN - (y0 + 6), x0 + 3], {
        icon: l.divIcon({ className: 'fp-room-label', html: `${label}`, iconSize: [40, 16] }),
        interactive: false,
      }).addTo(gridLayer)
    }
  }
}

function markerHtml(m) {
  const cls = `fp-marker ${m.type || ''} ${m.status || ''}`.trim()
  const text = m.name || m.label || ''
  return `<div class="${cls}"><span class="fp-dot"></span><span class="fp-text">${text}</span></div>`
}

function drawMarkers() {
  if (!map) return
  const l = L()
  if (markerLayer) markerLayer.remove()
  markerLayer = l.layerGroup().addTo(map)
  ;(props.markers || []).forEach((m) => {
    if (m.x == null || m.y == null) return
    const mk = l.marker(toLatLng(m.x, m.y), {
      icon: l.divIcon({ className: 'fp-marker-wrap', html: markerHtml(m), iconSize: [0, 0] }),
    })
    if (m.type === 'environment') {
      const tip = [
        m.label ? `房间 ${m.label}` : '',
        m.temperature != null ? `温度 ${m.temperature}℃` : '',
        m.humidity != null ? `湿度 ${m.humidity}%` : '',
        m.co2 != null ? `CO₂ ${m.co2}` : '',
      ]
        .filter(Boolean)
        .join('<br/>')
      if (tip) mk.bindTooltip(tip)
    } else {
      mk.on('click', () => emit('marker-click', m))
    }
    mk.addTo(markerLayer)
  })
}

watch(() => props.markers, () => drawMarkers(), { deep: true })
watch([() => props.floor, () => props.cols, () => props.rows], () => drawGrid())

onMounted(async () => {
  await loadLeaflet()
  await nextTick()
  setTimeout(initMap, 50)
})
onBeforeUnmount(destroyMap)
</script>

<template>
  <div :ref="setRoot" class="fp-map" />
</template>

<style lang="scss" scoped>
.fp-map {
  width: 100%;
  height: 100%;
  background: #f2f3f5;
  border-radius: 4px;
}

:deep(.leaflet-container) {
  background: #f2f3f5;
  font: inherit;
}

:deep(.fp-marker-wrap),
:deep(.fp-room-label) {
  background: transparent;
  border: 0;
}

:deep(.fp-room-label) {
  color: #9aa5b5;
  font-size: 13px;
  font-weight: 500;
}

:deep(.fp-marker) {
  position: absolute;
  left: 0;
  top: 0;
  transform: translate(-50%, -50%);
  display: flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 9px;
  border-radius: 14px;
  background: #fff;
  box-shadow: 0 4px 12px rgba(37, 52, 75, 0.16);
  white-space: nowrap;
  cursor: pointer;
}

:deep(.fp-marker.environment) {
  cursor: default;
}

:deep(.fp-dot) {
  width: 14px;
  height: 14px;
  border-radius: 50%;
  flex: 0 0 auto;
}

:deep(.fp-text) {
  max-width: 84px;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12px;
  color: #364560;
}

:deep(.fp-marker.elder .fp-dot) {
  border: 1px solid #00bc8b;
  background: linear-gradient(#fff, #e9f8f4);
}

:deep(.fp-marker.staff .fp-dot) {
  border: 1px solid #2f54eb;
  background: #edf2ff;
}

:deep(.fp-marker.environment.normal .fp-dot),
:deep(.fp-marker.normal .fp-dot) {
  background: #00bc8b;
}

:deep(.fp-marker.environment.warning .fp-dot),
:deep(.fp-marker.warning .fp-dot) {
  background: #fc7d28;
}
</style>
