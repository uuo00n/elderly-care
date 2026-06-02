<template>
  <div ref="wrapperEl" class="map-wrapper">
    <div ref="mapElement" class="map-el" />
    
    <!-- 房间状态按钮容器 - 使用OpenLayers Overlay固定在房间左上角 -->
    <div class="status-buttons-container" style="display: none;">
      <!-- 这个容器用于创建按钮，但实际显示由OpenLayers Overlay控制 -->
    </div>
    
    <div class="legend">
      <div class="legend-title">地图图例说明</div>
      <div class="legend-row">
        <div class="legend-swatch wood"><div class="grain"></div></div>
        <span>房间</span>
      </div>
      <div class="legend-row">
        <div class="legend-swatch tile"></div>
        <span>公共走廊</span>
      </div>
      <div class="legend-row">
        <div class="legend-swatch furniture"><div class="box"></div></div>
        <span>室内家具</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { createApp } from 'vue'
import 'ol/ol.css'
import Map from 'ol/Map'
import View from 'ol/View'
import { Vector as VectorLayer } from 'ol/layer'
import { Vector as VectorSource } from 'ol/source'
import GeoJSON from 'ol/format/GeoJSON'
import { Style, Fill, Stroke, Text, Circle as CircleStyle } from 'ol/style'
import { Polygon, Point, LineString } from 'ol/geom'
import { defaults as defaultControls } from 'ol/control'
import Feature from 'ol/Feature'
import Overlay from 'ol/Overlay'
import { unByKey } from 'ol/Observable'
import RoomCard from './RoomCard.vue'
import PersonCard from './PersonCard.vue'

const ROOM_WIDTH = 8
const ROOM_HEIGHT = 10
const CORRIDOR_HEIGHT = 4
const DOOR_WIDTH = 2
const START_X = 5
const ROOM_SPACING = 0
const features = []

const ORIGIN_SHIFT_X = 0
const ORIGIN_SHIFT_Y = -10
const CM_PER_UNIT = 100
const PERSON_WORLD_HEIGHT = 1.8
const props = defineProps({
  trajectory: { type: Array, default: () => [] },
  playing: { type: Boolean, default: false },
  speed: { type: Number, default: 1 },
  follow: { type: Boolean, default: true },
  showPath: { type: Boolean, default: true },
  rooms: { type: Array, default: () => [] },
  elders: { type: Array, default: () => [] },
  showRoomStatus: { type: Boolean, default: true },
})

function createRect(x, y, w, h) {
  const sx = ORIGIN_SHIFT_X
  const sy = ORIGIN_SHIFT_Y
  return [[ [x + sx, y + sy], [x + w + sx, y + sy], [x + w + sx, y + h + sy], [x + sx, y + h + sy], [x + sx, y + sy] ]]
}

function cmToMapCoord(xCm, yCm) {
  const x = xCm / CM_PER_UNIT + ORIGIN_SHIFT_X
  const y = yCm / CM_PER_UNIT + ORIGIN_SHIFT_Y
  return [x, y]
}

for (let i = 0; i < 5; i++) {
  const roomNum = 101 + i
  const roomX = START_X + i * (ROOM_WIDTH + ROOM_SPACING)
  const roomY = CORRIDOR_HEIGHT
  features.push({ type: 'Feature', properties: { id: `room-${roomNum}`, name: `${roomNum}`, type: 'room', description: `Private Suite ${roomNum} - South Facing` }, geometry: { type: 'Polygon', coordinates: createRect(roomX, roomY, ROOM_WIDTH, ROOM_HEIGHT) } })
  const doorCenterX = roomX + ROOM_WIDTH / 2
  features.push({ type: 'Feature', properties: { id: `door-${roomNum}`, name: `Door ${roomNum}`, type: 'door', description: 'Entrance' }, geometry: { type: 'LineString', coordinates: [[doorCenterX - DOOR_WIDTH / 2 + ORIGIN_SHIFT_X, roomY + ORIGIN_SHIFT_Y], [doorCenterX + DOOR_WIDTH / 2 + ORIGIN_SHIFT_X, roomY + ORIGIN_SHIFT_Y]] } })
  features.push({ type: 'Feature', properties: { id: `bed-${roomNum}`, name: 'Single Bed', type: 'furniture', subtype: 'bed', description: 'Ergonomic adjustable medical bed' }, geometry: { type: 'Polygon', coordinates: createRect(roomX, roomY + 3.9, 3.5, 2.2) } })
  features.push({ type: 'Feature', properties: { id: `bath-${roomNum}`, name: 'Bathroom', type: 'furniture', subtype: 'bathroom', description: 'Accessible en-suite with grab bars' }, geometry: { type: 'Polygon', coordinates: createRect(roomX, roomY, 2.6, 3.2) } })
  features.push({ type: 'Feature', properties: { id: `window-${roomNum}`, name: 'Window', type: 'wall_segment', subtype: 'window' }, geometry: { type: 'LineString', coordinates: [[roomX + 2 + ORIGIN_SHIFT_X, roomY + ROOM_HEIGHT + ORIGIN_SHIFT_Y], [roomX + ROOM_WIDTH - 2 + ORIGIN_SHIFT_X, roomY + ROOM_HEIGHT + ORIGIN_SHIFT_Y]] } })
}

const totalRoomsWidth = 5 * ROOM_WIDTH
const corridorWidth = totalRoomsWidth + 10
const corridorX = START_X - 5
features.push({ type: 'Feature', properties: { id: 'corridor-main', name: 'Main Corridor', type: 'corridor', description: 'Public Walkway with anti-slip tiling' }, geometry: { type: 'Polygon', coordinates: createRect(corridorX, 0, corridorWidth, CORRIDOR_HEIGHT) } })

