// === src/pet/effects/Zzz.js ===
// 睡眠时头顶的 "Zzz" 字符：逐个上浮、左右漂移、放大淡出，循环生成
import * as THREE from 'three'

const rand = (a, b) => a + Math.random() * (b - a)

function makeZTexture () {
  const size = 96
  const cv = document.createElement('canvas')
  cv.width = size
  cv.height = size
  const ctx = cv.getContext('2d')
  ctx.clearRect(0, 0, size, size)
  ctx.font = 'bold 68px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.shadowColor = 'rgba(180,220,255,0.9)'
  ctx.shadowBlur = 14
  ctx.fillStyle = '#EAF6FF'
  ctx.fillText('Z', size / 2, size / 2)
  const tex = new THREE.CanvasTexture(cv)
  tex.needsUpdate = true
  return tex
}

export class Zzz {
  constructor (anchor, scene) {
    this.anchor = anchor
    this.scene = scene
    this.active = false
    this.t = 0
    this.nextSpawn = 0.5
    this.items = []
    this.tex = makeZTexture()
  }

  setActive (v) {
    this.active = !!v
    if (!v) {
      this.items.forEach((i) => this.scene.remove(i.sprite))
      this.items = []
    }
  }

  update (dt) {
    if (!this.active) return
    this.t += dt
    if (this.t >= this.nextSpawn) {
      this.t = 0
      this.nextSpawn = rand(1.3, 2.4)
      this.spawn()
    }
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i]
      it.life += dt
      const k = Math.min(1, it.life / it.dur)
      const p = it.sprite.position
      p.y = it.y0 + k * it.rise
      p.x = it.x0 + it.driftX * k
      const s = it.s0 + k * 0.5
      it.sprite.scale.set(s, s, 1)
      // 淡入淡出
      it.material.opacity = k < 0.18 ? k / 0.18 : 1 - Math.max(0, (k - 0.55) / 0.45)
      if (k >= 1) {
        this.scene.remove(it.sprite)
        it.material.dispose()
        this.items.splice(i, 1)
      }
    }
  }

  spawn () {
    const pos = new THREE.Vector3()
    this.anchor.getWorldPosition(pos)
    const material = new THREE.SpriteMaterial({
      map: this.tex,
      transparent: true,
      depthTest: false,
      opacity: 0
    })
    const sprite = new THREE.Sprite(material)
    sprite.position.set(pos.x + rand(-0.3, 0.3), pos.y + rand(0.15, 0.4), pos.z + 0.3)
    sprite.scale.set(0.32, 0.32, 1)
    this.scene.add(sprite)
    this.items.push({
      sprite,
      material,
      dur: rand(2.0, 3.2),
      life: 0,
      y0: sprite.position.y,
      x0: sprite.position.x,
      driftX: rand(-0.12, 0.12),
      rise: rand(0.7, 1.0),
      s0: 0.32
    })
  }
}
