import * as THREE from 'three';
import { PLANETS } from '../data/planets.js';
import { createPlanetTexture, createRingTexture } from '../textures/procedural.js';

/**
 * Build all planet orbit lines and planet objects.
 * @param {THREE.Scene} scene
 * @param {Record<string, THREE.Texture|null>} textureCache
 * @returns {{ objects: Array, orbits: Array }}
 */
export function createPlanets(scene, textureCache) {
  const planetObjects = [];
  const orbitLines = [];

  /** Draw a circular orbit line at the given radius */
  function createOrbitLine(radius, color) {
    const segments = 256;
    const points = [];
    for (let i = 0; i <= segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(points);
    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.25, depthWrite: false });
    const line = new THREE.LineLoop(geo, mat);
    scene.add(line);
    orbitLines.push(line);
  }

  /** Create a text label sprite */
  function createLabelSprite(text) {
    const canvas = document.createElement('canvas');
    canvas.width = 256; canvas.height = 64;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 128, 32);
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(4, 1, 1);
    return sprite;
  }

  // ── Build each planet ──
  PLANETS.forEach((data) => {
    // Pivot for orbital revolution
    const pivot = new THREE.Group();
    scene.add(pivot);

    // Orbit line
    createOrbitLine(data.distance, data.hex);

    // Planet group (positioned at orbital distance)
    const planetGroup = new THREE.Group();
    planetGroup.position.x = data.distance;
    pivot.add(planetGroup);

    // Planet mesh
    const planetGeo = new THREE.SphereGeometry(data.size, 48, 48);
    const planetTex = textureCache[data.id] || createPlanetTexture(data.id, data.color);
    const planetMat = new THREE.MeshStandardMaterial({ map: planetTex, roughness: 0.55, metalness: 0.05 });
    const planetMesh = new THREE.Mesh(planetGeo, planetMat);
    // Note: shadowMap is disabled globally — no shadow config needed
    planetGroup.add(planetMesh);

    // Saturn ring
    let ringMesh = null;
    if (data.ring) {
      const ringGeo = new THREE.RingGeometry(data.size * 1.4, data.size * 2.3, 96);
      const ringTex = createRingTexture();
      const ringMat = new THREE.MeshBasicMaterial({
        map: ringTex, side: THREE.DoubleSide, transparent: true,
        opacity: 0.7, depthWrite: false,
      });
      ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.rotation.x = -Math.PI / 2;
      ringMesh.rotation.y = 0.45;
      planetGroup.add(ringMesh);
    }

    // Moons
    const moonObjects = [];
    (data.moons || []).forEach((moonData) => {
      const moonPivot = new THREE.Group();
      planetGroup.add(moonPivot);
      const moonGeo = new THREE.SphereGeometry(moonData.size, 24, 24);
      const moonMat = new THREE.MeshStandardMaterial({ color: moonData.color, roughness: 0.6, metalness: 0 });
      const moonMesh = new THREE.Mesh(moonGeo, moonMat);
      moonMesh.position.x = moonData.distance;
      moonPivot.add(moonMesh);
      moonObjects.push({ pivot: moonPivot, data: moonData });
    });

    // Name label
    const label = createLabelSprite(data.name);
    label.position.y = data.size + 1.5;
    planetGroup.add(label);

    planetObjects.push({ data, pivot, planetGroup, mesh: planetMesh, ringMesh, moons: moonObjects, label });
  });

  return { objects: planetObjects, orbits: orbitLines };
}

/**
 * Animate planets: orbit, self-rotation, moon orbits, label billboarding.
 * @param {Array} planetObjects
 * @param {number} effectiveDt - effective delta time (0 when paused)
 * @param {THREE.Camera} camera - for label billboarding
 */
export function animatePlanets(planetObjects, effectiveDt, camera) {
  if (effectiveDt <= 0) {
    // Still billboard labels even when paused
    planetObjects.forEach(obj => {
      if (obj.label) obj.label.lookAt(camera.position);
    });
    return;
  }

  planetObjects.forEach((obj) => {
    const { data, pivot, mesh, moons } = obj;

    // Orbital revolution
    pivot.rotation.y += (effectiveDt / data.orbitalPeriod) * Math.PI * 2;

    // Self rotation
    mesh.rotation.y += effectiveDt * data.rotationSpeed * 2;

    // Moon orbits
    moons.forEach(m => {
      m.pivot.rotation.y += (effectiveDt / m.data.period) * Math.PI * 2;
    });

    // Billboarding label toward camera
    if (obj.label) obj.label.lookAt(camera.position);
  });
}
