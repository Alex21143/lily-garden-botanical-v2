/* ==========================================================
   Procedural lily geometry & textures (v3, botanical pass)
   Every flower is generated in code: no 3D model files needed.

   What makes it read as a LILY (and not a star):
   • a deep throat: the six tepals rise steeply from the base, forming a
     bowl / trumpet, then open outward and recurve at the tips
   • long tepals with a narrow claw, broad middle and drawn-out
     pointed tip; inner three broader with wavy margins, outer three
     narrower and slightly behind
   • long stamens that reach out of the flower, carrying large
     T-shaped anthers dusted with pollen, plus a long curved style with
     a three-lobed stigma
   • heads that nod outward on short pedicels, so they are mostly seen
     in three-quarter view (the classic lily silhouette)
   • painted per pixel: soft colour gradient from a coloured centre band
     to pale margins, green throat, faint veins, raised freckles
   ========================================================== */
import * as THREE from 'three';

export function seeded(seed = 1) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const C = h => new THREE.Color(h);

/* ==========================================================
   TEXTURE ATLAS (2:1)
   x 0–75%    : petal (u along length → x, across width → y)
   x 75–87.5% : stem / leaf greens
   x 87.5–100%: top = anther + pollen, bottom = filament / style
   ========================================================== */
export const UV = {
  stemU: 416 / 512,
  leafU0: 392 / 512, leafU1: 440 / 512,
  antherU: 480 / 512, antherV: 0.78,
  filamentU: 480 / 512, filamentV: 0.25,
  petalU: 0.75,
};

const smoothstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function hashN(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hashN(xi, yi), b = hashN(xi + 1, yi), c = hashN(xi, yi + 1), d = hashN(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

/**
 * variety: { base (margin colour), stripe (centre band colour), throat,
 *            speckle (freckle colour), stripeWidth 0–1, spotDensity 0–2 }
 */
export function makeLilyAtlas(variety, seed = 7, scale = 1) {
  const S = scale >= 2 ? 2 : 1;
  const W = 512 * S, H = 256 * S, PW = 384 * S;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d');
  const rnd = seeded(seed);

  const edge = C(variety.base || '#ffffff');
  const center = C(variety.stripe || variety.base || '#ffffff');
  const throat = C(variety.throat || '#e4ecb4');
  const vein = (variety.stripe ? C(variety.stripe) : C(variety.base || '#fff').lerp(C('#a07888'), 0.5));
  const bandW = variety.stripeWidth ?? (variety.stripe ? 0.55 : 0.0);
  const white = C('#ffffff');

  // ---- per-pixel petal painting
  const img = g.createImageData(PW, H);
  const d = img.data;
  const col = new THREE.Color(), tmp = new THREE.Color(), out = { r: 0, g: 0, b: 0 };
  for (let y = 0; y < H; y++) {
    const v = (y / (H - 1)) * 2 - 1;          // −1 … 1 across the petal
    const av = Math.abs(v);
    for (let x = 0; x < PW; x++) {
      const u = x / (PW - 1);                 // 0 base … 1 tip
      // centre band: widest in the middle of the petal, narrowing to tip and base
      const w = bandW * (0.55 + 0.6 * Math.sin(Math.PI * Math.min(1, u * 1.15))) * (1 - 0.55 * u);
      const n = vnoise(u * 9 + seed, v * 5) * 0.18 - 0.09;
      const band = bandW > 0 ? 1 - smoothstep(w * 0.35, w + 0.12, av + n * 0.6) : 0;
      col.copy(edge).lerp(center, band * (0.95 - 0.5 * smoothstep(0.75, 1, u)));
      // pale, almost white margins
      col.lerp(white, smoothstep(0.72, 1.0, av) * 0.45);
      // green/gold throat at the base
      const th = (1 - smoothstep(0.02, 0.3 + 0.05 * (1 - av), u)) * (1 - av * 0.35);
      col.lerp(throat, th * 0.92);
      // nectary furrow: a fine green line along the midrib near the base
      col.lerp(tmp.set('#9cc05c'), (1 - smoothstep(0, 0.045, av)) * (1 - smoothstep(0.05, 0.32, u)) * 0.85);
      // faint parallel veins
      const vn = 0.5 + 0.5 * Math.cos((v * (1 - 0.3 * u)) * 46 + u * 4);
      col.lerp(vein, Math.pow(vn, 6) * 0.08 * (1 - u * 0.6));
      // midrib crease
      col.multiplyScalar(1 - (1 - smoothstep(0, 0.03, av)) * 0.08);
      // soft tonal noise (no two petals alike)
      col.multiplyScalar(0.97 + vnoise(u * 30 + seed * 3, v * 14) * 0.06);
      const i = (y * PW + x) * 4;
      col.getRGB(out, THREE.SRGBColorSpace);   // back to sRGB for the canvas
      d[i] = Math.min(255, out.r * 255); d[i + 1] = Math.min(255, out.g * 255); d[i + 2] = Math.min(255, out.b * 255); d[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  g.save(); g.scale(S, S);
  const pw = 384, h = 256;

  // ---- raised freckles (papillae) with tiny highlights
  if (variety.speckle) {
    const n = Math.round(260 * (variety.spotDensity ?? 1));
    for (let i = 0; i < n; i++) {
      const u = 0.05 + Math.pow(rnd(), 1.35) * 0.55;
      const spread = (1 - u) * 0.62;
      const v = (rnd() - 0.5) * 2 * spread;
      const x = u * pw, y = h / 2 + v * h / 2;
      const r = 0.7 + rnd() * 2.4 * (1 - u * 0.9);
      g.globalAlpha = 0.45 + rnd() * 0.5; g.fillStyle = variety.speckle;
      g.beginPath(); g.ellipse(x, y, r * 1.7, r, 0, 0, Math.PI * 2); g.fill();
      if (rnd() < 0.35) { g.globalAlpha = 0.3; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(x - r * 0.5, y - r * 0.3, r * 0.4, 0, 7); g.fill(); }
    }
  }
  // a little shed pollen near the throat
  g.fillStyle = '#c0601d';
  for (let i = 0; i < 60; i++) { const x = pw * (0.03 + rnd() * 0.22), y = h / 2 + (rnd() - 0.5) * h * 0.45; g.globalAlpha = 0.12 + rnd() * 0.25; g.beginPath(); g.arc(x, y, 0.6 + rnd() * 1.1, 0, 7); g.fill(); }
  g.globalAlpha = 1;

  // ---- greens (stem + leaves)
  let gr = g.createLinearGradient(0, h, 0, 0);
  gr.addColorStop(0, '#2a4a1f'); gr.addColorStop(0.5, '#4d7d34'); gr.addColorStop(1, '#8cb55c');
  g.fillStyle = gr; g.fillRect(384, 0, 64, h);
  g.globalAlpha = 0.32; g.fillStyle = '#d4e8a0'; g.fillRect(414, 0, 3, h);
  g.globalAlpha = 0.1; g.fillStyle = '#0d2008'; for (let i = 0; i < 6; i++) g.fillRect(388 + i * 10, 0, 1, h);
  g.globalAlpha = 1;
  // ---- anther with pollen (top) and filament/style (bottom)
  gr = g.createLinearGradient(448, 0, 512, 0);
  gr.addColorStop(0, '#5e200c'); gr.addColorStop(0.5, '#b4541f'); gr.addColorStop(1, '#5e200c');
  g.fillStyle = gr; g.fillRect(448, 0, 64, h / 2);
  for (let i = 0; i < 220; i++) { g.fillStyle = rnd() < 0.55 ? '#e48a35' : '#7d2c10'; g.globalAlpha = 0.75; g.beginPath(); g.arc(448 + rnd() * 64, rnd() * h / 2, 0.8 + rnd() * 1.5, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  gr = g.createLinearGradient(0, h / 2, 0, h);
  gr.addColorStop(0, '#eef3d2'); gr.addColorStop(0.6, '#cfe0a0'); gr.addColorStop(1, '#a8c66e');
  g.fillStyle = gr; g.fillRect(448, h / 2, 64, h / 2);
  g.restore();

  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.generateMipmaps = true;
  return tex;
}

/* ==========================================================
   GEOMETRY BUILDER
   ========================================================== */
class Builder {
  constructor() { this.pos = []; this.uv = []; this.idx = []; }
  get count() { return this.pos.length / 3; }
  grid(nu, nv, pointFn, uvFn) {
    const start = this.count;
    for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
      const u = i / nu, v = j / nv;
      const p = pointFn(u, v); this.pos.push(p.x, p.y, p.z);
      const t = uvFn(u, v); this.uv.push(t[0], t[1]);
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = start + i * (nv + 1) + j, b = a + nv + 1;
      this.idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  tube(points, radiusFn, radial, uvU, v0, v1) {
    const n = points.length - 1;
    const up = new THREE.Vector3(0, 1, 0);
    const start = this.count;
    for (let i = 0; i <= n; i++) {
      const p = points[i];
      const t = new THREE.Vector3().subVectors(points[Math.min(i + 1, n)], points[Math.max(i - 1, 0)]).normalize();
      const nrm = (Math.abs(t.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up.clone()).cross(t).normalize();
      const bin = new THREE.Vector3().crossVectors(t, nrm).normalize();
      const r = radiusFn(i / n);
      for (let k = 0; k <= radial; k++) {
        const a = (k / radial) * Math.PI * 2;
        const q = p.clone().addScaledVector(nrm, Math.cos(a) * r).addScaledVector(bin, Math.sin(a) * r);
        this.pos.push(q.x, q.y, q.z);
        this.uv.push(uvU + (k / radial - 0.5) * 0.02, v0 + (v1 - v0) * (i / n));
      }
    }
    for (let i = 0; i < n; i++) for (let k = 0; k < radial; k++) {
      const a = start + i * (radial + 1) + k, b = a + radial + 1;
      this.idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  append(other, m) {
    const off = this.count, v = new THREE.Vector3();
    for (let i = 0; i < other.pos.length; i += 3) {
      v.set(other.pos[i], other.pos[i + 1], other.pos[i + 2]).applyMatrix4(m);
      this.pos.push(v.x, v.y, v.z);
    }
    for (let i = 0; i < other.uv.length; i++) this.uv.push(other.uv[i]);
    for (const i of other.idx) this.idx.push(i + off);
  }
  toGeometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return g;
  }
}

/* ---------- a single tepal (botanical v2) ----------
   Smoothness comes from three things:
   • the centre line is integrated finely (96 steps) and interpolated,
     so its curvature never depends on the mesh resolution
   • the outline is a smooth spline (rounded claw → broad body →
     gently drawn-out, slightly rounded tip), never a straight taper
   • vertices are spaced with cosine spacing (denser at base, tip and
     margins), where the surface bends the most                         */
const OUTLINE = [[0, 0.16], [0.08, 0.34], [0.2, 0.7], [0.34, 0.95], [0.46, 1.0], [0.6, 0.93], [0.73, 0.74], [0.84, 0.5], [0.93, 0.25], [1, 0.03]];
function outline(u) {
  let i = 0; while (i < OUTLINE.length - 2 && u > OUTLINE[i + 1][0]) i++;
  const p0 = OUTLINE[Math.max(0, i - 1)], p1 = OUTLINE[i], p2 = OUTLINE[i + 1], p3 = OUTLINE[Math.min(OUTLINE.length - 1, i + 2)];
  const t = (u - p1[0]) / Math.max(1e-6, p2[0] - p1[0]), t2 = t * t, t3 = t2 * t;
  const y = 0.5 * ((2 * p1[1]) + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
  return Math.max(0, y);
}
function buildPetal(b, { L, W, phi, rise, sweep, recurve, seed, res, inner, lift0 = 0 }) {
  const rnd = seeded(seed);
  const nu = res.pu, nv = res.pv;
  L *= 0.92 + rnd() * 0.14;
  W *= 0.92 + rnd() * 0.16;
  recurve *= 0.82 + rnd() * 0.36;
  const lean = (rnd() - 0.5) * 0.14;
  // fine centre line (independent of mesh resolution)
  const N = 96, cl = [];
  let x = 0.006 + (inner ? 0 : 0.004), y = lift0;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const th = rise - sweep * smoothstep(0.04, 0.6, u) - recurve * Math.pow(u, 2.2);
    cl.push([x, y, -Math.sin(th), Math.cos(th)]);
    x += Math.cos(th) * (L / N); y += Math.sin(th) * (L / N);
  }
  const at = u => { const f = u * N, i = Math.min(N - 1, Math.floor(f)), t = f - i, a = cl[i], c2 = cl[i + 1]; return [a[0] + (c2[0] - a[0]) * t, a[1] + (c2[1] - a[1]) * t, a[2] + (c2[2] - a[2]) * t, a[3] + (c2[3] - a[3]) * t]; };
  const ruffle = rnd() * 10, twist = (rnd() - 0.5) * 0.24;
  const rufAmp = (inner ? 0.016 : 0.006) * (0.6 + rnd() * 0.8);
  const rufFreq = 15 + rnd() * 8;
  const c = Math.cos(phi), s = Math.sin(phi);
  b.grid(nu, nv, (gu, gv) => {
    const u = 0.5 - 0.5 * Math.cos(Math.PI * gu);                 // cosine spacing along the petal
    const vv = Math.sin((gv * 2 - 1) * Math.PI / 2);                // denser near the margins
    const av = Math.abs(vv);
    const [cx, cy, nx, ny] = at(u);
    const w = W * outline(u);
    const side = vv * w;
    // cupped at the base (the throat) → flat → margins rolling back toward the tip
    const cupK = 0.58 - 0.62 * smoothstep(0.0, 0.85, u);
    const cup = w * (cupK * vv * vv - 0.18 * smoothstep(0.5, 1, u) * Math.pow(av, 4));
    // soft midrib groove (gaussian), deepest in the lower half
    const groove = L * 0.02 * (1 - Math.exp(-(vv * vv) / 0.05)) * (1 - 0.6 * u);
    // ruffles only along the margins of the broad part
    const ruf = Math.sin(u * rufFreq + ruffle) * L * rufAmp * smoothstep(0.55, 1, av) * smoothstep(0.18, 0.45, u) * (1 - smoothstep(0.85, 1, u));
    const lift = cup + groove + ruf;
    const px = cx + nx * lift, py = cy + ny * lift;
    const pz = side + twist * u * side + lean * u * u * L;
    return new THREE.Vector3(px * c - pz * s, py, px * s + pz * c);
  }, (gu, gv) => { const u = 0.5 - 0.5 * Math.cos(Math.PI * gu); const vv = Math.sin((gv * 2 - 1) * Math.PI / 2); return [u * UV.petalU * 0.98 + 0.005, 0.5 + vv * 0.49]; });
}

/* ---------- full lily head ---------- */
function buildHead(b, { size = 1, seed = 1, res, detail = true, open = 1 }) {
  const rnd = seeded(seed * 31 + 7);
  const L = 0.235 * size;
  // open: 0.55 = young trumpet … 1.0 = open bowl … 1.25 = fully recurved
  const o = Math.max(0.5, Math.min(1.3, open));
  const rise = 1.38 - 0.12 * o;                 // ~72° at the base: the throat
  const sweep = 0.35 + 0.75 * o;                // how far the petal turns outward
  const rec = 0.25 + 1.25 * Math.max(0, o - 0.55);
  for (let k = 0; k < 6; k++) {
    const inner = k % 2 === 1;
    buildPetal(b, {
      L: L * (inner ? 0.98 : 1.0),
      W: L * (inner ? 0.27 : 0.2),               // half-widths: inner tepals broader
      phi: (k / 6) * Math.PI * 2 + (rnd() - 0.5) * 0.14,
      rise: rise + (rnd() - 0.5) * 0.1 + (inner ? 0.04 : -0.03),
      sweep: sweep * (0.9 + rnd() * 0.2),
      recurve: rec + rnd() * 0.25,
      seed: seed * 13 + k, res, inner,
      lift0: inner ? 0.004 * size : 0,
    });
  }
  // green ovary / receptacle
  b.tube([new THREE.Vector3(0, -0.085 * size, 0), new THREE.Vector3(0, -0.035 * size, 0), new THREE.Vector3(0, 0.01, 0)],
    t => (0.008 + 0.014 * Math.sin(t * 2.4)) * size, 6, UV.stemU, 0.85, 0.95);
  if (!detail) {
    // distant flowers still get a hint of the centre
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + 0.4;
      b.tube([new THREE.Vector3(0, 0, 0), new THREE.Vector3(Math.cos(a) * L * 0.35, L * 0.7, Math.sin(a) * L * 0.35)], () => 0.006 * size, 3, UV.antherU, 0.6, 0.9);
    }
    return;
  }
  // six long stamens: filaments arc outward and up, then dip slightly at the tip
  // (hero flowers get the finest tubes; field flowers use lighter ones the eye can't tell apart)
  const hi = res.pu >= 18, FS = hi ? 8 : 5, AS = hi ? 6 : 4, TR = hi ? 6 : 4;
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.5 + (rnd() - 0.5) * 0.25;
    const reach = L * (0.42 + rnd() * 0.12), rise2 = L * (0.86 + rnd() * 0.14);
    const pts = [];
    for (let i = 0; i <= FS; i++) {
      const t = i / FS;
      const r = reach * Math.pow(t, 1.45);
      pts.push(new THREE.Vector3(Math.cos(a) * r, rise2 * Math.sin(t * Math.PI * 0.46) / Math.sin(Math.PI * 0.46) - L * 0.1 * t * t * t, Math.sin(a) * r));
    }
    b.tube(pts, t => (0.0032 - 0.0014 * t) * size, hi ? 4 : 3, UV.filamentU, 0.1, 0.45);
    // versatile anther: slender oblong capsule balanced across the filament tip
    const tip = pts[FS];
    const dir = new THREE.Vector3(-Math.sin(a), (rnd() - 0.5) * 0.6, Math.cos(a)).normalize().multiplyScalar(L * 0.085);
    const ap = [];
    for (let i = 0; i <= AS; i++) { const t = i / AS - 0.5; ap.push(tip.clone().addScaledVector(dir, t * 2).add(new THREE.Vector3(0, -Math.abs(t) * 0.004 * size, 0))); }
    b.tube(ap, t => 0.0062 * Math.pow(Math.sin(Math.PI * (0.06 + t * 0.88)), 0.7) * size, TR, UV.antherU, 0.55, 0.95);
  }
  // style: long, gently curved, ending in a swollen three-lobed stigma
  const pp = [];
  for (let i = 0; i <= FS; i++) { const t = i / FS; pp.push(new THREE.Vector3(0.05 * L * t * t, L * 1.02 * Math.sin(t * Math.PI / 2), 0.09 * L * t * t)); }
  b.tube(pp, t => (0.0042 + 0.0028 * t * t) * size, TR, UV.filamentU, 0.1, 0.4);
  const top = pp[FS];
  for (let k = 0; k < 3; k++) {
    const a = k * 2.094 + 0.3;
    const d1 = new THREE.Vector3(Math.cos(a) * 0.5, 0.8, Math.sin(a) * 0.5).normalize().multiplyScalar(0.007 * size);
    const d2 = new THREE.Vector3(Math.cos(a), 0.35, Math.sin(a)).normalize().multiplyScalar(0.012 * size);
    b.tube([top.clone(), top.clone().add(d1), top.clone().add(d1).add(d2)], t => 0.0058 * size * (1.1 - t * 0.5), TR, UV.stemU, 0.9, 0.95);
  }
}

/* ---------- a leaf: narrow, lanceolate, gently arching ---------- */
function buildLeaf(b, { base, angle, len, wid, droop, twist = 0, res }) {
  const nu = res.lu;
  const pts = []; let x = 0, y = 0, th = 1.25;
  for (let i = 0; i <= nu; i++) { pts.push([x, y, th]); x += Math.cos(th) * len / nu; y += Math.sin(th) * len / nu; th -= droop / nu; }
  const c = Math.cos(angle), s = Math.sin(angle);
  b.grid(nu, 2, (u, v) => {
    const [cx, cy, t] = pts[Math.round(u * nu)];
    const vv = v * 2 - 1;
    const w = wid * Math.sin(Math.PI * Math.pow(u, 0.5)) * Math.pow(1 - u, 0.2) * vv;
    const fold = Math.abs(vv) * wid * 0.5;
    const tw = twist * u;
    const px = cx - Math.sin(t) * fold, py = cy + Math.cos(t) * fold + w * Math.sin(tw);
    const pz = w * Math.cos(tw);
    return new THREE.Vector3(base.x + px * c - pz * s, base.y + py, base.z + px * s + pz * c);
  }, (u, v) => [UV.leafU0 + (UV.leafU1 - UV.leafU0) * v, 0.15 + u * 0.8]);
}

/* ---------- bud: elongated, six-ridged, colour creeping in at the tip ---------- */
function buildBud(b, { size, res }) {
  const pts = [];
  for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(Math.sin(Math.PI * Math.pow(t, 0.7)) * 0.03 * size * (1 - t * 0.3) + 0.0015, t * 0.2 * size)); }
  const g = new THREE.LatheGeometry(pts, res.bud);
  const p = g.attributes.position, uv = g.attributes.uv;
  const start = b.count;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), ang = Math.atan2(z, x);
    const ridge = 1 + 0.14 * Math.cos(ang * 6);
    b.pos.push(x * ridge, p.getY(i), z * ridge);
    // base of the bud samples the green throat, the tip samples petal colour
    b.uv.push(0.01 + Math.pow(uv.getY(i), 1.4) * 0.42, 0.42 + uv.getX(i) * 0.16);
  }
  for (const i of g.index.array) b.idx.push(i + start);
  g.dispose();
}

const RES = {
  hero: { pu: 22, pv: 10, lu: 8, bud: 12, stem: 8 },
  near: { pu: 12, pv: 6, lu: 5, bud: 8, stem: 6 },
  far:  { pu: 7,  pv: 4, lu: 3, bud: 5, stem: 4 },
};

/**
 * Build a full lily plant.
 * @param {object} o  height, heads, buds, seed, quality ('hero'|'near'|'far'), open (0.55–1.25)
 */
export function buildLilyPlant({ height = 1.0, heads = 1, bud = false, buds = undefined, seed = 1, quality = 'near', open = 1, resScale = 1 } = {}) {
  const base = RES[quality] || RES.near;
  const res = { ...base, pu: Math.max(6, Math.round(base.pu * resScale)), pv: Math.max(3, Math.round(base.pv * resScale)) };
  const detail = quality !== 'far';
  const nBuds = buds ?? (bud ? 1 : 0);
  const rnd = seeded(seed);
  const b = new Builder();
  const H = height;
  const stemPts = [];
  const stemSeg = 9;
  const bendX = (rnd() - 0.5) * 0.06;
  for (let i = 0; i <= stemSeg; i++) { const t = i / stemSeg; stemPts.push(new THREE.Vector3(bendX * Math.sin(t * Math.PI) + 0.012 * Math.sin(t * 5 + seed), H * t, 0.1 * H * t * t * t)); }
  b.tube(stemPts, t => 0.013 * (1.2 - t * 0.5), res.stem, UV.stemU, 0.05, 0.95);

  // spiralling leaves, denser and longer low on the stem
  const nLeaves = quality === 'far' ? 5 : quality === 'hero' ? 15 : 11;
  let tl = 0.05;
  for (let i = 0; i < nLeaves; i++) {
    tl += (0.62 / nLeaves) * (0.4 + rnd() * 1.2) * (0.7 + tl);      // irregular spacing, sparser higher up
    const t = Math.min(0.78, tl);
    const sp = stemPts[Math.min(stemSeg, Math.round(t * stemSeg))];
    const base = new THREE.Vector3(sp.x, H * t, sp.z);
    buildLeaf(b, { base, angle: i * 2.4 + rnd() * 1.1, len: (0.15 + 0.11 * (1 - t)) * (0.75 + rnd() * 0.5), wid: 0.012 + rnd() * 0.006, droop: 1.4 + rnd() * 1.2, twist: (rnd() - 0.5) * 1.6, res });
  }

  // heads on short pedicels, nodding outward in different directions
  const top = stemPts[stemSeg];
  for (let h = 0; h < heads; h++) {
    const hb = new Builder();
    const size = (h === 0 ? 1 : 0.9) * (0.9 + rnd() * 0.2);
    const headOpen = Math.max(0.55, Math.min(1.25, open * (h === 0 ? 1 : 0.85 + rnd() * 0.25) + (rnd() - 0.5) * 0.12));
    buildHead(hb, { size, seed: seed * 3 + h, res, detail, open: headOpen });
    const m = new THREE.Matrix4();
    const tilt = 1.05 + rnd() * 0.4;               // nod: ~60–85° from vertical → three-quarter view
    const yaw = h === 0 ? (rnd() - 0.5) * 0.5 : (h % 2 ? 1 : -1) * (0.9 + rnd() * 0.6) + (h > 2 ? Math.PI : 0);
    const roll = (rnd() - 0.5) * 0.4;
    m.makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationX(tilt)).multiply(new THREE.Matrix4().makeRotationY(roll));
    const pos = top.clone();
    if (h > 0) {
      const dir = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
      const start = stemPts[stemSeg - 1 - Math.min(2, h - 1)].clone();
      const end = start.clone().addScaledVector(dir, 0.12 + rnd() * 0.05).add(new THREE.Vector3(0, 0.06, 0));
      b.tube([start, start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0.04, 0)), end], t => 0.0068 - t * 0.0012, 4, UV.stemU, 0.8, 0.95);
      pos.copy(end);
    }
    m.setPosition(pos.x, pos.y + 0.01, pos.z + 0.01);
    b.append(hb, m);
  }
  for (let k = 0; k < nBuds; k++) {
    const bb = new Builder();
    buildBud(bb, { size: 0.85 + rnd() * 0.35, res });
    const start = stemPts[stemSeg - 2 - (k % 3)];
    const ang = rnd() * Math.PI * 2;
    const end = start.clone().add(new THREE.Vector3(Math.cos(ang) * 0.1, 0.08 + rnd() * 0.05, Math.sin(ang) * 0.1));
    b.tube([start, start.clone().lerp(end, 0.5).add(new THREE.Vector3(0, 0.025, 0)), end], () => 0.0052, 4, UV.stemU, 0.8, 0.95);
    const m = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(-Math.sin(ang), 0, Math.cos(ang)).normalize(), -0.35 - rnd() * 0.35);
    m.setPosition(end.x, end.y, end.z);
    b.append(bb, m);
  }
  return b.toGeometry();
}

/** A single loose petal (for falling / collectible petals). */
export function buildLoosePetal(len = 0.12, res = { pu: 10, pv: 6 }) {
  const b = new Builder();
  buildPetal(b, { L: len, W: len * 0.2, phi: 0, rise: 0.45, sweep: 0.25, recurve: 0.7, seed: 3, res });
  const g = b.toGeometry();
  g.translate(-len * 0.4, 0, 0);
  return g;
}

/** Heart geometry for hidden hearts. */
export function buildHeart(size = 0.14) {
  const s = new THREE.Shape();
  s.moveTo(0, -0.35);
  s.bezierCurveTo(-0.15, -0.2, -0.5, -0.05, -0.5, 0.2);
  s.bezierCurveTo(-0.5, 0.45, -0.2, 0.55, 0, 0.3);
  s.bezierCurveTo(0.2, 0.55, 0.5, 0.45, 0.5, 0.2);
  s.bezierCurveTo(0.5, -0.05, 0.15, -0.2, 0, -0.35);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 4, curveSegments: 14 });
  g.center(); g.scale(size, size, size);
  return g;
}
