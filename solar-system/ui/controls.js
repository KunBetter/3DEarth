/**
 * UI logic: playback controls, speed buttons, camera presets, auto-tour,
 * planet info card, and keyboard shortcuts.
 *
 * Depends on global state and Three.js objects passed in via init().
 */
import * as THREE from 'three';

let isPlaying, simSpeed, simTime;
let planetObjects, camera, controls;
let selectedPlanet = null;

let isTouring = false;
let tourIndex = 0;
let tourTimer = 0;
const TOUR_DWELL = 3.5; // seconds per planet

// Reusable raycast / math objects (allocated once, not per click)
const mouse = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const worldPos = new THREE.Vector3();

// Hover / drag state
let canvasEl = null;
let planetMeshes = [];
let isHoveringPlanet = false;
let hoverLastPos = null;
let pointerDownPos = null;
const DRAG_CLICK_THRESHOLD = 6; // px of movement before a "click" is a drag

// ── Camera animation with cancel support ──────────────────────────
let cameraAnimId = null;

function cancelCameraAnimation() {
  if (cameraAnimId !== null) {
    cancelAnimationFrame(cameraAnimId);
    cameraAnimId = null;
  }
}

export function animateCamera(targetPos, targetLook, duration = 1.2) {
  cancelCameraAnimation();

  const startPos = camera.position.clone();
  const startTarget = controls.target.clone();
  const startTime = performance.now() / 1000;

  function step() {
    const elapsed = performance.now() / 1000 - startTime;
    const t = Math.min(elapsed / duration, 1.0);
    // Ease in-out
    const ease = t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
    camera.position.lerpVectors(startPos, targetPos, ease);
    controls.target.lerpVectors(startTarget, targetLook, ease);
    controls.update();

    if (t < 1) {
      cameraAnimId = requestAnimationFrame(step);
    } else {
      cameraAnimId = null;
    }
  }
  cameraAnimId = requestAnimationFrame(step);
}

// ── DOM refs (populated in init) ──────────────────────────────────
let simDateEl, btnPlay, btnTour, speedSlider, speedValue;
let infoCard, infoIcon, infoName, infoNameEn, infoRows, infoFact;
let legendEl;
let legendOpacity = ''; // last applied opacity, to avoid per-frame style writes

// ── Planet info card ──────────────────────────────────────────────
function showPlanetInfo(planetObj) {
  const { data } = planetObj;
  selectedPlanet = planetObj;
  infoIcon.style.background = `radial-gradient(circle at 35% 35%, ${data.color}, ${data.color}88)`;
  infoName.textContent = data.name;
  infoNameEn.textContent = data.nameEn;
  infoRows.innerHTML = `
    <div class="info-row"><span class="label">直径</span><span class="value">${data.diameter}</span></div>
    <div class="info-row"><span class="label">与太阳距离</span><span class="value">${data.sunDist}</span></div>
    <div class="info-row"><span class="label">一天长度</span><span class="value">${data.day}</span></div>
    <div class="info-row"><span class="label">一年长度</span><span class="value">${data.year}</span></div>
    <div class="info-row"><span class="label">自转轴倾角</span><span class="value">${data.tilt.toFixed(1)}°</span></div>
    <div class="info-row"><span class="label">轨道离心率</span><span class="value">${data.ecc.toFixed(3)}</span></div>
  `;
  infoFact.textContent = '💡 ' + data.fact;
  infoCard.classList.add('visible');
}

export function hidePlanetInfo() {
  infoCard.classList.remove('visible');
  selectedPlanet = null;
}

// ── Tour ──────────────────────────────────────────────────────────
function stopTour() {
  isTouring = false;
  btnTour.classList.remove('touring');
}

