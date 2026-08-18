// === src/pet/PetModel.js ===
// 程序化低模「蓝色小肥鱼」鲸鱼娘：Sphere 身体 + 鱼鳍耳 + 分叉尾 + 女仆装几何体拼装
// 不依赖任何外部模型/VRM。所有可动画部位通过 this.parts 暴露给状态机与鼠标跟随。
import * as THREE from 'three'

// ---------- 配色（来自视觉特征 JSON） ----------
const C = {
  primary: 0x1E88E5,   // 深海蓝（主色）
  light: 0x64B5F6,     // 浅蓝（发尾渐变）
  secondary: 0xFFF8E1, // 奶白（蕾丝/围裙）
  accent: 0x0D47A1,    // 深蓝（蝴蝶结）
  blush: 0xFF8A65,     // 暖橙（腮红）
  skin: 0xCFE8FF,      // 脸部浅蓝
  eye: 0x29B6F6,       // 大水蓝眼睛
  pupil: 0x0B3D91,     // 瞳孔深蓝
  mouth: 0x8D5B4C,     // 嘴
  white: 0xFFFFFF
}

const D2R = THREE.MathUtils.degToRad

// MeshPhysicalMaterial：半透发光（需求 1）
function mat (color, opts = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.45,
    metalness: 0.05,
    clearcoat: 0.2,
    clearcoatRoughness: 0.3,
    transparent: true,
    opacity: 0.94,
    depthWrite: true,
    emissive: 0x0D47A1,
    emissiveIntensity: 0.12,
    ...opts
  })
}

// 平面材质（腮红、高光，不受光影响更亮眼）
function flatMat (color) {
  return new THREE.MeshBasicMaterial({ color })
}

function mesh (geo, m) {
  const g = new THREE.Mesh(geo, m)
  return g
}

export class PetModel {
  constructor () {
    this.time = 0
    this.root = new THREE.Group()

    // 平滑参数（状态机写 targets，模型向 targets 插值，避免硬切）
    this.cur = {
      breathAmp: 1, breathSpeed: 1, tailAmp: 0, tailSpeed: 2,
      eyeOpen: 1, eyeHappy: 0, eyeDroop: 0, browAngle: 0,
      mouthOpen: 0, mouthSmile: 0, cheekPuff: 0,
      shake: 0, squash: 0, shrink: 0, yawn: 0
    }

    this._buildBody()
    this._buildTail()
    this._buildHead()
    this._buildMaidOutfit()
    this._buildAnchors()

    // 暴露可动画部位（供状态机 / 鼠标跟随使用）
    this.parts = {
      root: this.root,
      body: this.bodyGroup,
      head: this.headGroup,
      eyes: [this.eyeL, this.eyeR],
      brows: [this.browL, this.browR],
      cheeks: [this.cheekL, this.cheekR],
      mouth: this.mouth,
      tailGroup: this.tailGroup,
      zzzAnchor: this.zzzAnchor,
      mouthAnchor: this.mouthAnchor,
      bubbleAnchor: this.bubbleAnchor
    }

    // 初始姿态：尾巴微翘、身体微前倾
    this.root.rotation.x = 0.06
  }

  // ================= 身体 =================
  _buildBody () {
    const blue = mat(C.primary)
    const cream = mat(C.secondary, { emissiveIntensity: 0.06 })

    this.bodyGroup = new THREE.Group()      // 倾转/呼吸作用点
    this.root.add(this.bodyGroup)

    // 短圆躯干（微前倾）
    const torso = mesh(new THREE.SphereGeometry(0.62, 28, 24), blue)
    torso.scale.set(1.12, 1.0, 0.95)
    torso.position.y = 0.12
    this.bodyGroup.add(torso)
    this.torso = torso

    // 奶白肚皮
    const belly = mesh(new THREE.SphereGeometry(0.52, 24, 20), cream)
    belly.scale.set(0.92, 0.88, 0.62)
    belly.position.set(0, -0.02, 0.34)
    this.bodyGroup.add(belly)
    this.belly = belly

    // 手臂（短粗 + 圆手）
    this.armL = this._makeArm()
    this.armL.position.set(-0.62, 0.16, 0.12)
    this.armL.rotation.z = 0.25
    this.bodyGroup.add(this.armL)

    this.armR = this._makeArm()
    this.armR.position.set(0.62, 0.16, 0.12)
    this.armR.rotation.z = -0.25
    this.bodyGroup.add(this.armR)
  }

