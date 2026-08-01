# 优化 TODO

## ✅ 已完成（2026-08-01）

### 轨道力学
- [x] 开普勒椭圆轨道：九颗行星按真实离心率公转，近日点加速/远日点减速
- [x] 行星轴向倾角渲染（天王星 ~98° 躺着转）
- [x] 月球轨道倾角 5.1° + 独立轨道线

### 交互与 UX
- [x] 悬停行星显示 pointer 光标
- [x] 点击防拖拽误触（6px 阈值）
- [x] 信息卡新增「自转轴倾角」「轨道离心率」
- [x] 行星标签随距离淡出
- [x] `?debug` 调试模式（`planetPositions` / `projectPlanet` / `raycastScreen`）

### 性能
- [x] 自适应像素比（2x → 1.5x → 1x，防抖动冷却）
- [x] 轨道几何复用、射线/向量对象复用
- [x] ResizeObserver 响应容器尺寸
- [x] `powerPreference: high-performance`、CDN `preconnect`

### 容错与可访问性
- [x] WebGL 不可用 / 渲染上下文丢失友好提示
- [x] CDN 回退链（unpkg → jsDelivr）不覆盖致命错误
- [x] `aria-label`、`aria-live`、触控防双击缩放、`noscript`

## ⏳ 待办

- [ ] 土星环随轨道面倾斜（真实环倾角 26.7°）
- [ ] Three.js 本地化，实现离线可用（消除 CDN 依赖）
- [ ] 移动端真实触控点击命中测试与手势优化
- [ ] 更多速度档位（0.1x / 5x / 10x）或滑杆
- [ ] 行星极冠 / 云层双层材质（程序化）
- [ ] 程序化纹理分辨率分级（移动端降档省内存）
- [ ] 调试用性能面板（FPS / draw calls，`?debug` 下显示）
- [ ] 中英双语切换
