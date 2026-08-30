import * as THREE from 'three';
import { PLANETS } from '../data/planets.js';
import { createPlanetTexture, createRingTexture } from '../textures/procedural.js';

/**
 * Solve Kepler's equation  E - e·sin(E) = M  via Newton–Raphson.
 * @param {number} M - mean anomaly (radians)
 * @param {number} e - orbital eccentricity (0 ≤ e < 1)
 * @returns {number} eccentric anomaly (radians)
 */
function solveKepler(M, e) {
  if (e <= 0) return M;
  let E = M;
  for (let i = 0; i < 8; i++) {
    const dE = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= dE;
    if (Math.abs(dE) < 1e-6) break;
  }
  return E;
}

/** Point on an ellipse with the Sun at the focus (periapsis along +X). */
function ellipsePoint(a, e, E) {
  return new THREE.Vector3(
    a * (Math.cos(E) - e),
    0,
    a * Math.sqrt(1 - e * e) * Math.sin(E)
  );
}

// Reusable temp vector (label fade distance calc)
const _worldPos = new THREE.Vector3();

/**
 * Build all planet orbit lines and planet objects.
 * @param {THREE.Scene} scene
 * @param {Record<string, THREE.Texture|null>} textureCache
 * @returns {{ objects: Array, orbits: Array }}
 */