const nursingHomeGeoJSON = { type: 'FeatureCollection', features }

const mapElement = ref(null)
const wrapperEl = ref(null)
const mapRef = ref(null)

const roomStatusMap = {}

const buttonOverlays = ref([])
const cardOverlays = ref([])
const overlayStates = ref({})
const personOverlays = ref([])
const personCardOverlays = ref([])
const persons3D = ref([])
const activeButton = ref(null)

const personOverlayRef = ref(null)
let person3D = null
let personAnimId = null
let personResolutionListenerKey = null
let personsSizeRaf = 0

let threeModule = null
async function getThree() {
  if (threeModule) return threeModule
  try {
    threeModule = await import('three')
    return threeModule
  } catch {}
  try {
    threeModule = await import(/* @vite-ignore */ 'https://unpkg.com/three@0.181.2/build/three.module.js')
    return threeModule
  } catch {}
  return null
}

async function createPerson3D(container) {
  const three = await getThree()
  if (!three) return
  const { Scene, PerspectiveCamera, WebGLRenderer, AmbientLight, DirectionalLight, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, BoxGeometry, CircleGeometry } = three
  const renderer = new WebGLRenderer({ alpha: true, antialias: true })
  renderer.setSize(64, 64)
  renderer.setPixelRatio(window.devicePixelRatio || 1)
  container.appendChild(renderer.domElement)
  const scene = new Scene()
  const camera = new PerspectiveCamera(45, 1, 0.1, 100)
  camera.position.set(0, 1.8, 5)
  camera.lookAt(0, 0, 0)
  scene.add(new AmbientLight(0xffffff, 0.8))
  const dir = new DirectionalLight(0xffffff, 1.2)
  dir.position.set(5, 10, 5)
  scene.add(dir)
  const group = new Group()
  group.scale.set(1.0, 1.0, 1.0)
  group.position.set(0, -0.6, 0)
  const skinMaterial = new MeshStandardMaterial({ color: '#ffccaa' })
  const shirtMaterial = new MeshStandardMaterial({ color: '#3b82f6' })
  const pantsMaterial = new MeshStandardMaterial({ color: '#1e3a8a' })
  const head = new Mesh(new BoxGeometry(0.5, 0.5, 0.5), skinMaterial)
  head.position.set(0, 1.4, 0)
  group.add(head)
  const body = new Mesh(new BoxGeometry(0.6, 0.9, 0.3), shirtMaterial)
  body.position.set(0, 0.65, 0)
  group.add(body)
  const leftArmPivot = new Group(); leftArmPivot.position.set(-0.45, 1.0, 0)
  const leftArm = new Mesh(new BoxGeometry(0.25, 0.8, 0.25), skinMaterial)
  leftArm.position.set(0, -0.4, 0)
  leftArmPivot.add(leftArm)
  group.add(leftArmPivot)
  const rightArmPivot = new Group(); rightArmPivot.position.set(0.45, 1.0, 0)
  const rightArm = new Mesh(new BoxGeometry(0.25, 0.8, 0.25), skinMaterial)
  rightArm.position.set(0, -0.4, 0)
  rightArmPivot.add(rightArm)
  group.add(rightArmPivot)
  const leftLegPivot = new Group(); leftLegPivot.position.set(-0.15, 0.2, 0)
  const leftLeg = new Mesh(new BoxGeometry(0.25, 0.9, 0.25), pantsMaterial)
  leftLeg.position.set(0, -0.45, 0)
  leftLegPivot.add(leftLeg)
  group.add(leftLegPivot)
  const rightLegPivot = new Group(); rightLegPivot.position.set(0.15, 0.2, 0)
  const rightLeg = new Mesh(new BoxGeometry(0.25, 0.9, 0.25), pantsMaterial)
  rightLeg.position.set(0, -0.45, 0)
  rightLegPivot.add(rightLeg)
  group.add(rightLegPivot)
  const shadow = new Mesh(new CircleGeometry(0.6, 32), new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3 }))
  shadow.rotation.set(-Math.PI / 2, 0, 0)
  shadow.position.set(0, -0.7, 0)
  group.add(shadow)
  scene.add(group)
  let start = performance.now()
  const loop = (now) => {
    const t = (now - start) / 1000
    const speed = 10
    const angle = Math.sin(t * speed) * 0.5
    leftLegPivot.rotation.x = angle
    rightLegPivot.rotation.x = -angle
    leftArmPivot.rotation.x = -angle
    rightArmPivot.rotation.x = angle
    renderer.render(scene, camera)
    personAnimId = requestAnimationFrame(loop)
  }
  personAnimId = requestAnimationFrame(loop)
  person3D = { renderer, scene, camera, group }
}

function destroyPerson3D() {
  if (personAnimId) { cancelAnimationFrame(personAnimId); personAnimId = null }
  if (person3D?.renderer) {
    person3D.renderer.dispose()
  }
  person3D = null
}

function createPersonOverlay(map, coord) {
  const el = document.createElement('div')
  el.style.width = '64px'
  el.style.height = '64px'
  el.style.pointerEvents = 'auto'
  createPerson3D(el)
  const overlay = new Overlay({ element: el, position: coord, positioning: 'center-center', stopEvent: true })
  map.addOverlay(overlay)
  personOverlayRef.value = overlay
}

function updatePersonRenderSize(map) {
  if (!person3D || !personOverlayRef.value) return
  const res = map.getView().getResolution()
  if (!res || res <= 0) return
  const pxH = Math.max(24, Math.min(128, Math.round(PERSON_WORLD_HEIGHT / res)))
  person3D.renderer.setSize(pxH, pxH)
  const el = personOverlayRef.value.getElement()
  if (el) {
    el.style.width = pxH + 'px'
    el.style.height = pxH + 'px'
  }
  // 调整Overlay像素偏移，使视觉中心与坐标对齐
  // 由于模型存在倾斜与阴影，视觉中心略偏下，这里上移约12%
  const offsetY = -Math.round(pxH * 0.12)
  personOverlayRef.value.setOffset([0, offsetY])
}

