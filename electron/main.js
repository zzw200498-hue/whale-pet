// === electron/main.js ===
// 鲸鱼娘桌宠 3D - Electron 主进程
// 职责：创建透明置顶无边框窗口、全局光标轮询、窗口拖动、鼠标穿透开关
const { app, BrowserWindow, ipcMain, screen } = require('electron')
const path = require('path')

const WIN_W = 360
const WIN_H = 440

const gotLock = app.requestSingleInstanceLock()
if (!gotLock) {
  app.quit()
} else {
  // Windows 遮挡检测会导致后台窗口的 rAF 被暂停，桌宠必须关掉它
  app.commandLine.appendSwitch('disable-features', 'CalculateNativeWinOcclusion')
  let win = null

  function createWindow () {
    const wa = screen.getPrimaryDisplay().workArea
    win = new BrowserWindow({
      width: WIN_W,
      height: WIN_H,
      x: wa.x + wa.width - WIN_W - 60,
      y: wa.y + wa.height - WIN_H - 60,
      frame: false,               // 无边框
      transparent: false,
      backgroundColor: '#FF00FF', // magenta 透明色键底色
      hasShadow: false,
      resizable: false,
      maximizable: false,
      minimizable: false,
      fullscreenable: false,
      skipTaskbar: true,          // 不出现在任务栏
      focusable: false,           // 不抢焦点
      alwaysOnTop: true,          // 置顶
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        spellcheck: false,
        backgroundThrottling: false   // 关键：后台窗口禁用 rAF/定时器节流，否则桌宠不渲染
      }
    })

    win.setAlwaysOnTop(true, 'screen-saver')
    win.webContents.setBackgroundThrottling(false)
    // 初始整窗鼠标穿透（forward: 仍转发 mousemove 给渲染器，
    // 渲染器检测到鲸鱼本体像素后再局部放开交互）
    win.setIgnoreMouseEvents(true, { forward: true })

    const devUrl = process.env.VITE_DEV_SERVER_URL
    if (devUrl) {
      win.loadURL(devUrl)
    } else {
      win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'))
    }

    // 全局鼠标跟随：主进程以 ~30Hz 轮询光标 + 窗口位置，推送给渲染器
    setInterval(() => {
      if (!win || win.isDestroyed()) return
      const p = screen.getCursorScreenPoint()
      const [wx, wy] = win.getPosition()
      win.webContents.send('pet:cursor', { x: p.x, y: p.y, wx, wy })
    }, 33)

    // 周期重申置顶（防止被全屏应用/浏览器盖住）
    setInterval(() => {
      if (!win || win.isDestroyed()) return
      win.setAlwaysOnTop(true, 'screen-saver')
    }, 5000)
  }

  // ---- IPC ----
  ipcMain.handle('pet:get-cursor', () => screen.getCursorScreenPoint())
  ipcMain.handle('pet:get-position', () => (win && !win.isDestroyed() ? win.getPosition() : [0, 0]))
  ipcMain.on('pet:move-by', (_e, dx, dy) => {
    if (!win || win.isDestroyed()) return
    const [x, y] = win.getPosition()
    win.setPosition(Math.round(x + dx), Math.round(y + dy))
  })
  ipcMain.on('pet:set-ignore', (_e, v) => {
    if (!win || win.isDestroyed()) return
    win.setIgnoreMouseEvents(!!v, { forward: true })
  })
  ipcMain.on('pet:quit', () => app.quit())

  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) {
      win.show()
      win.setAlwaysOnTop(true, 'screen-saver')
    }
  })

  app.whenReady().then(createWindow)
  app.on('window-all-closed', () => app.quit())
}
