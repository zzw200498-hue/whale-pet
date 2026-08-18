// === src/pet/MouseFollow.js ===
// 三级鼠标跟随（vibe-break）：
//   眼球 lookAt 光标  灵敏 0.7 限幅 ±40°
//   头部微转          灵敏 0.4 限幅 ±25°
//   身体微倾          灵敏 0.2 限幅 ±10°
//   全部 lerp(0.1) 缓动
import * as THREE from 'three'

const clamp = THREE.MathUtils.clamp
const lerp = THREE.MathUtils.lerp
const D2R = THREE.MathUtils.DEG2RAD   // 1° = π/180（数值！勿用 degToRad 函数）

export class MouseFollow {
  constructor (parts, winW, winH) {
    this.parts = parts
    this.winW = winW
    this.winH = winH
    this.cursor = { x: 0, y: 0 }
    this.win = { x: 0, y: 0 }
    this.cur = { eyeYaw: 0, eyePitch: 0, headYaw: 0, headPitch: 0, bodyRoll: 0, bodyPitch: 0 }
    this.lastOverride = { lookYaw: 0, yawnTilt: 0, eyeDroop: 0 }
  }

  setCursor (x, y, wx, wy) {
    this.cursor.x = x
    this.cursor.y = y
    this.win.x = wx
    this.win.y = wy
  }

  apply (dt, override = {}) {
    const cx = this.win.x + this.winW / 2
    const cy = this.win.y + this.winH / 2
    const dx = this.cursor.x - cx
    const dy = this.cursor.y - cy

    // 光标相对窗口中心的角度（焦距 520px 映射为视角）
    const FOCAL = 520
    const angX = Math.atan2(dx, FOCAL) / D2R   // 水平角（度）
    const angY = Math.atan2(dy, FOCAL) / D2R   // 垂直角（度）

    const lookYaw = override.lookYaw || 0
    const yawnTilt = override.yawnTilt || 0
    const eyeDroop = override.eyeDroop || 0

    // 目标角 = 角度 × 灵敏，限幅
    const eyeYawT = clamp(angX * 0.7, -40, 40)
    const eyePitchT = clamp(angY * 0.7 + eyeDroop * 0.6, -40, 40)
    const headYawT = clamp(angX * 0.4 + lookYaw, -25, 25)
    const headPitchT = clamp(angY * 0.4 + yawnTilt, -25, 25)
    const bodyRollT = clamp(angX * 0.2, -10, 10)
    const bodyPitchT = clamp(angY * 0.2, -10, 10)

    // lerp(0.1) 缓动
    const k = 0.1
    const c = this.cur
    c.eyeYaw = lerp(c.eyeYaw, eyeYawT, k)
    c.eyePitch = lerp(c.eyePitch, eyePitchT, k)
    c.headYaw = lerp(c.headYaw, headYawT, k)
    c.headPitch = lerp(c.headPitch, headPitchT, k)
    c.bodyRoll = lerp(c.bodyRoll, bodyRollT, k)
    c.bodyPitch = lerp(c.bodyPitch, bodyPitchT, k)

    // 应用：眼（yaw/pitch）→ 头 → 身（roll/pitch）
    const p = this.parts
    p.eyes.forEach((e) => {
      e.rotation.y = D2R * -c.eyeYaw
      e.rotation.x = D2R * c.eyePitch
    })
    p.head.rotation.y = D2R * -c.headYaw
    p.head.rotation.x = D2R * c.headPitch
    p.body.rotation.z = D2R * -c.bodyRoll
    p.body.rotation.x = D2R * c.bodyPitch
  }
}