const pathLayerRef = ref(null)
const trajCoordsRef = ref([])
let trajAnimId = null
let trajLastTime = 0
let trajProgress = 0
let trajSpeed = 1
let trajFollow = true
let personYaw = 0
let turnCenters = []
const TURN_THRESHOLD = 0.7 // radians (~40deg)
const TURN_RADIUS = 4 // indices around turn center
let followCenter = null
const FOLLOW_ALPHA = 0.18
const FOLLOW_MIN_DIST = 0.04

function normalizeAngle(a) {
  while (a > Math.PI) a -= 2 * Math.PI
  while (a < -Math.PI) a += 2 * Math.PI
  return a
}

function easeInOut(t) {
  t = Math.max(0, Math.min(1, t))
  return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t
}

function computeTurnCenters(coords) {
  turnCenters = []
  for (let i = 1; i < coords.length - 1; i++) {
    const a = coords[i - 1], b = coords[i], c = coords[i + 1]
    const yaw1 = Math.atan2(b[1] - a[1], b[0] - a[0])
    const yaw2 = Math.atan2(c[1] - b[1], c[0] - b[0])
    const d = Math.abs(normalizeAngle(yaw2 - yaw1))
    if (d > TURN_THRESHOLD) turnCenters.push(i)
  }
}

function distToNearestTurn(progress) {
  if (!turnCenters.length) return Infinity
  let min = Infinity
  for (const idx of turnCenters) {
    const d = Math.abs(progress - idx)
    if (d < min) min = d
  }
  return min
}

function speedScaleAt(progress) {
  const d = distToNearestTurn(progress)
  if (d === Infinity) return 1
  const t = Math.max(0, Math.min(1, d / TURN_RADIUS))
  return 0.4 + 0.6 * easeInOut(t)
}

function rotGainAt(progress) {
  const d = distToNearestTurn(progress)
  if (d === Infinity) return 0.12
  const t = Math.max(0, Math.min(1, d / TURN_RADIUS))
  // Near turn (t small) rotate faster for visible turn
  return 0.12 + (1 - easeInOut(t)) * 0.13
}

function toMapCoordFromPoint(p) {
  const pos = p?.position
  if (!pos) return null
  const srid = pos?.srid ?? pos?.SRID ?? pos?.crs ?? 100001
  let x = pos?.x ?? pos?.xCm ?? pos?.cmX ?? pos?.x_cm ?? (Array.isArray(pos) ? pos[0] : null)
  let y = pos?.y ?? pos?.yCm ?? pos?.cmY ?? pos?.y_cm ?? (Array.isArray(pos) ? pos[1] : null)
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  if (srid === 100001) return cmToMapCoord(x, y)
  return null
}

function buildTrajectory(coords) {
  trajCoordsRef.value = coords
  computeTurnCenters(coords)
  if (pathLayerRef.value && mapRef.value) { mapRef.value.removeLayer(pathLayerRef.value); pathLayerRef.value = null }
  if (!coords || !coords.length) return
  const feat = new Feature(new LineString(coords))
  const src = new VectorSource({ features: [feat] })
  const layer = new VectorLayer({ source: src, style: new Style({ stroke: new Stroke({ color: '#3b82f6', width: 3 }) }) })
  if (mapRef.value) { mapRef.value.addLayer(layer); pathLayerRef.value = layer }
  const first = coords[0]
  if (personOverlayRef.value && first) personOverlayRef.value.setPosition(first)
  followCenter = first
}

function playTrajectory() {
  if (!mapRef.value) return
  if (!personOverlayRef.value) {
    const arr0 = trajCoordsRef.value || []
    if (arr0.length) {
      createPersonOverlay(mapRef.value, arr0[0])
      updatePersonRenderSize(mapRef.value)
    } else {
      return
    }
  }
  if (trajAnimId) cancelAnimationFrame(trajAnimId)
  trajLastTime = 0
  const arr = trajCoordsRef.value || []
  const step = (time) => {
    if (!trajLastTime) trajLastTime = time
    const dt = time - trajLastTime
    trajLastTime = time
    if (!arr.length || arr.length < 2) {
      trajAnimId = requestAnimationFrame(step)
      return
    }
    const ips = 1.0 * Math.max(0.5, (trajSpeed || 1))
    const di = (dt / 1000) * ips * speedScaleAt(trajProgress)
    trajProgress = (trajProgress + di) % (arr.length - 1)
    const ci = Math.floor(trajProgress)
    const ni = ci + 1
    const frac = trajProgress - ci
    const cp = arr[ci]
    const np = arr[ni]
    if (cp && np) {
      const pos = [cp[0] + (np[0] - cp[0]) * frac, cp[1] + (np[1] - cp[1]) * frac]
      personOverlayRef.value.setPosition(pos)
      const dx = np[0] - cp[0]
      const dy = np[1] - cp[1]
      const yaw = Math.atan2(dy, dx)
      const gain = rotGainAt(trajProgress)
      personYaw += normalizeAngle(yaw - personYaw) * gain
      if (person3D?.group) person3D.group.rotation.y = Math.PI / 2 - personYaw
      if (trajFollow) {
        if (!followCenter) followCenter = pos
        const fx = followCenter[0] + (pos[0] - followCenter[0]) * FOLLOW_ALPHA
        const fy = followCenter[1] + (pos[1] - followCenter[1]) * FOLLOW_ALPHA
        followCenter = [fx, fy]
        const dx2 = (pos[0] - followCenter[0]) ** 2 + (pos[1] - followCenter[1]) ** 2
        if (dx2 > FOLLOW_MIN_DIST * FOLLOW_MIN_DIST) mapRef.value.getView().setCenter(followCenter)
        else mapRef.value.getView().setCenter(followCenter)
      }
    }
    trajAnimId = requestAnimationFrame(step)
  }
  trajAnimId = requestAnimationFrame(step)
}

