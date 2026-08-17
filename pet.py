# -*- coding: utf-8 -*-
"""
鲸鱼娘桌宠 (Whale Girl Desktop Pet)
====================================
一个像以前 QQ 企鹅一样的桌面小宠物。

功能：
  - 无边框、置顶、透明背景（用 magenta 洋红色做色键抠图）
  - 左键按住拖拽移动
  - 单击：切换为 happy（开心）表情，1 秒后恢复 idle（待机）
  - 每 3~5 秒随机切换 idle / blink / sad 表情
  - 右键点击或按 Esc：退出

依赖：pillow（PIL）
  pip install pillow

运行（无黑框）：
  pythonw.exe pet.py
"""
import os
import random
import time
import tkinter as tk

from PIL import Image, ImageTk

# ---------------------------------------------------------------------------
# 配置
# ---------------------------------------------------------------------------
BASE_DIR = os.path.dirname(os.path.abspath(__file__))   # 脚本所在目录
MAGENTA = (255, 0, 255)                                  # 透明色键（洋红）
CANVAS_W, CANVAS_H = 240, 280                            # 统一画布大小（窗口尺寸）
EMOTIONS = ("idle", "happy", "sad", "blink")             # 4 种表情文件名
CLICK_HAPPY_MS = 1000                                    # 单击后 happy 的持续时间
RANDOM_MIN_MS, RANDOM_MAX_MS = 3000, 5000                # 随机表情间隔 3~5 秒
CLICK_MOVE_THRESHOLD = 6                                 # 超过该像素位移视为拖拽


