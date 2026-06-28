import * as THREE from 'three';

// ── Reusable helpers ──────────────────────────────────────────────

/** Seeded PRNG (Park-Miller, same as original) */
export function rng(seed) {
  let s = seed;
  return () => { s = (s * 16807 + 0) % 2147483647; return (s - 1) / 2147483646; };
}

/** Create a texture from a canvas draw callback */
function canvasTexture(S, drawFn) {
  const canvas = document.createElement('canvas');
  canvas.width = S;
  canvas.height = S;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, S);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ── Shared draw functions ─────────────────────────────────────────

/** Draw random ellipses (used for surface patches, cloud wisps, storms) */
function drawPatches(ctx, S, rand, count, colorFn, sizeRange, aspectRange) {
  for (let i = 0; i < count; i++) {
    ctx.fillStyle = colorFn(rand);
    ctx.beginPath();
    const w = rand() * sizeRange[0] + sizeRange[1];
    const h = rand() * aspectRange[0] + aspectRange[1];
    ctx.ellipse(rand() * S, rand() * S, w, h, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Draw craters (rings + shadow fill) */
function drawCraters(ctx, S, rand, count, maxRadius, ringAlphaFn, fillAlpha) {
  for (let i = 0; i < count; i++) {
    const cx = rand() * S, cy = rand() * S, cr = rand() * maxRadius + 2;
    ctx.strokeStyle = ringAlphaFn(rand);
    ctx.lineWidth = rand() * 1.5 + 0.5;
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = fillAlpha;
    ctx.fill();
  }
}

/** Draw ray craters (bright center with fading rays) */
function drawRayCraters(ctx, S, rand, count, maxRadius) {
  for (let i = 0; i < count; i++) {
    const cx = rand() * S, cy = rand() * S, cr = rand() * maxRadius + 6;
    const rg = ctx.createRadialGradient(cx, cy, cr * 0.3, cx, cy, cr * 2.5);
    rg.addColorStop(0, 'rgba(200,200,200,0.4)');
    rg.addColorStop(0.3, 'rgba(180,180,180,0.2)');
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(cx, cy, cr * 2.5, 0, Math.PI * 2); ctx.fill();
  }
}

/** Draw wavy horizontal streaks with a sine wave path */
function drawWavyStreaks(ctx, S, rand, count, colorFn, lineWidthFn) {
  for (let i = 0; i < count; i++) {
    ctx.strokeStyle = colorFn(rand);
    ctx.lineWidth = lineWidthFn(rand);
    ctx.beginPath();
    const sy = rand() * S;
    ctx.moveTo(0, sy);
    for (let x = 0; x < S; x += 12) {
      ctx.lineTo(x, sy + Math.sin(x * 0.015) * 4 + Math.sin(x * 0.06) * 2);
    }
    ctx.stroke();
  }
}

/** Draw radial gradient spots (storms, bright regions) */
function drawRadialSpots(ctx, S, rand, count, colorFn) {
  for (let i = 0; i < count; i++) {
    const ox = rand() * S, oy = rand() * S, or_ = rand() * 10 + 5;
    const sg = ctx.createRadialGradient(ox, oy, 0, ox, oy, or_);
    const [r, g, b, a] = colorFn(rand);
    sg.addColorStop(0, `rgba(${r},${g},${b},${a})`);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(ox, oy, or_, 0, Math.PI * 2); ctx.fill();
  }
}

/** Fill with vertical gradient from color stops */
function fillVerticalGradient(ctx, S, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, S);
  stops.forEach(([pos, color]) => g.addColorStop(pos, color));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, S, S);
}

// ── Per-planet generators ─────────────────────────────────────────

function drawSun(ctx, S) {
  const rand = rng(42);
  fillVerticalGradient(ctx, S, [
    [0, '#fffde0'], [0.1, '#fff9b0'], [0.3, '#ffdd44'],
    [0.55, '#ff9900'], [0.78, '#ee6600'], [0.92, '#cc3300'], [1, '#991100'],
  ]);
  // Granulation cells
  drawPatches(ctx, S, rand, 600,
    r => `rgba(255,255,220,${r() * 0.4 + 0.15})`,
    [3, 0.5], [3, 0.5]);
  // Sunspots
  for (let i = 0; i < 20; i++) {
    const sx = rand() * S, sy = rand() * S, sr = rand() * 18 + 5;
    const sg = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr);
    sg.addColorStop(0, 'rgba(50,20,0,0.8)');
    sg.addColorStop(0.5, 'rgba(100,40,0,0.35)');
    sg.addColorStop(1, 'rgba(200,100,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
  }
}

function drawMercury(ctx, S) {
  const rand = rng(7);
  ctx.fillStyle = '#b0b0b0'; ctx.fillRect(0, 0, S, S);
  drawPatches(ctx, S, rand, 200,
    r => `rgba(${140 + r() * 80},${140 + r() * 80},${140 + r() * 80},0.5)`,
    [30, 5], [15, 3]);
  drawCraters(ctx, S, rand, 90, 12,
    r => `rgba(50,50,50,${r() * 0.3 + 0.2})`, 'rgba(30,30,30,0.08)');
  drawRayCraters(ctx, S, rand, 6, 8);
}

function drawVenus(ctx, S) {
  const rand = rng(12);
  fillVerticalGradient(ctx, S, [
    [0, '#f0ddc0'], [0.25, '#e8cda0'], [0.5, '#f5e8c8'],
    [0.75, '#e2c498'], [1, '#f0ddc0'],
  ]);
  // Swirling cloud bands
  for (let b = 0; b < 16; b++) {
    const by = b * (S / 16) + rand() * 20;
    ctx.strokeStyle = `rgba(250,240,215,${rand() * 0.2 + 0.05})`;
    ctx.lineWidth = rand() * 14 + 6;
    ctx.beginPath();
    ctx.moveTo(0, by);
    for (let x = 0; x < S; x += 16) {
      ctx.lineTo(x, by + Math.sin(x * 0.02 + b) * 18 + Math.sin(x * 0.05) * 8);
    }
    ctx.stroke();
  }
  drawPatches(ctx, S, rand, 30,
    r => `rgba(255,255,240,${r() * 0.12 + 0.03})`,
    [35, 10], [10, 3]);
}

function drawEarth(ctx, S) {
  fillVerticalGradient(ctx, S, [
    [0, '#1a5788'], [0.3, '#2277cc'], [0.5, '#3399dd'],
    [0.7, '#2277cc'], [1, '#1a5788'],
  ]);
  const continents = [
    { pts: [[0.55,0.15],[0.55,0.10,0.50,0.12,0.48,0.18],[0.48,0.18,0.52,0.22,0.55,0.30],[0.55,0.30,0.62,0.25,0.58,0.18],[0.58,0.18,0.56,0.14,0.55,0.15]], fill: '#55aa33', shade: '#337722' },
    { pts: [[0.50,0.42],[0.50,0.35,0.48,0.38,0.45,0.42],[0.45,0.42,0.42,0.48,0.44,0.55],[0.44,0.55,0.48,0.52,0.50,0.48],[0.50,0.48,0.52,0.42,0.50,0.42]], fill: '#44aa22', shade: '#226611' },
    { pts: [[0.68,0.20],[0.72,0.15,0.74,0.18,0.73,0.22],[0.73,0.22,0.70,0.26,0.68,0.28],[0.68,0.28,0.66,0.24,0.68,0.20]], fill: '#66bb44', shade: '#448822' },
    { pts: [[0.66,0.32],[0.69,0.28,0.70,0.29,0.70,0.35],[0.70,0.35,0.72,0.45,0.68,0.52],[0.68,0.52,0.64,0.48,0.62,0.38],[0.62,0.38,0.63,0.30,0.66,0.32]], fill: '#88cc55', shade: '#558833' },
    { pts: [[0.72,0.15],[0.80,0.10,0.82,0.12,0.85,0.18],[0.85,0.18,0.88,0.25,0.82,0.28],[0.82,0.28,0.78,0.35,0.75,0.30],[0.75,0.30,0.72,0.22,0.72,0.15]], fill: '#66aa33', shade: '#337722' },
    { pts: [[0.82,0.30],[0.84,0.28,0.86,0.32,0.84,0.35],[0.84,0.35,0.80,0.38,0.82,0.30]], fill: '#55aa33', shade: '#337722' },
    { pts: [[0.85,0.42],[0.88,0.40,0.90,0.42,0.88,0.46],[0.88,0.46,0.85,0.48,0.82,0.44],[0.82,0.44,0.83,0.41,0.85,0.42]], fill: '#ddaa44', shade: '#bb8822' },
    { pts: [[0.58,0.08],[0.60,0.05,0.62,0.08,0.60,0.12],[0.60,0.12,0.56,0.10,0.58,0.08]], fill: '#eeeedd', shade: '#ccccbb' },
  ];
  continents.forEach(({ pts, fill, shade }) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(pts[0][0]*S, pts[0][1]*S);
    for (let i=1; i<pts.length-2; i+=3) {
      ctx.bezierCurveTo(pts[i][0]*S, pts[i][1]*S, pts[i+1][0]*S, pts[i+1][1]*S, pts[i+2][0]*S, pts[i+2][1]*S);
    }
    ctx.closePath(); ctx.fill();
    if (shade) {
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(pts[0][0]*S+4, pts[0][1]*S+4);
      for (let i=1; i<pts.length-2; i+=3) {
        ctx.bezierCurveTo(pts[i][0]*S+4, pts[i][1]*S+4, pts[i+1][0]*S+4, pts[i+1][1]*S+4, pts[i+2][0]*S+4, pts[i+2][1]*S+4);
      }
      ctx.closePath(); ctx.fill();
    }
  });
  // Antarctica & Arctic
  ctx.fillStyle = 'rgba(240,245,255,0.85)';
  ctx.fillRect(0, S*0.88, S, S*0.12);
  ctx.fillStyle = 'rgba(220,235,250,0.5)';
  ctx.beginPath(); ctx.arc(S/2, S, S*0.25, Math.PI, 0); ctx.fill();
  ctx.fillStyle = 'rgba(240,245,255,0.6)';
  ctx.beginPath(); ctx.arc(S/2, 0, S*0.18, 0, Math.PI); ctx.fill();
  // Clouds
  const rand = rng(99);
  drawPatches(ctx, S, rand, 300,
    r => `rgba(255,255,255,${r() * 0.15})`,
    [40, 10], [5, 1]);
}

