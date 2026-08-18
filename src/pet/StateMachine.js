// === src/pet/StateMachine.js ===
// 状态机（参考 Ice-teapop 睡眠链）：
//   idle  → (累计 90~180s 概率) → lazy(趴下过渡) → sleep → 点击 → waking(醒来) → idle
//   idle / happy(双击 800ms) / angry(鼓腮抖) / emo(缩身叹气泡)
// 所有参数经 PetModel 的 lerp 平滑过渡，不硬切。
import * as THREE from 'three'
import { Sigh } from './effects/Sigh.js'

const clamp = THREE.MathUtils.clamp
const lerp = THREE.MathUtils.lerp
const rand = (a, b) => a + Math.random() * (b - a)
const smooth = (x) => x * x * (3 - 2 * x)

export class StateMachine {
  constructor ({ pet, zzz, saliva }) {
    this.pet = pet
    this.zzz = zzz
    this.saliva = saliva
    this.sigh = new Sigh(pet.parts.bubbleAnchor, null) // scene 由 attachScene 设置
    this.state = 'idle'
    this.t = 0            // 状态内时间
    this.age = 0          // 全局时间
    this.targets = {
      breathAmp: 1, breathSpeed: 1, tailAmp: 0, tailSpeed: 2,
      eyeOpen: 1, eyeHappy: 0, eyeDroop: 0, browAngle: 0,
      mouthOpen: 0, mouthSmile: 0, cheekPuff: 0,
      shake: 0, squash: 0, shrink: 0, yawn: 0
    }
    this.override = { lookYaw: 0, yawnTilt: 0, eyeDroop: 0 }

    // idle 随机行为计时
    this.blinkAt = rand(3, 6)
    this.blinkUntil = 0
    this.lookAt = rand(8, 15)
    this.lookUntil = 0
    this.lookYaw = 0
    this.lookDir = 1
    this.yawnAt = rand(20, 40)
    this.yawnUntil = 0

    // 睡眠链
    this.idleAccum = 0
    this.sleepThreshold = rand(90, 180)
    this.lastSigh = 0

    this.enter('idle')
  }

  attachScene (scene) {
    this.sigh = new Sigh(this.pet.parts.bubbleAnchor, scene)
  }

  // ---------------- 状态切换 ----------------
  enter (name) {
    this.state = name
    this.t = 0
    this.zzz.setActive(name === 'sleep')
    this.saliva.setActive(name === 'sleep', 1)
    if (name === 'idle') {
      this.sleepThreshold = rand(90, 180)
      this.idleAccum = 0
    }
  }

  setMode (name) {
    if (name === this.state) return
    this.enter(name)
  }

  // 单击（睡眠中唤醒）
  notifyClick () {
    if (this.state === 'sleep') this.enter('waking')
  }

  // 左键双击 → happy
  triggerHappy () {
    if (this.state === 'sleep') {
      this.enter('waking')
      return
    }
    this.enter('happy')
  }

  // ---------------- 每帧 ----------------
  update (dt) {
    this.age += dt
    this.t += dt
    this.idleAccum = this.state === 'idle' ? this.idleAccum + dt : 0
    this.lastSigh += dt

    switch (this.state) {
      case 'idle': this._idle(dt); break
      case 'happy': this._happy(dt); break
      case 'angry': this._angry(dt); break
      case 'emo': this._emo(dt); break
      case 'lazy': this._lazy(dt); break
      case 'sleep': this._sleep(dt); break
      case 'waking': this._waking(dt); break
    }

    this.sigh.update(dt)
  }

  // ---------------- idle ----------------
  _idle (dt) {
    const T = this.targets
    T.breathAmp = 1
    T.breathSpeed = 1
    T.tailAmp = 0.45
    T.tailSpeed = 2.2
    T.eyeHappy = 0
    T.eyeDroop = 0
    T.browAngle = 0
    T.mouthSmile = 0
    T.mouthOpen = 0
    T.cheekPuff = 0
    T.shake = 0
    T.squash = 0
    T.shrink = 0

    // 随机眨眼（3~6s）
    if (this.age >= this.blinkAt) {
      this.blinkUntil = this.age + 0.14
      this.blinkAt = this.age + rand(3, 6)
    }
    T.eyeOpen = this.age < this.blinkUntil ? 0 : 1

    // 偶尔东张西望
    if (this.age >= this.lookAt) {
      this.lookDir = Math.random() > 0.5 ? 1 : -1
      this.lookYaw = this.lookDir * rand(0.28, 0.5)
      this.lookUntil = this.age + rand(1.2, 2.0)
      this.lookAt = this.age + rand(8, 15)
    }
    this.override.lookYaw = this.age < this.lookUntil ? this.lookYaw : 0

    // 偶尔打哈欠
    if (this.age >= this.yawnAt) {
      this.yawnUntil = this.age + 2.2
      this.yawnAt = this.age + rand(25, 45)
    }
    const yawning = this.age >= this.yawnUntil - 1.0 && this.age < this.yawnUntil
    T.yawn = yawning ? 1 : 0
    T.mouthOpen = yawning ? 1 : 0
    this.override.yawnTilt = yawning ? 0.5 : 0

    // 睡眠链：累计 90~180s 后概率触发 lazy
    if (this.idleAccum >= this.sleepThreshold) {
      if (Math.random() < 0.65) {
        this.enter('lazy')
      } else {
        this.sleepThreshold = this.idleAccum + rand(60, 120)
      }
    }
  }