function tourToPlanet(index) {
  if (index >= planetObjects.length) {
    animateCamera(
      new THREE.Vector3(20, 28, 48),
      new THREE.Vector3(0, 0, 0),
      2
    );
    stopTour();
    hidePlanetInfo();
    return;
  }
  const obj = planetObjects[index];
  obj.mesh.getWorldPosition(worldPos);
  const offset = new THREE.Vector3(
    worldPos.x + obj.data.size * 5,
    worldPos.y + obj.data.size * 3,
    worldPos.z + obj.data.size * 5
  );
  animateCamera(offset, worldPos.clone(), 1.5);
  showPlanetInfo(obj);
  tourIndex = index;
  tourTimer = 0;
}

function toggleTour() {
  if (isTouring) { stopTour(); return; }
  isTouring = true;
  tourIndex = 0;
  tourTimer = 0;
  btnTour.classList.add('touring');
  tourToPlanet(0);
}

// ── Speed UI (log slider: speed = 2^value) ────────────────────────
function formatSpeed(s) {
  return (s >= 10 ? Math.round(s) : parseFloat(s.toFixed(2))) + 'x';
}

function updateSpeedUI() {
  speedSlider.value = Math.log2(simSpeed.val);
  speedValue.textContent = formatSpeed(simSpeed.val);
}

// ── Click handler ─────────────────────────────────────────────────
function onCanvasClick(event) {
  // Suppress clicks that actually ended a camera drag (touch/mouse).
  if (pointerDownPos) {
    const dist = Math.hypot(event.clientX - pointerDownPos.x, event.clientY - pointerDownPos.y);
    if (dist > DRAG_CLICK_THRESHOLD) return;
  }
  // Ignore clicks on UI elements
  if (event.target.closest('#controls-panel') ||
      event.target.closest('#camera-presets') ||
      event.target.closest('#planet-info-card') ||
      event.target.closest('#top-bar')) {
    return;
  }

  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  raycaster.setFromCamera(mouse, camera);

  const intersections = raycaster.intersectObjects(planetMeshes, false);

  if (intersections.length > 0) {
    const clicked = intersections[0].object;
    const planetObj = planetObjects.find(p => p.mesh === clicked || p.hitMesh === clicked);
    if (planetObj) {
      if (isTouring) stopTour();
      showPlanetInfo(planetObj);
      planetObj.mesh.getWorldPosition(worldPos);
      const camOffset = camera.position.clone().sub(controls.target).normalize().multiplyScalar(planetObj.data.size * 8);
      const targetPos = worldPos.clone().add(camOffset);
      animateCamera(targetPos, worldPos.clone(), 1.0);
      return;
    }
  }
  if (isTouring) stopTour();
  hidePlanetInfo();
}

// ── Hover feedback (pointer cursor over planets) ──────────────────
function onPointerDown(event) {
  pointerDownPos = { x: event.clientX, y: event.clientY };
}

function onPointerMove(event) {
  if (!canvasEl || !camera) return;
  // Throttle: ignore sub-2px jitter from touch/mouse sensors
  if (hoverLastPos &&
      Math.abs(event.clientX - hoverLastPos.x) < 2 &&
      Math.abs(event.clientY - hoverLastPos.y) < 2) {
    return;
  }
  hoverLastPos = { x: event.clientX, y: event.clientY };

  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
  raycaster.setFromCamera(mouse, camera);
  const hovering = raycaster.intersectObjects(planetMeshes, false).length > 0;
  if (hovering !== isHoveringPlanet) {
    isHoveringPlanet = hovering;
    canvasEl.style.cursor = hovering ? 'pointer' : 'grab';
  }
}

// ── Lifecycle ─────────────────────────────────────────────────────