export function createPlanets(scene, textureCache) {
  const planetObjects = [];
  const orbitLines = [];

  // Unit circle shared by moon orbit lines (scaled per moon).
  const sharedCircleGeo = (() => {
    const segments = 256;
    const points = new Float32Array(segments * 3);
    for (let i = 0; i < segments; i++) {
      const angle = (i / segments) * Math.PI * 2;
      points[i * 3]     = Math.cos(angle);
      points[i * 3 + 1] = 0;
      points[i * 3 + 2] = Math.sin(angle);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(points, 3));
    return geo;
  })();

  /** Draw a circular orbit line (moons) inside a parent */
  function createMoonOrbitLine(radius, color, opacity, parent) {
    const mat = new THREE.LineBasicMaterial({
      color, transparent: true, opacity, depthWrite: false,
    });
    const line = new THREE.LineLoop(sharedCircleGeo, mat);
    line.scale.setScalar(radius);
    parent.add(line);
    orbitLines.push(line);
    return line;
  }

  /** Draw an elliptical orbit line (planets) inside a parent */
  function createEllipseOrbit(a, e, color, parent) {
    const segments = 256;
    const points = new Float32Array(segments * 3);
    for (let i = 0; i < segments; i++) {
      const E = (i / segments) * Math.PI * 2;
      const p = ellipsePoint(a, e, E);
      points[i * 3]     = p.x;
      points[i * 3 + 1] = p.y;
      points[i * 3 + 2] = p.z;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(points, 3));
    const mat = new THREE.LineBasicMaterial({
      color, transparent: true, opacity: 0.25, depthWrite: false,
    });
    const line = new THREE.LineLoop(geo, mat);
    parent.add(line);
    orbitLines.push(line);
    return line;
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
    const e = data.ecc || 0;

    // Pivot: orbital plane inclination (Pluto visibly tilts ~17°)
    const pivot = new THREE.Group();
    pivot.rotation.x = THREE.MathUtils.degToRad(data.inclination || 0);
    scene.add(pivot);

    // Orientation: argument of periapsis (direction of the ellipse's long axis)
    const orientGroup = new THREE.Group();
    orientGroup.rotation.y = THREE.MathUtils.degToRad(data.perihelion || 0);
    pivot.add(orientGroup);

    // Elliptical orbit line (Sun at the focus)
    createEllipseOrbit(data.distance, e, data.hex, orientGroup);

    // Planet group — position updated every frame from Kepler's equation
    const planetGroup = new THREE.Group();
    orientGroup.add(planetGroup);
    const initialM = THREE.MathUtils.degToRad(data.meanAnomaly0 || 0);
    planetGroup.position.copy(ellipsePoint(data.distance, e, solveKepler(initialM, e)));

    // Tilted spin group: self-rotation happens around the tilted axis
    // (e.g. Uranus ~98°: it literally rolls around the Sun).
    const spinGroup = new THREE.Group();
    spinGroup.rotation.z = THREE.MathUtils.degToRad(data.tilt || 0);
    planetGroup.add(spinGroup);

    // Planet mesh
    const planetGeo = new THREE.SphereGeometry(data.size, 32, 32);
    const planetTex = textureCache[data.id] || createPlanetTexture(data.id, data.color);
    const planetMat = new THREE.MeshStandardMaterial({ map: planetTex, roughness: 0.55, metalness: 0.05 });
    const planetMesh = new THREE.Mesh(planetGeo, planetMat);
    // Note: shadowMap is disabled globally — no shadow config needed
    spinGroup.add(planetMesh);

    // Invisible enlarged hit sphere — tiny planets (e.g. Pluto) are otherwise
    // almost impossible to click. visible:false objects still raycast.
    const hitMesh = new THREE.Mesh(
      new THREE.SphereGeometry(Math.max(data.size * 2.2, 0.9), 8, 8),
      new THREE.MeshBasicMaterial()
    );
    hitMesh.visible = false;
    planetGroup.add(hitMesh);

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
      spinGroup.add(ringMesh);
    }

    // Moons
    const moonObjects = [];
    (data.moons || []).forEach((moonData) => {
      // Inclined moon orbital plane (real lunar orbit ~5.1°)
      const moonPlane = new THREE.Group();
      moonPlane.rotation.z = THREE.MathUtils.degToRad(moonData.inclination || 0);
      planetGroup.add(moonPlane);

      // Faint orbit line for each moon (in the moon's own plane)
      createMoonOrbitLine(moonData.distance, 0x9aa0bb, 0.18, moonPlane);
      const moonPivot = new THREE.Group();
      moonPlane.add(moonPivot);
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

    planetObjects.push({
      data, pivot, planetGroup, spinGroup, mesh: planetMesh, hitMesh, ringMesh, moons: moonObjects, label,
      m: initialM,
    });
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
      updateLabelVisibility(obj, camera);
    });
    return;
  }

  planetObjects.forEach((obj) => {
    const { data, planetGroup, spinGroup, moons, m: meanAnomaly } = obj;
    const e = data.ecc || 0;

    // Orbital revolution: advance mean anomaly, then solve Kepler's equation.
    // The planet speeds up near perihelion and slows near aphelion, like real orbits.
    obj.m = (meanAnomaly + (effectiveDt / data.orbitalPeriod) * Math.PI * 2) % (Math.PI * 2);
    const E = solveKepler(obj.m, e);
    planetGroup.position.set(
      data.distance * (Math.cos(E) - e),
      0,
      data.distance * Math.sqrt(1 - e * e) * Math.sin(E)
    );

    // Self rotation around the tilted axis.
    // rotationSpeed is a *visual* rate (2×rad per sim year) — see data/planets.js.
    spinGroup.rotation.y += effectiveDt * data.rotationSpeed * 2;

    // Moon orbits
    moons.forEach(m => {
      m.pivot.rotation.y += (effectiveDt / m.data.period) * Math.PI * 2;
    });

    // Billboarding label toward camera
    updateLabelVisibility(obj, camera);
  });
}

/**
 * Keep the name label readable: fade it out when the planet is too far
 * away. (Sprites always face the camera, no billboarding needed.)
 */
function updateLabelVisibility(obj, camera) {
  if (!obj.label) return;
  obj.mesh.getWorldPosition(_worldPos);
  const dist = _worldPos.distanceTo(camera.position);
  const opacity = THREE.MathUtils.clamp((140 - dist) / 50, 0, 1);
  if (obj.label.material.opacity !== opacity) {
    obj.label.material.opacity = opacity;
  }
}