def load_emotion(name):
    """加载一张表情 PNG。

    - 洋红背景图：直接保留洋红，交给 tkinter 的色键抠成透明；
    - 带透明通道的图：半透明像素也统一成纯洋红，保证窗口内只有
      不透明像素可见；
    - 最后等比缩放并居中到统一画布，使切换表情时窗口大小不变。
    """
    path = os.path.join(BASE_DIR, name + ".png")
    if not os.path.exists(path):
        return None

    img = Image.open(path).convert("RGBA")
    px = img.load()
    w, h = img.size
    for y in range(h):
        for x in range(w):
            r, g, b, a = px[x, y]
            # 半透明像素 或 接近洋红的像素 -> 纯洋红（会被色键抠掉）
            if a < 160 or (r >= 190 and b >= 190 and g <= 110):
                px[x, y] = (255, 0, 255, 255)
            else:
                px[x, y] = (r, g, b, 255)
    img = img.convert("RGB")

    # 等比缩放：放大用最近邻（保持像素风），缩小用 LANCZOS（更平滑）
    scale = min(CANVAS_W / w, CANVAS_H / h)
    nw = max(1, int(round(w * scale)))
    nh = max(1, int(round(h * scale)))
    resample = Image.NEAREST if scale >= 1.0 else Image.LANCZOS
    img = img.resize((nw, nh), resample)

    # 居中粘贴到洋红画布
    canvas = Image.new("RGB", (CANVAS_W, CANVAS_H), MAGENTA)
    canvas.paste(img, ((CANVAS_W - nw) // 2, (CANVAS_H - nh) // 2))
    return canvas


class WhalePet:
    def __init__(self, root):
        self.root = root
        root.title("鲸鱼娘桌宠")
        root.overrideredirect(True)                       # 无边框
        root.attributes("-topmost", True)                 # 始终置顶
        try:
            # Windows 专用：洋红像素变透明（且可点击穿透）
            root.attributes("-transparentcolor", "#FF00FF")
        except tk.TclError:
            pass

        self.canvas = tk.Canvas(root, width=CANVAS_W, height=CANVAS_H,
                                bg="#FF00FF", highlightthickness=0, bd=0)
        self.canvas.pack()

        # 加载全部表情
        self.photos = {}
        for name in EMOTIONS:
            img = load_emotion(name)
            if img is not None:
                self.photos[name] = ImageTk.PhotoImage(img)
        if "idle" not in self.photos:
            raise SystemExit("缺少 idle.png，请把 4 张表情图（idle/happy/sad/blink）放到脚本同目录")

        # 状态
        self.emotion = "idle"
        self.forced_until = 0.0        # 强制表情（如点击后的 happy）结束时间戳
        self._pressed = False
        self._moved = False
        self._press_xy = (0, 0)
        self._offset = (0, 0)

        # 事件绑定
        self.canvas.bind("<ButtonPress-1>", self.on_press)
        self.canvas.bind("<B1-Motion>", self.on_drag)
        self.canvas.bind("<ButtonRelease-1>", self.on_release)
        self.canvas.bind("<Button-3>", self.on_right_click)
        root.bind("<Escape>", lambda _e: root.destroy())

        # 默认出现在屏幕右下角
        self.place_bottom_right()
        self.show("idle")
        self.schedule_random()

    # ------------------------------------------------------------------
    # 显示
    # ------------------------------------------------------------------
    def show(self, name):
        if name in self.photos:
            self.emotion = name
            self.canvas.delete("all")
            self.canvas.create_image(CANVAS_W // 2, CANVAS_H // 2,
                                     image=self.photos[name])

    def place_bottom_right(self):
        self.root.update_idletasks()
        sw = self.root.winfo_screenwidth()
        sh = self.root.winfo_screenheight()
        self.root.geometry(f"+{sw - CANVAS_W - 60}+{sh - CANVAS_H - 60}")

    # ------------------------------------------------------------------
    # 拖拽 / 单击
    # ------------------------------------------------------------------
    def on_press(self, e):
        self._pressed = True
        self._moved = False
        self._press_xy = (e.x_root, e.y_root)
        self._offset = (e.x_root - self.root.winfo_x(),
                        e.y_root - self.root.winfo_y())

    def on_drag(self, e):
        if not self._pressed:
            return
        if (abs(e.x_root - self._press_xy[0]) > CLICK_MOVE_THRESHOLD or
                abs(e.y_root - self._press_xy[1]) > CLICK_MOVE_THRESHOLD):
            self._moved = True
        self.root.geometry(f"+{e.x_root - self._offset[0]}+{e.y_root - self._offset[1]}")

    def on_release(self, e):
        if not self._pressed:
            return
        self._pressed = False
        if not self._moved:
            self.pet_clicked()          # 位移很小 -> 判定为单击

    def pet_clicked(self):
        """单击：切换 happy 表情，1 秒后恢复 idle。"""
        self.forced_until = time.time() + CLICK_HAPPY_MS / 1000.0
        self.show("happy")
        self.root.after(CLICK_HAPPY_MS, self.check_forced)

    def check_forced(self):
        if time.time() < self.forced_until:
            # 1 秒内又点了，顺延检查
            self.root.after(100, self.check_forced)
        else:
            self.forced_until = 0.0
            self.show("idle")

    # ------------------------------------------------------------------
    # 随机表情（每 3~5 秒一次）
    # ------------------------------------------------------------------
    def schedule_random(self):
        delay = random.randint(RANDOM_MIN_MS, RANDOM_MAX_MS)
        self.root.after(delay, self.random_tick)

    def random_tick(self):
        if time.time() < self.forced_until:
            pass                        # 强制表情期间不打扰
        else:
            choice = random.choice(("idle", "blink", "sad"))
            self.show(choice)
            if choice != "idle":
                # blink/sad 显示 1.5 秒后回到 idle（若期间无强制表情）
                def revert():
                    if time.time() >= self.forced_until:
                        self.show("idle")
                self.root.after(1500, revert)
        self.schedule_random()

    # ------------------------------------------------------------------
    # 退出
    # ------------------------------------------------------------------
    def on_right_click(self, _e):
        self.root.destroy()


def main():
    root = tk.Tk()
    WhalePet(root)
    root.mainloop()


if __name__ == "__main__":
    main()
