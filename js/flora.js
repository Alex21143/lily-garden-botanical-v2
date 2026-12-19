/* ==========================================================
   FLORA & FAUNA (botanical v2)
   Small, reusable, instancing-friendly pieces used by garden3d.js:
   • grass tufts (several thin, curved blades per instance)
   • clover, leafy rosettes, fallen petals for the ground layer
   • delicate butterflies: shaped fore/hind wings, segmented body,
     antennae, patterned translucent wings
   • a slender garden lamp (lathe-turned post, glass lantern, dome cap)
   ========================================================== */
import * as THREE from 'three';
import { seeded } from './lily-geometry.js';

/** merge geometries (position, normal, optional uv/color) into one */
export function mergeGeos(list) {
  const pos = [], nor = [], uv = [], col = [], idx = [];
  let off = 0;
  const hasUv = list.every(g => g.attributes.uv), hasCol = list.some(g => g.attributes.color);
  for (const g of list) {
    const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv, c = g.attributes.color;
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      if (hasUv) uv.push(u.getX(i), u.getY(i));
      if (hasCol) c ? col.push(c.getX(i), c.getY(i), c.getZ(i)) : col.push(1, 1, 1);
    }
    if (g.index) for (const i of g.index.array) idx.push(i + off); else for (let i = 0; i < p.count; i++) idx.push(i + off);
    off += p.count;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (hasUv) out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (hasCol) out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.setIndex(idx);
  out.computeBoundingSphere();
  return out;
}
const paint = (g, c) => { const n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; };

/* ==========================================================
   GRASS TUFT: 7 thin blades with individual height, lean and curl.
   Normals face up so blades are lit like the meadow (no dark spikes);
   tips are narrow but finish with a short rounded segment.
   ========================================================== */