function pauseTrajectory() { if (trajAnimId) cancelAnimationFrame(trajAnimId); trajAnimId = null }
function setSpeed(v) { trajSpeed = v || 1 }
function setFollow(v) { trajFollow = !!v }
function setShowPath(v) { if (!mapRef.value) return; if (pathLayerRef.value) { mapRef.value.removeLayer(pathLayerRef.value); pathLayerRef.value = null }; if (v) buildTrajectory(trajCoordsRef.value) }
function loadTrajectory(points) { const coords = (points || []).map(toMapCoordFromPoint).filter(Boolean); buildTrajectory(coords); trajProgress = 0 }
function invalidateSize() { if (mapRef.value) mapRef.value.updateSize() }

// expose methods consolidated below
function fitOverview() { 
  if (!mapRef.value) return
  const layers = mapRef.value.getLayers().getArray()
  let src = null
  for (const l of layers) { if (l instanceof VectorLayer) { src = l.getSource(); break } }
  if (src) mapRef.value.getView().fit(src.getExtent(), { padding: [50,50,50,50], duration: 600 })
}
defineExpose({ loadTrajectory, playTrajectory, pauseTrajectory, setSpeed, setFollow, setShowPath, invalidateSize, fitOverview })

function buildRoomData(name, status, env) {
  const abnormal = status === 'ABNORMAL'
  const temperature = env && env.temperature != null ? String(env.temperature) : abnormal ? '29.8' : '24.6'
  const humidity = env && env.humidity != null ? String(env.humidity) : abnormal ? '78' : '52'
  const co2 = env && env.co2 != null ? String(env.co2) : abnormal ? '1200' : '650'
  return {
    id: `room-${name}`,
    name: `房间 ${name}`,
    status,
    metrics: [
      { id: 't', label: '温度', value: temperature, unit: '℃', isAbnormal: abnormal },
      { id: 'h', label: '湿度', value: humidity, unit: '%', isAbnormal: abnormal },
      { id: 'c', label: 'CO₂', value: co2, unit: 'ppm', isAbnormal: abnormal },
    ]
  }
}

function calcRoomStatusAndEnv(roomNumber) {
  const r = (props.rooms || []).find(x => String(x.roomNumber) === String(roomNumber))
  if (!r) return { btnStatus: 'offline', status: 'OFFLINE', env: null }
  const envDevice = (r.devices || []).find(d => String(d.deviceType || '') === 'environment_monitor')
  if (!envDevice) return { btnStatus: 'offline', status: 'OFFLINE', env: null }
  const online = String(envDevice.onlineStatus || '').toLowerCase() === 'online'
  if (!online) return { btnStatus: 'offline', status: 'OFFLINE', env: null }
  const env = envDevice.environment || null
  let abnormal = false
  if (env) {
    const t = Number(env.temperature)
    const h = Number(env.humidity)
    const c = Number(env.co2)
    if (Number.isFinite(t) && (t < 18 || t > 28)) abnormal = true
    if (Number.isFinite(h) && (h < 35 || h > 75)) abnormal = true
    if (Number.isFinite(c) && c > 1000) abnormal = true
  }
  return { btnStatus: abnormal ? 'abnormal' : 'normal', status: abnormal ? 'ABNORMAL' : 'NORMAL', env }
}

function clearRoomOverlays(map) {
  try { buttonOverlays.value.forEach(overlay => map.removeOverlay(overlay)) } catch {}
  try { cardOverlays.value.forEach(overlay => map.removeOverlay(overlay)) } catch {}
  buttonOverlays.value = []
  cardOverlays.value = []
  overlayStates.value = {}
}

