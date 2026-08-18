// === src/pet/effects/Sigh.js ===
// emo 状态的叹气气泡：小气泡从面前上浮、放大、淡出
import * as THREE from 'three'

const rand = (a, b) => a + Math.random() * (b - a)

function makeBubbleTexture () {
  const s = 96
  const cv = document.createElement('canvas')
  cv.width = s
  cv.height = s
  const ctx = cv.getContext('2d')
  ctx.clearRect(0, 0, s, s)
  // 半透明气泡
  const grad = ctx.createRadialGradient(s * 0.35, s * 0.3, 6, s / 2, s / 2, s / 2)
  grad.addColorStop(0, 'rgba(255,255,255,0.95)')
  grad.addColorStop(1, 'rgba(200,225,255,0.35)')
  ctx.fillStyle = grad
  ctx.beginPath()
  ctx.arc(s / 2, s / 2, s / 2 - 4, 0, Math.PI * 2)
  ctx.fill()
  // 里面的 "…" 叹息号
  ctx.fillStyle = 'rgba(80,120,180,0.9)'
  ctx.font = 'bold 40px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('…', s / 2, s / 2 + 4)
  const tex = new THREE.CanvasTexture(cv)
  tex.needsUpdate = true
  return tex
}

export class Sigh {
  constructor (anchor, scene) {
    this.anchor = anchor
    this.scene = scene
    this.items = []
    this.tex = makeBubbleTexture()
    this.cooldown = 0
  }

  spawn () {
    if (this.cooldown > 0) return
    this.cooldown = 3.2
    const pos = new THREE.Vector3()
    this.anchor.getWorldPosition(pos)
    const material = new THREE.SpriteMaterial({
      map: this.tex,
      transparent: true,
      depthTest: false,
      opacity: 0
    })
    const sprite = new THREE.Sprite(material)
    sprite.position.set(pos.x + rand(-0.2, 0.2), pos.y + 0.1, pos.z)
    sprite.scale.set(0.42, 0.42, 1)
    this.scene.add(sprite)
    this.items.push({ sprite, material, life: 0, dur: 1.9, x0: sprite.position.x, y0: sprite.position.y })
  }

  update (dt) {
    this.cooldown = Math.max(0, this.cooldown - dt)
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i]
      it.life += dt
      const k = Math.min(1, it.life / it.dur)
      it.sprite.position.y = it.y0 + k * 0.55
      it.sprite.position.x = it.x0 + Math.sin(k * 6) * 0.05
      const s = 0.42 + k * 0.3
      it.sprite.scale.set(s, s, 1)
      it.material.opacity = k < 0.2 ? k / 0.2 : 1 - Math.max(0, (k - 0.55) / 0.45)
      if (k >= 1) {
        this.scene.remove(it.sprite)
        it.material.dispose()
        this.items.splice(i, 1)
      }
    }
  }
}