function drawMars(ctx, S) {
  fillVerticalGradient(ctx, S, [
    [0, '#e8c8b0'], [0.2, '#d4956b'], [0.5, '#c1440e'],
    [0.8, '#d4956b'], [1, '#e8c8b0'],
  ]);
  const rand = rng(33);
  drawPatches(ctx, S, rand, 60,
    r => `rgba(140,50,20,${r() * 0.25 + 0.05})`,
    [40, 15], [20, 8]);
  drawPatches(ctx, S, rand, 40,
    r => `rgba(220,160,110,${r() * 0.2 + 0.05})`,
    [30, 10], [12, 5]);
  drawCraters(ctx, S, rand, 35, 10,
    () => 'rgba(80,30,10,0.25)', 'rgba(60,20,5,0.06)');
  // Polar ice caps
  for (let cap = 0; cap < 2; cap++) {
    const cy = cap === 0 ? 0 : S;
    const cg = ctx.createRadialGradient(S/2, cy, S*0.08, S/2, cy, S*0.25);
    cg.addColorStop(0, 'rgba(245,240,235,0.75)');
    cg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = cg; ctx.fillRect(0, 0, S, S);
  }
}

function drawJupiter(ctx, S) {
  const bands = [
    [0.00,'#d4a574'],[0.06,'#e8c8a0'],[0.10,'#c4956b'],[0.17,'#f0d8b8'],
    [0.23,'#b8845a'],[0.28,'#e0c090'],[0.32,'#d4a060'],[0.38,'#f0d8b0'],
    [0.44,'#c89060'],[0.50,'#e8ca9a'],[0.55,'#b87848'],[0.62,'#d4b080'],
    [0.68,'#e0c898'],[0.74,'#c49868'],[0.80,'#e8cca0'],[0.86,'#d4a574'],
    [0.92,'#f0d8b8'],[1.00,'#c4956b'],
  ];
  for (let i = 0; i < bands.length - 1; i++) {
    const y1 = bands[i][0] * S, y2 = bands[i+1][0] * S;
    const g = ctx.createLinearGradient(0, y1, 0, y2);
    g.addColorStop(0, bands[i][1]);
    g.addColorStop(0.5, bands[i+1][1]);
    g.addColorStop(1, bands[i+1][1]);
    ctx.fillStyle = g; ctx.fillRect(0, y1, S, y2 - y1 + 1);
  }
  const rand = rng(77);
  // Wavy band edges
  for (let i = 0; i < bands.length; i++) {
    const by = bands[i][0] * S;
    ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, by);
    for (let x = 0; x < S; x += 8) {
      ctx.lineTo(x, by + Math.sin(x*0.04+i*2)*6 + Math.sin(x*0.09)*3);
    }
    ctx.stroke();
  }
  // Oval storms
  for (let i = 0; i < 20; i++) {
    const ox = rand()*S, oy = rand()*S, or_ = rand()*18+4;
    const r = 180+rand()*75, gv = 120+rand()*60, b = 60+rand()*40;
    const sg = ctx.createRadialGradient(ox, oy, 0, ox, oy, or_);
    sg.addColorStop(0, `rgba(${r},${gv},${b},0.35)`);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath(); ctx.ellipse(ox, oy, or_, or_*0.45, rand()*Math.PI, 0, Math.PI*2); ctx.fill();
  }
  // Great Red Spot
  const grsX = S*0.58, grsY = S*0.57;
  const grsG = ctx.createRadialGradient(grsX, grsY, 0, grsX, grsY, 28);
  grsG.addColorStop(0, 'rgba(210,85,35,0.75)');
  grsG.addColorStop(0.4, 'rgba(195,110,60,0.5)');
  grsG.addColorStop(0.8, 'rgba(180,130,90,0.2)');
  grsG.addColorStop(1, 'rgba(200,150,100,0)');
  ctx.fillStyle = grsG;
  ctx.beginPath(); ctx.ellipse(grsX, grsY, 28, 14, 0.15, 0, Math.PI*2); ctx.fill();
  ctx.fillStyle = 'rgba(230,150,100,0.3)';
  ctx.beginPath(); ctx.ellipse(grsX-4, grsY-3, 12, 6, 0.2, 0, Math.PI*2); ctx.fill();
}