// 创建房间状态按钮的Overlay
const createRoomButtonOverlays = (map) => {
  clearRoomOverlays(map)
  if (!props.showRoomStatus) return

  const vectorSource = map.getLayers().getArray()[0].getSource()

  vectorSource.getFeatures().forEach((feat) => {
    const props = feat.getProperties()
    if (props.type !== 'room') return
    
    const name = String(props.name)
    const { btnStatus, status, env } = calcRoomStatusAndEnv(name)
    const extent = feat.getGeometry().getExtent()
    const [minX, minY, maxX, maxY] = extent
    
    // 固定在房间左上角的地理坐标
    const buttonCoordinate = [minX + 0.5, maxY - 0.5]
    
    // 创建按钮元素
    const buttonElement = document.createElement('div')
    buttonElement.className = 'room-button-overlay'
    buttonElement.innerHTML = `
      <button class="room-status-button status-${btnStatus}" style="
        width: 24px; 
        height: 24px; 
        border-radius: 6px; 
        border: 2px solid;
        display: flex; 
        align-items: center; 
        justify-content: center; 
        cursor: pointer;
         ${btnStatus === 'normal' ? 'background-color: #f0fdf4; border-color: #22c55e; color: #166534;' : ''}
         ${btnStatus === 'abnormal' ? 'background-color: #fefce8; border-color: #eab308; color: #854d0e;' : ''}
         ${btnStatus === 'offline' ? 'background-color: #f8fafc; border-color: #94a3b8; color: #475569;' : ''}
      ">
        <span style="font-size: 14px; font-weight: bold;">
          ${btnStatus === 'normal' ? '✓' : btnStatus === 'abnormal' ? '!' : '⦸'}
        </span>
        <div class="status-indicator-dot status-${btnStatus}" style="
          position: absolute; 
          top: 2px; 
          right: 2px; 
          width: 6px; 
          height: 6px; 
          border-radius: 50%; 
          border: 1px solid white; 
           ${btnStatus === 'normal' ? 'background-color: #22c55e;' : ''}
           ${btnStatus === 'abnormal' ? 'background-color: #eab308;' : ''}
           ${btnStatus === 'offline' ? 'background-color: #94a3b8;' : ''}
        "></div>
      </button>
    `
    
    // 添加点击事件
    const btn = buttonElement.querySelector('button')
    const stateKey = `room-${name}`
    overlayStates.value[stateKey] = { sticky: false, hoveringBtn: false, hoveringCard: false }
    btn.addEventListener('mouseenter', () => {
      overlayStates.value[stateKey].hoveringBtn = true
      showCard(stateKey, true)
    })
    btn.addEventListener('mouseleave', () => {
      overlayStates.value[stateKey].hoveringBtn = false
      hideCardIfNoHover(stateKey)
    })
    btn.addEventListener('click', () => {
      overlayStates.value[stateKey].sticky = true
      showCard(stateKey, true)
      handleStatusButtonClick({ room: name, status })
    })
    
    // 创建Overlay
    const overlay = new Overlay({
      element: buttonElement,
      position: buttonCoordinate,
      positioning: 'center-center',
      stopEvent: false,
      insertFirst: false
    })

    map.addOverlay(overlay)
    buttonOverlays.value.push(overlay)

    // 创建卡片 Overlay（相对按钮偏移显示）
    const cardElement = document.createElement('div')
    cardElement.className = 'room-card-overlay'
    cardElement.style.display = 'none'
    cardElement.style.pointerEvents = 'auto'
    const app = createApp(RoomCard, { data: buildRoomData(name, status, env), onMetricClick: (mapId) => {
      try { window.dispatchEvent(new CustomEvent('open-trend', { detail: { metricId: mapId, context: { source: 'room', room: name } } })) } catch {}
    } })
    app.mount(cardElement)

    const cardOverlay = new Overlay({
      element: cardElement,
      position: buttonCoordinate,
      positioning: 'top-left',
      offset: [6, -6],
      stopEvent: true,
      insertFirst: false
    })
    map.addOverlay(cardOverlay)
    cardOverlays.value.push({ key: stateKey, overlay: cardOverlay, el: cardElement, btnEl: btn })
    cardElement.addEventListener('mouseenter', () => {
      overlayStates.value[stateKey].hoveringCard = true
      showCard(stateKey, true)
    })
    cardElement.addEventListener('mouseleave', () => {
      overlayStates.value[stateKey].hoveringCard = false
      hideCardIfNoHover(stateKey)
    })
  })
}

function elderToCardData(e) {
  const vit = e.healthStatus || {}
  const gRaw = String(e.gender || '').trim()
  const gNorm = gRaw.toUpperCase()
  const genderFlag = gNorm === 'M' || gNorm === 'MALE' || gRaw === '男' ? 'MALE' : 'FEMALE'
  return { elderId: e.elderId || '', name: e.elderName || '-', gender: genderFlag, role: 'ELDER', roomNumber: e._roomNumber || '', vitals: { systolicPressure: vit.systolicPressure ?? 0, diastolicPressure: vit.diastolicPressure ?? 0, heartRate: vit.heartRate ?? 0, bloodOxygen: vit.bloodOxygen ?? 0 } }
}

