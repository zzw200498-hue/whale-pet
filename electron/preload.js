// === electron/preload.js ===
// 渲染进程桥接：只暴露最小 API
const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('petAPI', {
  getCursor: () => ipcRenderer.invoke('pet:get-cursor'),
  getPosition: () => ipcRenderer.invoke('pet:get-position'),
  moveBy: (dx, dy) => ipcRenderer.send('pet:move-by', dx, dy),
  setIgnore: (v) => ipcRenderer.send('pet:set-ignore', v),
  quit: () => ipcRenderer.send('pet:quit'),
  onCursor: (cb) => ipcRenderer.on('pet:cursor', (_e, d) => cb(d))
})
