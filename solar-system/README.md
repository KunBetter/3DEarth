# 🪐 太阳系九大行星 3D 演示

面向儿童科学教育的交互式 3D 太阳系演示网页。

## 快速启动

```bash
cd solar-system
python3 -m http.server 8080
# 浏览器打开 http://localhost:8080
```

> 需要 HTTP 服务（ES modules 不支持 `file://` 协议跨域）

## 功能

| 功能 | 说明 |
|------|------|
| ☀️ 太阳 | 2K 真实纹理 + 三层辉光光晕 |
| 🪐 九大行星 | 水星→冥王星，全部使用 Solar System Scope 2K 纹理 |
| 🔄 自转+公转 | 周期比例基于真实数据 |
| 💫 土星环 | RingGeometry + 渐变纹理 |
| 🌙 地球月球 | 月球绕地球公转 |
| 🌌 银河星空 | 7600+ 圆形粒子，盘状分布（3 层） |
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

- **Three.js r174** (CDN importmap，自动回退 jsdelivr)
- ES Modules 架构，零构建依赖
- 行星纹理来自 [Solar System Scope](https://www.solarsystemscope.com/textures/)（教育用途免费）
- 冥王星等缺少纹理的星体自动使用程序化生成

## 文件结构

```
solar-system/
├── index.html                  # 入口文件 (361 行 HTML/CSS + CDN fallback)
├── main.js                     # 编排器：场景/相机/渲染器/动画循环
├── data/
│   └── planets.js              # 行星数据（公转周期、尺寸、纹理映射）
├── scene/
│   ├── starfield.js            # 三层层层星空
│   ├── sun.js                  # 太阳 + 辉光 sprites
│   ├── planets.js              # 行星、轨道、卫星、标签
│   └── asteroids.js            # 小行星带
├── textures/
│   ├── procedural.js           # 程序化纹理生成（10 种星体 + 辉光/星点/环）
│   └── *.jpg                   # 2K 真实纹理 (共 4.0MB)
├── ui/
│   └── controls.js             # 播放/速度/相机预设/巡游/信息卡/快捷键
└── README.md
```

## 性能优化

- shadowMap 已关闭（原版启用但未配置，浪费 GPU 显存）
- 动画泄漏修复（`animateCamera` 支持取消前一个动画）
- 冗余条件判断合并（`effectiveDt > 0` 从每帧 3 次降为 1 次）