/** Call once; sets up all event listeners and returns the update function */
export function initUi({
  isPlayingRef, simSpeedRef, simTimeRef,
  planetObjectsRef, cameraRef, controlsRef,
}) {
  isPlaying  = isPlayingRef;
  simSpeed   = simSpeedRef;
  simTime    = simTimeRef;
  planetObjects = planetObjectsRef;
  camera     = cameraRef;
  controls   = controlsRef;
  // Raycast targets: real meshes + invisible enlarged hit spheres
  planetMeshes = planetObjects.flatMap(p => [p.mesh, p.hitMesh]);

  // DOM refs
  const container = document.getElementById('canvas-container');
  // Cursor must be applied to the canvas itself, not the container —
  // the canvas's own CSS cursor would otherwise override the container style.
  canvasEl = container.querySelector('canvas') || container;
  simDateEl  = document.getElementById('sim-date');
  btnPlay    = document.getElementById('btn-play');
  btnTour    = document.getElementById('btn-tour');
  speedSlider = document.getElementById('speed-slider');
  speedValue  = document.getElementById('speed-value');
  infoCard   = document.getElementById('planet-info-card');
  infoIcon   = document.getElementById('info-icon');
  infoName   = document.getElementById('info-name');
  infoNameEn = document.getElementById('info-name-en');
  infoRows   = document.getElementById('info-rows');
  infoFact   = document.getElementById('info-fact');
  legendEl   = document.getElementById('legend');

  // Info close button
  document.getElementById('info-close').addEventListener('click', (e) => {
    e.stopPropagation();
    hidePlanetInfo();
  });

  // Speed slider
  speedSlider.addEventListener('input', () => {
    simSpeed.val = Math.pow(2, parseFloat(speedSlider.value));
    updateSpeedUI();
  });

  // Play/Pause
  btnPlay.addEventListener('click', (e) => {
    e.stopPropagation();
    isPlaying.val = !isPlaying.val;
    btnPlay.textContent = isPlaying.val ? '⏸' : '▶';
    btnPlay.classList.toggle('active', isPlaying.val);
  });
  btnPlay.classList.add('active');

  // Camera presets
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const view = btn.dataset.view;
      if (view === 'tour') { toggleTour(); return; }
      if (isTouring) stopTour();
      const target = new THREE.Vector3();
      const look   = new THREE.Vector3(0, 0, 0);
      switch (view) {
        case 'top':  target.set(0, 70, 0.5); break;
        case 'side': target.set(0, 5, 60);    break;
        case 'free': target.set(20, 28, 48);  break;
      }
      animateCamera(target, look);
    });
  });

  // Canvas click
  container.addEventListener('pointerdown', onPointerDown);
  container.addEventListener('pointermove', onPointerMove);
  container.addEventListener('click', onCanvasClick);

  // Any user interaction with the view cancels the running camera animation
  controls.addEventListener('start', cancelCameraAnimation);

  // Keyboard
  window.addEventListener('keydown', (e) => {
    switch (e.key.toLowerCase()) {
      case ' ':
        e.preventDefault();
        isPlaying.val = !isPlaying.val;
        btnPlay.textContent = isPlaying.val ? '⏸' : '▶';
        btnPlay.classList.toggle('active', isPlaying.val);
        break;
      case 'escape':
        cancelCameraAnimation();
        hidePlanetInfo();
        if (isTouring) stopTour();
        break;
      case '1': simSpeed.val = 0.25; updateSpeedUI(); break;
      case '2': simSpeed.val = 1;    updateSpeedUI(); break;
    }
  });

  // Return function called each frame (or periodically) to update tour & legend
  return function updateUi(dt) {
    // Auto tour
    if (isTouring && isPlaying.val) {
      tourTimer += dt;
      if (tourTimer > TOUR_DWELL) {
        tourToPlanet(tourIndex + 1);
      }
    }
    // Fade legend
    const targetOpacity = selectedPlanet ? '0.3' : '1';
    if (legendOpacity !== targetOpacity) {
      legendOpacity = targetOpacity;
      legendEl.style.opacity = targetOpacity;
    }
  };
}

// ── Date display ──────────────────────────────────────────────────
const START_DATE = new Date(2024, 0, 1);

export function updateDateDisplay() {
  const daysPerYear = 365.25;
  const totalDays = Math.floor(simTime.val * daysPerYear);
  const d = new Date(START_DATE);
  d.setDate(d.getDate() + totalDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  simDateEl.textContent = `${y}年${m}月${day}日`;
}
