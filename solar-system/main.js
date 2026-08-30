/**
 * main.js — orchestrator. Creates scene/camera/renderer,
 * loads textures, assembles all scene modules, starts animation loop.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { TEXTURE_MAP, TEXTURE_IDS } from './data/planets.js';
import { createStarfield, animateStarfield } from './scene/starfield.js';
import { createSun } from './scene/sun.js';
import { createPlanets, animatePlanets } from './scene/planets.js';
import { createAsteroidBelt } from './scene/asteroids.js';
import { initUi, updateDateDisplay } from './ui/controls.js';

// ═══════════════════════════════════════════════════════════════
// Simulation time scale
// ═══════════════════════════════════════════════════════════════
// 1 模拟年 = SECONDS_PER_YEAR 真实秒（1x 速度）。日期显示、行星公转、
// 月球轨道都按「模拟年」推进，三者互相一致（行星间仍保持真实周期比例）。
const SECONDS_PER_YEAR = 60;

// ═══════════════════════════════════════════════════════════════
// Wrapped state (objects so modules can mutate by reference)
// ═══════════════════════════════════════════════════════════════
const state = {
  isPlaying: { val: true },
  simSpeed:  { val: 1 },
  simTime:   { val: 0 },    // accumulated Earth years
};

// ═══════════════════════════════════════════════════════════════
// DOM
// ═══════════════════════════════════════════════════════════════
const container   = document.getElementById('canvas-container');
const loadingEl   = document.getElementById('loading');
const progressP   = loadingEl.querySelector('p');

// ═══════════════════════════════════════════════════════════════
// WebGL support detection (fail fast with a friendly message)
// ═══════════════════════════════════════════════════════════════
function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext &&
      (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

if (!isWebGLAvailable()) {
  progressP.textContent = '当前浏览器不支持 WebGL，无法运行 3D 演示。';
  progressP.style.color = '#ff6b6b';
  throw new Error('FATAL: WebGL not supported');
}

// ═══════════════════════════════════════════════════════════════
// Scene / Camera / Renderer
// ═══════════════════════════════════════════════════════════════
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  48, container.clientWidth / container.clientHeight, 0.5, 800
);
camera.position.set(20, 28, 48);
camera.lookAt(0, 0, 0);

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    // MSAA is expensive on mobile GPUs — skip it for touch devices
    antialias: !matchMedia('(pointer: coarse)').matches,
    alpha: true,
    powerPreference: 'high-performance',
  });
} catch (err) {
  progressP.textContent = '无法创建 3D 渲染器，请更新浏览器或开启硬件加速后重试。';
  progressP.style.color = '#ff6b6b';
  throw new Error('FATAL: WebGLRenderer creation failed');
}

// Adaptive pixel ratio: start at the device cap, lower it if the GPU is slow.
// Touch devices get a lower ceiling (1.5x) — full 2x on a 3x phone is pure waste.
const coarsePointer = matchMedia('(pointer: coarse)').matches;
const DPR_CAP = Math.min(Math.max(window.devicePixelRatio || 1, 1), coarsePointer ? 1.5 : 2);
const DPR_LEVELS = DPR_CAP >= 2 ? [2, 1.5, 1]
  : DPR_CAP >= 1.5 ? [1.5, 1] : [1];
let renderDpr = Math.min(DPR_CAP, DPR_LEVELS[0]);

renderer.setSize(container.clientWidth, container.clientHeight);
renderer.setPixelRatio(renderDpr);
renderer.shadowMap.enabled = false;          // ← fixed: not used, save GPU memory
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.4;
container.appendChild(renderer.domElement);

// ── Context loss / restore ──
renderer.domElement.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  progressP.textContent = '渲染上下文丢失，正在尝试恢复…';
  progressP.style.color = '#ffb347';
  loadingEl.classList.remove('hidden');
});
renderer.domElement.addEventListener('webglcontextrestored', () => {
  loadingEl.classList.add('hidden');
});

// ═══════════════════════════════════════════════════════════════
// OrbitControls
// ═══════════════════════════════════════════════════════════════
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.minDistance = 6;
controls.maxDistance = 160;
controls.maxPolarAngle = Math.PI * 0.85;
controls.target.set(0, 0, 0);
controls.update();

// ═══════════════════════════════════════════════════════════════
// Lighting
// ═══════════════════════════════════════════════════════════════
scene.add(new THREE.AmbientLight(0x333366, 2.0));
scene.add(new THREE.HemisphereLight(0x8899cc, 0x223344, 0.8));

const sunLight = new THREE.PointLight(0xfff8e7, 80, 200, 1.2);
sunLight.position.set(0, 0, 0);
scene.add(sunLight);

const sunLight2 = new THREE.PointLight(0xffcc66, 30, 100, 1.5);
sunLight2.position.set(0, 0, 0);
scene.add(sunLight2);

// ═══════════════════════════════════════════════════════════════
// Texture loading (fire-and-forget): the scene starts with procedural
// textures, real ones hot-swap in as each download finishes.
// ═══════════════════════════════════════════════════════════════
function loadTextures(onTexture) {
  const loader = new THREE.TextureLoader();
  const maxAnisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 8);
  TEXTURE_IDS.forEach((id) => {
    loader.load(
      TEXTURE_MAP[id],
      (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.anisotropy = maxAnisotropy;
        onTexture(id, tex);
      },
      undefined,
      () => console.warn(`纹理 ${id} 加载失败，使用程序化纹理`)
    );
  });
}

// ═══════════════════════════════════════════════════════════════
// Build & Start
// ═══════════════════════════════════════════════════════════════
(async function buildScene() {
  try {
    // ── Assemble scene immediately (procedural textures first) ──
    const starfield     = createStarfield();
    const sunGroup      = createSun(null);
    const { objects: planetObjects } = createPlanets(scene, {});
    const asteroidBelt  = createAsteroidBelt();

    // ── Real textures load in the background; hot-swap into materials ──
    // Queued and applied one per frame so the burst of 2K GPU uploads
    // doesn't hitch the frame on which all downloads finish.
    const pendingTextures = [];
    loadTextures((id, tex) => pendingTextures.push([id, tex]));

    function applyTexture(id, tex) {
      if (id === 'sun') {
        const mesh = sunGroup.userData.mesh;
        if (mesh) {
          mesh.material.map.dispose();
          mesh.material.map = tex;
          mesh.material.needsUpdate = true;
        }
        return;
      }
      const obj = planetObjects.find(o => o.data.id === id);
      if (!obj) return;
      const old = obj.mesh.material.map;
      obj.mesh.material.map = tex;
      obj.mesh.material.needsUpdate = true;
      if (old) old.dispose();
    }
    loadTextures(applyTexture);

    // Optional debug console — only exposed when opened with `?debug`.
    if (new URLSearchParams(location.search).has('debug')) {
      window.__solarSystem = {
        scene, camera, renderer, planetObjects,
        planetPositions: () => planetObjects.map(o => {
          const p = new THREE.Vector3();
          o.mesh.getWorldPosition(p);
          return {
            id: o.data.id,
            x: +p.x.toFixed(3),
            z: +p.z.toFixed(3),
            r: +Math.hypot(p.x, p.z).toFixed(3),
          };
        }),
        projectPlanet: (id) => {
          const obj = planetObjects.find(o => o.data.id === id);
          if (!obj) return null;
          const p = new THREE.Vector3();
          obj.mesh.getWorldPosition(p);
          p.project(camera);
          return {
            x: Math.round((p.x * 0.5 + 0.5) * window.innerWidth),
            y: Math.round((-p.y * 0.5 + 0.5) * window.innerHeight),
          };
        },
        raycastScreen: (x, y) => {
          const m = new THREE.Vector2((x / window.innerWidth) * 2 - 1, -(y / window.innerHeight) * 2 + 1);
          const r = new THREE.Raycaster();
          r.setFromCamera(m, camera);
          return r.intersectObjects(planetObjects.map(o => o.mesh), false)
            .map(hit => planetObjects.find(o => o.mesh === hit.object)?.data.id || 'unknown');
        },
      };
    }

    scene.add(starfield);
    scene.add(sunGroup);
    scene.add(asteroidBelt);

    // ── Init UI ──
    const updateUi = initUi({
      isPlayingRef: state.isPlaying,
      simSpeedRef:  state.simSpeed,
      simTimeRef:   state.simTime,
      planetObjectsRef: planetObjects,
      cameraRef: camera,
      controlsRef: controls,
    });

    // ── Hide loading, show date ──
    loadingEl.classList.add('hidden');
    updateDateDisplay();

    // ═══════════════════════════════════════════════════════════
    // Animation loop
    // ═══════════════════════════════════════════════════════════
    const clock = new THREE.Clock();
    let lastDateUpdate = 0;
    let fpsAccum = 0;
    let fpsSamples = 0;
    let lastQualityChange = 0;
    const QUALITY_CHECK_EVERY = 120;   // frames between FPS checks
    const QUALITY_COOLDOWN_MS = 8000;  // min time between pixel-ratio changes

    function animate() {
      requestAnimationFrame(animate);

      const rawDt = clock.getDelta();
      const dt = Math.min(rawDt, 0.1);
      // effectiveDt: elapsed *simulation years* (0 when paused)
      const effectiveDt = state.isPlaying.val ? (dt * state.simSpeed.val) / SECONDS_PER_YEAR : 0;

      // Accumulate sim time (Earth years)
      if (state.isPlaying.val) {
        state.simTime.val += effectiveDt;
      }

      // Date display (every ~0.3s)
      lastDateUpdate += dt;
      if (lastDateUpdate > 0.3) {
        updateDateDisplay();
        lastDateUpdate = 0;
      }

      // Animate planets (orbit / self-rotation / moon orbits / labels)
      animatePlanets(planetObjects, effectiveDt, camera);

      // Rotate asteroid belt (≈5-year orbital period, matches real belt)
      asteroidBelt.rotation.y += effectiveDt * (Math.PI * 2) / 5;

      // Starfield drift + twinkle and sun pulsation are pure visuals → real clock
      starfield.rotation.y += dt * 0.015;
      animateStarfield(starfield, clock.elapsedTime);

      // Sun pulsation
      sunGroup.scale.setScalar(1 + Math.sin(clock.elapsedTime * 2) * 0.03);

      // UI updates (tour, legend)
      updateUi(dt);

      // Apply at most one hot-loaded texture per frame (spreads GPU uploads)
      if (pendingTextures.length) {
        const [texId, tex] = pendingTextures.shift();
        applyTexture(texId, tex);
      }

      if (dt > 0) {
        // Adaptive pixel ratio (keeps the frame rate smooth on weaker devices)
        const now = performance.now();
        fpsAccum += 1 / dt;
        fpsSamples++;
        if (fpsSamples >= QUALITY_CHECK_EVERY) {
          const avgFps = fpsAccum / fpsSamples;
          fpsAccum = 0;
          fpsSamples = 0;
          if (now - lastQualityChange >= QUALITY_COOLDOWN_MS) {
            const level = DPR_LEVELS.indexOf(renderDpr);
            if (avgFps < 38 && level > 0) {
              renderDpr = DPR_LEVELS[level - 1];
              renderer.setPixelRatio(renderDpr);
              lastQualityChange = now;
            } else if (avgFps > 55 && level < DPR_LEVELS.length - 1) {
              renderDpr = DPR_LEVELS[level + 1];
              renderer.setPixelRatio(renderDpr);
              lastQualityChange = now;
            }
          }
        }
      }

      controls.update();
      renderer.render(scene, camera);
    }

    animate();
  } catch (err) {
    console.error('构建场景失败', err);
    progressP.textContent = '构建场景失败：' + (err && err.message ? err.message : err);
    progressP.style.color = '#ff6b6b';
  }
})();

// ═══════════════════════════════════════════════════════════════
// Resize handler
// ═══════════════════════════════════════════════════════════════
function resizeRenderer() {
  const w = container.clientWidth;
  const h = container.clientHeight;
  if (w === 0 || h === 0) return; // container not laid out yet
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}

if (typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(resizeRenderer).observe(container);
} else {
  window.addEventListener('resize', resizeRenderer);
}
