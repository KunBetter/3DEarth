import * as THREE from 'three';
import { createPlanetTexture, createGlowSpriteTexture } from '../textures/procedural.js';

/**
 * Build the sun group (mesh + multi-layer glow sprites).
 * @param {THREE.Texture|null} sunTex - loaded texture, or null to generate procedural
 * @returns {THREE.Group}
 */
export function createSun(sunTex) {
  const sunGroup = new THREE.Group();

  // Sphere
  const sunGeo = new THREE.SphereGeometry(1.6, 64, 64);
  const texture = sunTex || createPlanetTexture('sun');
  const sunMat = new THREE.MeshBasicMaterial({ map: texture });
  const sunMesh = new THREE.Mesh(sunGeo, sunMat);
  sunGroup.add(sunMesh);
  // Exposed so main.js can hot-swap the real texture in after load.
  sunGroup.userData.mesh = sunMesh;

  // Multi-layer glow sprites (additive blending)
  addGlowSprite(sunGroup, 14, '#ffaa00', 0.50);
  addGlowSprite(sunGroup, 22, '#ff6600', 0.25);
  addGlowSprite(sunGroup, 32, '#ff4400', 0.12);

  return sunGroup;
}

function addGlowSprite(parent, radius, innerColor, opacity) {
  const tex = createGlowSpriteTexture(innerColor, 'rgba(255,150,30,0.3)');
  const mat = new THREE.SpriteMaterial({
    map: tex, blending: THREE.AdditiveBlending,
    transparent: true, opacity, depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(radius, radius, 1);
  parent.add(sprite);
}