function drawSaturn(ctx, S) {
  fillVerticalGradient(ctx, S, [
    [0,'#f5e6c8'],[0.15,'#ead4a8'],[0.3,'#f8ecc8'],[0.45,'#e8d0a0'],
    [0.6,'#f0dcb8'],[0.75,'#e6cc98'],[0.9,'#f5e0b8'],[1,'#f0d8a0'],
  ]);
  const rand = rng(55);
  drawWavyStreaks(ctx, S, rand, 30,
    r => `rgba(255,255,250,${r() * 0.1 + 0.03})`,
    r => r() * 6 + 2);
  drawPatches(ctx, S, rand, 6,
    r => `rgba(240,230,200,${r() * 0.15 + 0.05})`,
    [12, 4], [4, 1]);
}

function drawUranus(ctx, S) {
  fillVerticalGradient(ctx, S, [
    [0,'#a8dce8'],[0.3,'#8ec8d8'],[0.5,'#b8e4f0'],[0.7,'#8ec8d8'],[1,'#a8dce8'],
  ]);
  const rand = rng(13);
  drawPatches(ctx, S, rand, 20,
    r => `rgba(255,255,255,${r() * 0.08 + 0.02})`,
    [25, 8], [6, 2]);
}

function drawNeptune(ctx, S) {
  fillVerticalGradient(ctx, S, [
    [0,'#3355cc'],[0.25,'#2244aa'],[0.5,'#4169e1'],[0.75,'#2244aa'],[1,'#3355cc'],
  ]);
  const rand = rng(71);
  for (let i = 0; i < 25; i++) {
    ctx.strokeStyle = `rgba(150,180,240,${rand() * 0.12 + 0.03})`;
    ctx.lineWidth = rand() * 5 + 1;
    ctx.beginPath();
    const sy = rand() * S;
    ctx.moveTo(0, sy);
    for (let x = 0; x < S; x += 16) {
      ctx.lineTo(x, sy + Math.sin(x*0.025)*7 + Math.sin(x*0.07)*3);
    }
    ctx.stroke();
  }
  drawRadialSpots(ctx, S, rand, 8,
    r => [20, 30, 100, 0.35 + r() * 0.15]);
}

