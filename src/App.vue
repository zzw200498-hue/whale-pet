<!-- === src/App.vue === -->
<!-- 鲸鱼娘桌宠 3D：three.js 场景编排 + 鼠标穿透(magenta 采样) + 拖拽/双击/右键菜单 -->
<template>
  <div class="pet-root" @mousedown.self="closeMenu">
    <canvas ref="cv"></canvas>
    <transition name="pop">
      <div
        v-if="menu.show"
        class="menu"
        :style="{ left: menu.x + 'px', top: menu.y + 'px' }"
        @click.stop
      >
        <button v-for="m in menuItems" :key="m.id" class="menu-item" @click="menuAction(m.id)">
          {{ m.label }}
        </button>
      </div>
    </transition>
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { PetModel } from './pet/PetModel.js'
import { MouseFollow } from './pet/MouseFollow.js'
import { StateMachine } from './pet/StateMachine.js'
import { Zzz } from './pet/effects/Zzz.js'
import { Saliva } from './pet/effects/Saliva.js'

const cv = ref(null)

const menu = ref({ show: false, x: 0, y: 0 })
const menuItems = [
  { id: 'idle', label: '待机' },
  { id: 'happy', label: '开心' },
  { id: 'angry', label: '生气' },
  { id: 'emo', label: '忧郁' },
  { id: 'sleep', label: '睡觉' },
  { id: 'quit', label: '退出' }
]

let renderer = null
let scene = null
let camera = null
let pet = null
let follow = null
let sm = null
let zzz = null
let saliva = null
let clock = null
let raf = 0

// 交互状态
let dragging = false
let moved = false
let lastDrag = { x: 0, y: 0 }
let ignore = true                 // 当前是否整窗穿透
let lastSample = { x: 0, y: 0 }

const MAGENTA = new THREE.Color('#FF00FF')

function closeMenu () {
  menu.value.show = false
}

function menuAction (id) {
  closeMenu()
  if (id === 'quit') {
    window.petAPI.quit()
    return
  }
  if (id === 'happy') {
    sm.triggerHappy()
  } else if (id === 'sleep') {
    sm.setMode('lazy')
  } else {
    sm.setMode(id)
  }
}

// ---------------- magenta 像素采样：决定是否穿透 ----------------
function samplePixel (clientX, clientY) {
  if (!renderer) return
  const dpr = renderer.getPixelRatio()
  const w = renderer.domElement.width
  const h = renderer.domElement.height
  const px = Math.round(Math.min(Math.max(clientX, 0), w / dpr - 1) * dpr)
  const py = Math.round(Math.min(Math.max(h / dpr - clientY, 0), h / dpr - 1) * dpr)
  const buf = new Uint8Array(4)
  const gl = renderer.getContext()
  try {
    gl.readPixels(px, py, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, buf)
  } catch (e) {
    return
  }
  const isMagenta = buf[0] > 190 && buf[1] < 100 && buf[2] > 190
  const wantIgnore = isMagenta && !dragging
  if (wantIgnore !== ignore) {
    ignore = wantIgnore
    window.petAPI.setIgnore(wantIgnore)
  }
}

// ---------------- 输入 ----------------
function onMove (e) {
  lastSample.x = e.clientX
  lastSample.y = e.clientY
  if (dragging) {
    const dx = e.screenX - lastDrag.x
    const dy = e.screenY - lastDrag.y
    if (Math.abs(e.screenX - lastDrag.x) + Math.abs(e.screenY - lastDrag.y) > 3) moved = true
    lastDrag.x = e.screenX
    lastDrag.y = e.screenY
    window.petAPI.moveBy(dx, dy)
  } else {
    samplePixel(e.clientX, e.clientY)
  }
}

function onDown (e) {
  if (e.button !== 0) return
  if (sm.state === 'sleep') sm.notifyClick()   // 睡眠中点击 → 醒来
  dragging = true
  moved = false
  lastDrag.x = e.screenX
  lastDrag.y = e.screenY
  ignore = false
  window.petAPI.setIgnore(false)
}

function onUp () {
  if (dragging) {
    dragging = false
    samplePixel(lastSample.x, lastSample.y)
  }
}

function onDbl (e) {
  if (!moved) sm.triggerHappy()
}

function onCtx (e) {
  e.preventDefault()
  menu.value = { show: true, x: e.clientX, y: e.clientY }
}

// ---------------- 主循环 ----------------
function loop () {
  const dt = Math.min(clock.getDelta(), 0.05)
  sm.update(dt)
  pet.update(dt, sm.targets, sm.override)
  follow.apply(dt, sm.override)
  zzz.update(dt)
  saliva.update(dt)
  renderer.render(scene, camera)
  raf = requestAnimationFrame(loop)
}

onMounted(() => {
  const canvas = cv.value
  const W = window.innerWidth
  const H = window.innerHeight

  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true
  })
  renderer.setClearColor(MAGENTA, 1)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.setSize(W, H, false)

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(45, W / H, 0.1, 50)
  camera.position.set(0, 0.95, 5.8)
  camera.lookAt(0, 0.95, 0)

  // 灯光
  scene.add(new THREE.AmbientLight(0xffffff, 0.9))
  const dir = new THREE.DirectionalLight(0xffffff, 1.35)
  dir.position.set(2.5, 4, 3.2)
  scene.add(dir)
  const rim = new THREE.PointLight(0x64b5f6, 0.8, 12)
  rim.position.set(-2.8, 1.6, 2.6)
  scene.add(rim)

  // 模型 / 特效 / 状态机 / 跟随
  pet = new PetModel()
  scene.add(pet.root)

  zzz = new Zzz(pet.parts.zzzAnchor, scene)
  saliva = new Saliva(pet.parts.mouthAnchor, scene)
  sm = new StateMachine({ pet, zzz, saliva })
  sm.attachScene(scene)

  follow = new MouseFollow(pet.parts, W, H)
  window.petAPI.onCursor((d) => follow.setCursor(d.x, d.y, d.wx, d.wy))

  // 事件
  canvas.addEventListener('mousemove', onMove)
  canvas.addEventListener('mousedown', onDown)
  window.addEventListener('mouseup', onUp)
  canvas.addEventListener('dblclick', onDbl)
  canvas.addEventListener('contextmenu', onCtx)

  clock = new THREE.Clock()
  loop()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
})
</script>

<style scoped>
.pet-root {
  position: fixed;
  inset: 0;
  background: #ff00ff; /* magenta 透明色键 */
  user-select: none;
  -webkit-user-select: none;
}
canvas {
  display: block;
  width: 100%;
  height: 100%;
}
.menu {
  position: fixed;
  z-index: 10;
  min-width: 92px;
  background: rgba(255, 255, 255, 0.97);
  border-radius: 12px;
  box-shadow: 0 6px 24px rgba(13, 71, 161, 0.35);
  border: 1px solid rgba(30, 136, 229, 0.3);
  padding: 6px;
  font-family: 'Microsoft YaHei', sans-serif;
}
.menu-item {
  display: block;
  width: 100%;
  border: none;
  background: transparent;
  padding: 8px 12px;
  border-radius: 8px;
  font-size: 13px;
  color: #0d47a1;
  cursor: pointer;
  text-align: left;
}
.menu-item:hover {
  background: #e3f2fd;
}
.pop-enter-active,
.pop-leave-active {
  transition: opacity 0.12s ease, transform 0.12s ease;
}
.pop-enter-from,
.pop-leave-to {
  opacity: 0;
  transform: scale(0.92);
}
</style>
