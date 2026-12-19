/* ==========================================================
   GARDEN 3D: the living lily field (Three.js), v2
   ----------------------------------------------------------
   • Instanced procedural lilies: 5 shapes per variety, per-flower colour
     variation, sunlight glowing through petals (translucency), and
     wind gusts that roll across the field in visible waves
   • Six lighting moods with smooth transitions:
     dawn → morning → golden hour → sunset → twilight → starry night
   • Sky with sun halo, light rays, clouds, stars and moon; layered
     mountains, ground mist, trees, pond, stone bench, old tree, lanterns
   • Butterflies, falling petals, pollen by day, fireflies by night
   • Story objects: glowing petals, hidden hearts, message lilies,
     Golden Lily, time capsule, hidden notes, lanterns, secret glade
   • Cinematic ending camera flight, adaptive resolution,
     WebGL context-loss handling and full resource cleanup
   You normally never need to edit this file: settings live in config.js
   ========================================================== */
import * as THREE from 'three';
import { buildLilyPlant, makeLilyAtlas, buildLoosePetal, buildHeart, seeded } from './lily-geometry.js';
import { grassTuftGeometry, cloverGeometry, rosetteGeometry, butterflyWingTexture, makeButterfly as makeButterflyV2, lampGeometries } from './flora.js';
import { makeTreeTextures, buildTree, makeForest, makeMountains, makeStonePath, groundDetailTexture, wildflowerGeometry, makeLightShafts, blossomGeometry, smallLeafGeometry, fbm as fbm2 } from './scenery.js';

export function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { return false; }
}

/* ---------- Lighting moods ---------- */
const MOODS = {
  dawn:     { top: '#6d7fc2', horizon: '#f7c2b4', bottom: '#b8909f', sunEl: 5,  sunAz: -0.55, sunColor: '#ffcbaa', sunI: 1.35, sunDisc: 1, rays: 0.35, hemiSky: '#cad2ff', hemiGround: '#5f5248', hemiI: 0.78, fog: '#d9b0b6', fogD: 0.0145, mist: 0.75, stars: 0.12, exposure: 0.95, glow: 0.09, night: 0.12, moon: 0,   trans: 0.7 },
  morning:  { top: '#4a84d8', horizon: '#d3e6f2', bottom: '#a9c1ac', sunEl: 42, sunAz: -0.4,  sunColor: '#fff4e2', sunI: 2.3, sunDisc: 1, rays: 0.12, hemiSky: '#dce8ff', hemiGround: '#5d6a3e', hemiI: 1.0,  fog: '#c4d8e2', fogD: 0.010, mist: 0.25, stars: 0,    exposure: 0.9,  glow: 0.05, night: 0,    moon: 0,   trans: 0.45 },
  golden:   { top: '#5874b4', horizon: '#ffc888', bottom: '#c99d72', sunEl: 11, sunAz: -0.5,  sunColor: '#ffc27a', sunI: 2.15, sunDisc: 1, rays: 0.5,  hemiSky: '#ffe2bc', hemiGround: '#4c472c', hemiI: 0.8,  fog: '#e9b994', fogD: 0.0135, mist: 0.35, stars: 0,    exposure: 0.92,  glow: 0.07, night: 0,    moon: 0,   trans: 0.8 },
  sunset:   { top: '#3b3d78', horizon: '#ff8d68', bottom: '#9d5f78', sunEl: 2.5, sunAz: -0.45, sunColor: '#ff8650', sunI: 1.9, sunDisc: 1, rays: 0.45, hemiSky: '#ffb39c', hemiGround: '#3a2c38', hemiI: 0.62, fog: '#cf857c', fogD: 0.0155, mist: 0.5, stars: 0.06, exposure: 0.98, glow: 0.12, night: 0.1,  moon: 0,   trans: 0.8 },
  twilight: { top: '#1e2250', horizon: '#b0678f', bottom: '#4a3452', sunEl: -3, sunAz: -0.45, sunColor: '#b490ff', sunI: 0.6, sunDisc: 0, rays: 0,    hemiSky: '#9a8ad0', hemiGround: '#3a3046', hemiI: 0.72, fog: '#5f4566', fogD: 0.021, mist: 0.7, stars: 0.5,  exposure: 1.05, glow: 0.3,  night: 0.6,  moon: 0.4, trans: 0.3 },
  night:    { top: '#060a20', horizon: '#223064', bottom: '#121830', sunEl: 30, sunAz: 0.18,  sunColor: '#a9bbff', sunI: 1.15, sunDisc: 0, rays: 0,   hemiSky: '#6474c0', hemiGround: '#2a3150', hemiI: 0.6, fog: '#1b2244', fogD: 0.017, mist: 0.55, stars: 1,   exposure: 1.1,  glow: 0.42, night: 1,    moon: 1,   trans: 0.25 },
};
const MOOD_ALIAS = { day: 'morning', dusk: 'twilight' };

/* Camera presets per section (z = position along the path) */
const PRESETS = {
  welcome:  { z: 13.8, y: 1.55, yaw: 0,    pitch: 0.12 },
  garden:   { z: 8,   y: 1.55, yaw: 0,     pitch: -0.1, interactive: true },
  gallery:  { z: 3,   y: 2.5,  yaw: 0.35,  pitch: 0.07 },
  games:    { z: -6,  y: 1.25, yaw: -0.45, pitch: -0.03 },
  timeline: { z: -14, y: 1.9,  yaw: 0.5,   pitch: 0.0 },
  letter:   { z: -22, y: 1.35, yaw: -0.2,  pitch: 0.03 },
  question: { z: -27, y: 1.2,  yaw: 0.06,  pitch: 0.17 },
  secret:   { z: -37.4, y: 2.05, yaw: 0,   pitch: -0.16, interactive: true },
  ending:   { z: -7,  y: 8.6,  yaw: 0,     pitch: -0.3 },
};

const PATH_END = -35;
export const pathX = z => 1.4 * Math.sin(z * 0.13) + 0.5 * Math.sin(z * 0.31);

/* ---------- value noise for terrain ---------- */
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/* ---------- shared wind uniforms & shader injection ---------- */
const WIND = { uTime: { value: 0 }, uWind: { value: 1 }, uWindDir: { value: new THREE.Vector2(0.83, 0.55) } };
function injectWind(shader, heightScale = 1) {
  Object.assign(shader.uniforms, WIND);
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;\nuniform vec2 uWindDir;')
    .replace('#include <project_vertex>', `
      vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        vec3 iPos = instanceMatrix[3].xyz;
      #else
        vec3 iPos = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      #endif
      float hgt = max(transformed.y, 0.0) * ${heightScale.toFixed(2)};
      float bend = hgt * hgt;
      float ph = dot(iPos.xz, vec2(0.21, 0.17)) + fract(sin(dot(iPos.xz, vec2(12.9898, 78.233))) * 43758.5) * 6.2831;
      // gusts travel across the field as visible waves
      float gust = 0.5 + 0.5 * sin(uTime * 0.85 - dot(iPos.xz, uWindDir) * 0.17);
      gust *= gust;
      float sway = sin(uTime * 1.5 + ph) * 0.55 + sin(uTime * 2.7 + ph * 1.7) * 0.2;
      vec2 side = vec2(-uWindDir.y, uWindDir.x);
      vec2 off = uWindDir * bend * uWind * ((0.035 + 0.12 * gust) * (0.65 + 0.35 * sway) + 0.02)
               + side * bend * uWind * 0.028 * sin(uTime * 1.25 + ph * 1.3);
      // petals and leaves flutter a little faster than the stem bends
      off += side * sin(uTime * 7.0 + ph * 3.0 + transformed.x * 24.0) * 0.006 * hgt * hgt * hgt * (0.4 + gust);
      // each flower head sways on its own rhythm (no synchronised field)
      float headK = smoothstep(0.72, 1.0, transformed.y) * step(0.5, ${heightScale.toFixed(2)} < 1.5 ? 1.0 : 0.0);
      float hf = 0.9 + fract(ph * 7.13) * 0.9;
      off += vec2(sin(uTime * hf + ph * 2.0), cos(uTime * hf * 0.83 + ph)) * 0.011 * headK * uWind * (0.6 + gust);
      mvPosition.xz += off;
      mvPosition.y -= dot(off, off) * 0.6 - sin(uTime * hf * 1.3 + ph) * 0.004 * headK * uWind;
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;
    `);
}