async function createPersonsFromData(map) {
  personOverlays.value.forEach(o => { if (o.getMap()) o.getMap().removeOverlay(o) })
  personCardOverlays.value.forEach(o => { if (o.getMap()) o.getMap().removeOverlay(o) })
  persons3D.value.forEach(x => { try { if (x.animId) cancelAnimationFrame(x.animId); x.renderer.dispose() } catch {} })
  personOverlays.value = []
  personCardOverlays.value = []
  persons3D.value = []
  let fallbackIndex = 0
  const arr = props.elders || []
  for (const e of arr) {
    const p = { position: e.currentPosition }
    let coord = toMapCoordFromPoint(p)
    if (!coord) {
      const vs = map.getLayers().getArray()[0]?.getSource()
      if (vs) {
        const feats = vs.getFeatures() || []
        const rn = String(e._roomNumber || '')
        const roomFeat = feats.find(f => f.getProperties()?.type === 'room' && String(f.getProperties()?.name || '') === rn)
        if (roomFeat) {
          const ext = roomFeat.getGeometry().getExtent()
          const cx = (ext[0] + ext[2]) / 2
          const cy = (ext[1] + ext[3]) / 2
          coord = [cx, cy]
        } else {
          const corridorFeat = feats.find(f => f.getProperties()?.id === 'corridor-main')
          if (corridorFeat) {
            const ext2 = corridorFeat.getGeometry().getExtent()
            const cy2 = (ext2[1] + ext2[3]) / 2
            const span = Math.max(2, ext2[2] - ext2[0] - 4)
            const step = Math.max(1, Math.min(4, Math.floor(span / 6)))
            const x2 = Math.min(ext2[2] - 2, ext2[0] + 2 + fallbackIndex * step)
            coord = [x2, cy2]
            fallbackIndex++
          }
        }
      }
    }
    if (!coord) continue
    const el = document.createElement('div')
    const three = await getThree()
    if (!three) {
      const markerEl = document.createElement('div')
      markerEl.style.width = '24px'
      markerEl.style.height = '24px'
      markerEl.style.borderRadius = '999px'
      markerEl.style.background = '#93c5fd'
      markerEl.style.border = '2px solid #1e40af'
      markerEl.style.boxShadow = '0 2px 6px rgba(2,6,23,0.2)'
      markerEl.style.cursor = 'pointer'
      const overlay = new Overlay({ element: markerEl, position: coord, positioning: 'center-center', stopEvent: true })
      map.addOverlay(overlay)
      personOverlays.value.push(overlay)
      const cardElement = document.createElement('div')
      cardElement.style.display = 'none'
      cardElement.style.pointerEvents = 'auto'
      const app = createApp(PersonCard, { data: elderToCardData(e), onMetricClick: (id, label) => {
        try {
          window.dispatchEvent(new CustomEvent('open-trend', {
            detail: {
              metricId: id,
              context: { source: 'person', elderId: e.elderId || '', name: e.elderName, roomNumber: String(e._roomNumber || '') }
            }
          }))
        } catch {}
      } })
      app.mount(cardElement)
      const cardOverlay = new Overlay({ element: cardElement, position: coord, positioning: 'top-left', offset: [10, -10], stopEvent: true })
      map.addOverlay(cardOverlay)
      personCardOverlays.value.push(cardOverlay)
      markerEl.addEventListener('click', () => {
        const visible = cardElement.style.display === 'block'
        cardElement.style.display = visible ? 'none' : 'block'
      })
      continue
    }
    const { Scene, PerspectiveCamera, WebGLRenderer, AmbientLight, DirectionalLight, Group, Mesh, MeshStandardMaterial, MeshBasicMaterial, BoxGeometry, CircleGeometry } = three
    const renderer = new WebGLRenderer({ alpha: true, antialias: true })
    renderer.setSize(64, 64)
    renderer.setPixelRatio(window.devicePixelRatio || 1)
    el.appendChild(renderer.domElement)
    el.style.width = '64px'
    el.style.height = '64px'
    const scene = new Scene()
    const camera = new PerspectiveCamera(45, 1, 0.1, 100)
    camera.position.set(0, 1.8, 5)
    camera.lookAt(0, 0, 0)
    scene.add(new AmbientLight(0xffffff, 0.9))
    const dir = new DirectionalLight(0xffffff, 1.1)
    dir.position.set(5, 10, 5)
    scene.add(dir)
    const group = new Group()
    group.scale.set(1.0, 1.0, 1.0)
    group.position.set(0, -0.6, 0)
    const skinMaterial = new MeshStandardMaterial({ color: '#ffccaa' })
    const shirtMaterial = new MeshStandardMaterial({ color: '#3b82f6' })
    const pantsMaterial = new MeshStandardMaterial({ color: '#1e3a8a' })
    const head = new Mesh(new BoxGeometry(0.5, 0.5, 0.5), skinMaterial)
    head.position.set(0, 1.4, 0)
    group.add(head)
    const body = new Mesh(new BoxGeometry(0.6, 0.9, 0.3), shirtMaterial)
    body.position.set(0, 0.65, 0)
    group.add(body)
    const leftArmPivot = new Group(); leftArmPivot.position.set(-0.45, 1.0, 0)
    const leftArm = new Mesh(new BoxGeometry(0.25, 0.8, 0.25), skinMaterial)
    leftArm.position.set(0, -0.4, 0)
    leftArmPivot.add(leftArm)
    group.add(leftArmPivot)
    const rightArmPivot = new Group(); rightArmPivot.position.set(0.45, 1.0, 0)
    const rightArm = new Mesh(new BoxGeometry(0.25, 0.8, 0.25), skinMaterial)
    rightArm.position.set(0, -0.4, 0)
    rightArmPivot.add(rightArm)
    group.add(rightArmPivot)
    const leftLegPivot = new Group(); leftLegPivot.position.set(-0.15, 0.2, 0)
    const leftLeg = new Mesh(new BoxGeometry(0.25, 0.9, 0.25), pantsMaterial)
    leftLeg.position.set(0, -0.45, 0)
    leftLegPivot.add(leftLeg)
    group.add(leftLegPivot)
    const rightLegPivot = new Group(); rightLegPivot.position.set(0.15, 0.2, 0)
    const rightLeg = new Mesh(new BoxGeometry(0.25, 0.9, 0.25), pantsMaterial)
    rightLeg.position.set(0, -0.45, 0)
    rightLegPivot.add(rightLeg)
    group.add(rightLegPivot)
    const shadow = new Mesh(new CircleGeometry(0.6, 32), new MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25 }))
    shadow.rotation.set(-Math.PI / 2, 0, 0)
    shadow.position.set(0, -0.7, 0)
    group.add(shadow)
    scene.add(group)
    renderer.render(scene, camera)
    const overlay = new Overlay({ element: el, position: coord, positioning: 'center-center', stopEvent: true })
    map.addOverlay(overlay)
    personOverlays.value.push(overlay)
    let start = performance.now()
    let animId = 0
    const loop = (now) => {
      const t = (now - start) / 1000
      const speed = 8
      const angle = Math.sin(t * speed) * 0.5
      leftLegPivot.rotation.x = angle
      rightLegPivot.rotation.x = -angle
      leftArmPivot.rotation.x = -angle
      rightArmPivot.rotation.x = angle
      renderer.render(scene, camera)
      animId = requestAnimationFrame(loop)
    }
    animId = requestAnimationFrame(loop)
    persons3D.value.push({ overlay, renderer, scene, camera, group, animId })
    const cardElement = document.createElement('div')
    cardElement.style.display = 'none'
    cardElement.style.pointerEvents = 'auto'
    const app = createApp(PersonCard, { data: elderToCardData(e), onMetricClick: (id, label) => {
      if (!id || id === 'gender') return
      try {
        window.dispatchEvent(new CustomEvent('open-trend', {
          detail: {
            metricId: id,
            context: { source: 'person', elderId: e.elderId || '', name: e.elderName, roomNumber: String(e._roomNumber || '') }
          }
        }))
      } catch {}
    } })
    app.mount(cardElement)
    const cardOverlay = new Overlay({ element: cardElement, position: coord, positioning: 'top-left', offset: [10, -10], stopEvent: true })
    map.addOverlay(cardOverlay)
    personCardOverlays.value.push(cardOverlay)
    const stateKey = `person-${String(e?.elderId || '') || String(Math.random()).slice(2)}`
    overlayStates.value[stateKey] = { sticky: false, hoveringBtn: false, hoveringCard: false }
    cardOverlays.value.push({ key: stateKey, overlay: cardOverlay, el: cardElement, btnEl: el })
    el.addEventListener('mouseenter', () => {
      overlayStates.value[stateKey].hoveringBtn = true
      showCard(stateKey, true)
    })
    el.addEventListener('mouseleave', () => {
      overlayStates.value[stateKey].hoveringBtn = false
      hideCardIfNoHover(stateKey)
    })
    el.addEventListener('click', () => {
      const visible = cardElement.style.display === 'block'
      cardElement.style.display = visible ? 'none' : 'block'
    })
    cardElement.addEventListener('mouseenter', () => {
      overlayStates.value[stateKey].hoveringCard = true
      showCard(stateKey, true)
    })
    cardElement.addEventListener('mouseleave', () => {
      overlayStates.value[stateKey].hoveringCard = false
      hideCardIfNoHover(stateKey)
    })
  }
  try {
    const pos = persons3D.value[0]?.overlay?.getPosition() || personOverlays.value[0]?.getPosition()
    if (pos && Array.isArray(pos)) {
      map.getView().setCenter(pos)
    }
  } catch {}
}