  _makeArm () {
    const g = new THREE.Group()
    const blue = mat(C.primary)
    const cream = mat(C.secondary)
    const up = mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.34, 10), blue)
    up.rotation.x = Math.PI / 2
    up.position.y = 0.18
    const hand = mesh(new THREE.SphereGeometry(0.14, 14, 12), cream)
    hand.position.y = 0.36
    // 袖口蕾丝
    const lace = mesh(new THREE.TorusGeometry(0.13, 0.03, 8, 16), cream)
    lace.position.y = 0.3
    g.add(up, hand, lace)
    return g
  }

  // ================= 分叉尾 =================
  _buildTail () {
    const blue = mat(C.primary)
    const light = mat(C.light, { emissiveIntensity: 0.08 })

    this.tailGroup = new THREE.Group()      // 尾巴摆动/摊开作用点
    this.tailGroup.position.set(0, -0.5, 0.05)
    this.bodyGroup.add(this.tailGroup)

    // 尾根
    const base = mesh(new THREE.SphereGeometry(0.16, 16, 12), blue)
    base.position.y = -0.08
    this.tailGroup.add(base)

    // 分叉尾鳍（鲸鱼尾瓣造型）
    const shape = new THREE.Shape()
    shape.moveTo(0, 0)
    shape.bezierCurveTo(0.3, 0.02, 0.62, 0.22, 0.64, 0.52)
    shape.bezierCurveTo(0.64, 0.58, 0.5, 0.58, 0.42, 0.5)
    shape.bezierCurveTo(0.2, 0.28, 0.08, 0.2, 0, 0.18)
    shape.bezierCurveTo(-0.08, 0.2, -0.2, 0.28, -0.42, 0.5)
    shape.bezierCurveTo(-0.5, 0.58, -0.64, 0.58, -0.64, 0.52)
    shape.bezierCurveTo(-0.62, 0.22, -0.3, 0.02, 0, 0)

    const ext = new THREE.ExtrudeGeometry(shape, {
      depth: 0.1, bevelEnabled: true, bevelThickness: 0.04,
      bevelSize: 0.03, bevelSegments: 2, curveSegments: 10
    })
    const fin = new THREE.Mesh(ext, blue)
    fin.geometry.center()
    fin.geometry.rotateX(Math.PI / 2)   // 摊平到 XZ 平面
    fin.rotation.x = 0.35               // 微翘
    fin.position.y = -0.22
    this.tailGroup.add(fin)
    this.tailFin = fin

    // 背鳍
    const dorsal = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.34, 12), light)
    dorsal.geometry.rotateX(-Math.PI / 2)
    dorsal.position.set(0, 0.28, -0.32)
    dorsal.scale.set(1, 1, 0.25)
    this.bodyGroup.add(dorsal)
  }

  // ================= 头 =================
  _buildHead () {
    this.headGroup = new THREE.Group()    // 头部转动作用点
    this.headGroup.position.y = 1.02
    this.bodyGroup.add(this.headGroup)

    const skin = mat(C.skin, { emissiveIntensity: 0.08 })
    const blue = mat(C.primary)
    const light = mat(C.light)

    // 圆脸
    const head = mesh(new THREE.SphereGeometry(0.6, 30, 26), skin)
    head.scale.set(1.02, 1.06, 1.0)
    head.position.z = 0.05
    this.headGroup.add(head)
    this.headMesh = head

    // 眼睛（pivot 组，供 lookAt 旋转）
    const eyeY = 0.18
    const eyeZ = 0.5
    this.eyeL = this._makeEye()
    this.eyeL.position.set(-0.26, eyeY, eyeZ)
    this.headGroup.add(this.eyeL)

    this.eyeR = this._makeEye()
    this.eyeR.position.set(0.26, eyeY, eyeZ)
    this.headGroup.add(this.eyeR)

    // 眉毛
    this.browL = this._makeBrow()
    this.browL.position.set(-0.26, 0.4, 0.52)
    this.headGroup.add(this.browL)
    this.browR = this._makeBrow()
    this.browR.position.set(0.26, 0.4, 0.52)
    this.headGroup.add(this.browR)

    // 腮红
    this.cheekL = this._makeCheek()
    this.cheekL.position.set(-0.42, 0.02, 0.4)
    this.headGroup.add(this.cheekL)
    this.cheekR = this._makeCheek()
    this.cheekR.position.set(0.42, 0.02, 0.4)
    this.headGroup.add(this.cheekR)

    // 嘴
    this.mouth = mesh(new THREE.SphereGeometry(0.09, 16, 12), mat(C.mouth, { emissiveIntensity: 0.02 }))
    this.mouth.scale.set(1.4, 0.7, 0.5)
    this.mouth.position.set(0, -0.18, 0.55)
    this.headGroup.add(this.mouth)

    this._buildHair()
    this._buildFinEars()
  }

  _makeEye () {
    const g = new THREE.Group()
    const sclera = mesh(new THREE.SphereGeometry(0.14, 18, 16), flatMat(C.white))
    const iris = mesh(new THREE.SphereGeometry(0.085, 16, 14), flatMat(C.eye))
    iris.position.z = 0.06
    const pupil = mesh(new THREE.SphereGeometry(0.045, 12, 10), flatMat(C.pupil))
    pupil.position.z = 0.12
    const hi = mesh(new THREE.SphereGeometry(0.03, 8, 8), flatMat(C.white))
    hi.position.set(-0.035, 0.04, 0.15)
    g.add(sclera, iris, pupil, hi)
    return g
  }

  _makeBrow () {
    const b = mesh(new THREE.BoxGeometry(0.2, 0.045, 0.05), mat(C.accent, { transparent: false }))
    return b
  }

  _makeCheek () {
    const c = mesh(new THREE.SphereGeometry(0.11, 14, 12), flatMat(C.blush))
    c.scale.set(1.1, 0.8, 0.35)
    return c
  }

  // ---------- 亮蓝长卷发（渐变至浅蓝）+ 呆毛 + 蝴蝶结 ----------
  _buildHair () {
    const blue = mat(C.primary)
    const light = mat(C.light)

    // 后发（大球包住后脑）
    const back = mesh(new THREE.SphereGeometry(0.68, 28, 24), blue)
    back.scale.set(1.04, 1.1, 0.82)
    back.position.set(0, 0.08, -0.28)
    this.headGroup.add(back)

    // 刘海（前半球）
    const fringe = mesh(new THREE.SphereGeometry(0.63, 26, 22), blue)
    fringe.scale.set(1.05, 0.78, 1.0)
    fringe.position.set(0, 0.32, 0.08)
    this.headGroup.add(fringe)

    // 两侧卷发（渐变至浅蓝）
    const curls = [
      { x: -0.55, y: -0.18, z: -0.05, r: 0.3, s: 1.0 },
      { x: -0.5, y: -0.55, z: -0.15, r: 0.26, s: 0.92 },
      { x: -0.38, y: -0.88, z: -0.12, r: 0.22, s: 0.82 },
      { x: 0.55, y: -0.18, z: -0.05, r: 0.3, s: 1.0 },
      { x: 0.5, y: -0.55, z: -0.15, r: 0.26, s: 0.92 },
      { x: 0.38, y: -0.88, z: -0.12, r: 0.22, s: 0.82 }
    ]
    for (let i = 0; i < curls.length; i++) {
      const c = curls[i]
      const m = i < 3 ? blue : light
      const curl = mesh(new THREE.SphereGeometry(c.r, 18, 16), m)
      curl.scale.set(c.s, 1.15, 0.8)
      curl.position.set(c.x, c.y, c.z)
      this.headGroup.add(curl)
    }

    // 呆毛
    const ahogeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.75, 0.15),
      new THREE.Vector3(0.05, 1.02, 0.18),
      new THREE.Vector3(-0.06, 1.2, 0.1)
    ])
    const ahoge = mesh(new THREE.TubeGeometry(ahogeCurve, 12, 0.035, 8, false), blue)
    this.headGroup.add(ahoge)

    // 两侧蝴蝶结（发饰）
    this.headGroup.add(this._makeBow(-0.62, 0.1, 0.0, -0.5))
    this.headGroup.add(this._makeBow(0.62, 0.1, 0.0, 0.5))

    // 女仆发箍（奶白缎带 + 蕾丝边）
    const band = mesh(new THREE.TorusGeometry(0.52, 0.055, 10, 28), mat(C.secondary, { transparent: false }))
    band.rotation.x = -0.35
    band.position.set(0, 0.44, 0.05)
    band.scale.set(1.1, 0.85, 1.0)
    this.headGroup.add(band)
  }

  _makeBow (x, y, z, yaw) {
    const g = new THREE.Group()
    const accent = mat(C.accent, { transparent: false })
    const l = mesh(new THREE.BoxGeometry(0.3, 0.06, 0.09), accent)
    l.rotation.z = 0.5
    l.position.x = -0.14
    const r = mesh(new THREE.BoxGeometry(0.3, 0.06, 0.09), accent)
    r.rotation.z = -0.5
    r.position.x = 0.14
    const knot = mesh(new THREE.SphereGeometry(0.06, 10, 8), accent)
    g.add(l, r, knot)
    g.position.set(x, y, z)
    g.rotation.y = yaw
    return g
  }

  // ---------- 鱼鳍耳（蓝色 + 白色蕾丝边） ----------
  _buildFinEars () {
    const blue = mat(C.primary)
    const white = mat(C.secondary)

    const mkEar = (side) => {
      const g = new THREE.Group()
      const fin = mesh(new THREE.ConeGeometry(0.2, 0.4, 14), blue)
      fin.geometry.rotateX(Math.PI / 2)
      fin.scale.set(1, 1, 0.28)
      fin.position.x = side * 0.12
      const lace = mesh(new THREE.TorusGeometry(0.1, 0.028, 8, 16), white)
      lace.position.x = side * 0.22
      lace.position.z = 0.02
      lace.rotation.z = side * 0.6
      g.add(fin, lace)
      g.rotation.z = side * 0.5
      g.rotation.y = -side * 0.35
      return g
    }

    const el = mkEar(-1)
    el.position.set(-0.58, 0.28, 0.05)
    this.headGroup.add(el)
    const er = mkEar(1)
    er.position.set(0.58, 0.28, 0.05)
    this.headGroup.add(er)
  }

  // ================= 女仆装 =================
  _buildMaidOutfit () {
    const blue = mat(C.primary)
    const cream = mat(C.secondary)

    // 裙摆（锥台）
    const skirt = mesh(new THREE.CylinderGeometry(0.5, 0.78, 0.34, 22), blue)
    skirt.position.y = -0.28
    this.bodyGroup.add(skirt)

    // 裙摆蕾丝边（一串小球）
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2
      const r = 0.78
      const ball = mesh(new THREE.SphereGeometry(0.045, 8, 8), cream)
      ball.position.set(Math.cos(a) * r, -0.45, Math.sin(a) * r)
      this.bodyGroup.add(ball)
    }

    // 白色蕾丝围裙
    const apron = mesh(new THREE.BoxGeometry(0.42, 0.42, 0.04), cream)
    apron.position.set(0, -0.05, 0.36)
    this.bodyGroup.add(apron)
    // 荷叶边（围裙底边）
    for (let i = -4; i <= 4; i++) {
      const frill = mesh(new THREE.SphereGeometry(0.05, 8, 8), cream)
      frill.position.set(i * 0.1, -0.27, 0.34)
      this.bodyGroup.add(frill)
    }
    // 围裙上的小鲸鱼图案
    const whale = new THREE.Group()
    const wb = mesh(new THREE.SphereGeometry(0.06, 10, 8), mat(C.primary, { transparent: false }))
    wb.scale.set(1.4, 0.9, 0.6)
    const wt = mesh(new THREE.ConeGeometry(0.035, 0.08, 8), mat(C.primary, { transparent: false }))
    wt.geometry.rotateX(-Math.PI / 2)
    wt.rotation.y = 0.5
    wt.position.x = 0.05
    wt.position.y = 0.05
    whale.add(wb, wt)
    whale.position.set(-0.02, -0.28, 0.39)
    this.bodyGroup.add(whale)

    // 背后大蝴蝶结
    const bow = new THREE.Group()
    const bl = mesh(new THREE.BoxGeometry(0.34, 0.07, 0.08), mat(C.accent, { transparent: false }))
    bl.rotation.z = 0.55
    bl.position.x = -0.15
    const br = mesh(new THREE.BoxGeometry(0.34, 0.07, 0.08), mat(C.accent, { transparent: false }))
    br.rotation.z = -0.55
    br.position.x = 0.15
    const bk = mesh(new THREE.SphereGeometry(0.07, 10, 8), mat(C.accent, { transparent: false }))
    bow.add(bl, br, bk)
    bow.position.set(0, 0.18, -0.55)
    bow.rotation.y = 0.15
    this.bodyGroup.add(bow)

    // 围裙肩带（两条白带）
    const strapL = mesh(new THREE.BoxGeometry(0.05, 0.5, 0.03), cream)
    strapL.position.set(-0.22, 0.2, 0.34)
    strapL.rotation.z = 0.18
    this.bodyGroup.add(strapL)
    const strapR = mesh(new THREE.BoxGeometry(0.05, 0.5, 0.03), cream)
    strapR.position.set(0.22, 0.2, 0.34)
    strapR.rotation.z = -0.18
    this.bodyGroup.add(strapR)
  }

  // ================= 效果锚点 =================
  _buildAnchors () {
    // 头顶（Zzz 出生点）
    this.zzzAnchor = new THREE.Object3D()
    this.zzzAnchor.position.set(0.1, 1.05, 0.2)
    this.headGroup.add(this.zzzAnchor)

    // 嘴角（口水出生点）
    this.mouthAnchor = new THREE.Object3D()
    this.mouthAnchor.position.set(0.16, -0.26, 0.52)
    this.headGroup.add(this.mouthAnchor)

    // 面前（叹气气泡出生点）
    this.bubbleAnchor = new THREE.Object3D()
    this.bubbleAnchor.position.set(0, -0.1, 0.85)
    this.headGroup.add(this.bubbleAnchor)
  }

  // ================= 每帧更新 =================
  // targets: 状态机输出的目标参数；override: 鼠标跟随的额外偏移输入
  update (dt, targets, override = {}) {
    this.time += dt
    const c = this.cur
    const L = THREE.MathUtils.lerp
    const f = 0.12
    const t = targets

    // --- 参数平滑（不硬切） ---
    c.breathAmp = L(c.breathAmp, t.breathAmp ?? 1, f)
    c.breathSpeed = L(c.breathSpeed, t.breathSpeed ?? 1, f)
    c.tailAmp = L(c.tailAmp, t.tailAmp ?? 0, f)
    c.tailSpeed = L(c.tailSpeed, t.tailSpeed ?? 2, f)
    c.eyeOpen = L(c.eyeOpen, t.eyeOpen ?? 1, f)
    c.eyeHappy = L(c.eyeHappy, t.eyeHappy ?? 0, f)
    c.eyeDroop = L(c.eyeDroop, t.eyeDroop ?? 0, f)
    c.browAngle = L(c.browAngle, t.browAngle ?? 0, f)
    c.mouthOpen = L(c.mouthOpen, t.mouthOpen ?? 0, f)
    c.mouthSmile = L(c.mouthSmile, t.mouthSmile ?? 0, f)
    c.cheekPuff = L(c.cheekPuff, t.cheekPuff ?? 0, f)
    c.shake = L(c.shake, t.shake ?? 0, f)
    c.squash = L(c.squash, t.squash ?? 0, f)
    c.shrink = L(c.shrink, t.shrink ?? 0, f)
    c.yawn = L(c.yawn, t.yawn ?? 0, f)

    // --- 呼吸（身体缩放起伏） ---
    const br = Math.sin(this.time * 2.1 * c.breathSpeed)
    this.bodyGroup.scale.y = 1 + br * 0.028 * c.breathAmp
    this.bodyGroup.scale.x = 1 - br * 0.012 * c.breathAmp
    this.bodyGroup.scale.z = 1 - br * 0.01 * c.breathAmp

    // --- 尾巴摆动 ---
    this.tailGroup.rotation.y = Math.sin(this.time * c.tailSpeed) * 0.5 * c.tailAmp

    // --- 眼睛 ---
    const eyeScaleY = 0.12 + 0.88 * c.eyeOpen * (1 - 0.45 * c.eyeHappy)
    this.eyeL.scale.y = eyeScaleY
    this.eyeR.scale.y = eyeScaleY
    const eyeY = (c.eyeDroop * 0.05 + c.eyeHappy * -0.03)
    this.eyeL.position.y = 0.18 + eyeY
    this.eyeR.position.y = 0.18 + eyeY

    // --- 眉毛（怒：内端下压；喜：上挑） ---
    const browRot = c.browAngle * 0.55 + c.eyeHappy * -0.35
    const browY = 0.4 + c.eyeHappy * 0.05 + c.browAngle * 0.03
    this.browL.rotation.z = browRot
    this.browR.rotation.z = -browRot
    this.browL.position.y = browY
    this.browR.position.y = browY

    // --- 嘴（微笑宽度 / 张开 / 哈欠） ---
    const mw = 0.8 + c.mouthSmile * 0.9 + c.mouthOpen * 0.3
    const mh = 0.5 + c.mouthOpen * 1.5 + c.yawn * 1.4
    this.mouth.scale.x = Math.max(0.15, mw)
    this.mouth.scale.y = Math.max(0.12, mh)

    // --- 腮帮（生气鼓腮） ---
    const puff = 1 + c.cheekPuff * 0.6
    this.cheekL.scale.set(1.1 * puff, 0.8 * puff, 0.35 * puff)
    this.cheekR.scale.set(1.1 * puff, 0.8 * puff, 0.35 * puff)

    // --- 生气/惊吓 抖动 ---
    this.root.position.x = Math.sin(this.time * 36) * 0.035 * c.shake
    this.root.position.y = Math.sin(this.time * 53) * 0.018 * c.shake

    // --- 趴下（lazy/sleep）：身体压扁、尾鳍摊开 ---
    const sq = c.squash
    const sy = 1 - sq * 0.42
    const sx = 1 + sq * 0.22
    const sz = 1 + sq * 0.18
    this.root.scale.set(sx, sy, sz)
    this.root.rotation.x = 0.06 + sq * 0.3
    this.tailGroup.rotation.x = 0 + sq * 0.95       // 尾鳍摊平
    this.tailGroup.position.y = -0.5 - sq * 0.08

    // --- emo 忧郁：整体缩小 ---
    const shrink = 1 - c.shrink * 0.24
    this.root.scale.multiplyScalar(shrink)
  }
}
