# 🐋 鲸鱼娘桌宠 3D（蓝色小肥鱼）

Windows 桌面 3D 桌宠：Electron + Vue3 + three.js 程序化低模「蓝色小肥鱼」鲸鱼娘，
女仆装 + 分叉尾 + 鱼鳍耳，MeshPhysicalMaterial 半透发光，不依赖任何外部模型/VRM。

## 运行

```bash
npm install     # 安装依赖（electron/vue/three + 构建工具）
npm start       # 构建渲染层并启动桌宠
```

启动后小肥鱼出现在**屏幕右下角**，无边框、置顶、magenta 透明色键、空白区域鼠标穿透。

## 操作

| 操作 | 效果 |
| --- | --- |
| 移动鼠标 | 三级跟随：眼球 lookAt(灵敏0.7/±40°) → 头部微转(0.4/±25°) → 身体微倾(0.2/±10°)，全部 lerp(0.1) 缓动 |
| 左键按住拖动 | 拖动小肥鱼 |
| 左键双击 | happy（眼睛弯+尾巴快摆），800ms 后回 idle |
| 右键点击本体 | 菜单：待机 / 开心 / 生气 / 忧郁 / 睡觉 / 退出 |
| 睡眠中单击 | 播放"醒来"过渡回 idle |

## 状态机（Ice-teapop 睡眠链）

- **idle**：呼吸缩放 + 尾巴摆 + 随机眨眼(3~6s) + 偶尔东张西望/打哈欠
- **lazy→sleep**：idle 累计 90~180s 概率触发 → 先播"趴下"过渡（身体压扁、尾鳍摊开）→
  sleep：闭眼、嘴角口水拉长、头顶 Zzz 上浮淡出、缓慢呼吸起伏；点击唤醒
- **happy**：双击触发，800ms 回 idle；**angry**：鼓腮+眉下压+身体抖动；
  **emo**：眼神失焦下垂+身体缩+叹气气泡
- 所有状态切换经 lerp/权重平滑过渡，不硬切

## 开机自启

项目根目录运行（或双击执行）：

```powershell
powershell -ExecutionPolicy Bypass -File install_startup.ps1
```

会向 Windows「启动」目录写入快捷方式（目标 = `node_modules\electron\dist\electron.exe`，
参数 = 项目路径），下次开机自动出现。取消自启：删除启动文件夹里的 `鲸鱼娘桌宠3D.lnk`。

> 注意：开机自启依赖已构建产物 `dist/`（先跑一次 `npm start`）。

## 目录结构

```
whale-pet/
├── electron/
│   ├── main.js          # 主进程：透明置顶窗口、全局光标轮询、拖拽、穿透开关
│   └── preload.js       # 渲染进程桥接（contextBridge）
├── src/
│   ├── main.js          # Vue 入口
│   ├── App.vue          # 场景编排 / 输入 / magenta 像素采样穿透 / 菜单
│   └── pet/
│       ├── PetModel.js      # 程序化小肥鱼模型（几何体拼装 + 动画参数）
│       ├── MouseFollow.js   # 三级鼠标跟随
│       ├── StateMachine.js  # 状态机（idle/happy/angry/emo/lazy/sleep/waking）
│       └── effects/
│           ├── Zzz.js       # 睡眠 Zzz 特效
│           ├── Saliva.js    # 口水特效
│           └── Sigh.js      # 叹气气泡特效
├── index.html
├── vite.config.js
└── package.json
```

## 常见问题

- **窗口是纯色方块/看不到鱼**：换用 GPU 正常的环境，或给 electron 加 `--disable-gpu` 参数。
- **点击鱼没反应**：穿透采样依赖 `preserveDrawingBuffer`，若某显卡驱动异常，
  可在 `src/App.vue` 的 `samplePixel` 里加打印排查。
- **感觉跟随方向反了**：`src/pet/MouseFollow.js` 中旋转符号取反即可。
- **改随机间隔**：`src/pet/StateMachine.js` 顶部的 `rand(3,6)`（眨眼）与
  `sleepThreshold`（睡眠触发）等常量。