function updatePersonsRenderSize(map) {
  const res = map.getView().getResolution()
  if (!res || res <= 0) return
  const pxH = Math.max(48, Math.min(128, Math.round(PERSON_WORLD_HEIGHT / res)))
  persons3D.value.forEach(x => {
    const el = x.overlay.getElement()
    const newW = pxH + 'px'
    const needResize = !el || el.style.width !== newW
    if (needResize) {
      x.renderer.setSize(pxH, pxH)
      if (el) {
        el.style.width = newW
        el.style.height = newW
      }
      try { x.renderer.render(x.scene, x.camera) } catch {}
    }
    x.overlay.setOffset([0, -Math.round(pxH * 0.12)])
  })
}

const handleStatusButtonClick = (button) => {
  activeButton.value = button.room
}

function showCard(key, visible) {
  const item = cardOverlays.value.find(i => i.key === key)
  if (!item) return
  item.el.style.display = visible ? 'block' : 'none'
}

function hideCardIfNotSticky(key) {
  const state = overlayStates.value[key]
  if (!state?.sticky) showCard(key, false)
}

function hideCardIfNoHover(key) {
  const state = overlayStates.value[key]
  if (!state) { showCard(key, false); return }
  if (!state.sticky && !state.hoveringBtn && !state.hoveringCard) showCard(key, false)
}

function onDocumentClick(ev) {
  const target = ev.target
  cardOverlays.value.forEach(item => {
    const state = overlayStates.value[item.key]
    if (!state?.sticky) return
    if (item.el.contains(target) || item.btnEl.contains(target)) return
    state.sticky = false
    showCard(item.key, false)
  })
}

onMounted(() => {
  if (!mapElement.value) return

  const vectorSource = new VectorSource({ features: new GeoJSON().readFeatures(nursingHomeGeoJSON) })
  const vectorLayer = new VectorLayer({ source: vectorSource, style: getStyle })

  const map = new Map({
    target: mapElement.value,
    layers: [vectorLayer],
    view: new View({ center: [0, 0], zoom: 20, minZoom: 18, maxZoom: 24 }),
    controls: defaultControls({ zoom: true, rotate: false, attribution: false }),
  })
  mapRef.value = map

  // 地图加载完成后创建按钮Overlays
  map.once('postrender', () => {
    if (props.showRoomStatus) createRoomButtonOverlays(map)
    else clearRoomOverlays(map)
    createPersonsFromData(map)
    updatePersonsRenderSize(map)
    const schedule = () => {
      if (personsSizeRaf) return
      personsSizeRaf = requestAnimationFrame(() => {
        personsSizeRaf = 0
        updatePersonsRenderSize(map)
      })
    }
    personResolutionListenerKey = map.getView().on('change:resolution', schedule)
  })

  document.addEventListener('click', onDocumentClick)

  map.getView().fit(vectorSource.getExtent(), { padding: [50, 50, 50, 50], duration: 1000 })
})

onUnmounted(() => {
  if (mapRef.value) {
    mapRef.value.setTarget(undefined)
    mapRef.value = null
  }
  personOverlays.value.forEach(o => { if (o.getMap()) o.getMap().removeOverlay(o) })
  personOverlays.value = []
  personCardOverlays.value.forEach(o => { if (o.getMap()) o.getMap().removeOverlay(o) })
  personCardOverlays.value = []
  persons3D.value.forEach(x => { try { if (x.animId) cancelAnimationFrame(x.animId); x.renderer.dispose() } catch {} })
  persons3D.value = []
  if (personResolutionListenerKey) {
    unByKey(personResolutionListenerKey)
    personResolutionListenerKey = null
  }
  if (personsSizeRaf) { cancelAnimationFrame(personsSizeRaf); personsSizeRaf = 0 }
  document.removeEventListener('click', onDocumentClick)
})