/* ---------- sunlight through petals ---------- */
const TRANS = { uSunDirView: { value: new THREE.Vector3(0, 0, -1) }, uSunCol: { value: new THREE.Color(1, 0.8, 0.6) }, uTransl: { value: 0.6 }, uRimCol: { value: new THREE.Color(0.3, 0.3, 0.35) } };
function injectTranslucency(shader) {
  Object.assign(shader.uniforms, TRANS);
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform vec3 uSunDirView;\nuniform vec3 uSunCol;\nuniform float uTransl;\nuniform vec3 uRimCol;')
    .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      {
        vec3 toCam = normalize(vViewPosition);
        float back = pow(max(dot(-toCam, uSunDirView), 0.0), 3.0);        // looking toward the sun
        float through = max(dot(-normal, uSunDirView), 0.0);              // light hitting the far side
        // warm light passing through thin petals (cheap subsurface look)
        totalEmissiveRadiance += diffuseColor.rgb * uSunCol * uTransl * (back * 0.85 + through * 0.45);
        // soft silky sheen along the petal edges, tinted by the sky
        float rim = pow(1.0 - abs(dot(normal, toCam)), 3.0);
        totalEmissiveRadiance += diffuseColor.rgb * uRimCol * rim * 0.6;
      }`);
}

/* ---------- tiny canvas textures ---------- */
function canvasTex(size, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const radialTexture = (inner = 'rgba(255,255,255,1)') => canvasTex(64, (g, s) => {
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, inner); gr.addColorStop(0.25, inner.replace(/[\d.]+\)$/, '0.55)')); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
});
const raysTexture = () => canvasTex(256, (g, s) => {
  // botanical v2: a few broad, very soft beams (the old 26 thin spokes read as a cartoon sunburst)
  g.translate(s / 2, s / 2);
  g.filter = 'blur(6px)';
  const r = seeded(12);
  for (let i = 0; i < 12; i++) {
    g.rotate((Math.PI * 2) / 12 + (r() - 0.5) * 0.35);
    const len = s * (0.3 + r() * 0.18);
    const gr = g.createLinearGradient(0, 0, 0, len); gr.addColorStop(0, 'rgba(255,255,255,0.22)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(-4, 0); g.lineTo(-(12 + r() * 16), len); g.lineTo(12 + r() * 16, len); g.lineTo(4, 0); g.fill();
  }
  g.filter = 'none';
  const gr = g.createRadialGradient(0, 0, 0, 0, 0, s / 2); gr.addColorStop(0, 'rgba(255,255,255,0.35)'); gr.addColorStop(0.2, 'rgba(255,255,255,0.08)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(-s / 2, -s / 2, s, s);
});
const mistTexture = () => canvasTex(128, (g, s) => {
  const r = seeded(5);
  for (let i = 0; i < 40; i++) {
    const x = s * (0.15 + r() * 0.7), y = s * (0.35 + r() * 0.3), rad = s * (0.1 + r() * 0.2);
    const gr = g.createRadialGradient(x, y, 0, x, y, rad); gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, s, s);
  }
  // fade every edge to fully transparent: the blobs used to be clipped by the canvas border,
  // which showed up as hard-edged pale rectangles when walking near a mist sprite
  g.globalCompositeOperation = 'destination-in';
  const m = g.createRadialGradient(s / 2, s / 2, s * 0.12, s / 2, s / 2, s * 0.5);
  m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(0.7, 'rgba(0,0,0,0.6)'); m.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = m; g.fillRect(0, 0, s, s);
  g.globalCompositeOperation = 'source-over';
});
function wingTexture(p) {
  return canvasTex(128, g => {
    const wing = (cx, cy, rx, ry, rot) => { g.beginPath(); g.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); };
    const grd = g.createLinearGradient(0, 0, 128, 128); grd.addColorStop(0, p.inner); grd.addColorStop(1, p.outer);
    g.fillStyle = grd; wing(58, 42, 58, 34, -0.35); g.fill(); wing(46, 92, 40, 30, 0.45); g.fill();
    g.lineWidth = 7; g.strokeStyle = p.edge; wing(58, 42, 58, 34, -0.35); g.stroke(); wing(46, 92, 40, 30, 0.45); g.stroke();
    g.lineWidth = 1.5; g.globalAlpha = 0.55;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(2, 64); g.quadraticCurveTo(50, 50 - i * 6, 100 - i * 8, 20 + i * 14); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = p.dots;
    for (let i = 0; i < 10; i++) { const a = -1.2 + i * 0.28; g.beginPath(); g.arc(58 + Math.cos(a) * 50, 44 + Math.sin(a) * 28, 2.3, 0, 7); g.fill(); }
  });
}
const moonTexture = () => canvasTex(128, g => {
  const gr = g.createRadialGradient(54, 50, 10, 64, 64, 64); gr.addColorStop(0, '#fffdf2'); gr.addColorStop(1, '#d9dcef');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const r = seeded(4);
  for (let i = 0; i < 18; i++) { g.fillStyle = `rgba(150,155,185,${0.15 + r() * 0.2})`; g.beginPath(); g.arc(r() * 128, r() * 128, 3 + r() * 12, 0, 7); g.fill(); }
});
const paperTexture = () => canvasTex(64, g => {
  g.fillStyle = '#fff6e6'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = 'rgba(160,110,90,.35)'; g.lineWidth = 1;
  for (let y = 14; y < 60; y += 8) { g.beginPath(); g.moveTo(8, y); g.lineTo(56, y); g.stroke(); }
  g.fillStyle = '#d9668f'; g.beginPath(); g.arc(50, 52, 5, 0, 7); g.fill();
});

/* ---------- quality ---------- */
export function pickQuality(hooks = {}, CONFIG = {}) {
  const url = hooks.quality;
  if (['high', 'medium', 'low'].includes(url)) return url;
  const env = CONFIG.environment || {}, perf = CONFIG.performance || {};
  if (env.quality && env.quality !== 'auto') return env.quality;
  if (perf.desktopQuality && perf.desktopQuality !== 'auto') return perf.desktopQuality;
  const coarse = matchMedia('(pointer: coarse)').matches;
  const small = Math.min(innerWidth, innerHeight) < 600;
  const weak = (navigator.deviceMemory && navigator.deviceMemory <= 2) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2);
  if (weak) return 'low';
  if (coarse || small) return perf.mobileQuality || 'medium';
  return 'high';
}
const QUALITY = {
  high:   { dpr: 1.75, minDpr: 1.0,  near: 760, far: 1500, grass: 30000, petals: 150, motes: 560, shadow: 2048, aa: true,  atlas: 2, variants: 5, mist: 10, trees: 130, mid: 16, flowers: 2200, hero: 9, shafts: 7, lanternLights: 2, res: 1, tufts: 7000, clover: 2600, rosettes: 700, fallen: 700 },
  medium: { dpr: 1.5,  minDpr: 0.85, near: 450, far: 800,  grass: 15000, petals: 90,  motes: 320, shadow: 1024, aa: true,  atlas: 1, variants: 4, mist: 7,  trees: 85,  mid: 10, flowers: 1200, hero: 6, shafts: 5, lanternLights: 1, res: 0.85, tufts: 4600, clover: 1400, rosettes: 380, fallen: 380 },
  low:    { dpr: 1.0,  minDpr: 0.7,  near: 230, far: 380,  grass: 6000,  petals: 45,  motes: 160, shadow: 0,    aa: false, atlas: 1, variants: 3, mist: 4,  trees: 45,  mid: 5,  flowers: 500,  hero: 4, shafts: 0, lanternLights: 0, res: 0.7, tufts: 2000, clover: 500, rosettes: 140, fallen: 150 },
};

/* ==========================================================
   INIT
   ========================================================== */
export async function initGarden(canvas, CONFIG, hooks = {}, onProgress = () => {}) {
  const env = CONFIG.environment || {};
  const perf = CONFIG.performance || {};
  const reduce = !!hooks.reduceMotion;
  const qName = pickQuality(hooks, CONFIG);
  const Q = { ...QUALITY[qName] };
  const density = Math.min(1.5, Math.max(0.3, env.flowerDensity ?? 1));
  const tick = async p => { onProgress(p); await new Promise(r => setTimeout(r, 0)); };
  const disposables = new Set();
  const track = o => { disposables.add(o); return o; };

  /* ---------- renderer / scene / camera ---------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: Q.aa, powerPreference: 'high-performance', preserveDrawingBuffer: !!hooks.preserveDrawingBuffer });
  let dpr = Math.min(devicePixelRatio || 1, Q.dpr);
  const maxDpr = dpr, minDpr = Math.min(dpr, Q.minDpr);
  renderer.setPixelRatio(dpr);
  renderer.setSize(innerWidth, innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const useShadows = env.shadows !== false && Q.shadow > 0;
  renderer.shadowMap.enabled = useShadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  let contextLost = false;
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); contextLost = true; stop();
    console.warn('[Lily Garden] The 3D garden lost its graphics context (often low memory). Switching to the painted garden.');
    hooks.onContextLost?.();
  });

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0xeebd8d, 0.015);
  const camera = new THREE.PerspectiveCamera(innerWidth < innerHeight ? 66 : 55, innerWidth / innerHeight, 0.08, 1200);

  /* ---------- lights ---------- */
  const hemi = new THREE.HemisphereLight(0xffe2bc, 0x4c472c, 0.8);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffbf73, 2.5);
  sun.castShadow = useShadows;
  if (useShadows) {
    sun.shadow.mapSize.set(Q.shadow, Q.shadow);
    const s = sun.shadow.camera; s.left = -16; s.right = 16; s.top = 16; s.bottom = -16; s.near = 1; s.far = 120;
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  }
  scene.add(sun, sun.target);
  await tick(0.06);

  /* ---------- sky dome ---------- */
  const skyU = {
    uTop: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() },
    uSunDir: { value: new THREE.Vector3(0, 0.2, -1) }, uSunColor: { value: new THREE.Color() }, uSunDisc: { value: 1 },
    uStars: { value: 0 }, uTime: { value: 0 },
  };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(500, 48, 24), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: `varying vec3 vDir; void main(){ vec4 wp = modelMatrix * vec4(position,1.0); vDir = normalize(wp.xyz - cameraPosition); gl_Position = projectionMatrix * viewMatrix * wp; gl_Position.z = gl_Position.w; }`,
    fragmentShader: `
      uniform vec3 uTop, uHorizon, uBottom, uSunDir, uSunColor; uniform float uSunDisc, uStars, uTime;
      varying vec3 vDir;
      float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float h31(vec3 p){ p = fract(p*0.3183099+.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n2(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
      float fbm(vec2 p){ float s=0., a=.5; for(int i=0;i<4;i++){ s+=a*n2(p); p*=2.03; a*=.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = mix(uHorizon, uTop, pow(clamp(h,0.,1.), 0.5));
        col = mix(col, uBottom, smoothstep(0.0, -0.25, h));
        // warm band hugging the horizon
        col += uHorizon * 0.18 * exp(-abs(h) * 18.0);
        float sd = max(dot(d, normalize(uSunDir)), 0.0);
        col += uSunColor * (pow(sd, 5.0) * 0.22 + pow(sd, 40.0) * 0.3 + pow(sd, 400.0) * 0.42) * (0.35 + 0.65*uSunDisc);
        col += uSunColor * smoothstep(0.9993, 0.9997, sd) * 1.6 * uSunDisc;
        if (h > 0.0) {
          vec2 uv = d.xz / (h + 0.12) * 1.3 + vec2(uTime*0.004, 0.0);
          float c = smoothstep(0.52, 0.85, fbm(uv)) * smoothstep(0.0, 0.25, h);
          vec3 cc = mix(uHorizon*1.05, vec3(1.0), 0.35) + uSunColor*pow(sd,4.0)*0.6;
          col = mix(col, cc, c * (0.55 - 0.35*uStars));
          // stars + a faint milky band at night
          vec3 sp = floor(d * 380.0);
          float st = step(0.9963, h31(sp)) * smoothstep(0.02, 0.3, h);
          float tw = 0.55 + 0.45*sin(uTime*2.0 + h31(sp+1.0)*40.0);
          float band = exp(-pow(dot(d, normalize(vec3(0.6, 0.35, -0.7))) * 4.0, 2.0)) * fbm(d.xz * 6.0 + d.y * 3.0);
          col += vec3(st * tw * uStars * (1.0 - c)) + vec3(0.55, 0.6, 0.85) * band * 0.12 * uStars * (1.0 - c);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -10;
  scene.add(sky);

  // Moon + glow, sun rays
  const moonDir = new THREE.Vector3(Math.sin(0.18), Math.sin(0.52), -Math.cos(0.18)).normalize();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), new THREE.MeshBasicMaterial({ map: moonTexture(), fog: false, transparent: true, opacity: 0 }));
  const haloTex = radialTexture('rgba(255,255,255,1)');
  const moonGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color: 0xbfcaff, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  moonGlow.scale.setScalar(70);
  const rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: raysTexture(), color: 0xffe0b0, transparent: true, opacity: 0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
  rays.scale.setScalar(160);
  scene.add(moon, moonGlow, rays);

  // Layered mountain ridges that dissolve into haze (atmospheric perspective)
  const mountains = env.scenery !== false ? makeMountains() : null;
  if (mountains) scene.add(mountains.group);
  // soft light shafts from a low sun
  const shafts = Q.shafts && !reduce ? makeLightShafts(Q.shafts) : null;
  if (shafts) scene.add(shafts.group);
  await tick(0.12);

  /* ---------- ground ---------- */
  const groundGeo = new THREE.PlaneGeometry(440, 440, 176, 176);
  groundGeo.rotateX(-Math.PI / 2);
  {
    const p = groundGeo.attributes.position, colors = [];
    const cA = new THREE.Color('#3b5a26'), cB = new THREE.Color('#5d7f34'), cC = new THREE.Color('#2c4620'), cPath = new THREE.Color('#9c8564'), cSoil = new THREE.Color('#6b5a40'), cPath2 = new THREE.Color('#b8a07a');
    const tmp = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      let y = groundHeight(x, z) + (fbm(x * 0.6, z * 0.6) - 0.5) * 0.06;
      const n = fbm(x * 0.15 + 9, z * 0.15);
      tmp.copy(cA).lerp(cB, n).lerp(cC, smooth(0.6, 0.9, fbm(x * 0.5, z * 0.5)) * 0.6);
      tmp.lerp(cSoil, smooth(0.62, 0.85, fbm(x * 0.35 + 50, z * 0.35)) * 0.28);   // bare-soil patches between the grass
      const pd = Math.abs(x - pathX(z));
      if (z > PATH_END - 2 && z < 18) {
        const onPath = 1 - smooth(0.55, 0.95, pd + (fbm(x * 3, z * 3) - 0.5) * 0.25);
        tmp.lerp(cPath, onPath * 0.95).lerp(cPath2, onPath * fbm(x * 2, z * 2) * 0.5);
        y -= onPath * 0.03;
      }
      p.setY(i, y);
      colors.push(tmp.r, tmp.g, tmp.b);
    }
    groundGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    groundGeo.computeVertexNormals();
  }
  { // detail UVs in world units so the tiled texture stays crisp
    const p = groundGeo.attributes.position, uv = groundGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 3.2, p.getZ(i) / 3.2);
  }
  const groundMap = groundDetailTexture(); groundMap.anisotropy = maxAniso;
  const ground = new THREE.Mesh(groundGeo, new THREE.MeshLambertMaterial({ vertexColors: true, map: groundMap }));
  ground.receiveShadow = useShadows;
  scene.add(ground);
  function groundHeight(x, z) { const d = Math.hypot(x, (z + 20) * 0.8); return smooth(45, 130, d) * (fbm(x * 0.018, z * 0.018) * 16 + 3); }
  await tick(0.18);

  /* ---------- natural stepping-stone path ---------- */
  const stonePath = makeStonePath(pathX, 13.2, PATH_END + 0.4, { shadows: useShadows });
  scene.add(stonePath.group);

  /* ---------- distant trees ---------- */
  function mergeColored(parts) {
    const pos = [], nor = [], col = [], idx = [];
    let off = 0;
    for (const [g, c] of parts) {
      const p = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); }
      if (g.index) for (const i of g.index.array) idx.push(i + off); else for (let i = 0; i < p.count; i++) idx.push(i + off);
      off += p.count; g.dispose();
    }
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    out.setIndex(idx);
    return out;
  }
  const blob = (rad, x, y, z, rr, color, sx = 1, sy = 0.92) => {
    const g = new THREE.SphereGeometry(rad, 12, 9);
    const pp = g.attributes.position;
    for (let i = 0; i < pp.count; i++) { const k = 1 + (rr() - 0.5) * 0.18; pp.setXYZ(i, pp.getX(i) * k * sx, pp.getY(i) * k * sy, pp.getZ(i) * k * sx); }
    g.computeVertexNormals(); g.translate(x, y, z); return [g, new THREE.Color(color)];
  };
  /* ---------- organic trees: midground + distant layers ---------- */
  const treeTex = makeTreeTextures();
  Object.values(treeTex).forEach(t => { t.anisotropy = maxAniso; });
  {
    const r = seeded(99);
    const kindOf = (v, blossomBias = 0) => v < 0.32 - blossomBias ? 'oak' : v < 0.5 - blossomBias ? 'poplar' : v < 0.7 - blossomBias ? 'cypress' : v < 0.82 ? 'willow' : 'blossom';
    const tint = () => [0.88 + r() * 0.22, 0.9 + r() * 0.2, 0.85 + r() * 0.2];
    const far = [];
    for (let i = 0; i < Q.trees; i++) {
      const a = r() * Math.PI * 2, d = 62 + Math.pow(r(), 0.8) * 105;
      const x = Math.cos(a) * d, z = Math.sin(a) * d - 20;
      // leave a few gaps on the horizon so the mountains can breathe
      if (fbm2(Math.cos(a) * 2 + 5, Math.sin(a) * 2) < 0.36) continue;
      far.push({ kind: kindOf(r()), x, y: groundHeight(x, z) - 0.3, z, s: 1.4 + r() * 1.3, sy: 0.9 + r() * 0.35, rot: r() * 6.28, tint: tint() });
    }
    const mid = [];
    for (let i = 0; i < Q.mid; i++) {
      const side = i % 2 ? 1 : -1, behind = i % 5 === 4;
      const z = behind ? -50 - r() * 18 : 12 - r() * 70;
      const x = behind ? (r() - 0.5) * 22 : side * (15 + r() * 14);
      mid.push({ kind: ['oak', 'blossom', 'willow', 'oak', 'poplar', 'blossom'][i % 6], x, y: groundHeight(x, z) - 0.15, z, s: 0.95 + r() * 0.5, sy: 0.9 + r() * 0.3, rot: r() * 6.28, tint: tint() });
    }
    scene.add(makeForest(far, treeTex, { detail: qName === 'low' ? 0.45 : 0.65, aa: Q.aa }));
    scene.add(makeForest(mid, treeTex, { detail: qName === 'low' ? 0.7 : 1, aa: Q.aa }));
  }
  await tick(0.24);

  /* ---------- reserved spots (kept clear of flowers) ---------- */
  const reserved = [];
  const isClear = (x, z, rad) => reserved.every(([rx, rz, rr]) => Math.hypot(x - rx, z - rz) > rr + rad);
  reserved.push([pathX(PATH_END), PATH_END, 2.6], [pathX(9.5), 9.5, 1.3]);
  const SCENERY = env.scenery !== false;
  const pondPos = new THREE.Vector3(pathX(-6) + 4.3, 0, -6);
  const benchPos = new THREE.Vector3(pathX(-12) - 1.7, 0, -12);
  const oldTreePos = new THREE.Vector3(pathX(-19) + 5.6, 0, -19);
  if (SCENERY) reserved.push([pondPos.x, pondPos.z, 2.1], [benchPos.x, benchPos.z, 0.9], [oldTreePos.x, oldTreePos.z, 1.6]);
  const lanternSpots = [];
  if (env.lanterns !== false) for (let i = 0, z = 9; z > PATH_END + 2; i++, z -= 5.2) { const side = i % 2 ? 1 : -1; const p = new THREE.Vector3(pathX(z) + side * 1.05, 0, z); lanternSpots.push(p); reserved.push([p.x, p.z, 0.35]); }

  /* ---------- grass: tufts of thin, curved blades (botanical v2) ---------- */
  {
    const tuftGeos = [grassTuftGeometry(3, 8, Q.res < 0.8 ? 3 : 4), grassTuftGeometry(9, 7, Q.res < 0.8 ? 3 : 4), grassTuftGeometry(17, 9, Q.res < 0.8 ? 3 : 4)];
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    mat.onBeforeCompile = s => {
      injectWind(s, 2.6);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);');
    };
    const tuftMeshes = tuftGeos.map(g => new THREE.InstancedMesh(g, mat, Math.ceil(Q.tufts * Math.min(1.2, density) / 3) + 1));
    const n = Math.round(Q.tufts * Math.min(1.2, density));

    const counts = [0, 0, 0];
    const r = seeded(5);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
    let k = 0, guard = 0;
    while (k < n && guard++ < n * 4) {
      const x = (r() - 0.5) * 34, z = 17 - r() * 62;
      const pd = Math.abs(x - pathX(z));
      if (z > PATH_END - 1 && pd < 0.5) continue;
      if (SCENERY && Math.hypot(x - pondPos.x, z - pondPos.z) < 1.75) continue;
      // natural tufts and thinner patches instead of an even carpet
      const dens = fbm2(x * 0.22 + 3, z * 0.22);
      if (r() > 0.25 + dens * 1.1) continue;
      const tall = fbm2(x * 0.09 + 11, z * 0.09);
      const sc = (pd < 0.9 ? 0.55 : 0.75 + tall * 0.5) + r() * 0.35;
      q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.2, r() * 6.28, (r() - 0.5) * 0.2));
      s.set(sc * (0.9 + r() * 0.4), sc * (0.75 + r() * 0.5), sc * (0.9 + r() * 0.4));
      const ti = k % 3, mesh = tuftMeshes[ti];
      mesh.setMatrixAt(counts[ti], m.compose(p.set(x, 0, z), q, s));
      const dry = fbm2(x * 0.12 + 40, z * 0.12);
      mesh.setColorAt(counts[ti], c.setHSL(0.24 + (dry - 0.5) * 0.1 + r() * 0.03, 0.55 + r() * 0.2, 0.78 + r() * 0.3));
      counts[ti]++;
      k++;
    }
    tuftMeshes.forEach((mesh, i) => { mesh.count = counts[i]; mesh.receiveShadow = useShadows; mesh.frustumCulled = false; scene.add(mesh); });
    // wildflowers drifting through the meadow
    const wfMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    wfMat.onBeforeCompile = sh => {
      injectWind(sh, 3.0);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);');
    };
    const nW = Math.round(Q.flowers * Math.min(1.2, density));
    const wf = new THREE.InstancedMesh(wildflowerGeometry(), wfMat, nW);
    const wcol = ['#ffffff', '#f3e9ff', '#d9c8ff', '#fff3b0', '#ffd3e2'].map(h => new THREE.Color(h));
    let j = 0; guard = 0;
    while (j < nW && guard++ < nW * 12) {
      const x = (r() - 0.5) * 34, z = 17 - r() * 62;
      if (Math.abs(x - pathX(z)) < 0.7) continue;
      if (SCENERY && Math.hypot(x - pondPos.x, z - pondPos.z) < 1.9) continue;
      const patch = fbm2(x * 0.3 + 70, z * 0.3);
      if (patch < 0.56) continue;
      const sc = 0.7 + r() * 0.8;
      q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.3, r() * 6.28, (r() - 0.5) * 0.3));
      wf.setMatrixAt(j, m.compose(p.set(x, 0, z), q, s.set(sc, sc * (0.8 + r() * 0.6), sc)));
      wf.setColorAt(j, wcol[Math.floor(fbm2(x * 0.5, z * 0.5 + 9) * 4.99)]);
      j++;
    }
    wf.count = j; wf.frustumCulled = false;
    scene.add(wf);

    // ---- ground layer: clover patches, leafy rosettes, fallen petals (all instanced)
    const flatMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    flatMat.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);'); };
    const scatter = (geo, count, accept, scale, colorFn, mat = flatMat) => {
      const mesh = new THREE.InstancedMesh(geo, mat, Math.max(1, count));
      let n2 = 0, gg = 0;
      while (n2 < count && gg++ < count * 25) {
        const x = (r() - 0.5) * 34, z = 17 - r() * 62;
        if (Math.abs(x - pathX(z)) < 0.62) continue;
        if (SCENERY && Math.hypot(x - pondPos.x, z - pondPos.z) < 1.9) continue;
        if (!accept(x, z)) continue;
        const sc = scale();
        q.setFromEuler(new THREE.Euler(0, r() * 6.28, 0));
        mesh.setMatrixAt(n2, m.compose(p.set(x, 0.004, z), q, s.set(sc, sc, sc)));
        if (colorFn) mesh.setColorAt(n2, colorFn(x, z));
        n2++;
      }
      mesh.count = n2; mesh.receiveShadow = useShadows; mesh.frustumCulled = false;
      scene.add(mesh);
      return mesh;
    };
    scatter(cloverGeometry(), Math.round(Q.clover * Math.min(1.2, density)), (x, z) => fbm2(x * 0.45 + 13, z * 0.45) > 0.55, () => 0.8 + r() * 0.7, () => c.setHSL(0.27 + r() * 0.04, 0.5, 0.45 + r() * 0.15));
    scatter(rosetteGeometry(5), Math.round(Q.rosettes * Math.min(1.2, density)), (x, z) => fbm2(x * 0.3 + 31, z * 0.3) > 0.5, () => 0.7 + r() * 0.8, null);
    const fallenCols = ['#fff7f9', '#ffd9e5', '#f7a9c4', '#ffe1cc'].map(h => new THREE.Color(h));
    const fallenGeo = buildLoosePetal(0.1, { pu: 6, pv: 3 }); fallenGeo.rotateX(Math.PI / 2 - 0.15);
    const fallenMat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, emissive: 0x221016 });
    scatter(fallenGeo, Math.round(Q.fallen * Math.min(1.2, density)), (x, z) => fbm2(x * 0.13 + 21, z * 0.13) > 0.46 || Math.abs(x - pathX(z)) < 1.4, () => 0.7 + r() * 0.6, () => fallenCols[Math.floor(r() * 4)], fallenMat);
  }
  await tick(0.32);

  /* ---------- lilies (instanced, with translucency) ---------- */
  const varieties = env.lilyVarieties?.length ? env.lilyVarieties : [{ base: '#ffffff', weight: 1 }];
  const atlases = varieties.map((v, i) => { const t = makeLilyAtlas(v, 11 + i, Q.atlas); t.anisotropy = maxAniso; return t; });
  const lilyMats = [];
  TRANS.uTransl.value = env.petalTranslucency ?? 0.6;
  const makeLilyMat = tex => {
    const m = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.48, metalness: 0, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.14 });
    m.onBeforeCompile = s => { injectWind(s, 1.0); injectTranslucency(s); };
    m.customProgramCacheKey = () => 'lily-v2';
    lilyMats.push(m);
    return m;
  };
  const varMats = atlases.map(makeLilyMat);
  const depthMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  depthMat.onBeforeCompile = s => injectWind(s, 1.0);

  // five plant shapes: different head counts, buds and opening angles
  const SHAPES = [
    { heads: 2, buds: 1, seed: 3,  open: 1.0 },
    { heads: 1, buds: 0, seed: 8,  open: 1.1 },
    { heads: 3, buds: 1, seed: 15, open: 0.95 },
    { heads: 1, buds: 2, seed: 21, open: 0.66 },   // young, trumpet-shaped
    { heads: 2, buds: 0, seed: 27, open: 1.2 },    // fully recurved
  ].slice(0, Q.variants);
  const nearGeos = [];
  for (let i = 0; i < SHAPES.length; i++) { nearGeos.push(buildLilyPlant({ height: 1, quality: 'near', resScale: Q.res, ...SHAPES[i] })); await tick(0.36 + i * 0.04); }
  const geoFar = buildLilyPlant({ height: 1, heads: 1, seed: 5, quality: 'far' });
  const geoSingle = SHAPES.length > 1 ? nearGeos[1] : nearGeos[0];

  const heroGeos = [
    buildLilyPlant({ height: 1, quality: 'hero', resScale: Math.max(0.75, Q.res), heads: 1, buds: 1, seed: 41, open: 1.05 }),
    buildLilyPlant({ height: 1, quality: 'hero', resScale: Math.max(0.75, Q.res), heads: 2, buds: 1, seed: 47, open: 0.95 }),
    buildLilyPlant({ height: 1, quality: 'hero', resScale: Math.max(0.75, Q.res), heads: 1, buds: 2, seed: 53, open: 0.72 }),
  ];
  const heroPlants = [];
  const HERO_ORDER = [0, 1, 3, 2, 4, 0, 3, 1, 4];
  // [z, side, distance from path, height]
  const heroSpots = [[12.2, -1, 1.2, 1.0], [11.5, 1, 1.3, 1.08], [10.2, -1, 1.55, 1.15], [9.2, 1, 1.25, 0.98], [12.9, 1, 2.0, 1.12],
    [11.0, -1, 2.3, 1.05], [7.2, -1, 1.3, 1.0], [6.0, 1, 1.45, 1.1], [3.6, -1, 1.35, 1.05]].slice(0, Q.hero);
  reserved.push([pathX(PRESETS.welcome.z), PRESETS.welcome.z, 1.0]);
  const totalW = varieties.reduce((a, v) => a + (v.weight || 1), 0);
  const pickVariety = rv => { let acc = 0; for (let i = 0; i < varieties.length; i++) { acc += (varieties[i].weight || 1) / totalW; if (rv <= acc) return i; } return varieties.length - 1; };
  const buckets = new Map();
  const pushInst = (v, g, mat4, col) => { const k = v + ':' + g; if (!buckets.has(k)) buckets.set(k, []); buckets.get(k).push([mat4, col]); };
  const varyColor = r => new THREE.Color().setHSL(0.02 + (r() - 0.5) * 0.04, 0.15 * r(), 0.5).multiplyScalar(0.0).addScalar(0.88 + r() * 0.17).lerp(new THREE.Color(r() < 0.5 ? '#fff2e8' : '#f2ecff'), 0.25);
  {
    const r = seeded(42);
    const nNear = Math.round(Q.near * density), nFar = Math.round(Q.far * density);
    const tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3();
    // hero lilies: a few large, detailed plants framing the path at the start (seen first)
    const camZ = PRESETS.welcome.z;
    heroSpots.forEach(([z, side, off, hgt], i) => {
      const x = pathX(z) + side * off;
      reserved.push([x, z, 0.32]);
      heroPlants.push({ x, z, hgt, side, v: HERO_ORDER[i % HERO_ORDER.length] % varieties.length, shape: i % 3, yaw: Math.atan2(pathX(z + 3) - x, camZ + 2 - z) + (r() - 0.5) * 0.5 });
    });
    // cluster centres: spaced apart (no grid), only where a soft density map says "plant here"
    // → natural drifts of flowers with open meadow between them
    let placed = 0, guard = 0;
    const centres = [];
    while (placed < nNear && guard++ < 9000) {
      const cx = (r() - 0.5) * 28, cz = 16 - r() * 58;
      const dens = fbm2(cx * 0.13 + 21, cz * 0.13);
      const nearPath = Math.abs(cx - pathX(cz)) < 3.2;
      if (dens < (nearPath ? 0.34 : 0.42)) continue;
      if (centres.some(c => Math.hypot(c.x - cx, c.z - cz) < 1.5 + (1 - dens) * 1.2)) continue;
      centres.push({ x: cx, z: cz });
      // colour drifts: neighbouring clusters tend to share a variety
      const drift = fbm2(cx * 0.07 + 90, cz * 0.07) * 0.75 + r() * 0.25;
      const v0 = pickVariety(Math.min(0.999, drift));
      const clump = 3 + Math.floor(r() * (3 + dens * 9));
      const spread = 0.45 + r() * 0.9;
      const clumpOpen = r();
      const baseH = 0.78 + r() * 0.42 + Math.min(0.25, Math.abs(cx - pathX(cz)) * 0.04);
      for (let k = 0; k < clump && placed < nNear; k++) {
        const ang = r() * Math.PI * 2, rad = spread * Math.sqrt(r()) * (0.6 + r() * 0.6);
        const x = cx + Math.cos(ang) * rad, z = cz + Math.sin(ang) * rad;
        const pd = Math.abs(x - pathX(z));
        if (z > PATH_END - 2 && pd < 0.95) continue;
        if (!isClear(x, z, 0.2)) continue;
        const v = r() < 0.14 ? pickVariety(r()) : v0;
        const toView = Math.atan2(pathX(z) - x, 5);
        const yaw = toView * 0.75 + (r() - 0.5) * 1.9;
        const h = baseH * (0.82 + r() * 0.34);
        tmpQ.setFromEuler(new THREE.Euler((r() - 0.5) * 0.16, yaw, (r() - 0.5) * 0.16));
        tmpS.set(h * (0.92 + r() * 0.16), h, h * (0.92 + r() * 0.16));
        let g = Math.floor((r() * 0.55 + clumpOpen * 0.45) * SHAPES.length);
        g = Math.min(SHAPES.length - 1, g);
        pushInst(v, 'n' + g, new THREE.Matrix4().compose(tmpP.set(x, 0, z), tmpQ, tmpS), varyColor(r));
        placed++;
      }
    }
    placed = 0; guard = 0;
    while (placed < nFar && guard++ < nFar * 20) {
      const cx = (r() - 0.5) * 110, cz = 30 - r() * 135;
      if (Math.abs(cx) < 13.5 && cz < 16 && cz > -46) continue;
      if (fbm2(cx * 0.05 + 7, cz * 0.05) < 0.4) continue;           // drifts, not a uniform carpet
      const v = pickVariety(Math.min(0.999, fbm2(cx * 0.03 + 90, cz * 0.03) * 0.7 + r() * 0.3));
      for (let k = 0; k < 5 && placed < nFar; k++) {
        const x = cx + (r() - 0.5) * 2.8, z = cz + (r() - 0.5) * 2.8;
        const h = 0.9 + r() * 0.7;
        tmpQ.setFromEuler(new THREE.Euler(0, (r() - 0.5) * 1.8 + Math.atan2(-x, 30 - z) * 0.5, 0)); tmpS.set(h, h, h);
        pushInst(v, 'f', new THREE.Matrix4().compose(tmpP.set(x, groundHeight(x, z) - 0.05, z), tmpQ, tmpS), varyColor(r));
        placed++;
      }
    }
  }
  for (const [key, items] of buckets) {
    const [v, g] = key.split(':');
    const geo = g === 'f' ? geoFar : nearGeos[+g.slice(1)];
    const mesh = new THREE.InstancedMesh(geo, varMats[+v], items.length);
    items.forEach(([m, c], i) => { mesh.setMatrixAt(i, m); mesh.setColorAt(i, c); });
    mesh.computeBoundingSphere();
    if (g !== 'f' && useShadows) { mesh.castShadow = true; mesh.customDepthMaterial = depthMat; }
    mesh.receiveShadow = useShadows && g !== 'f';
    scene.add(mesh);
  }
  heroPlants.forEach(hp => {
    const mesh = new THREE.Mesh(heroGeos[hp.shape], varMats[hp.v]);
    mesh.position.set(hp.x, 0, hp.z); mesh.rotation.y = hp.yaw; mesh.scale.setScalar(hp.hgt);
    if (useShadows) { mesh.castShadow = true; mesh.customDepthMaterial = depthMat; }
    mesh.receiveShadow = useShadows;
    scene.add(mesh);
  });
  await tick(0.6);

  /* ---------- shared helpers ---------- */
  const makeHalo = (color, size, opacity = 0.8) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(size); return s;
  };
  const proxyMat = new THREE.MeshBasicMaterial({ visible: false });
  const proxyGeo = new THREE.SphereGeometry(1, 8, 6);
  const interactives = [];
  const addInteractive = (obj, radius, data) => {
    const proxy = new THREE.Mesh(proxyGeo, proxyMat);
    proxy.scale.setScalar(radius);
    obj.add(proxy);
    if (data.offset) proxy.position.copy(data.offset);
    const item = { proxy, obj, active: true, ...data };
    proxy.userData.item = item;
    interactives.push(item);
    return item;
  };

  /* ---------- scenery: pond, bench, old tree, lanterns ---------- */
  let pond = null;
  const lanterns = [];
  const notes = [];
  const noteTex = paperTexture();
  const noteGeo = new THREE.BoxGeometry(0.16, 0.012, 0.11);
  const makeNote = (i, pos, rotY = 0) => {
    const g = new THREE.Group();
    const paper = new THREE.Mesh(noteGeo, new THREE.MeshStandardMaterial({ map: noteTex, roughness: 0.8, emissive: 0xffe9c8, emissiveIntensity: 0.25 }));
    paper.rotation.z = 0.12;
    const halo = makeHalo(0xfff0c8, 0.5, 0.35);
    halo.position.y = 0.06;
    g.add(paper, halo);
    g.position.copy(pos); g.rotation.y = rotY;
    scene.add(g);
    const item = addInteractive(g, 0.22, { type: 'note', id: i, label: '✉ A folded note' });
    notes.push({ g, halo, item, read: false });
  };
  if (SCENERY) {
    // pond with lily pads and a few water lilies
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.6, 40), new THREE.MeshStandardMaterial({ color: 0x5a7fa0, roughness: 0.06, metalness: 0.35, transparent: true, opacity: 0.9 }));
    water.rotation.x = -Math.PI / 2; water.position.set(pondPos.x, 0.015, pondPos.z); water.scale.set(1.15, 0.85, 1);
    scene.add(water); pond = water;
    const rimGeo = new THREE.IcosahedronGeometry(0.16, 2);
    { const pp = rimGeo.attributes.position, rr2 = seeded(62); for (let i = 0; i < pp.count; i++) { const k = 0.85 + rr2() * 0.2; pp.setXYZ(i, pp.getX(i) * k, pp.getY(i), pp.getZ(i) * k); } rimGeo.computeVertexNormals(); }
    const rim = new THREE.InstancedMesh(rimGeo, new THREE.MeshStandardMaterial({ color: 0xa39a8c, roughness: 0.95 }), 34);
    const pads = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.17, 0.17, 0.01, 14, 1, false, 0.3, Math.PI * 1.85), new THREE.MeshLambertMaterial({ color: 0x4f8a3a }), 9);
    const m = new THREE.Matrix4(), r = seeded(61);
    for (let i = 0; i < 34; i++) { const a = (i / 34) * Math.PI * 2; const s = 0.7 + r() * 0.7; rim.setMatrixAt(i, m.makeScale(s, s * 0.5, s).setPosition(pondPos.x + Math.cos(a) * 1.8, 0.03, pondPos.z + Math.sin(a) * 1.38)); }
    for (let i = 0; i < 9; i++) { const a = r() * 6.28, d = r() * 1.2; const s = 0.7 + r() * 0.6; pads.setMatrixAt(i, m.compose(new THREE.Vector3(pondPos.x + Math.cos(a) * d, 0.025, pondPos.z + Math.sin(a) * d * 0.75), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r() * 6, 0)), new THREE.Vector3(s, 1, s))); }
    rim.receiveShadow = pads.receiveShadow = useShadows;
    scene.add(rim, pads);
    const wlMat = new THREE.MeshStandardMaterial({ color: 0xffd3e2, emissive: 0xffc0d4, emissiveIntensity: 0.2, side: THREE.DoubleSide });
    const wlGeo = buildLoosePetal(0.07);
    for (let k = 0; k < 3; k++) {
      const fl = new THREE.Group(); const a = k * 2.1 + 0.4, d = 0.5 + k * 0.25;
      for (let i = 0; i < 8; i++) { const p = new THREE.Mesh(wlGeo, wlMat); p.rotation.set(0, (i / 8) * Math.PI * 2, 0.35); fl.add(p); }
      fl.position.set(pondPos.x + Math.cos(a) * d, 0.04, pondPos.z + Math.sin(a) * d * 0.7);
      scene.add(fl);
    }
    // stone bench
    const stone = new THREE.MeshStandardMaterial({ color: 0xcfc6b8, roughness: 0.9 });
    const bench = new THREE.Group();
    const rounded = (w, h, d, rad) => { const sh = new THREE.Shape(); const x = -w / 2, y = -d / 2; sh.moveTo(x + rad, y); sh.lineTo(x + w - rad, y); sh.quadraticCurveTo(x + w, y, x + w, y + rad); sh.lineTo(x + w, y + d - rad); sh.quadraticCurveTo(x + w, y + d, x + w - rad, y + d); sh.lineTo(x + rad, y + d); sh.quadraticCurveTo(x, y + d, x, y + d - rad); sh.lineTo(x, y + rad); sh.quadraticCurveTo(x, y, x + rad, y);
      const g = new THREE.ExtrudeGeometry(sh, { depth: h - 0.03, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 3, curveSegments: 6 }); g.rotateX(-Math.PI / 2); g.translate(0, -h / 2 + 0.015, 0); return g; };
    const seat = new THREE.Mesh(rounded(1.2, 0.08, 0.38, 0.06), stone); seat.position.y = 0.42;
    const legG = rounded(0.12, 0.42, 0.3, 0.03);
    const l1 = new THREE.Mesh(legG, stone), l2 = new THREE.Mesh(legG, stone); l1.position.set(-0.45, 0.21, 0); l2.position.set(0.45, 0.21, 0);
    [seat, l1, l2].forEach(o => { o.castShadow = useShadows; o.receiveShadow = useShadows; });
    bench.add(seat, l1, l2);
    bench.position.copy(benchPos); bench.rotation.y = Math.PI / 2 - 0.25;
    scene.add(bench);
    // the old tree, close to the path: real branches + a full leafy canopy
    const ot = buildTree('oak', 81, 1.5);
    const oakLeafMat = new THREE.MeshLambertMaterial({ map: treeTex[ot.tex], alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true });
    const oldTree = new THREE.Group();
    const otWood = new THREE.Mesh(ot.wood, new THREE.MeshLambertMaterial({ vertexColors: true }));
    const otLeaves = new THREE.Mesh(ot.leaves, oakLeafMat);
    otWood.castShadow = otLeaves.castShadow = useShadows; otWood.receiveShadow = useShadows;
    otLeaves.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: treeTex[ot.tex], alphaTest: 0.42 });
    oldTree.add(otWood, otLeaves);
    oldTree.position.copy(oldTreePos); oldTree.scale.setScalar(0.85); oldTree.rotation.y = 0.6;
    scene.add(oldTree);
    // hidden notes: bench, under the tree, by a lantern (placed below)
    makeNote(0, benchPos.clone().add(new THREE.Vector3(0.12, 0.47, 0.05)), 0.4);
    makeNote(1, oldTreePos.clone().add(new THREE.Vector3(-0.55, 0.05, 0.35)), -0.5);
  }
  // lanterns: post + glowing glass + halo; lit at twilight/night, or when clicked
  if (lanternSpots.length) {
    // slender lamp: turned base and post, glass lantern with a warm flame, dome cap
    const LG = lampGeometries();
    const metal = new THREE.MeshStandardMaterial({ color: 0x3a3029, roughness: 0.45, metalness: 0.7 });
    lanternSpots.forEach((p, i) => {
      const g = new THREE.Group();
      const body = new THREE.Mesh(LG.metal, metal);
      const glassMat = new THREE.MeshStandardMaterial({ color: 0xfff3df, emissive: 0xffc06a, emissiveIntensity: 0.05, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide });
      const glass = new THREE.Mesh(LG.glass, glassMat);
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xffd08a, transparent: true, opacity: 0.2 });
      const flame = new THREE.Mesh(LG.flame, flameMat);
      const halo = makeHalo(0xffc977, 0.85, 0); halo.position.y = LG.headY;
      body.castShadow = useShadows; body.receiveShadow = useShadows;
      glass.renderOrder = 2;
      g.add(body, flame, glass, halo);
      g.position.copy(p); g.rotation.y = i * 0.7;
      scene.add(g);
      const item = addInteractive(g, 0.2, { type: 'lantern', id: i, label: '🏮 A lantern', offset: new THREE.Vector3(0, LG.headY, 0) });
      lanterns.push({ g, glassMat, flameMat, halo, item, lit: 0, manual: false, phase: i * 1.7 });
    });
    const li = Math.min(lanterns.length - 1, 6);
    makeNote(2, lanternSpots[li].clone().add(new THREE.Vector3(0.18, 0.02, 0.12)), 0.8);
  }
  await tick(0.66);

  /* ---------- lantern light pools (dynamic lights follow the nearest lit lanterns) ---------- */
  const lanternLights = [];
  for (let i = 0; i < (lanterns.length ? Q.lanternLights : 0); i++) {
    const L = new THREE.PointLight(0xffc477, 0, 4.2, 1.6);
    scene.add(L); lanternLights.push(L);
  }
  function updateLanternLights(t) {
    if (!lanternLights.length) return;
    const lit = lanterns.filter(l => l.lit > 0.05).sort((a, b) => a.g.position.distanceToSquared(camera.position) - b.g.position.distanceToSquared(camera.position));
    lanternLights.forEach((L, i) => {   // (warm pools of light on the path)
      const l = lit[i];
      if (!l) { L.intensity = 0; return; }
      L.position.set(l.g.position.x, 1.04, l.g.position.z);
      L.intensity = l.lit * 2.6 * (0.92 + 0.08 * Math.sin(t * 9 + l.phase));
    });
  }

  /* ---------- arch, golden lily, time capsule ---------- */
  const archZ = PATH_END, archX = pathX(PATH_END);
  {
    const arch = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: 0xf3ede4, roughness: 0.7 });
    const postGeo = new THREE.CylinderGeometry(0.042, 0.05, 2.3, 12); postGeo.translate(0, 1.15, 0);
    for (const sx of [-1.05, 1.05]) for (const sz of [-0.25, 0.25]) { const p = new THREE.Mesh(postGeo, wood); p.position.set(sx, 0, sz); p.castShadow = useShadows; arch.add(p); }
    for (const sz of [-0.25, 0.25]) { const t = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.04, 10, 56, Math.PI), wood); t.position.set(0, 2.3, sz); t.castShadow = useShadows; arch.add(t); }
    const r = seeded(77);
    const blossoms = new THREE.InstancedMesh(blossomGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.07 }), 320);
    const leafB = new THREE.InstancedMesh(smallLeafGeometry(), new THREE.MeshLambertMaterial({ color: 0x5b9442, emissive: 0x1d3315, side: THREE.DoubleSide }), 380);
    const m = new THREE.Matrix4(), c = new THREE.Color();
    const archPoint = t => {
      if (t < 0.3) return new THREE.Vector3(-1.05, (t / 0.3) * 2.3, 0);
      if (t > 0.7) return new THREE.Vector3(1.05, ((1 - t) / 0.3) * 2.3, 0);
      const a = Math.PI - ((t - 0.3) / 0.4) * Math.PI; return new THREE.Vector3(Math.cos(a) * 1.05, 2.3 + Math.sin(a) * 1.05, 0);
    };
    const qq = new THREE.Quaternion(), ee = new THREE.Euler();
    for (let i = 0; i < 320; i++) { const p = archPoint(Math.pow(r(), 0.9)); p.x += (r() - 0.5) * 0.22; p.y += (r() - 0.5) * 0.2; p.z = (r() - 0.5) * 0.7; const s = 0.7 + r() * 0.8; qq.setFromEuler(ee.set(r() * 6.28, r() * 6.28, r() * 6.28)); blossoms.setMatrixAt(i, m.compose(p, qq, new THREE.Vector3(s, s, s))); blossoms.setColorAt(i, c.set(r() < 0.6 ? '#ffc2d4' : '#fff7fa')); }
    for (let i = 0; i < 380; i++) { const p = archPoint(r()); p.x += (r() - 0.5) * 0.3; p.y += (r() - 0.5) * 0.25; p.z = (r() - 0.5) * 0.8; const s = 0.7 + r() * 0.8; qq.setFromEuler(ee.set(r() * 6.28, r() * 6.28, r() * 6.28)); leafB.setMatrixAt(i, m.compose(p, qq, new THREE.Vector3(s, s, s))); }
    arch.add(blossoms, leafB);
    arch.position.set(archX, 0, archZ);
    scene.add(arch);
  }
  const goldenTex = makeLilyAtlas({ base: '#ffe6a0', throat: '#fff7d6', stripe: '#f0b34a', speckle: '#b87418' }, 3, Q.atlas);
  const goldenMat = new THREE.MeshStandardMaterial({ map: goldenTex, side: THREE.DoubleSide, roughness: 0.4, metalness: 0.15, emissive: 0xffd27a, emissiveMap: goldenTex, emissiveIntensity: 0.55 });
  goldenMat.onBeforeCompile = s => injectWind(s, 1.0);
  const golden = new THREE.Mesh(geoSingle, goldenMat);
  golden.position.set(archX + 0.45, 0, archZ - 0.2); golden.scale.setScalar(1.35); golden.rotation.y = -0.35;
  golden.castShadow = useShadows;
  const goldenHalo = makeHalo(0xffd98a, 1.4, 0.7); goldenHalo.position.set(0, 1.0, 0.16);
  golden.add(goldenHalo);
  scene.add(golden);
  addInteractive(golden, 0.42, { type: 'golden', id: 'golden', label: '✦ The Golden Lily', offset: new THREE.Vector3(0, 0.98, 0.15) });

  const capsule = new THREE.Group();
  {
    const prof = [[0.002, 0], [0.13, 0], [0.15, 0.04], [0.15, 0.28], [0.1, 0.33], [0.07, 0.36], [0.075, 0.4], [0.002, 0.4]].map(([x, y]) => new THREE.Vector2(x, y));
    const jar = new THREE.Mesh(new THREE.LatheGeometry(prof, 20), new THREE.MeshStandardMaterial({ color: 0xdff3ff, transparent: true, opacity: 0.32, roughness: 0.05, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }));
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.07, 12), new THREE.MeshLambertMaterial({ color: 0x9b7348 })); cork.position.y = 0.42;
    const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 12), new THREE.MeshStandardMaterial({ color: 0xfff3dc, emissive: 0xffd9a0, emissiveIntensity: 0.35 }));
    scroll.rotation.z = 0.25; scroll.position.y = 0.15;
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.008, 6, 16), new THREE.MeshLambertMaterial({ color: 0xd9668f })); ribbon.position.y = 0.15; ribbon.rotation.y = Math.PI / 2; ribbon.rotation.x = 0.25;
    const light = makeHalo(0xffe2a8, 0.8, 0.6); light.position.y = 0.18;
    capsule.add(jar, cork, scroll, ribbon, light);
    capsule.position.set(archX + 1.55, 0, archZ + 0.7);
    capsule.scale.setScalar(1.4);
    scene.add(capsule);
    addInteractive(capsule, 0.32, { type: 'capsule', id: 'capsule', label: '⌛ A time capsule', offset: new THREE.Vector3(0, 0.2, 0) });
  }

  /* ---------- secret glade (behind the arch, unlocked by all games) ---------- */
  const glade = new THREE.Group(); glade.visible = false;
  const gladeCenter = new THREE.Vector3(archX, 0, -43.5);
  const gladeLights = [];
  {
    const ring = new THREE.InstancedMesh(geoSingle, goldenMat, 18);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), r = seeded(91);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, d = 2.6 + (r() - 0.5) * 0.4;
      const p = new THREE.Vector3(Math.cos(a) * d, 0, Math.sin(a) * d);
      q.setFromEuler(new THREE.Euler(0, Math.atan2(-p.x, -p.z), 0));
      ring.setMatrixAt(i, m.compose(p, q, new THREE.Vector3(1.1, 1.1, 1.1)));
    }
    glade.add(ring);
    const stoneMat = new THREE.MeshLambertMaterial({ color: 0xd8d0c2 });
    const stones = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.25, 0.05, 9), stoneMat, 14);
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; stones.setMatrixAt(i, m.makeTranslation(Math.cos(a) * 1.2, 0.01, Math.sin(a) * 1.2)); }
    glade.add(stones);
    // a small flowering tree in the centre
    const gt = buildTree('blossom', 55, 1.3);
    const tree = new THREE.Group();
    tree.add(new THREE.Mesh(gt.wood, new THREE.MeshLambertMaterial({ vertexColors: true })),
             new THREE.Mesh(gt.leaves, new THREE.MeshLambertMaterial({ map: treeTex[gt.tex], alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, emissive: 0x331522 })));
    tree.scale.setScalar(0.85);
    const rr = seeded(55);
    glade.add(tree);
    for (let i = 0; i < 16; i++) {
      const s = makeHalo(i % 3 ? 0xffd98a : 0xffb6cf, 0.35, 0.9);
      s.position.set((rr() - 0.5) * 2.2, 1.3 + rr() * 1.6, (rr() - 0.5) * 2.2);
      s.userData.base = s.position.clone(); s.userData.ph = rr() * 6;
      glade.add(s); gladeLights.push(s);
    }
    glade.position.copy(gladeCenter);
    scene.add(glade);
    addInteractive(glade, 0.6, { type: 'glade', id: 'glade', label: '✦ The heart of the glade', offset: new THREE.Vector3(0, 1.4, 0) }).active = false;
  }
  const gladeItem = interactives[interactives.length - 1];
  await tick(0.72);

  /* ---------- message lilies ---------- */
  const msgLilies = [];
  const nMsgs = (CONFIG.garden?.lilyMessages || []).length;
  {
    const r = seeded(8);
    const zs = [5.5, -1.5, -8.5, -15, -21.5, -28];
    for (let i = 0; i < Math.min(nMsgs, 12); i++) {
      const z = i < zs.length ? zs[i] : -2 - i * 2.7;
      const side = i % 2 ? 1 : -1;
      const x = pathX(z) + side * (1.25 + r() * 0.4);
      const mat = varMats[i % varMats.length].clone();
      mat.onBeforeCompile = s => { injectWind(s, 1.0); injectTranslucency(s); };
      mat.customProgramCacheKey = () => 'lily-v2';
      mat.emissiveIntensity = 0.45;
      lilyMats.push(mat);
      const mesh = new THREE.Mesh(geoSingle, mat);
      mesh.position.set(x, 0, z); mesh.scale.setScalar(1.05);
      mesh.rotation.y = side > 0 ? -0.9 : 0.9;
      mesh.castShadow = useShadows;
      const halo = makeHalo(0xfff0c8, 0.9, 0.55); halo.position.set(0, 0.98, 0.16);
      mesh.add(halo);
      scene.add(mesh);
      const item = addInteractive(mesh, 0.36, { type: 'lily', id: i, label: '✿ This lily has something to say', offset: new THREE.Vector3(0, 0.98, 0.14) });
      msgLilies.push({ mesh, mat, halo, item, read: false });
    }
  }

  /* ---------- collectible petals ---------- */
  const petalGeo = buildLoosePetal(0.12);
  const collectPetals = [];
  {
    const r = seeded(31);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffd3e2, emissive: 0xff8fb5, emissiveIntensity: 0.65, side: THREE.DoubleSide, roughness: 0.4 });
    for (let i = 0; i < 15; i++) {
      const z = 10 - i * (44 / 15) - r();
      const x = pathX(z) + (r() - 0.5) * 3.4;
      const y = 0.9 + r() * 1.0;
      const g = new THREE.Group(); g.position.set(x, y, z);
      const petal = new THREE.Mesh(petalGeo, mat); petal.scale.setScalar(1.5);
      g.add(petal, makeHalo(0xffb6cf, 0.34, 0.42));
      scene.add(g);
      const item = addInteractive(g, 0.28, { type: 'petal', id: i, label: '🌸 Collect this petal' });
      collectPetals.push({ g, petal, base: new THREE.Vector3(x, y, z), phase: r() * 6, item, taken: false });
    }
  }

  /* ---------- hidden hearts ---------- */
  const hearts = [];
  {
    const r = seeded(64);
    const geo = buildHeart(0.14);
    [[4, 2.2], [-3, -2.6], [-9, 3.4], [-13, -1.9], [-19, 2.8], [-25, -3.3], [-31, 1.9]].forEach(([z, off], i) => {
      const mat = new THREE.MeshStandardMaterial({ color: 0xe2456f, emissive: 0xff3366, emissiveIntensity: 0.15, roughness: 0.28, metalness: 0.25 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(pathX(z) + off, 0.38 + r() * 0.45, z);
      mesh.castShadow = useShadows;
      const halo = makeHalo(0xff6b95, 0.7, 0); mesh.add(halo);
      scene.add(mesh);
      const item = addInteractive(mesh, 0.25, { type: 'heart', id: i, label: '♥' });
      hearts.push({ mesh, mat, halo, item, phase: r() * 6, taken: false, baseY: mesh.position.y });
    });
  }
  await tick(0.78);

  /* ---------- butterflies ---------- */
  // delicate butterflies (≈12–16 cm span): shaped wings, body, antennae
  const BPAL = [
    { root: '#5a2a0c', inner: '#ffae45', outer: '#e2651c', edge: '#1d1007', dots: '#fff' },                // monarch-like
    { root: '#13306b', inner: '#8fdcff', outer: '#2c6de0', edge: '#0b1430', dots: '#d9f3ff' },             // blue morpho-like
    { root: '#d8d6c8', inner: '#fbfaf3', outer: '#f1efe4', edge: '#55524a', dots: '#3a3a3a' },             // cabbage white
    { root: '#c8a63a', inner: '#fff3a6', outer: '#f3d34e', edge: '#5d4a12', dots: '#fff' },                // brimstone
    { root: '#a3416e', inner: '#ffd6e6', outer: '#ea84ad', edge: '#5a1d3a', dots: '#fff', eye: '#3a1426' }, // rose
  ];
  const wingTexs = BPAL.map(butterflyWingTexture);
  const goldWing = butterflyWingTexture({ root: '#c47a1e', inner: '#fff6c9', outer: '#f2b84b', edge: '#8a4f12', dots: '#fff' });
  const butterflies = [];
  const rB = seeded(17);
  const nButter = Math.round(Math.max(0, Math.min(16, env.butterflies ?? 7)) * (qName === 'low' ? 0.6 : 1));
  for (let i = 0; i < nButter; i++) {
    const b = makeButterflyV2(wingTexs[i % wingTexs.length]);
    b.pos = new THREE.Vector3(pathX(4) + (rB() - 0.5) * 8, 0.9 + rB() * 0.8, 6 - rB() * 14);
    b.vel = new THREE.Vector3(); b.target = b.pos.clone(); b.retarget = 0; b.ph = rB() * 6; b.speed = 0.45 + rB() * 0.3; b.flee = 0;
    b.beat = 13 + rB() * 6; b.glideT = rB() * 10;
    b.g.position.copy(b.pos); b.g.scale.setScalar(0.85 + rB() * 0.3);
    scene.add(b.g);
    b.item = addInteractive(b.g, 0.24, { type: 'butterfly', id: i, label: '🦋 Say hello' });   // generous hit area, invisible
    butterflies.push(b);
  }
  const goldB = makeButterflyV2(goldWing, { emissive: 0.5 });
  goldB.g.scale.setScalar(1.45);
  goldB.halo = makeHalo(0xffd98a, 0.32, 0.6); goldB.g.add(goldB.halo);
  goldB.g.visible = false;
  scene.add(goldB.g);
  goldB.item = addInteractive(goldB.g, 0.29, { type: 'goldButterfly', id: 'gold', label: '✦ Catch me!' });
  goldB.item.active = false;
  goldB.pos = new THREE.Vector3(); goldB.target = new THREE.Vector3(); goldB.flying = false;

  /* ---------- falling petals + burst petals ---------- */
  const fallMat = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.7, emissive: 0xffe2ea, emissiveIntensity: 0.18 });
  const petalPalette = ['#ffffff', '#ffe4ec', '#f8bcd0', '#f49ab8', '#ffd6b8', '#fff2cc'].map(c => new THREE.Color(c));
  const nFall = env.fallingPetals === false ? 0 : Math.round(Q.petals * (reduce ? 0.35 : 1));
  const fall = new THREE.InstancedMesh(petalGeo, fallMat, Math.max(1, nFall));
  fall.count = nFall; fall.frustumCulled = false;
  const fallData = [];
  const rF = seeded(123);
  for (let i = 0; i < nFall; i++) {
    fallData.push({ p: new THREE.Vector3((rF() < 0.5 ? -1 : 1) * (2 + rF() * 9), rF() * 7, 8 - rF() * 22), v: 0.16 + rF() * 0.26, ph: rF() * 6, rs: new THREE.Vector3(rF() * 2, rF() * 2, rF() * 2), e: new THREE.Euler(), s: 0.45 + rF() * 0.45 });
    fall.setColorAt(i, petalPalette[i % petalPalette.length]);
  }
  scene.add(fall);
  const BURST = reduce ? 60 : (qName === 'low' ? 150 : 260);
  const burst = new THREE.InstancedMesh(petalGeo, fallMat, BURST);
  burst.frustumCulled = false;
  const burstData = [];
  const zeroM = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < BURST; i++) { burstData.push({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), rs: new THREE.Vector3(rF() * 4, rF() * 4, rF() * 4), e: new THREE.Euler(), s: 0.8 + rF() }); burst.setColorAt(i, petalPalette[(i * 7) % petalPalette.length]); burst.setMatrixAt(i, zeroM); }
  scene.add(burst);
  let burstCursor = 0;

  /* ---------- pollen / fireflies ---------- */
  const nMotes = Q.motes;
  const motesGeo = new THREE.BufferGeometry();
  {
    const p = new Float32Array(nMotes * 3), sd = new Float32Array(nMotes);
    const r = seeded(9);
    for (let i = 0; i < nMotes; i++) { p[i * 3] = (r() - 0.5) * 30; p[i * 3 + 1] = 0.2 + r() * 3.6; p[i * 3 + 2] = 16 - r() * 64; sd[i] = r(); }
    motesGeo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    motesGeo.setAttribute('aSeed', new THREE.BufferAttribute(sd, 1));
  }
  const motesU = { uTime: { value: 0 }, uNight: { value: 0 }, uPR: { value: dpr }, uBoost: { value: 0 } };
  const motes = new THREE.Points(motesGeo, new THREE.ShaderMaterial({
    uniforms: motesU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime, uNight, uPR, uBoost; attribute float aSeed; varying float vA; varying float vS;
      void main(){ vec3 p = position;
        p.x += sin(uTime*0.27 + aSeed*12.0)*0.7; p.y += sin(uTime*0.41 + aSeed*7.0)*0.35; p.z += cos(uTime*0.23 + aSeed*9.0)*0.7;
        vec4 mv = modelViewMatrix * vec4(p,1.0); gl_Position = projectionMatrix * mv;
        float tw = 0.5 + 0.5*sin(uTime*(1.2 + aSeed*2.5) + aSeed*40.0);
        // by day only ~half the motes show (pollen); at night they all become fireflies
        float dayVis = step(0.45, aSeed);
        vA = mix(dayVis * (0.3 + 0.25*tw), tw*tw*tw, uNight) * (1.0 + uBoost);
        vS = aSeed;
        gl_PointSize = uPR * mix(4.5, 15.0, uNight) * (0.6 + aSeed*0.8) * (6.0 / max(-mv.z, 0.5)) * (1.0 + uBoost*0.6);
      }`,
    fragmentShader: `uniform float uNight; varying float vA; varying float vS;
      void main(){ float d = length(gl_PointCoord - 0.5); float a = exp(-d * d * 60.0) + 0.38 * exp(-d * d * 9.0) * uNight;
        vec3 c = mix(vec3(1.0, 0.95, 0.8), mix(vec3(0.85, 1.0, 0.45), vec3(1.0, 0.85, 0.5), step(0.8, vS)), uNight);
        gl_FragColor = vec4(c, a * vA * mix(0.55, 1.0, uNight)); }`,
  }));
  motes.frustumCulled = false;
  scene.add(motes);

  /* ---------- ground mist ---------- */
  const mists = [];
  {
    const tex = mistTexture(), r = seeded(73);
    for (let i = 0; i < Q.mist; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: 0xffffff, transparent: true, opacity: 0, depthWrite: false }));
      const a = (r() - 0.5) * 2.4, d = 22 + r() * 45;
      s.position.set(Math.sin(a) * d, 1.0 + r() * 1.2, -12 - Math.cos(a) * d);
      s.scale.set(40 + r() * 30, 9 + r() * 5, 1);
      s.userData.drift = (r() - 0.5) * 0.3; s.userData.x0 = s.position.x;
      scene.add(s); mists.push(s);
    }
  }

  /* ---------- sparkles ---------- */
  const SPK = 300;
  const spkGeo = new THREE.BufferGeometry();
  const spkPos = new Float32Array(SPK * 3), spkLife = new Float32Array(SPK);
  spkGeo.setAttribute('position', new THREE.BufferAttribute(spkPos, 3));
  spkGeo.setAttribute('aLife', new THREE.BufferAttribute(spkLife, 1));
  const spkVel = Array.from({ length: SPK }, () => new THREE.Vector3());
  const spkU = { uPR: { value: dpr }, uColor: { value: new THREE.Color(0xffe2a0) } };
  const sparkles = new THREE.Points(spkGeo, new THREE.ShaderMaterial({
    uniforms: spkU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uPR; attribute float aLife; varying float vL; void main(){ vL = aLife; vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv; gl_PointSize = uPR * 14.0 * aLife * (4.0 / max(-mv.z, 0.4)); }`,
    fragmentShader: `uniform vec3 uColor; varying float vL; void main(){ if (vL <= 0.0) discard; vec2 q = gl_PointCoord - 0.5; float d = length(q); float star = max(smoothstep(0.08,0.0,abs(q.x))*smoothstep(0.5,0.0,abs(q.y)), smoothstep(0.08,0.0,abs(q.y))*smoothstep(0.5,0.0,abs(q.x))); float a = max(smoothstep(0.5,0.0,d)*0.6, star); gl_FragColor = vec4(uColor, a * vL); }`,
  }));
  sparkles.frustumCulled = false;
  scene.add(sparkles);
  let spkIdx = 0;
  function emitSparkles(at, n = 24, speed = 1.2) {
    for (let i = 0; i < n; i++) {
      const k = spkIdx++ % SPK;
      spkPos[k * 3] = at.x; spkPos[k * 3 + 1] = at.y; spkPos[k * 3 + 2] = at.z;
      spkVel[k].set(Math.random() - 0.5, Math.random() - 0.2, Math.random() - 0.5).normalize().multiplyScalar(speed * (0.3 + Math.random()));
      spkLife[k] = 1;
    }
  }
  await tick(0.86);

  /* ==========================================================
     MOOD (lighting) STATE
     ========================================================== */
  const toState = name => {
    const m = MOODS[MOOD_ALIAS[name] || name] || MOODS.golden;
    const s = {};
    for (const [k, v] of Object.entries(m)) s[k] = typeof v === 'string' ? new THREE.Color(v) : v;
    return s;
  };
  let mood = toState('dawn'), moodTarget = toState('dawn'), moodName = 'dawn';
  const lerpState = (a, b, t) => { for (const k in a) { if (a[k] instanceof THREE.Color) a[k].lerp(b[k], t); else a[k] += (b[k] - a[k]) * t; } };
  let glowBoost = 0, endGlow = 0, endGlowTarget = 0;
  const sunDirW = new THREE.Vector3(), tmpCol = new THREE.Color();

  function applyMood() {
    skyU.uTop.value.copy(mood.top); skyU.uHorizon.value.copy(mood.horizon); skyU.uBottom.value.copy(mood.bottom);
    const el = THREE.MathUtils.degToRad(mood.sunEl), az = mood.sunAz;
    sunDirW.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el));
    skyU.uSunDir.value.copy(sunDirW); skyU.uSunColor.value.copy(mood.sunColor); skyU.uSunDisc.value = mood.sunDisc; skyU.uStars.value = mood.stars;
    const lightDir = sunDirW.clone(); if (lightDir.y < 0.08) lightDir.y = 0.08;
    sun.color.copy(mood.sunColor); sun.intensity = mood.sunI;
    sun.position.copy(sun.target.position).addScaledVector(lightDir.normalize(), 50);
    hemi.color.copy(mood.hemiSky); hemi.groundColor.copy(mood.hemiGround); hemi.intensity = mood.hemiI + endGlow * 0.5;
    scene.fog.color.copy(mood.fog); scene.fog.density = mood.fogD;
    renderer.toneMappingExposure = mood.exposure + endGlow * 0.15;
    // translucency follows the sun (or the moon at night)
    TRANS.uSunDirView.value.copy(lightDir).transformDirection(camera.matrixWorldInverse);
    TRANS.uSunCol.value.copy(mood.sunColor).multiplyScalar(mood.trans * Math.min(1.4, mood.sunI * 0.5));
    TRANS.uRimCol.value.copy(mood.hemiSky).multiplyScalar(0.18 + mood.night * 0.22);
    const glow = mood.glow + glowBoost + endGlow;
    for (const m of lilyMats) m.emissiveIntensity = glow;
    msgLilies.forEach(l => { l.mat.emissiveIntensity = glow + (l.read ? 0.1 : 0.35); });
    motesU.uNight.value = mood.night;
    moon.material.opacity = mood.moon; moonGlow.material.opacity = mood.moon * 0.45;
    moon.visible = mood.moon > 0.02; moonGlow.visible = moon.visible;
    rays.material.opacity = mood.rays * 0.2 * (reduce ? 0.6 : 1); rays.material.color.copy(mood.sunColor); rays.visible = mood.rays > 0.01;
    mountains?.update(mood);
    if (stonePath) stonePath.glowMaterial.opacity = Math.min(0.85, 0.06 + mood.night * 0.65 + Math.max(0, 0.25 - Math.abs(mood.sunEl - 3) * 0.03) + endGlow * 0.4);
    mists.forEach(s => { s.material.color.copy(mood.fog).lerp(tmpCol.set(0xffffff), 0.15); s.userData.op = mood.mist * 0.32; });
    if (pond) pond.material.color.copy(mood.horizon).lerp(mood.top, 0.5).multiplyScalar(0.75);
    const nightLit = Math.max(0, Math.min(1, (mood.night - 0.3) / 0.5));
    lanterns.forEach(l => { const target = Math.max(nightLit, l.manual ? 1 : 0, endGlow > 0.05 ? 1 : 0); l.lit += (target - l.lit) * 0.05; });
  }

  /* ==========================================================
     CAMERA CONTROLLER
     ========================================================== */
  const cam = { z: 15, y: 5.4, yaw: 0, pitch: -0.2, tz: 15, ty: 5.4, tyaw: 0, tpitch: -0.2, speed: 2.2 };
  const gardenMem = { z: PRESETS.garden.z, yaw: 0, pitch: PRESETS.garden.pitch };
  let interactive = false, section = 'welcome', gladeOpen = false;
  const parallax = { x: 0, y: 0, tx: 0, ty: 0 };
  const lookDir = new THREE.Vector3();
  const clampZ = z => Math.min(11, Math.max(gladeOpen ? -40.5 : PATH_END + 3.2, z));
  const camTarget = new THREE.Vector3();

  function goPreset(name, { instant = false, speed = 2.2 } = {}) {
    const p = PRESETS[name] || PRESETS.garden;
    if (section === 'garden') { gardenMem.z = cam.tz; gardenMem.yaw = cam.tyaw; gardenMem.pitch = cam.tpitch; }
    section = name;
    interactive = !!p.interactive;
    if (name === 'garden') { cam.tz = gardenMem.z; cam.tyaw = gardenMem.yaw; cam.tpitch = gardenMem.pitch; cam.ty = p.y; }
    else { cam.tz = p.z; cam.ty = p.y; cam.tpitch = p.pitch; cam.tyaw = nearestAngle(cam.yaw, p.yaw); }
    cam.speed = speed;
    if (instant || reduce || CONFIG.animation?.cameraTransitions === false) { cam.z = cam.tz; cam.y = cam.ty; cam.yaw = cam.tyaw; cam.pitch = cam.tpitch; }
  }
  const nearestAngle = (from, to) => { let d = to - from; d = Math.atan2(Math.sin(d), Math.cos(d)); return from + d; };

  function updateCamera(dt, t) {
    const k = 1 - Math.exp(-dt * cam.speed);
    cam.z += (cam.tz - cam.z) * k; cam.y += (cam.ty - cam.y) * k;
    cam.yaw += (cam.tyaw - cam.yaw) * Math.min(1, k * 1.6); cam.pitch += (cam.tpitch - cam.pitch) * Math.min(1, k * 1.6);
    parallax.x += (parallax.tx - parallax.x) * Math.min(1, dt * 2.5); parallax.y += (parallax.ty - parallax.y) * Math.min(1, dt * 2.5);
    const breathe = reduce ? 0 : Math.sin(t * 0.45) * 0.008;
    const px = reduce ? 0 : parallax.x, py = reduce ? 0 : parallax.y;
    const onPath = cam.z > PATH_END + 1 ? pathX(cam.z) : pathX(PATH_END);
    const x = onPath + (interactive ? 0 : px * 0.25);
    camera.position.set(x, cam.y + breathe, cam.z);
    const yaw = cam.yaw + px * (interactive ? 0.02 : 0.07), pitch = cam.pitch - py * (interactive ? 0.015 : 0.045);
    lookDir.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
    camera.lookAt(camTarget.copy(camera.position).add(lookDir));
    camera.updateMatrixWorld();
    sky.position.copy(camera.position);
    sun.target.position.set(camera.position.x + lookDir.x * 6, 0, camera.position.z + lookDir.z * 6);
    moon.position.copy(camera.position).addScaledVector(moonDir, 380);
    moonGlow.position.copy(moon.position);
    rays.position.copy(camera.position).addScaledVector(sunDirW, 420);
  }

  /* ==========================================================
     INPUT: drag to look, wheel/pinch to walk, click/tap to interact
     ========================================================== */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2(9, 9);
  let pointerDirty = false, hovered = null, lastClient = { x: 0, y: 0 };
  const pointers = new Map();
  let drag = null, pinchDist = 0, pinchMid = 0;

  const onDown = e => {
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2) { const [a, b] = [...pointers.values()]; pinchDist = Math.hypot(a.x - b.x, a.y - b.y); pinchMid = (a.y + b.y) / 2; drag = null; return; }
    drag = { x: e.clientX, y: e.clientY, moved: 0, touch: e.pointerType === 'touch' };
    try { canvas.setPointerCapture?.(e.pointerId); } catch { /* synthetic or already released pointer */ }
  };
  const onMove = e => {
    lastClient = { x: e.clientX, y: e.clientY };
    ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (e.pointerType !== 'touch') { parallax.tx = ndc.x; parallax.ty = ndc.y; pointerDirty = true; }
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 2 && interactive) {
      const [a, b] = [...pointers.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y), mid = (a.y + b.y) / 2;
      walk(-(d - pinchDist) * 0.035 + (mid - pinchMid) * 0.02);   // pinch = walk, two-finger drag = walk too
      pinchDist = d; pinchMid = mid; return;
    }
    if (drag) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      drag.x = e.clientX; drag.y = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy);
      if (interactive && drag.moved > 4) {
        canvas.classList.add('dragging');
        const sens = drag.touch ? 0.0062 : 0.0042;
        cam.tyaw += dx * sens;
        cam.tpitch = Math.max(-0.65, Math.min(0.5, cam.tpitch - dy * sens * 0.72));
      }
    }
  };
  const endPointer = e => {
    pointers.delete(e.pointerId);
    canvas.classList.remove('dragging');
    if (drag && drag.moved < (drag.touch ? 14 : 8) && e.type === 'pointerup') {
      ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      lastClient = { x: e.clientX, y: e.clientY };
      const hit = pick(drag.touch ? 1.6 : 1);
      if (hit) activate(hit);
    }
    drag = null;
  };
  const onLeave = () => { parallax.tx = 0; parallax.ty = 0; setHover(null); };
  const onWheel = e => { if (!interactive) return; e.preventDefault(); walk(e.deltaY * 0.006); };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', endPointer);
  canvas.addEventListener('pointercancel', endPointer);
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  function walk(dz) { if (!interactive) return; cam.tz = clampZ(cam.tz + dz); }
  function look(dyaw, dpitch = 0) { if (!interactive) return; cam.tyaw += dyaw; cam.tpitch = Math.max(-0.65, Math.min(0.5, cam.tpitch + dpitch)); }

  /** touch picking uses slightly larger targets */
  function pick(scale = 1) {
    raycaster.setFromCamera(ndc, camera);
    const active = interactives.filter(i => i.active && i.obj.visible && (interactive || i.type === 'moon'));
    if (!active.length) return null;
    if (scale !== 1) active.forEach(i => i.proxy.scale.multiplyScalar(scale));
    const hits = raycaster.intersectObjects(active.map(i => i.proxy), false);
    if (scale !== 1) active.forEach(i => i.proxy.scale.multiplyScalar(1 / scale));
    // several targets can overlap on screen: prefer the one the pointer is aimed at most precisely
    let best = null, bestScore = Infinity;
    const c = new THREE.Vector3(), seen = new Set();
    for (const h of hits) {
      const it = h.object.userData.item;
      if (seen.has(it)) continue; seen.add(it);
      if (it.type === 'moon' && !moon.visible) continue;
      if (h.distance > (it.type === 'moon' ? 1000 : 16)) continue;
      h.object.getWorldPosition(c);
      const r = Math.max(1e-3, h.object.getWorldScale(tmpV).x);
      const score = raycaster.ray.distanceToPoint(c) / r + h.distance * 0.02;
      if (score < bestScore) { bestScore = score; best = it; }
    }
    return best;
  }
  function setHover(item) {
    if (hovered === item) { if (item) hooks.onHover?.(item.label, lastClient.x, lastClient.y); return; }
    hovered = item;
    canvas.classList.toggle('pointing', !!item);
    hooks.onHover?.(item ? item.label : null, lastClient.x, lastClient.y);
  }

  function activate(item) {
    const wp = new THREE.Vector3(); item.proxy.getWorldPosition(wp);
    switch (item.type) {
      case 'petal': {
        const p = collectPetals[item.id]; if (p.taken) return;
        p.taken = true; item.active = false; p.flyT = 0; p.from = p.g.position.clone();
        emitSparkles(wp, 26); hooks.onPetal?.(item.id); break;
      }
      case 'heart': {
        const h = hearts[item.id]; if (h.taken) return;
        h.taken = true; item.active = false; h.popT = 0;
        spkU.uColor.value.set(0xff9ab8); emitSparkles(wp, 40, 1.6);
        setTimeout(() => spkU.uColor.value.set(0xffe2a0), 900);
        hooks.onHeart?.(item.id); break;
      }
      case 'lily': {
        const l = msgLilies[item.id]; l.read = true; l.halo.material.opacity = 0.2;
        emitSparkles(wp, 18, 0.8); hooks.onLily?.(item.id); break;
      }
      case 'note': {
        const n = notes[item.id]; n.read = true;
        emitSparkles(wp, 16, 0.6); hooks.onNote?.(item.id); break;
      }
      case 'lantern': {
        const l = lanterns[item.id]; l.manual = true;
        emitSparkles(wp, 20, 0.7); hooks.onLantern?.(item.id); break;
      }
      case 'golden': emitSparkles(wp, 50, 1.4); hooks.onGolden?.(); break;
      case 'capsule': emitSparkles(wp, 30, 1); hooks.onCapsule?.(); break;
      case 'glade': emitSparkles(wp, 60, 1.6); celebrate('soft'); hooks.onGlade?.(); break;
      case 'moon': hooks.onMoon?.(); break;
      case 'butterfly': {
        const b = butterflies[item.id]; b.flee = 2.2;
        b.target.copy(b.pos).add(new THREE.Vector3((Math.random() - 0.5) * 6, 1.5 + Math.random(), (Math.random() - 0.5) * 6));
        emitSparkles(wp, 14, 0.7); hooks.onButterfly?.(item.id); break;
      }
      case 'goldButterfly': catchGold(wp); break;
    }
  }
  {
    const item = { proxy: moon, obj: moon, active: true, type: 'moon', id: 'moon', label: '☾ The moon' };
    moon.userData.item = item; interactives.push(item);
  }

  /* ==========================================================
     BUTTERFLY TRAIL GAME
     ========================================================== */
  let trail = null;
  function placeGold(first) {
    const side = trail.caught % 2 ? 1 : -1;
    const baseYaw = cam.tyaw + (first ? 0 : side * (0.5 + Math.random() * 0.7));
    const d = 2.6 + Math.random() * 2.2;
    const p = new THREE.Vector3(pathX(cam.tz) + Math.sin(baseYaw) * d, 0.8 + Math.random() * 1.2, cam.tz - Math.cos(baseYaw) * d);
    goldB.target.copy(p);
    if (first) goldB.pos.copy(p).add(new THREE.Vector3(0, 2, -2));
    goldB.flying = true;
  }
  function catchGold(wp) {
    if (!trail || goldB.flying) return;
    trail.caught++;
    emitSparkles(wp, 40, 1.6);
    trail.onCatch?.(trail.caught);
    if (trail.caught >= trail.count) {
      goldB.item.active = false;
      goldB.target.copy(goldB.pos).add(new THREE.Vector3(0, 6, -6)); goldB.flying = true;
      const done = trail.onDone; trail = null;
      setTimeout(() => { goldB.g.visible = false; }, 2200);
      celebrate('soft');
      done?.();
    } else placeGold(false);
  }

  /* ==========================================================
     CELEBRATIONS, ENDING, SECRET GLADE
     ========================================================== */
  function petalBurst(amount = 1, spread = 9) {
    const n = Math.round(BURST * amount);
    for (let k = 0; k < n; k++) {
      const d = burstData[burstCursor++ % BURST];
      d.life = 7 + Math.random() * 4;
      d.p.set(camera.position.x + (Math.random() - 0.5) * spread, camera.position.y + 2 + Math.random() * 4, camera.position.z - 1 - Math.random() * 7 - (section === 'ending' ? 4 : 0));
      d.v.set((Math.random() - 0.5) * 0.6, -0.35 - Math.random() * 0.4, (Math.random() - 0.5) * 0.6);
    }
  }
  function celebrate(kind = 'soft') {
    petalBurst(kind === 'big' ? 1 : 0.45);
    glowBoost = kind === 'big' ? 0.5 : 0.25;
    motesU.uBoost.value = kind === 'big' ? 1.5 : 0.6;
    for (let i = 0; i < 4; i++) emitSparkles(camera.position.clone().add(lookDir.clone().multiplyScalar(3)).add(new THREE.Vector3((Math.random() - 0.5) * 3, Math.random() * 1.5, 0)), 30, 1.8);
  }
  let ending = null;
  function startEnding() {
    goPreset('ending', { speed: reduce ? 2 : 0.33 });
    ending = { t: 0, nextBurst: 0 };
    endGlowTarget = 0.55;
    lanterns.forEach(l => { l.manual = true; });
  }
  function stopEnding() { ending = null; endGlowTarget = 0; }
  function revealGlade() {
    gladeOpen = true; glade.visible = true; gladeItem.active = true;
  }
  function playSecretScene() {
    revealGlade();
    goPreset('secret', { speed: reduce ? 2 : 0.6 });
    setTimeout(() => { emitSparkles(gladeCenter.clone().add(new THREE.Vector3(0, 1.5, 0)), 80, 2); celebrate('soft'); }, reduce ? 100 : 1800);
  }

  /* ==========================================================
     FRAME LOOP
     ========================================================== */
  const clock = { last: performance.now(), elapsedTime: 0, getDelta() { const n = performance.now(), d = (n - this.last) / 1000; this.last = n; this.elapsedTime += Math.min(d, 0.05); return d; } };
  const tmpM = new THREE.Matrix4(), tmpQ2 = new THREE.Quaternion(), tmpS2 = new THREE.Vector3(), tmpV = new THREE.Vector3();
  let running = false, hintT = 0;
  const windBase = (env.windStrength ?? 1) * (reduce ? 0.35 : 1);
  WIND.uWind.value = windBase;
  const transRate = 3 / Math.max(0.2, env.transitionSeconds ?? 4);
  // adaptive resolution
  const adaptive = perf.adaptiveResolution !== false;
  const targetFps = perf.targetFps || 50;
  const fpsWin = { frames: 0, time: 0, good: 0 };
  let fpsReported = false;

  function adaptResolution(rawDt) {
    if (!adaptive) return;
    fpsWin.frames++; fpsWin.time += rawDt;
    if (fpsWin.time < 1.5) return;
    const fps = fpsWin.frames / fpsWin.time;
    fpsWin.frames = 0; fpsWin.time = 0;
    if (!fpsReported) { fpsReported = true; hooks.onPerf?.(Math.round(fps)); }
    if (fps < targetFps - 10 && dpr > minDpr + 0.01) { dpr = Math.max(minDpr, dpr - 0.25); fpsWin.good = 0; setDpr(); }
    else if (fps < 22 && dpr <= minDpr + 0.01 && renderer.shadowMap.enabled) { renderer.shadowMap.enabled = false; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); }
    else if (fps > targetFps + 6 && dpr < maxDpr - 0.01) { if (++fpsWin.good >= 3) { dpr = Math.min(maxDpr, dpr + 0.25); fpsWin.good = 0; setDpr(); } }
  }
  function setDpr() { renderer.setPixelRatio(dpr); renderer.setSize(innerWidth, innerHeight, false); motesU.uPR.value = dpr; spkU.uPR.value = dpr; }

  function frame() {
    const raw = clock.getDelta();
    const dt = Math.min(raw, 0.05);
    const t = clock.elapsedTime;
    WIND.uTime.value = t; skyU.uTime.value = t; motesU.uTime.value = t;

    lerpState(mood, moodTarget, reduce ? 1 : 1 - Math.exp(-dt * transRate));
    glowBoost *= Math.exp(-dt * 0.35); motesU.uBoost.value *= Math.exp(-dt * 0.4);
    endGlow += (endGlowTarget - endGlow) * Math.min(1, dt * 0.35);
    if (ending) {
      ending.t += dt;
      motesU.uBoost.value = Math.max(motesU.uBoost.value, 0.8);
      if (ending.t > ending.nextBurst && ending.t < 26) { petalBurst(reduce ? 0.1 : 0.16, 14); ending.nextBurst = ending.t + 1.4; }
    }
    updateCamera(dt, t);
    applyMood();
    shafts?.update(camera, lookDir, sunDirW, mood.sunColor, mood.rays * 0.065 * mood.sunDisc, t);
    updateLanternLights(t);

    for (const p of collectPetals) {
      if (p.taken) {
        if (p.flyT !== undefined && p.g.visible) {
          p.flyT += dt * 1.6;
          p.g.position.lerpVectors(p.from, camera.position, Math.min(1, p.flyT * 0.8));
          p.g.scale.setScalar(Math.max(0.001, 1 - p.flyT));
          if (p.flyT >= 1) p.g.visible = false;
        }
        continue;
      }
      p.g.position.y = p.base.y + Math.sin(t * 1.3 + p.phase) * 0.12;
      p.petal.rotation.set(Math.sin(t * 0.7 + p.phase) * 0.6, t * 0.8 + p.phase, Math.cos(t * 0.9 + p.phase) * 0.4);
      const s = p.item === hovered ? 1.35 : 1; p.g.scale.lerp(tmpV.set(s, s, s), dt * 8);
    }
    hintT = Math.max(0, hintT - dt);
    for (const h of hearts) {
      if (h.taken) {
        if (h.popT !== undefined && h.mesh.visible) { h.popT += dt * 2.2; h.mesh.scale.setScalar(Math.max(0.001, 1 + Math.sin(h.popT * 3) * 0.6 - h.popT)); h.mesh.position.y += dt * 0.8; if (h.popT >= 1) h.mesh.visible = false; }
        continue;
      }
      h.mesh.rotation.y = t * 0.9 + h.phase;
      const pulse = hintT > 0 ? (0.5 + 0.5 * Math.sin(t * 8)) : 0;
      h.mat.emissiveIntensity = 0.15 + pulse * 1.6 + (h.item === hovered ? 0.6 : 0);
      h.halo.material.opacity = pulse * 0.9;
      h.halo.scale.setScalar(0.7 + pulse * 0.8);
    }
    msgLilies.forEach((l, i) => { if (!l.read) { l.halo.material.opacity = 0.35 + 0.25 * Math.sin(t * 2 + i); l.halo.scale.setScalar(0.85 + 0.15 * Math.sin(t * 2 + i)); } });
    notes.forEach((n, i) => { n.halo.material.opacity = n.read ? 0.12 : 0.25 + 0.2 * Math.sin(t * 2.4 + i); });
    lanterns.forEach(l => {
      const flick = 0.9 + 0.1 * Math.sin(t * 9 + l.phase) * Math.sin(t * 3.3 + l.phase);
      l.glassMat.emissiveIntensity = 0.05 + l.lit * 1.1 * flick;
      if (l.flameMat) l.flameMat.opacity = 0.15 + l.lit * 0.85 * flick;
      l.halo.material.opacity = l.lit * 0.55 * flick;
    });
    goldenHalo.material.opacity = 0.55 + 0.2 * Math.sin(t * 1.7);
    capsule.rotation.y = Math.sin(t * 0.5) * 0.3;
    if (glade.visible) gladeLights.forEach(s => { s.position.y = s.userData.base.y + Math.sin(t * 0.8 + s.userData.ph) * 0.18; s.material.opacity = 0.6 + 0.4 * Math.sin(t * 2 + s.userData.ph); });
    mists.forEach(s => {
      s.position.x = s.userData.x0 + Math.sin(t * 0.05 + s.userData.drift * 10) * 4;
      // thin out a bank as the visitor walks into it instead of filling the screen
      const d = Math.hypot(s.position.x - camera.position.x, s.position.z - camera.position.z);
      s.material.opacity = (s.userData.op ?? 0) * Math.min(1, Math.max(0, (d - 4) / 10));
    });
    if (!reduce) rays.material.rotation = t * 0.01;

    for (const b of butterflies) {
      b.retarget -= dt; b.flee = Math.max(0, b.flee - dt);
      if (Math.abs(b.pos.z - camera.position.z) > 16) { b.pos.set(pathX(cam.z) + (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 4), 1 + Math.random() * 0.6, cam.z - 4 - Math.random() * 8); b.target.copy(b.pos); }
      if (b.retarget <= 0 && b.flee <= 0) {
        // drift from flower to flower, hovering just above the blooms, never into the visitor's face
        b.retarget = 2.5 + Math.random() * 4;
        const side = Math.random() < 0.5 ? -1 : 1;
        b.target.set(pathX(cam.z) + side * (1.3 + Math.random() * 4.5), 0.95 + Math.random() * 0.75, cam.z - 1.5 - Math.random() * 9);
      }
      const desired = tmpV.subVectors(b.target, b.pos);
      const dist = desired.length();
      desired.normalize().multiplyScalar(b.speed * (b.flee > 0 ? 2.6 : 1) * Math.min(1, dist + 0.25));
      // keep a personal-space bubble around the camera
      const away = b.pos.clone().sub(camera.position); const dc = away.length();
      if (dc < 1.4) desired.addScaledVector(away.normalize(), (1.4 - dc) * 1.5);
      b.vel.lerp(desired, Math.min(1, dt * 1.4));
      b.pos.addScaledVector(b.vel, dt);
      b.pos.y += (Math.sin(t * 5.3 + b.ph) * 0.5 + Math.sin(t * 2.1 + b.ph * 2) * 0.5) * dt * 0.18;   // gentle bobbing
      b.g.position.copy(b.pos);
      if (b.vel.lengthSq() > 1e-4) { b.g.lookAt(tmpV.copy(b.pos).add(b.vel)); b.g.rotateX(-0.12); }
      b.glideT += dt;
      const glide = b.flee > 0 ? 0 : (Math.sin(b.glideT * 0.9 + b.ph) > 0.72 ? 1 : 0);
      b.flap(t, b.flee > 0 ? 26 : b.beat, b.ph, glide);
    }
    if (goldB.g.visible) {
      const desired = tmpV.subVectors(goldB.target, goldB.pos);
      const dist = desired.length();
      if (goldB.flying) {
        goldB.pos.addScaledVector(desired.normalize(), Math.min(dist, dt * 2.6));
        if (Math.random() < 0.6) emitSparkles(goldB.pos, 1, 0.2);
        if (dist < 0.05) { goldB.flying = false; if (trail) goldB.item.active = true; }
      } else { goldB.pos.x += Math.sin(t * 1.3) * dt * 0.15; goldB.pos.y += Math.sin(t * 2.1) * dt * 0.12; }
      goldB.g.position.copy(goldB.pos);
      goldB.g.lookAt(camera.position.x, goldB.pos.y, camera.position.z); goldB.g.rotateX(-0.7);
      goldB.flap(t, 14, 0, 0);
      goldB.halo.material.opacity = 0.5 + 0.3 * Math.sin(t * 4);
      goldB.item.proxy.scale.setScalar(goldB.flying ? 0.29 : 0.46);   // same world-size hit areas as before (0.42 / 0.67 m)
    }

    for (let i = 0; i < nFall; i++) {
      const d = fallData[i];
      d.p.y -= d.v * dt;
      d.p.x += Math.sin(t * 0.8 + d.ph) * dt * 0.35 + 0.1 * dt * WIND.uWind.value;
      d.p.z += Math.cos(t * 0.6 + d.ph) * dt * 0.2;
      if (d.p.y < 0.02 || Math.abs(d.p.z - camera.position.z) > 16) d.p.set(camera.position.x + (Math.random() < 0.5 ? -1 : 1) * (1.8 + Math.random() * 9), Math.min(7, camera.position.y + 2) + Math.random() * 3, camera.position.z + 4 - Math.random() * 18);
      // petals that drift too close to the eye are nudged aside (they used to fill the screen as a flat white polygon)
      const dcx = d.p.x - camera.position.x, dcy = d.p.y - camera.position.y, dcz = d.p.z - camera.position.z, dc2 = dcx * dcx + dcy * dcy + dcz * dcz;
      if (dc2 < 1.6) { const k = 1.27 / Math.sqrt(Math.max(1e-4, dc2)); d.p.set(camera.position.x + dcx * k, camera.position.y + dcy * k, camera.position.z + dcz * k); }
      d.e.set(t * d.rs.x + d.ph, t * d.rs.y, t * d.rs.z);
      tmpQ2.setFromEuler(d.e); tmpS2.setScalar(d.s);
      fall.setMatrixAt(i, tmpM.compose(d.p, tmpQ2, tmpS2));
    }
    if (nFall) fall.instanceMatrix.needsUpdate = true;
    let anyBurst = false;
    for (let i = 0; i < BURST; i++) {
      const d = burstData[i];
      if (d.life <= 0) continue;
      anyBurst = true;
      d.life -= dt;
      d.p.addScaledVector(d.v, dt);
      d.p.x += Math.sin(t * 2 + i) * dt * 0.3;
      d.e.set(t * d.rs.x, t * d.rs.y, t * d.rs.z); tmpQ2.setFromEuler(d.e);
      const near = d.p.distanceToSquared(camera.position);
      tmpS2.setScalar(d.life > 0 && d.p.y > 0 ? d.s * Math.min(1, Math.max(0, (near - 0.6) / 1.4)) : 0);
      burst.setMatrixAt(i, tmpM.compose(d.p, tmpQ2, tmpS2));
    }
    if (anyBurst || burst.userData.wasActive) burst.instanceMatrix.needsUpdate = true;
    burst.userData.wasActive = anyBurst;

    let anySpk = false;
    for (let k = 0; k < SPK; k++) {
      if (spkLife[k] <= 0) continue;
      anySpk = true;
      spkLife[k] = Math.max(0, spkLife[k] - dt * 1.1);
      spkPos[k * 3] += spkVel[k].x * dt; spkPos[k * 3 + 1] += spkVel[k].y * dt; spkPos[k * 3 + 2] += spkVel[k].z * dt;
      spkVel[k].multiplyScalar(1 - dt * 1.5);
    }
    if (anySpk || sparkles.userData.was) { spkGeo.attributes.position.needsUpdate = true; spkGeo.attributes.aLife.needsUpdate = true; }
    sparkles.userData.was = anySpk;

    if (pointerDirty && !drag) { pointerDirty = false; setHover(pick()); }

    renderer.render(scene, camera);
    adaptResolution(raw);
  }

  let uiPaused = false;
  function start() { if (running || contextLost) return; running = true; clock.getDelta(); renderer.setAnimationLoop(frame); }
  function stop() { running = false; renderer.setAnimationLoop(null); }
  const onVis = () => (document.hidden ? stop() : (!uiPaused && start()));
  document.addEventListener('visibilitychange', onVis);
  const onResize = () => {
    camera.aspect = innerWidth / innerHeight;
    camera.fov = innerWidth < innerHeight ? 66 : 55;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight, false);
  };
  addEventListener('resize', onResize);

  /** free every GPU resource (called when leaving the page or on context loss) */
  function dispose() {
    stop();
    document.removeEventListener('visibilitychange', onVis);
    removeEventListener('resize', onResize);
    ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'pointerleave'].forEach((ev, i) => canvas.removeEventListener(ev, [onDown, onMove, endPointer, endPointer, onLeave][i]));
    canvas.removeEventListener('wheel', onWheel);
    const seen = new Set();
    const free = o => { if (o && !seen.has(o) && o.dispose) { seen.add(o); o.dispose(); } };
    scene.traverse(o => {
      free(o.geometry);
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => {
        if (!m) return;
        for (const v of Object.values(m)) if (v && v.isTexture) free(v);
        free(m);
      });
      if (o.isInstancedMesh) free(o);
    });
    disposables.forEach(free);
    free(depthMat);
    renderer.dispose();
  }

  goPreset('welcome', { instant: true });
  updateCamera(0, 0);
  applyMood();
  renderer.compile(scene, camera);
  await tick(1);
  start();

  /* ==========================================================
     PUBLIC API
     ========================================================== */
  return {
    kind: '3d',
    quality: qName,
    setMood(name, instant = false) { moodName = MOOD_ALIAS[name] || name; moodTarget = toState(moodName); if (instant) mood = toState(moodName); hooks.onMood?.(moodName); },
    get mood() { return moodName; },
    get section() { return section; },
    setSection(name, opts) { goPreset(name, opts); },
    enterFrom(name) { goPreset(name, { speed: 0.7 }); },
    walk, look,
    highlightHearts(sec = 4) { hintT = sec; },
    heartsLeft: () => hearts.filter(h => !h.taken).length,
    applyProgress(pr) {
      pr.petals.forEach(i => { const p = collectPetals[i]; if (p) { p.taken = true; p.item.active = false; p.g.visible = false; } });
      pr.hearts.forEach(i => { const h = hearts[i]; if (h) { h.taken = true; h.item.active = false; h.mesh.visible = false; } });
      pr.lilies.forEach(i => { const l = msgLilies[i]; if (l) { l.read = true; l.halo.material.opacity = 0.2; } });
      (pr.notes || []).forEach(i => { if (notes[i]) notes[i].read = true; });
      if ((pr.secrets || []).includes('glade')) revealGlade();
    },
    resetCollectibles() {
      collectPetals.forEach(p => { p.taken = false; p.item.active = true; p.g.visible = true; p.g.position.copy(p.base); p.g.scale.setScalar(1); p.flyT = undefined; });
      hearts.forEach(h => { h.taken = false; h.item.active = true; h.mesh.visible = true; h.mesh.scale.setScalar(1); h.popT = undefined; h.mesh.position.y = h.baseY; });
      msgLilies.forEach(l => { l.read = false; });
    },
    totals: { petals: collectPetals.length, hearts: hearts.length, lilies: msgLilies.length, notes: notes.length, lanterns: lanterns.length },
    startButterflyTrail({ count = 6, onCatch, onDone } = {}) {
      trail = { count, caught: 0, onCatch, onDone };
      goldB.g.visible = true; goldB.item.active = false;
      placeGold(true);
    },
    stopButterflyTrail() { trail = null; goldB.g.visible = false; goldB.item.active = false; },
    celebrate, petalBurst,
    startEnding, stopEnding,
    playSecretScene, revealGlade,
    get gladeOpen() { return gladeOpen; },
    pause() { uiPaused = true; stop(); },
    resume() { uiPaused = false; if (!document.hidden) start(); },
    get running() { return running; },
    get pixelRatio() { return dpr; },
    renderOnce() { frame(); },
    dispose,
    debug: { scene, camera, renderer, interactives, activate, cam, loseContext: () => renderer.getContext().getExtension('WEBGL_lose_context')?.loseContext() },
  };
}