  // ---------------- happy（800ms） ----------------
  _happy (dt) {
    const T = this.targets
    T.eyeHappy = 1            // 眼睛弯
    T.eyeOpen = 0.3
    T.mouthSmile = 1
    T.mouthOpen = 0.25
    T.tailAmp = 1.15          // 尾巴快摆
    T.tailSpeed = 13
    T.breathAmp = 1.35
    T.browAngle = 0
    T.squash = 0
    T.shrink = 0
    T.shake = 0
    this.override.lookYaw = 0
    this.override.yawnTilt = 0
    if (this.t >= 0.8) this.enter('idle')
  }

  // ---------------- angry（鼓腮 + 眉下压 + 抖） ----------------
  _angry (dt) {
    const T = this.targets
    T.cheekPuff = 1
    T.browAngle = -1
    T.mouthOpen = 0.18
    T.mouthSmile = -0.5
    T.shake = 1
    T.tailAmp = 0.7
    T.tailSpeed = 5
    T.eyeOpen = 1
    T.eyeHappy = 0
    T.squash = 0
    T.shrink = 0
    if (this.t >= 6) this.enter('idle')
  }

  // ---------------- emo（眼神失焦下垂 + 身体缩 + 叹气气泡） ----------------
  _emo (dt) {
    const T = this.targets
    T.eyeOpen = 0.45
    T.eyeDroop = 1
    T.shrink = 1
    T.mouthSmile = -0.4
    T.mouthOpen = 0.1
    T.tailAmp = 0.15
    T.tailSpeed = 1
    T.breathAmp = 0.7
    T.breathSpeed = 0.7
    T.cheekPuff = 0
    T.shake = 0
    T.squash = 0
    this.override.lookYaw = 0
    this.override.yawnTilt = 0
    this.override.eyeDroop = 1
    if (this.lastSigh >= 3.2) {
      this.lastSigh = 0
      this.sigh.spawn()
    }
    if (this.t >= 10) {
      this.override.eyeDroop = 0
      this.enter('idle')
    }
  }

  // ---------------- lazy（趴下过渡，身体压扁/尾鳍摊开） ----------------
  _lazy (dt) {
    const T = this.targets
    const k = smooth(clamp(this.t / 2.2, 0, 1))
    T.squash = k
    T.eyeOpen = 1 - k * 0.3
    T.tailAmp = 0.2
    T.tailSpeed = 0.6
    T.breathAmp = 0.9
    T.breathSpeed = 0.7
    T.yawn = k * 0.6
    T.mouthOpen = k * 0.3
    T.shrink = 0
    T.shake = 0
    this.override.lookYaw = 0
    this.override.yawnTilt = k * 0.3
    if (this.t >= 2.6) this.enter('sleep')
  }

  // ---------------- sleep（闭眼 + 口水 + Zzz + 呼吸起伏） ----------------
  _sleep (dt) {
    const T = this.targets
    T.squash = 1
    T.eyeOpen = 0
    T.eyeHappy = 0
    T.eyeDroop = 0
    T.browAngle = 0
    T.mouthOpen = 0.12
    T.mouthSmile = 0
    T.cheekPuff = 0
    T.shake = 0
    T.shrink = 0
    T.tailAmp = 0.12
    T.tailSpeed = 1
    T.breathAmp = 0.8
    T.breathSpeed = 0.55
    T.yawn = 0
    this.override.lookYaw = 0
    this.override.yawnTilt = 0
    // 点击唤醒由 notifyClick 处理
  }

  // ---------------- waking（醒来过渡） ----------------
  _waking (dt) {
    const T = this.targets
    const k = smooth(clamp(this.t / 1.3, 0, 1))
    T.squash = 1 - k
    T.eyeOpen = lerp(0, 1, k)
    T.breathAmp = 1 + k * 0.3
    T.breathSpeed = 1.4
    T.mouthOpen = 0.5 * (1 - k)
    T.yawn = (1 - k) * 0.4
    T.tailAmp = 0.5
    T.tailSpeed = 4
    T.shrink = 0
    T.shake = 0
    this.override.lookYaw = 0
    this.override.yawnTilt = (1 - k) * 0.4
    if (this.t >= 1.6) this.enter('idle')
  }
}