function drawPluto(ctx, S) {
  ctx.fillStyle = '#cdb38c'; ctx.fillRect(0, 0, S, S);
  const rand = rng(91);
  drawPatches(ctx, S, rand, 100,
    r => { const shade = 150 + r()*105; return `rgba(${shade},${shade*0.7},${shade*0.4},0.4)`; },
    [35, 10], [18, 6]);
  drawPatches(ctx, S, rand, 20,
    () => 'rgba(220,210,190,0.35)',
    [20, 5], [10, 3]);
  // Tombaugh Regio (heart-shaped)
  const hx = S*0.52, hy = S*0.40;
  const hg = ctx.createRadialGradient(hx, hy, 0, hx, hy, 50);
  hg.addColorStop(0, 'rgba(240,225,205,0.55)');
  hg.addColorStop(0.6, 'rgba(220,205,185,0.3)');
  hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg;
  ctx.beginPath(); ctx.arc(hx, hy, 50, 0, Math.PI*2); ctx.fill();
  const hg2 = ctx.createRadialGradient(hx+25, hy+8, 0, hx+25, hy+8, 35);
  hg2.addColorStop(0, 'rgba(235,220,200,0.4)');
  hg2.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg2; ctx.beginPath(); ctx.arc(hx+25, hy+8, 35, 0, Math.PI*2); ctx.fill();
  drawCraters(ctx, S, rand, 15, 5,
    () => 'rgba(80,60,40,0.2)', 'rgba(60,40,20,0.06)');
}

