# 🪐 太阳系九大行星 3D 演示

面向儿童科学教育的交互式 3D 太阳系演示网页。

## 快速启动

```bash
cd solar-system
python3 -m http.server 8080
# 浏览器打开 http://localhost:8080
```

> 需要 HTTP 服务（ES modules 不支持 `file://` 协议跨域）

> 开发调试：用 `index.html?debug` 打开后，可在控制台访问
> `window.__solarSystem.planetPositions()` / `projectPlanet(id)`。

> 完整优化记录见 [CHANGELOG.md](CHANGELOG.md)，后续优化计划见 [TODO.md](TODO.md)。

## 功能

| 功能 | 说明 |
|------|------|
| ☀️ 太阳 | 2K 真实纹理 + 三层辉光光晕 |
| 🪐 九大行星 | 水星→冥王星，全部使用 Solar System Scope 2K 纹理 |
| 🔄 自转+公转 | 周期比例基于真实数据 |
| 🛰 开普勒轨道 | 按真实离心率沿椭圆公转（太阳位于焦点），近日点加速/远日点减速，含真实轨道倾角 |
| 🧭 轴向倾角 | 每颗行星按真实自转轴倾角渲染（天王星 ~98° 躺着转） |
| 💫 土星环 | RingGeometry + 渐变纹理 |
| 🌙 地球月球 | 月球绕地球公转（轨道倾角 5.1°）+ 独立轨道线 |
| 🌌 银河星空 | 7600+ 圆形粒子，盘状分布（3 层） |
| ⭐ 星星闪烁 | 三层不同频率的呼吸闪烁 |
| ☄️ 小行星带 | 2500 粒子 (Mars-Jupiter) |
| ⏱️ 时间控制 | 播放/暂停 + 0.25x/1x 速度 |
| 📅 模拟日期 | 实时显示 |
| 🎥 相机 | 拖拽/滚轮 + 俯视/侧视/巡游 |
| 🖱 交互 | 点击行星查看科学信息卡；悬停显示光标；拖拽后不再误触 |
| ⌨️ 快捷键 | 空格(播放) 1/2(速度) Esc(关闭卡片) |
| 📱 响应式 | 桌面端 + 移动端适配 |
| 🎨 柔和光照 | 暗面可见纹理，亮面不过曝 |
| 🛡 容错处理 | WebGL 不可用/渲染上下文丢失时给出友好提示 |
| ♿ 无障碍 | 按钮 aria-label、触控防双击缩放、noscript 提示 |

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

- 自适应像素比：连续低帧率时自动降档（2x→1.5x→1x），高帧率时恢复，避免弱设备卡顿
- shadowMap 已关闭（原版启用但未配置，浪费 GPU 显存）
- 月球轨道线共享一份单位圆几何体；行星轨道按各自离心率生成椭圆几何
- 公转使用开普勒方程（Newton–Raphson 求解，8 次迭代内收敛）
- 动画泄漏修复（`animateCamera` 支持取消前一个动画）
- 冗余条件判断合并（`effectiveDt > 0` 从每帧 3 次降为 1 次）
- ResizeObserver 响应容器尺寸变化（含移动端地址栏收起），尺寸为 0 时跳过
- 复用射线检测/向量对象，避免每次点击分配新对象

## 已修复问题

- 速度按钮高亮失效（重构为引用状态后 `parseFloat === simSpeed` 恒为 false）
- CDN 回退逻辑会覆盖 WebGL 不可用的具体错误提示（FATAL 错误不再触发无意义的 CDN 重试）
- 轨道线 `LineLoop` 存在首尾重复顶点
- `index.html` 中未使用的 `tryLoad`/`threeLoaded` 死代码