watch(() => props.rooms, () => {
  if (!mapRef.value) return
  if (props.showRoomStatus) createRoomButtonOverlays(mapRef.value)
  else clearRoomOverlays(mapRef.value)
})
watch(() => props.elders, () => { if (mapRef.value) createPersonsFromData(mapRef.value) })
watch(() => props.showRoomStatus, () => {
  if (!mapRef.value) return
  if (props.showRoomStatus) createRoomButtonOverlays(mapRef.value)
  else clearRoomOverlays(mapRef.value)
})

// 原有的样式函数保持不变
function getStyle(feature, resolution) {
  const properties = feature.getProperties()
  const type = properties.type
  const subtype = properties.subtype
  const name = properties.name
  const styles = []

  const isZoomedIn = resolution < 0.25

  if (type === 'furniture') {
    if (!isZoomedIn) return []
    if (subtype === 'bed') {
      styles.push(new Style({ zIndex: 20, fill: new Fill({ color: '#ffffff' }), stroke: new Stroke({ color: '#d1d5db', width: 1 }) }))
      const geometry = feature.getGeometry()
      if (geometry) {
        const extent = geometry.getExtent()
        const [minX, minY, maxX, maxY] = extent
        const pillowWidth = (maxX - minX) * 0.15
        const marginY = (maxY - minY) * 0.1
        const pillowPoly = new Polygon([[
          [minX + 0.1, minY + marginY],
          [minX + 0.1 + pillowWidth, minY + marginY],
          [minX + 0.1 + pillowWidth, maxY - marginY],
          [minX + 0.1, maxY - marginY],
          [minX + 0.1, minY + marginY],
        ]])
        styles.push(new Style({ zIndex: 21, geometry: pillowPoly, fill: new Fill({ color: '#e2e8f0' }), stroke: new Stroke({ color: '#cbd5e1', width: 1 }) }))
      }
    } else if (subtype === 'bathroom') {
      styles.push(new Style({ zIndex: 20, fill: new Fill({ color: '#eff6ff' }), stroke: new Stroke({ color: '#bfdbfe', width: 1 }) }))
      if (resolution < 0.1) {
        styles.push(new Style({ zIndex: 21, text: new Text({ text: 'WC', font: 'bold 10px sans-serif', fill: new Fill({ color: '#93c5fd' }) }) }))
      }
    }
    return styles
  }

  if (type === 'room') {
    styles.push(new Style({ zIndex: 10, geometry: feature.getGeometry(), fill: new Fill({ color: 'rgba(92, 88, 85, 0.05)' }), stroke: new Stroke({ color: 'rgba(92, 88, 85, 0.08)', width: 8 }) }))
    styles.push(new Style({ zIndex: 11, fill: new Fill({ color: '#f7f1e3' }), stroke: new Stroke({ color: '#5d5855', width: 3 }), text: new Text({ text: name, font: 'bold 20px "Helvetica Neue", Arial, sans-serif', fill: new Fill({ color: '#5d5855' }), stroke: new Stroke({ color: 'rgba(255,255,255,0.8)', width: 3 }), offsetY: isZoomedIn ? -30 : 0, overflow: true }) }))
  }

  if (type === 'corridor') {
    styles.push(new Style({ zIndex: 5, fill: new Fill({ color: '#eeede9' }), stroke: new Stroke({ color: '#5d5855', width: 2 }) }))
  }

  if (type === 'door') {
    styles.push(new Style({ zIndex: 15, stroke: new Stroke({ color: '#f7f1e3', width: 4 }) }))
    styles.push(new Style({ zIndex: 16, stroke: new Stroke({ color: '#d6d3d1', width: 2 }) }))
  }

  if (type === 'wall_segment' && subtype === 'window') {
    styles.push(new Style({ zIndex: 14, stroke: new Stroke({ color: '#60a5fa', width: 3 }) }))
  }

  return styles
}

/* duplicate trajectory block removed to fix redeclaration */
</script>

<style scoped>
.map-wrapper { 
  position: relative; 
  width: 100%; 
  height: 100%; 
  min-height: 360px; 
  background: #faf9f6; 
  border-radius: 12px; 
  overflow: hidden; 
}

.map-el { 
  width: 100%; 
  height: 100%; 
  display: block; 
  outline: none; 
}

.status-buttons-container {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1000;
}

.status-buttons-container > * {
  pointer-events: auto;
}

.legend { 
  position: absolute; 
  left: 24px; 
  bottom: 24px; 
  background: rgba(255,255,255,0.92); 
  backdrop-filter: blur(4px); 
  border: 1px solid #e7e5e4; 
  border-radius: 12px; 
  padding: 12px; 
  box-shadow: 0 4px 16px rgba(2,6,23,0.08); 
}

.legend-title { 
  font-size: 11px; 
  font-weight: 700; 
  color: #78716c; 
  letter-spacing: .08em; 
  text-transform: uppercase; 
  margin-bottom: 8px; 
}

.legend-row { 
  display: flex; 
  align-items: center; 
  gap: 10px; 
  margin-bottom: 6px; 
}

.legend-row span { 
  font-size: 13px; 
  color: #44403c; 
}

.legend-swatch { 
  width: 20px; 
  height: 20px; 
  border: 1px solid #d6d3d1; 
  border-radius: 6px; 
  display: flex; 
  align-items: center; 
  justify-content: center; 
}

.legend-swatch.wood { 
  background: #f7f1e3; 
}

.legend-swatch.wood .grain { 
  width: 100%; 
  height: 1px; 
  background: #eaddcf; 
  transform: rotate(45deg); 
}

.legend-swatch.tile { 
  background: #eeede9; 
}

.legend-swatch.furniture { 
  background: #ffffff; 
}

.legend-swatch.furniture .box { 
  width: 12px; 
  height: 12px; 
  border: 1px solid #d6d3d1; 
}
</style>