export function grassTuftGeometry(seed = 1, blades = 7, segs = 4) {
  const r = seeded(seed);
  const pos = [], col = [], idx = [], nor = [];
  const base = new THREE.Color('#355a24'), mid = new THREE.Color('#5f8f37'), tip = new THREE.Color('#b8cf74');
  for (let b = 0; b < blades; b++) {
    const h = 0.16 + r() * 0.3, w = 0.0055 + r() * 0.0045;
    const ang = r() * Math.PI * 2, lean = 0.05 + r() * 0.22, curl = (0.3 + r() * 0.9) * h;
    const ox = (r() - 0.5) * 0.07, oz = (r() - 0.5) * 0.07;
    const dx = Math.cos(ang), dz = Math.sin(ang);
    const sx = -dz, sz = dx;                         // blade width direction
    const start = pos.length / 3;
    const shade = 0.82 + r() * 0.3;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const ww = w * (t < 0.8 ? 1 - t * 0.55 : (1 - 0.8 * 0.55) * (1 - (t - 0.8) / 0.2 * 0.75));   // soft, slightly rounded tip
      const out = lean * h * t + curl * t * t * t;   // bends outward more toward the tip
      const y = h * t - curl * 0.35 * t * t * t;
      const x = ox + dx * out, z = oz + dz * out;
      pos.push(x - sx * ww, y, z - sz * ww, x + sx * ww, y, z + sz * ww);
      const c = t < 0.5 ? base.clone().lerp(mid, t * 2) : mid.clone().lerp(tip, (t - 0.5) * 2);
      c.multiplyScalar(shade);
      col.push(c.r, c.g, c.b, c.r, c.g, c.b);
      nor.push(0, 0.92, 0.38, 0, 0.92, 0.38);
      if (i < segs) { const a = start + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeBoundingSphere();
  return g;
}

/* ---------- clover: three heart-shaped leaflets on a short stalk ---------- */
export function cloverGeometry() {
  const parts = [];
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.bezierCurveTo(0.012, 0.004, 0.022, 0.016, 0.018, 0.026);
  leafShape.bezierCurveTo(0.014, 0.032, 0.006, 0.03, 0, 0.024);
  leafShape.bezierCurveTo(-0.006, 0.03, -0.014, 0.032, -0.018, 0.026);
  leafShape.bezierCurveTo(-0.022, 0.016, -0.012, 0.004, 0, 0);
  for (let k = 0; k < 3; k++) {
    const g = new THREE.ShapeGeometry(leafShape, 3);
    g.rotateX(-Math.PI / 2 + 0.25); g.rotateY((k / 3) * Math.PI * 2); g.translate(0, 0.05, 0);
    parts.push(paint(g, new THREE.Color(k ? '#4f8436' : '#5a9140')));
  }
  const stalk = new THREE.CylinderGeometry(0.0015, 0.002, 0.05, 3); stalk.translate(0, 0.025, 0);
  parts.push(paint(stalk, new THREE.Color('#4a7a30')));
  const out = mergeGeos(parts);
  const n = out.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return out;
}

/* ---------- leafy rosette: broad leaves lying close to the soil ---------- */
export function rosetteGeometry(seed = 3) {
  const r = seeded(seed);
  const parts = [];
  const N = 7;
  for (let k = 0; k < N; k++) {
    const s = new THREE.Shape();
    const L = 0.07 + r() * 0.05, W = 0.022 + r() * 0.01;
    s.moveTo(0, 0); s.bezierCurveTo(W, L * 0.25, W * 0.9, L * 0.8, 0, L); s.bezierCurveTo(-W * 0.9, L * 0.8, -W, L * 0.25, 0, 0);
    const g = new THREE.ShapeGeometry(s, 3);
    g.rotateX(-Math.PI / 2 + 0.35 + r() * 0.2); g.rotateY((k / N) * Math.PI * 2 + r() * 0.3); g.translate(0, 0.006, 0);
    parts.push(paint(g, new THREE.Color().setHSL(0.24 + r() * 0.05, 0.42, 0.28 + r() * 0.1)));
  }
  const out = mergeGeos(parts);
  const n = out.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return out;
}

/* ==========================================================
   BUTTERFLIES
   Wing span ≈ 12–16 cm (proportionate to the lilies).
   ========================================================== */
const FORE = [[0, 0.04], [[0.28, 0.42], [0.72, 0.6], [0.96, 0.44]], [[1.02, 0.3], [0.78, 0.08], [0.46, -0.04]], [0.02, -0.01]];
const HIND = [[0.02, -0.02], [[0.36, -0.04], [0.78, -0.16], [0.72, -0.46]], [[0.66, -0.72], [0.32, -0.66], [0.14, -0.38]], [0.01, -0.06]];
function wingShape(def) {
  const s = new THREE.Shape();
  s.moveTo(def[0][0], def[0][1]);
  s.bezierCurveTo(def[1][0][0], def[1][0][1], def[1][1][0], def[1][1][1], def[1][2][0], def[1][2][1]);
  s.bezierCurveTo(def[2][0][0], def[2][0][1], def[2][1][0], def[2][1][1], def[2][2][0], def[2][2][1]);
  s.lineTo(def[3][0], def[3][1]);
  return s;
}
/** wing geometry in the XZ plane: x = out from the body, z = forward */
function wingGeo(def) {
  const g = new THREE.ShapeGeometry(wingShape(def), 14);
  const p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 1.05, (p.getY(i) + 0.75) / 1.4);
  // gentle camber so the wing isn't a flat card
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.04 * Math.sin(Math.min(1, p.getX(i)) * Math.PI) * (0.5 + 0.5 * Math.abs(p.getY(i))));
  g.rotateX(Math.PI / 2);
  g.computeVertexNormals();
  return g;
}
export function butterflyWingTexture(p) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  const toPx = (x, y) => [x / 1.05 * 256, (1 - (y + 0.75) / 1.4) * 256];
  const path = def => {
    g.beginPath(); g.moveTo(...toPx(...def[0]));
    g.bezierCurveTo(...toPx(...def[1][0]), ...toPx(...def[1][1]), ...toPx(...def[1][2]));
    g.bezierCurveTo(...toPx(...def[2][0]), ...toPx(...def[2][1]), ...toPx(...def[2][2]));
    g.lineTo(...toPx(...def[3])); g.closePath();
  };
  g.fillStyle = p.edge; g.fillRect(0, 0, 256, 256);
  [FORE, HIND].forEach((def, k) => {
    g.save(); path(def); g.clip();
    const [rx, ry] = toPx(0, 0);
    const gr = g.createRadialGradient(rx, ry, 4, rx, ry, 230);
    gr.addColorStop(0, p.root || p.inner); gr.addColorStop(0.35, p.inner); gr.addColorStop(0.8, p.outer); gr.addColorStop(1, p.edge);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    // veins radiating from the wing root
    g.strokeStyle = p.edge; g.globalAlpha = 0.55; g.lineWidth = 1.6;
    for (let i = 0; i < 7; i++) {
      const a = (k ? -0.15 : 0.95) - i * (k ? 0.17 : 0.16);
      g.beginPath(); g.moveTo(rx, ry); g.quadraticCurveTo(rx + Math.cos(a) * 90, ry - Math.sin(a) * 60, rx + Math.cos(a) * 260, ry - Math.sin(a) * 200); g.stroke();
    }
    g.globalAlpha = 1;
    // dark border with a row of pale spots
    g.lineWidth = 14; g.strokeStyle = p.edge; path(def); g.stroke();
    g.fillStyle = p.dots;
    for (let i = 0; i < 9; i++) {
      const t = i / 8, x = k ? 0.2 + t * 0.5 : 0.35 + t * 0.6, y = k ? -0.62 + Math.sin(t * 3) * 0.18 : 0.52 - t * 0.42;
      const [px, py] = toPx(x, y); g.beginPath(); g.arc(px, py, 2.6, 0, 7); g.fill();
    }
    if (p.eye) { const [ex, ey] = toPx(k ? 0.45 : 0.62, k ? -0.42 : 0.3); g.fillStyle = p.eye; g.beginPath(); g.arc(ex, ey, 9, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex - 2, ey - 2, 3, 0, 7); g.fill(); }
    g.restore();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
let _bGeo = null;
export function butterflyGeometries() {
  if (_bGeo) return _bGeo;
  const fore = wingGeo(FORE), hind = wingGeo(HIND);
  const thorax = new THREE.SphereGeometry(0.11, 10, 8); thorax.scale(1, 0.95, 1.5);
  const abdomen = new THREE.CapsuleGeometry(0.06, 0.42, 4, 8); abdomen.rotateX(Math.PI / 2); abdomen.translate(0, -0.02, -0.34);
  const head = new THREE.SphereGeometry(0.075, 8, 6); head.translate(0, 0.02, 0.2);
  const ant = [];
  [-1, 1].forEach(sd => {
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(sd * 0.03, 0.06, 0.24), new THREE.Vector3(sd * 0.12, 0.3, 0.42), new THREE.Vector3(sd * 0.2, 0.34, 0.6));
    ant.push(new THREE.TubeGeometry(curve, 6, 0.008, 3, false));
    const club = new THREE.SphereGeometry(0.025, 6, 4); club.translate(sd * 0.2, 0.34, 0.6); ant.push(club);
  });
  const body = mergeGeos([thorax, abdomen, head, ...ant].map(g => { if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }));
  // body units: span ≈ 2 → scaled with the wings by the group (×0.07)
  _bGeo = { fore, hind, body };
  return _bGeo;
}
/**
 * One butterfly. returns { g, pivots:[left,right], fore, hind } — call flap(t) every frame.
 * group scale 1 ≈ 14 cm span
 */
export function makeButterfly(tex, { emissive = 0, bodyColor = 0x221811 } = {}) {
  const G = butterflyGeometries();
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ map: tex, side: THREE.DoubleSide, roughness: 0.7, emissive: emissive ? 0xffd27a : 0xffffff, emissiveMap: tex, emissiveIntensity: emissive || 0.22 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.8 });
  const inner = new THREE.Group(); inner.scale.setScalar(0.07); g.add(inner);
  const pivots = [];
  [1, -1].forEach(side => {
    const pv = new THREE.Group(); pv.scale.x = side;
    const fw = new THREE.Mesh(G.fore, mat), hw = new THREE.Mesh(G.hind, mat);
    hw.position.y = -0.004;
    pv.add(fw, hw); inner.add(pv); pivots.push({ pv, fw, hw, side });
  });
  const body = new THREE.Mesh(G.body, bodyMat); inner.add(body);
  return {
    g, mat, pivots,
    /** open: 0 = wings together above the back, 1 = flat; glide holds them half-open */
    flap(t, speed = 15, phase = 0, glide = 0) {
      const beat = Math.sin(t * speed + phase);
      const open = glide > 0.5 ? 0.35 + 0.08 * Math.sin(t * 3 + phase) : 0.15 + 0.85 * (0.5 + 0.5 * beat);
      pivots.forEach(p => {
        const a = (1 - open) * 1.25;
        p.fw.rotation.z = a;
        p.hw.rotation.z = a * 0.92 - 0.04 * beat;        // hind wings trail slightly behind
      });
    },
  };
}

