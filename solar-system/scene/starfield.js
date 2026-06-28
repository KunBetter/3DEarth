import * as THREE from 'three';
import { createGlowPointTexture } from '../textures/procedural.js';

const starPointTexture = createGlowPointTexture();

/** Build the layered starfield: distant sphere + Milky Way disk + near bright stars */
export function createStarfield() {
  const starsGroup = new THREE.Group();

  // ── Distant stars (spherical distribution) ──
  const distCount = 3000;
  const distGeo = new THREE.BufferGeometry();
  const distPos = new Float32Array(distCount * 3);
  const distCol = new Float32Array(distCount * 3);
  for (let i = 0; i < distCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const r = 120 + Math.random() * 80;
    distPos[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
    distPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
    distPos[i * 3 + 2] = r * Math.cos(phi);
    const brightness = 0.4 + Math.random() * 0.6;
    distCol[i * 3]     = brightness;
    distCol[i * 3 + 1] = brightness;
    distCol[i * 3 + 2] = brightness;
  }
  distGeo.setAttribute('position', new THREE.BufferAttribute(distPos, 3));
  distGeo.setAttribute('color',    new THREE.BufferAttribute(distCol, 3));
  const distMat = new THREE.PointsMaterial({
    size: 0.18, map: starPointTexture, vertexColors: true,
    transparent: true, opacity: 0.70,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  starsGroup.add(new THREE.Points(distGeo, distMat));

  // ── Milky Way disk ──
  const mwCount = 4000;
  const mwGeo = new THREE.BufferGeometry();
  const mwPos = new Float32Array(mwCount * 3);
  const mwCol = new Float32Array(mwCount * 3);
  for (let i = 0; i < mwCount; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = 40 + Math.pow(Math.random(), 0.6) * 130;
    const x = Math.cos(angle) * r;
    const z = Math.sin(angle) * r;
    const y = (Math.random() - 0.5) * 8 * (1 - r / 170);
    mwPos[i * 3]     = x;
    mwPos[i * 3 + 1] = y;
    mwPos[i * 3 + 2] = z;
    const dist = Math.abs(r - 100) / 100;
    const brightness = 0.5 + Math.random() * 0.5 * (1 - dist * 0.6);
    const warmth = Math.random();
    mwCol[i * 3]     = brightness * (0.8 + warmth * 0.2);
    mwCol[i * 3 + 1] = brightness * (0.7 + warmth * 0.2);
    mwCol[i * 3 + 2] = brightness * (0.6 + warmth * 0.2);
  }
  mwGeo.setAttribute('position', new THREE.BufferAttribute(mwPos, 3));
  mwGeo.setAttribute('color',    new THREE.BufferAttribute(mwCol, 3));
  const mwMat = new THREE.PointsMaterial({
    size: 0.30, map: starPointTexture, vertexColors: true,
    transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const mwPoints = new THREE.Points(mwGeo, mwMat);
  mwPoints.rotation.x = -0.25;
  starsGroup.add(mwPoints);

  // ── Near bright stars ──
  const nearCount = 600;
  const nearGeo = new THREE.BufferGeometry();
  const nearPos = new Float32Array(nearCount * 3);
  const nearCol = new Float32Array(nearCount * 3);
  for (let i = 0; i < nearCount; i++) {
    nearPos[i * 3]     = (Math.random() - 0.5) * 160;
    nearPos[i * 3 + 1] = (Math.random() - 0.5) * 80;
    nearPos[i * 3 + 2] = (Math.random() - 0.5) * 160;
    const tint = Math.random();
    nearCol[i * 3]     = 0.7 + tint * 0.3;
    nearCol[i * 3 + 1] = 0.7 + tint * 0.2;
    nearCol[i * 3 + 2] = 0.8 + Math.random() * 0.2;
  }
  nearGeo.setAttribute('position', new THREE.BufferAttribute(nearPos, 3));
  nearGeo.setAttribute('color',    new THREE.BufferAttribute(nearCol, 3));
  const nearMat = new THREE.PointsMaterial({
    size: 0.6, map: starPointTexture, vertexColors: true,
    transparent: true, opacity: 0.80,
    blending: THREE.AdditiveBlending, depthWrite: false,
  });
  starsGroup.add(new THREE.Points(nearGeo, nearMat));

  return starsGroup;
}

/**
 * Animate star twinkling.
 * @param {THREE.Group} starsGroup - the group from createStarfield()
 * @param {number} simTime - elapsed simulation time in Earth years
 */
export function animateStarfield(starsGroup, simTime) {
  if (starsGroup.children.length >= 3) {
    starsGroup.children[0].material.opacity = 0.55 + 0.15 * Math.sin(simTime * 1.7);
    starsGroup.children[1].material.opacity = 0.40 + 0.15 * Math.sin(simTime * 2.1 + 1.5);
    starsGroup.children[2].material.opacity = 0.65 + 0.15 * Math.sin(simTime * 2.5 + 3.0);
  }
}