// ── Master dispatcher ─────────────────────────────────────────────

const DRAW_FNS = {
  sun:     drawSun,
  mercury: drawMercury,
  venus:   drawVenus,
  earth:   drawEarth,
  mars:    drawMars,
  jupiter: drawJupiter,
  saturn:  drawSaturn,
  uranus:  drawUranus,
  neptune: drawNeptune,
  pluto:   drawPluto,
};

/**
 * Create a procedural planet (or sun) texture.
 * @param {string} type - planet id (e.g. 'earth', 'sun', 'pluto')
 * @param {string} fallbackColor - CSS color for unrecognized types
 * @returns {THREE.CanvasTexture}
 */
export function createPlanetTexture(type, fallbackColor = '#808080') {
  const S = 512;
  if (DRAW_FNS[type]) {
    return canvasTexture(S, (ctx, S) => DRAW_FNS[type](ctx, S));
  }
  // Unknown type — flat color
  return canvasTexture(S, (ctx, S) => {
    ctx.fillStyle = fallbackColor;
    ctx.fillRect(0, 0, S, S);
  });
}

// ── Glow / ring textures ──────────────────────────────────────────

/** Create a circular glow sprite texture for the sun */
export function createGlowSpriteTexture(innerColor, outerColor) {
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const half = 128;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, innerColor);
  g.addColorStop(0.2, innerColor);
  g.addColorStop(0.5, outerColor);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/** Create a glow point texture (used for stars) */
export function createGlowPointTexture(size = 64) {
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext('2d');
  const half = size / 2;
  const g = ctx.createRadialGradient(half, half, 0, half, half, half);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.15, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.4, 'rgba(255,255,255,0.3)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.05)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

/** Create a procedural ring texture for Saturn */
export function createRingTexture() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size; canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, size, 0);
  g.addColorStop(0, 'rgba(210,180,140,0)');
  g.addColorStop(0.1, 'rgba(240,220,180,0.7)');
  g.addColorStop(0.25, 'rgba(220,200,160,0.9)');
  g.addColorStop(0.4, 'rgba(180,160,130,0.4)');
  g.addColorStop(0.5, 'rgba(240,220,190,0.95)');
  g.addColorStop(0.65, 'rgba(200,180,150,0.7)');
  g.addColorStop(0.85, 'rgba(230,210,170,0.5)');
  g.addColorStop(0.95, 'rgba(180,160,130,0.15)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, 64);
  return new THREE.CanvasTexture(canvas);
}