/* ==========================================================
   GARDEN LAMP: lathe-turned base and post, glass lantern, dome cap
   returns { metal, glass, flame } geometries (shared by every lamp)
   ========================================================== */
export function lampGeometries() {
  const lathe = (pts, seg = 16) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0015), y)), seg);
  const base = lathe([[0, 0], [0.075, 0], [0.078, 0.015], [0.06, 0.03], [0.045, 0.06], [0.03, 0.09], [0.022, 0.12], [0, 0.12]]);
  const post = new THREE.CylinderGeometry(0.016, 0.02, 0.8, 12); post.translate(0, 0.52, 0);
  const collar = lathe([[0, 0.9], [0.03, 0.9], [0.05, 0.915], [0.062, 0.93], [0.062, 0.94], [0, 0.94]]);
  const cap = lathe([[0, 1.15], [0.075, 1.15], [0.078, 1.16], [0.06, 1.19], [0.035, 1.215], [0.012, 1.235], [0.008, 1.25], [0.014, 1.26], [0.01, 1.275], [0, 1.28]]);
  const bars = [];
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; const b = new THREE.CylinderGeometry(0.0035, 0.0035, 0.21, 4); b.translate(Math.cos(a) * 0.056, 1.045, Math.sin(a) * 0.056); bars.push(b); }
  const metal = mergeGeos([base, post, collar, cap, ...bars].map(g => { g.deleteAttribute('uv'); return g; }));
  const glass = lathe([[0.0, 0.94], [0.045, 0.94], [0.056, 0.97], [0.06, 1.04], [0.056, 1.11], [0.05, 1.15], [0.0, 1.15]], 18);
  const flame = new THREE.SphereGeometry(0.018, 10, 8); flame.scale(1, 1.5, 1); flame.translate(0, 1.035, 0);
  return { metal, glass, flame, headY: 1.04 };
}
