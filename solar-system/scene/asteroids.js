import * as THREE from 'three';
import { createGlowPointTexture } from '../textures/procedural.js';

const pointTex = createGlowPointTexture();

/**
 * Create the asteroid belt between Mars and Jupiter.
 * @returns {THREE.Points}
 */
export function createAsteroidBelt() {
  const count = 2500;
  const innerR = 20, outerR = 24;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = innerR + Math.random() * (outerR - innerR);
    const y = (Math.random() - 0.5) * 1.2;
    pos[i * 3]     = Math.cos(angle) * r;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(angle) * r;
  }

  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({
    color: 0x999999, size: 0.15, map: pointTex,
    transparent: true, opacity: 0.5, depthWrite: false,
  });

  return new THREE.Points(geo, mat);
}
