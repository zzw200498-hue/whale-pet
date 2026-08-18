// === src/pet/effects/Saliva.js ===
// 睡眠时嘴角的口水：泪滴形 Sprite，拉长摆动，偶尔垂下一滴
import * as THREE from 'three'

const rand = (a, b) => a + Math.random() * (b - a)

function makeDroolTexture () {
  const w = 64
  const h = 128
  const cv = document.createElement('canvas')
  cv.width = w
  cv.height = h
  const ctx = cv.getContext('2d')
  ctx.clearRect(0, 0, w, h)
  const grad = ctx.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, 'rgba(190,225,255,0.95)')
  grad.addColorStop(0.75, 'rgba(150,205,250,0.75)')
  grad.addColorStop(1, 'rgba(120,190,245,0.35)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.moveTo(w / 2, 6)
  ctx.bezierCurveTo(w - 6, 30, w - 4, 78, w / 2, h - 6)
  ctx.bezierCurveTo(4, 78, 6, 30, w / 2, 6)
  ctx.fill()
  const tex = new THREE.CanvasTexture(cv)
  tex.needsUpdate = true
  return tex
}

function makeDropTexture () {
  const s = 48
  const cv = document.createElement('canvas')
  cv.width = s
  cv.height = s
  const ctx = cv.getContext('2d')
  ctx.clearRect(0, 0, s, s)
  ctx.fillStyle = 'rgba(170,215,252,0.9)'
  ctx.beginPath()
  ctx.moveTo(s / 2, 6)
  ctx.bezierCurveTo(s - 4, 20, s - 4, 40, s / 2, s - 6)
  ctx.bezierCurveTo(4, 40, 4, 20, s / 2, 6)
  ctx.fill()
  const tex = new THREE.CanvasTexture(cv)
  tex.needsUpdate = true
  return tex
}

export class Saliva {
  constructor (anchor, scene) {
    this.anchor = anchor
    this.scene = scene
    this.active = false
    this.intensity = 1
    this.t = 0
    this.drops = []
    this.nextDrop = rand(2.5, 4)
    this.tex = makeDroolTexture()
    this.dropTex = makeDropTexture()

    this.material = new THREE.SpriteMaterial({
      map: this.tex,
      transparent: true,
      depthTest: false,
      opacity: 0
    })
    this.sprite = new THREE.Sprite(this.material)
    this.sprite.renderOrder = 5
    this.scene.add(this.sprite)
  }

  setActive (v, intensity = 1) {
    this.active = !!v
    this.intensity = intensity
    if (!v) this.material.opacity = 0
  }

  update (dt) {
    if (!this.active) {
      this.material.opacity = 0
      this.drops.forEach((d) => this.scene.remove(d.sprite))
      this.drops = []
      return
    }
    this.t += dt

    // 口水主体：长度拉长 + 轻微摆动
    const pos = new THREE.Vector3()
    this.anchor.getWorldPosition(pos)
    this.sprite.position.set(pos.x + 0.05, pos.y - 0.18, pos.z)
    const len = 0.42 + 0.14 * Math.sin(this.t * 1.2) + 0.25 * this.intensity
    const wid = 0.2 + 0.03 * Math.sin(this.t * 0.9)
    this.sprite.scale.set(wid, len, 1)
    this.material.opacity = 0.9

    // 偶尔垂下一滴
    if (this.t >= this.nextDrop) {
      this.t = 0
      this.nextDrop = rand(2.5, 4)
      this.spawnDrop(pos)
    }

    // 水滴下落淡出
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]
      d.life += dt
      const k = Math.min(1, d.life / d.dur)
      d.sprite.position.y = d.y0 - k * d.fall
      d.sprite.material.opacity = 0.9 * (1 - k)
      if (k >= 1) {
        this.scene.remove(d.sprite)
        d.sprite.material.dispose()
        this.drops.splice(i, 1)
      }
    }
  }

  spawnDrop (base) {
    const material = new THREE.SpriteMaterial({
      map: this.dropTex,
      transparent: true,
      depthTest: false,
      opacity: 0.9
    })
    const sprite = new THREE.Sprite(material)
    sprite.position.set(base.x + 0.05, base.y - 0.55, base.z)
    sprite.scale.set(0.12, 0.12, 1)
    this.scene.add(sprite)
    this.drops.push({ sprite, material, life: 0, dur: 1.1, y0: sprite.position.y, fall: 0.7 })
  }
}
