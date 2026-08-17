# 鲸鱼娘桌宠 🐋

一个像以前 QQ 企鹅一样的 Windows 桌面宠物：透明背景、无边框、置顶，
会待机、眨眼、难过，点击它还会开心起来。支持鼠标拖拽。

## 文件清单

| 文件 | 说明 |
| --- | --- |
| `pet.py` | 主程序（单文件，tkinter + PIL 实现） |
| `idle.png` | 待机表情 |
| `happy.png` | 开心表情（单击时显示） |
| `sad.png` | 难过表情（随机出现） |
| `blink.png` | 眨眼表情（随机出现） |
| `启动鲸鱼娘桌宠.bat` | 双击运行（用 pythonw 隐藏黑框） |
| `安装开机自启.bat` | 双击创建开机自启快捷方式 |
| `install_startup.ps1` | 被上面的 bat 调用的自启安装脚本 |
| `README.md` | 本说明 |

## 一、安装依赖（只需一次）

1. 安装 Python 3.10+：
   - 官网下载：<https://www.python.org/downloads/>
   - 或命令行：`winget install Python.Python.3.12`
   - ⚠️ 安装时务必勾选 **"Add python.exe to PATH"**
2. 打开命令提示符（Win+R 输入 `cmd`），运行：
   ```
   pip install pillow
   ```

## 二、运行

- 方式 1（推荐）：双击 `C:\WhalePet\启动鲸鱼娘桌宠.bat`，无黑框。
- 方式 2：Win+R 运行：
  ```
  pythonw.exe "C:\WhalePet\pet.py"
  ```
- 方式 3（调试用，有黑框）：在 C:\WhalePet 目录下运行 `python pet.py`。

启动后鲸鱼娘会出现在**屏幕右下角**。

## 三、操作说明

| 操作 | 效果 |
| --- | --- |
| 左键按住拖动 | 移动鲸鱼娘 |
| 单击左键 | 显示 **happy**（开心），1 秒后恢复 idle |
| （自动）每 3~5 秒 | 随机切换 idle / blink / sad 表情 |
| 右键点击 / 按 Esc | 退出 |

## 四、开机自启（可选）

本目录的 `安装开机自启.bat` 已经可以一键安装；双击它即可
（本机安装时已自动执行过，验证通过）。

手动创建方法：
1. Win+R 输入 `shell:startup` 回车，打开"启动"文件夹；
2. 右键 → 新建 → 快捷方式；
3. 位置填：`pythonw.exe "C:\WhalePet\pet.py"`（pythonw.exe 在
   `C:\Users\你的用户名\AppData\Local\Programs\Python\Python312\`）；
4. 起始位置填：`C:\WhalePet`，命名保存。

**取消自启**：删除"启动"文件夹里的 `鲸鱼娘桌宠.lnk` 即可。

## 五、素材来源

素材来自 GitHub 开源项目（透明背景鲸鱼娘，MIT 等开源许可）：

- idle / happy / blink：`chenthreegold/deepseek-whale-pet` 的
  `assets/frames_magenta/`（洋红底帧，正好配合本程序的 magenta 色键抠图）
- sad（难过/哭泣）：`xituisuany-max/dsh-client-ui-pet` 的
  `assets/pet/cry_0/` 序列帧

**替换表情**：直接用自己的同名 PNG 覆盖对应文件即可，无需改代码。
尺寸不限，程序会自动等比缩放并居中（画布 240×280）。

## 六、常见问题

- **双击 bat 闪一下就没了**：多半是没装 Python，或没勾选 Add to PATH。
  先执行"安装依赖"步骤，再运行 `python pet.py` 看报错。
- **背景不是透明的**：Windows 不支持 `-transparentcolor` 的旧系统上，
  洋红区域会显示为粉色；Win10/11 上正常。
- **想让鲸鱼大一点/小一点**：改 `pet.py` 顶部的 `CANVAS_W, CANVAS_H`。
- **想改随机表情间隔**：改 `RANDOM_MIN_MS / RANDOM_MAX_MS`（默认 3000~5000 毫秒）。
