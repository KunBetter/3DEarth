# 🪐 太阳系九大行星 3D 演示

面向儿童科学教育的交互式 3D 太阳系演示网页。

## 快速启动

```bash
cd solar-system
python3 -m http.server 8080
# 浏览器打开 http://localhost:8080
```

## 功能

| 功能 | 说明 |
|------|------|
| ☀️ 太阳 | 2K 真实纹理 + 三层辉光光晕 |
| 🪐 九大行星 | 水星→冥王星，全部使用 Solar System Scope 2K 纹理 |
| 🔄 自转+公转 | 周期比例基于真实数据 |
| 💫 土星环 | RingGeometry + 渐变纹理 |
| 🌙 地球月球 | 月球绕地球公转 |
| 🌌 银河星空 | 7600+ 圆形粒子，盘状分布 |
| ⭐ 星星闪烁 | 三层不同频率的呼吸闪烁 |
| ☄️ 小行星带 | 2500 粒子 (Mars-Jupiter) |
| ⏱️ 时间控制 | 播放/暂停 + 0.25x/1x 速度 |
| 📅 模拟日期 | 实时显示 |
| 🎥 相机 | 拖拽/滚轮 + 俯视/侧视/巡游 |
| 🖱 交互 | 点击行星查看科学信息卡 |
| ⌨️ 快捷键 | 空格(播放) 1/2(速度) Esc(关闭卡片) |
| 📱 响应式 | 桌面端 + 移动端适配 |
| 🎨 柔和光照 | 暗面可见纹理，亮面不过曝 |

## 技术栈

- **Three.js r174** (CDN importmap)
- 纯 HTML/CSS/JS，零构建依赖
- 行星纹理来自 [Solar System Scope](https://www.solarsystemscope.com/textures/)（教育用途免费）

## 文件结构

```
solar-system/
├── index.html              # 主文件 1543 行 (HTML/CSS/JS)
├── textures/               # 行星纹理 (共 4.0MB)
│   ├── sun.jpg             # 太阳
│   ├── mercury.jpg         # 水星
│   ├── venus_atmosphere.jpg # 金星
│   ├── earth_daymap.jpg    # 地球
│   ├── mars.jpg            # 火星
│   ├── jupiter.jpg         # 木星
│   ├── saturn.jpg          # 土星
│   ├── uranus.jpg          # 天王星
│   └── neptune.jpg         # 海王星
└── README.md
```

> 冥王星使用程序化生成纹理（无公开 2K 纹理源）
