/* ==========================================================
   SCENERY (visual-refined pass)
   Procedural, instanced environment pieces used by garden3d.js:
   • organic trees: real branch structures + clustered leaf cards
     (oak, poplar, cypress, willow, flowering cherry)
   • layered mountains that dissolve into atmospheric haze
   • irregular natural path stones with contact shadows and soft glows
   • wildflowers in the meadow, a detailed ground texture
   • soft volumetric-looking light shafts
   ========================================================== */
import * as THREE from 'three';
import { seeded } from './lily-geometry.js';

/* ---------- noise ---------- */
function hash2(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
export function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export const fbm = (x, y) => vnoise(x, y) * 0.5 + vnoise(x * 2.03, y * 2.03) * 0.28 + vnoise(x * 4.1, y * 4.1) * 0.14 + vnoise(x * 8.3, y * 8.3) * 0.08;

const canvasTex = (w, h, draw, srgb = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
};

/* ==========================================================
   LEAF-CLUSTER TEXTURES (alpha-tested cards)
   ========================================================== */
function leafCluster(palette, { blossom = null, elong = 1, count = 190, seed = 1 } = {}) {
  return canvasTex(256, 256, (g, W, H) => {
    const r = seeded(seed);
    const cx = W / 2, cy = H / 2;
    for (let i = 0; i < count; i++) {
      // irregular, lumpy cluster outline
      const a = r() * Math.PI * 2;
      const lump = 0.72 + 0.28 * Math.sin(a * 3 + seed) * Math.sin(a * 5 + seed * 2);
      const d = Math.sqrt(r()) * W * 0.44 * lump;
      const x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d * elong;
      const shade = 1 - (d / (W * 0.46)) * 0.25 + (y < cy ? 0.08 : -0.08);
      const col = palette[Math.floor(r() * palette.length)];
      g.save(); g.translate(x, y); g.rotate(r() * Math.PI * 2);
      g.fillStyle = col; g.globalAlpha = 1;
      g.filter = 'none';
      const lw = 5 + r() * 6, lh = (11 + r() * 9) * (elong > 1.3 ? 1.6 : 1);
      g.beginPath(); g.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha = Math.max(0, Math.min(0.5, (shade - 0.75) * 2)); g.fillStyle = '#ffffff';
      g.beginPath(); g.ellipse(-lw * 0.3, -lh * 0.2, lw * 0.45, lh * 0.6, 0, 0, Math.PI * 2); g.fill();
      g.globalAlpha = Math.max(0, Math.min(0.45, (0.95 - shade) * 1.6)); g.fillStyle = '#0b1a08';
      g.beginPath(); g.ellipse(0, 0, lw, lh, 0, 0, Math.PI * 2); g.fill();
      g.restore();
      if (blossom && r() < 0.55) {
        g.save(); g.translate(x + (r() - 0.5) * 8, y + (r() - 0.5) * 8);
        g.fillStyle = blossom[Math.floor(r() * blossom.length)];
        for (let k = 0; k < 5; k++) { g.rotate(Math.PI * 2 / 5); g.beginPath(); g.ellipse(0, -4, 3, 4.5, 0, 0, Math.PI * 2); g.fill(); }
        g.fillStyle = '#f7d27a'; g.beginPath(); g.arc(0, 0, 1.6, 0, 7); g.fill();
        g.restore();
      }
    }
  });
}

/* ==========================================================
   TREE BUILDER: recursive branches + leaf cards
   ========================================================== */
const KINDS = {
  oak:     { trunkH: 2.3, trunkR: 0.24, depth: 3, kids: [3, 4], spread: 0.85, up: 0.35, shrink: 0.68, crown: [2.7, 2.0, 2.7], crownY: 4.4, cards: 150, card: 1.35, tex: 'leaf' },
  poplar:  { trunkH: 3.0, trunkR: 0.16, depth: 3, kids: [2, 3], spread: 0.32, up: 0.85, shrink: 0.72, crown: [1.0, 3.6, 1.0], crownY: 5.4, cards: 110, card: 0.95, tex: 'leaf2' },
  cypress: { trunkH: 0.9, trunkR: 0.12, depth: 1, kids: [1, 1], spread: 0.1, up: 1.0, shrink: 0.9, crown: [0.75, 3.0, 0.75], crownY: 3.4, cards: 90, card: 0.75, tex: 'dark' },
  willow:  { trunkH: 2.0, trunkR: 0.22, depth: 3, kids: [3, 5], spread: 1.0, up: 0.2, shrink: 0.7, crown: [3.0, 2.2, 3.0], crownY: 3.4, cards: 150, card: 1.2, tex: 'willow', droop: true },
  blossom: { trunkH: 1.4, trunkR: 0.14, depth: 3, kids: [3, 4], spread: 1.0, up: 0.3, shrink: 0.66, crown: [2.0, 1.3, 2.0], crownY: 2.8, cards: 110, card: 1.05, tex: 'blossom' },
};

export function makeTreeTextures() {
  return {
    leaf: leafCluster(['#4a7634', '#5a873c', '#6a9846', '#41702f', '#79a650'], { seed: 3 }),
    leaf2: leafCluster(['#4a7a34', '#5e8f40', '#6fa04a', '#3e6a2c'], { seed: 7, elong: 1.25 }),
    dark: leafCluster(['#2f5427', '#3a6330', '#456f36', '#2a4c24'], { seed: 11, elong: 1.4, count: 230 }),
    willow: leafCluster(['#6f9a4a', '#82a95a', '#5e8a3e', '#94b968'], { seed: 13, elong: 1.9, count: 210 }),
    blossom: leafCluster(['#4f7d36', '#5f8c40'], { seed: 17, count: 120, blossom: ['#ffd1e0', '#ffc0d6', '#fff2f6', '#f7a8c4'] }),
  };
}

function tubeInto(out, pts, r0, r1, radial, color) {
  const n = pts.length - 1, start = out.pos.length / 3;
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= n; i++) {
    const t = new THREE.Vector3().subVectors(pts[Math.min(i + 1, n)], pts[Math.max(i - 1, 0)]).normalize();
    const nrm = (Math.abs(t.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : up.clone()).cross(t).normalize();
    const bin = new THREE.Vector3().crossVectors(t, nrm).normalize();
    const r = r0 + (r1 - r0) * (i / n);
    for (let k = 0; k <= radial; k++) {
      const a = (k / radial) * Math.PI * 2;
      const q = pts[i].clone().addScaledVector(nrm, Math.cos(a) * r).addScaledVector(bin, Math.sin(a) * r);
      out.pos.push(q.x, q.y, q.z);
      const sh = 0.8 + 0.2 * Math.cos(a);
      out.col.push(color.r * sh, color.g * sh, color.b * sh);
    }
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < radial; k++) {
    const a = start + i * (radial + 1) + k, b = a + radial + 1;
    out.idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
}

/**
 * Build one tree template.
 * returns { wood, leaves } geometries (both with vertex colours)
 */
export function buildTree(kindName, seed = 1, detail = 1) {
  const K = KINDS[kindName];
  const r = seeded(seed);
  const wood = { pos: [], col: [], idx: [] };
  const bark = new THREE.Color('#5b4535');
  const tips = [];
  const radial = detail > 0.7 ? 6 : 4;
  function branch(start, dir, len, rad, depth) {
    const pts = [start.clone()];
    const d = dir.clone();
    for (let i = 1; i <= 4; i++) {
      d.add(new THREE.Vector3((r() - 0.5) * 0.25, (K.droop && depth > 0 ? -0.18 * i : 0.02), (r() - 0.5) * 0.25)).normalize();
      pts.push(pts[i - 1].clone().addScaledVector(d, len / 4));
    }
    tubeInto(wood, pts, rad, rad * K.shrink, Math.max(3, radial - depth), bark.clone().multiplyScalar(0.85 + r() * 0.3));
    const end = pts[4];
    if (depth >= K.depth) { tips.push(end, pts[2]); return; }
    const n = K.kids[0] + Math.floor(r() * (K.kids[1] - K.kids[0] + 1));
    for (let k = 0; k < n; k++) {
      const at = pts[2 + Math.floor(r() * 3)] || end;
      const az = (k / n) * Math.PI * 2 + r() * 1.2;
      const nd = new THREE.Vector3(Math.cos(az) * K.spread, K.up + r() * 0.4, Math.sin(az) * K.spread).normalize().lerp(d, 0.3).normalize();
      branch(at, nd, len * (0.62 + r() * 0.2), rad * K.shrink, depth + 1);
    }
  }
  branch(new THREE.Vector3(0, -0.2, 0), new THREE.Vector3((r() - 0.5) * 0.1, 1, (r() - 0.5) * 0.1).normalize(), K.trunkH + 0.2, K.trunkR, 0);

  // leaf cards: around branch tips + filling an irregular crown volume
  const leaves = { pos: [], uv: [], col: [], idx: [] };
  const cardN = Math.round(K.cards * detail);
  const [rx, ry, rz] = K.crown;
  const crownC = new THREE.Vector3(0, K.crownY, 0);
  const tmp = new THREE.Vector3();
  // botanical v2: foliage grows in clumps around the branch tips, with an asymmetric crown
  // (one side heavier, a few open gaps) instead of filling one smooth ellipsoid
  const lean = new THREE.Vector3((r() - 0.5) * rx * 0.35, 0, (r() - 0.5) * rz * 0.35);
  const clumps = [];
  tips.forEach((tp, i) => { if (i % 2 === 0 || r() < 0.35) clumps.push({ c: tp.clone(), rad: 0.35 + r() * 0.35 }); });
  const extra = Math.max(6, Math.round(14 * detail));
  for (let i = 0; i < extra; i++) {
    const u = r() * 2 - 1, a = r() * Math.PI * 2, rr = 0.45 + r() * 0.5;
    const c = new THREE.Vector3(Math.sqrt(1 - u * u) * Math.cos(a) * rx * rr, u * ry * rr * 0.85, Math.sqrt(1 - u * u) * Math.sin(a) * rz * rr).add(crownC);
    // heavier on the leaning side; leave gaps on the other
    if (c.clone().sub(crownC).dot(lean) < 0 && r() < 0.3) continue;
    c.addScaledVector(lean, 0.6 * rr);
    clumps.push({ c, rad: (0.32 + r() * 0.25) * Math.min(rx, ry) });
  }
  for (let i = 0; i < cardN; i++) {
    let p;
    const cl = clumps.length ? clumps[Math.floor(r() * clumps.length)] : { c: crownC, rad: rx };
    {
      // denser toward the clump surface → leafy masses with soft lumpy outlines
      const u = r() * 2 - 1, a = r() * Math.PI * 2, rr = Math.pow(r(), 0.5) * cl.rad;
      p = new THREE.Vector3(Math.sqrt(1 - u * u) * Math.cos(a) * rr, u * rr * 0.75, Math.sqrt(1 - u * u) * Math.sin(a) * rr).add(cl.c);
      if (K.droop) p.y -= Math.max(0, Math.hypot(p.x, p.z) - 1) * 0.9 + r() * 0.4;
    }
    const s = K.card * (0.75 + r() * 0.5);
    const sy = K.droop ? s * 1.8 : s;
    // random orientation, biased to face outward (fuller silhouettes)
    const out = tmp.copy(p).sub(crownC).setY((p.y - crownC.y) * 0.4).normalize();
    const n = out.clone().add(new THREE.Vector3(r() - 0.5, r() - 0.5, r() - 0.5).multiplyScalar(1.4)).normalize();
    const t1 = new THREE.Vector3(0, 1, 0).cross(n); if (t1.lengthSq() < 1e-4) t1.set(1, 0, 0); t1.normalize();
    const t2 = new THREE.Vector3().crossVectors(n, t1).normalize();
    const rot = r() * Math.PI * 2, c = Math.cos(rot), sn = Math.sin(rot);
    const ax = t1.clone().multiplyScalar(c).addScaledVector(t2, sn), ay = t2.clone().multiplyScalar(c).addScaledVector(t1, -sn);
    if (K.droop) { ax.copy(t1); ay.set(0, 1, 0); }
    // fake ambient occlusion: darker inside & underneath, lighter on top/outside
    const dist = p.clone().sub(crownC);
    const shade = Math.min(1.15, 0.5 + 0.35 * (dist.length() / Math.max(rx, ry)) + 0.25 * (dist.y / ry));
    const start = leaves.pos.length / 3;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([qx, qy]) => {
      const v = p.clone().addScaledVector(ax, qx * s * 0.5).addScaledVector(ay, qy * sy * 0.5);
      leaves.pos.push(v.x, v.y, v.z); leaves.uv.push((qx + 1) / 2, (qy + 1) / 2);
      leaves.col.push(shade, shade, shade);
    });
    leaves.idx.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  const mk = (o, withUv) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(o.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(o.col, 3));
    if (withUv) g.setAttribute('uv', new THREE.Float32BufferAttribute(o.uv, 2));
    g.setIndex(o.idx); g.computeVertexNormals(); g.computeBoundingSphere();
    return g;
  };
  const lg = mk(leaves, true);
  // leaf cards: normals pointing away from the crown centre → soft, volumetric shading
  const np = lg.attributes.position, nn = lg.attributes.normal;
  for (let i = 0; i < np.count; i++) { tmp.set(np.getX(i), np.getY(i) - K.crownY * 0.9, np.getZ(i)).normalize(); nn.setXYZ(i, tmp.x, tmp.y * 0.8 + 0.2, tmp.z); }
  return { wood: mk(wood, false), leaves: lg, tex: K.tex };
}

/** Instanced forest from templates. placements: [{kind, x, y, z, s, rot, tint}] */
export function makeForest(placements, textures, { detail = 1, fog = true, aa = false } = {}) {
  const group = new THREE.Group();
  const kinds = [...new Set(placements.map(p => p.kind))];
  const woodMat = new THREE.MeshLambertMaterial({ vertexColors: true, fog });
  const leafMats = {};
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  kinds.forEach((kind, ki) => {
    const list = placements.filter(pl => pl.kind === kind);
    // three templates per kind so silhouettes don't repeat
    for (let v = 0; v < 3; v++) {
      const sub = list.filter((_, i) => i % 3 === v);
      if (!sub.length) continue;
      const t = buildTree(kind, 100 + ki * 17 + v * 5, detail);
      const tex = textures[t.tex];
      leafMats[t.tex] = leafMats[t.tex] || new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.42, alphaToCoverage: aa, side: THREE.DoubleSide, vertexColors: true, fog });
      const wood = new THREE.InstancedMesh(t.wood, woodMat, sub.length);
      const leaves = new THREE.InstancedMesh(t.leaves, leafMats[t.tex], sub.length);
      sub.forEach((pl, i) => {
        q.setFromEuler(new THREE.Euler(0, pl.rot, 0)); s.set(pl.s * (0.9 + (i % 3) * 0.08), pl.s * (pl.sy || 1), pl.s); p.set(pl.x, pl.y, pl.z);
        m.compose(p, q, s); wood.setMatrixAt(i, m); leaves.setMatrixAt(i, m);
        leaves.setColorAt(i, c.setRGB(pl.tint?.[0] ?? 1, pl.tint?.[1] ?? 1, pl.tint?.[2] ?? 1));
      });
      wood.computeBoundingSphere(); leaves.computeBoundingSphere();
      group.add(wood, leaves);
    }
  });
  return group;
}

/* ==========================================================
   MOUNTAINS: soft layered ridges fading into haze
   ========================================================== */
export function makeMountains() {
  const layers = [];
  const group = new THREE.Group();
  [[330, 46, 3, 0.15], [270, 32, 9, 0.45], [215, 18, 21, 0.75]].forEach(([R, Hm, seed, k], li) => {
    const N = 240, pos = [], hAttr = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * Math.PI * 2;
      const x0 = Math.cos(a) * 3 + seed, y0 = Math.sin(a) * 3 + seed;
      // ridged noise → peaks and saddles instead of blobs
      const ridge = 1 - Math.abs(vnoise(x0 * 1.3, y0 * 1.3) * 2 - 1);
      const hgt = 4 + Hm * (0.55 * Math.pow(ridge, 2) + 0.45 * fbm(x0 * 0.9, y0 * 0.9));
      const x = Math.cos(a) * R, z = Math.sin(a) * R - 20;
      pos.push(x, -4, z, x, hgt, z); hAttr.push(0, 1);
      if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aH', new THREE.Float32BufferAttribute(hAttr, 1));
    g.setIndex(idx);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uRidge: { value: new THREE.Color() }, uHaze: { value: new THREE.Color() } },
      side: THREE.DoubleSide, fog: false,
      vertexShader: 'attribute float aH; varying float vH; void main(){ vH = aH; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 uRidge, uHaze; varying float vH;
        void main(){ vec3 c = mix(uHaze, uRidge, smoothstep(0.0, 0.85, vH)); gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }`,
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.renderOrder = -5 + li; mesh.userData.k = k;
    group.add(mesh); layers.push(mesh);
  });
  return {
    group,
    /** atmospheric perspective: farther layers are paler and bluer */
    update(m) {
      layers.forEach(l => {
        const k = l.userData.k;
        l.material.uniforms.uHaze.value.copy(m.fog).lerp(m.horizon, 0.5);
        l.material.uniforms.uRidge.value.copy(m.horizon).lerp(m.top, 0.25 + 0.2 * k).lerp(m.hemiGround, k * 0.45).multiplyScalar(1 - k * 0.22);
      });
    },
  };
}

/* ==========================================================
   PATH STONES: irregular, slightly domed, mossy edges
   ========================================================== */
function stoneGeometry(seed) {
  const r = seeded(seed);
  const K = 24, ph = r() * 10;
  const pos = [0, 1, 0], col = [1, 1, 1], uv = [0.5, 0.5];
  const radius = [];
  for (let k = 0; k < K; k++) {
    const a = (k / K) * Math.PI * 2;
    radius.push(0.82 + 0.22 * Math.sin(a * 2 + ph) * 0.6 + 0.1 * Math.sin(a * 5 + ph * 3) * 0.6 + 0.12 * Math.sin(a * 3 + ph * 2));
  }
  // more rings near the rim → a softly rounded shoulder instead of a hard bevel
  const rings = [[0.45, 0.97, 1.0], [0.72, 0.86, 0.95], [0.9, 0.62, 0.88], [0.99, 0.28, 0.78], [1.04, -0.15, 0.68], [1.02, -1.2, 0.55]]; // [radius×, height, shade]
  rings.forEach(([rk, y, sh]) => {
    for (let k = 0; k < K; k++) {
      const a = (k / K) * Math.PI * 2, rr = radius[k] * rk;
      pos.push(Math.cos(a) * rr, y, Math.sin(a) * rr);
      const moss = rk > 0.9 ? 0.15 + r() * 0.2 : 0;
      col.push(sh * (1 - moss * 0.3), sh * (1 + moss * 0.15), sh * (1 - moss * 0.45));
      uv.push(0.5 + Math.cos(a) * rr * 0.5, 0.5 + Math.sin(a) * rr * 0.5);
    }
  });
  const idx = [];
  for (let k = 0; k < K; k++) idx.push(0, 1 + (k + 1) % K, 1 + k);
  for (let ring = 0; ring < rings.length - 1; ring++) {
    const a0 = 1 + ring * K, b0 = 1 + (ring + 1) * K;
    for (let k = 0; k < K; k++) { const k2 = (k + 1) % K; idx.push(a0 + k, a0 + k2, b0 + k, a0 + k2, b0 + k2, b0 + k); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
function stoneTexture() {
  return canvasTex(256, 256, (g, W, H) => {
    const r = seeded(31);
    const img = g.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const n = fbm(x / 28, y / 28), n2 = vnoise(x / 4, y / 4);
      const v = 150 + n * 80 + (n2 - 0.5) * 26;
      const i = (y * W + x) * 4;
      d[i] = v * 1.02; d[i + 1] = v * 0.98; d[i + 2] = v * 0.9; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    for (let i = 0; i < 500; i++) { g.fillStyle = r() < 0.5 ? 'rgba(60,50,40,.35)' : 'rgba(255,250,240,.35)'; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); }
    g.strokeStyle = 'rgba(50,40,30,.35)'; g.lineWidth = 1.2;
    for (let i = 0; i < 6; i++) { g.beginPath(); let x = r() * W, y = r() * H; g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 50; y += (r() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); }
  });
}
const radial = (inner, outer, size = 128) => canvasTex(size, size, (g, s) => {
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  gr.addColorStop(0, inner); gr.addColorStop(0.55, inner.replace(/[\d.]+\)$/, m => String(parseFloat(m) * 0.45) + ')')); gr.addColorStop(1, outer);
  g.fillStyle = gr; g.fillRect(0, 0, s, s);
});

/**
 * Natural stepping-stone path.
 * returns { group, glowMaterial } – glowMaterial.opacity is driven by the lighting mood
 */
export function makeStonePath(pathX, zStart, zEnd, { shadows = false } = {}) {
  const r = seeded(21);
  const group = new THREE.Group();
  const geos = [0, 1, 2, 3, 4].map(i => stoneGeometry(40 + i * 7));
  const mat = new THREE.MeshStandardMaterial({ map: stoneTexture(), vertexColors: true, roughness: 0.92, metalness: 0 });
  const stones = [];
  let z = zStart;
  while (z > zEnd) {
    const step = 0.5 + r() * 0.32;
    const pair = r() < 0.18;
    const lateral = (r() - 0.5) * 0.36;
    stones.push({ x: pathX(z) + lateral + (pair ? -0.16 : 0), z, s: (pair ? 0.12 : 0.17) + r() * 0.08, e: 0.75 + r() * 0.5, rot: r() * 6.28, g: Math.floor(r() * 5), tint: 0.82 + r() * 0.3, sink: r() * 0.012 });
    if (pair) stones.push({ x: pathX(z) + lateral + 0.2, z: z + (r() - 0.5) * 0.15, s: 0.1 + r() * 0.06, e: 0.8 + r() * 0.4, rot: r() * 6.28, g: Math.floor(r() * 5), tint: 0.85 + r() * 0.25, sink: 0 });
    if (r() < 0.12) stones.push({ x: pathX(z) + (r() < 0.5 ? -1 : 1) * (0.45 + r() * 0.25), z: z + (r() - 0.5) * 0.3, s: 0.05 + r() * 0.05, e: 0.9, rot: r() * 6, g: Math.floor(r() * 5), tint: 0.75 + r() * 0.2, sink: 0 }); // pebbles
    z -= step;
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  geos.forEach((geo, gi) => {
    const list = stones.filter(s => s.g === gi);
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((s, i) => {
      q.setFromEuler(new THREE.Euler((r() - 0.5) * 0.06, s.rot, (r() - 0.5) * 0.06));
      sc.set(s.s * s.e * 1.25, 0.035 + s.s * 0.12, s.s / s.e);
      mesh.setMatrixAt(i, m.compose(p.set(s.x, 0.012 - s.sink, s.z), q, sc));
      mesh.setColorAt(i, c.setRGB(s.tint, s.tint * 0.98, s.tint * 0.93));
    });
    mesh.receiveShadow = shadows; mesh.castShadow = false;
    group.add(mesh);
  });
  // packed soil and short worn grass around each stone, so stones sit in the ground
  const soilPlane = new THREE.PlaneGeometry(1, 1); soilPlane.rotateX(-Math.PI / 2);
  const soilMat = new THREE.MeshLambertMaterial({ map: radial('rgba(92,74,52,0.85)', 'rgba(92,74,52,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const soil = new THREE.InstancedMesh(soilPlane, soilMat, stones.length);
  stones.forEach((s, i) => { q.setFromEuler(new THREE.Euler(0, s.rot + 0.4, 0)); soil.setMatrixAt(i, m.compose(p.set(s.x, 0.003, s.z), q, sc.set(s.s * s.e * 4.2, 1, s.s / s.e * 3.8))); });
  soil.receiveShadow = shadows;
  group.add(soil);
  // soft contact shadows
  const plane = new THREE.PlaneGeometry(1, 1); plane.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({ map: radial('rgba(0,0,0,0.55)', 'rgba(0,0,0,0)'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const sh = new THREE.InstancedMesh(plane, shadowMat, stones.length);
  stones.forEach((s, i) => { q.setFromEuler(new THREE.Euler(0, s.rot, 0)); sh.setMatrixAt(i, m.compose(p.set(s.x, 0.004, s.z), q, sc.set(s.s * s.e * 3.4, 1, s.s / s.e * 3.0))); });
  group.add(sh);
  // gentle glow around a few stones (strongest at dusk and night)
  const glowMat = new THREE.MeshBasicMaterial({ map: radial('rgba(255,214,150,1)', 'rgba(255,214,150,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const lit = stones.filter((s, i) => s.s > 0.12 && i % 7 === 3);
  const gl = new THREE.InstancedMesh(plane, glowMat, lit.length);
  lit.forEach((s, i) => gl.setMatrixAt(i, m.compose(p.set(s.x, 0.03, s.z), q.identity(), sc.set(1.3, 1, 1.3))));
  group.add(gl);
  return { group, glowMaterial: glowMat, count: stones.length };
}

/* ==========================================================
   GROUND: tiled detail texture (multiplied with vertex colours)
   ========================================================== */
export function groundDetailTexture() {
  const t = canvasTex(512, 512, (g, W, H) => {
    const img = g.createImageData(W, H), d = img.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      // tileable noise: sample on a torus
      const ax = (x / W) * Math.PI * 2, ay = (y / H) * Math.PI * 2;
      const n = fbm(3 + Math.cos(ax) * 2.2, 3 + Math.sin(ax) * 2.2 + Math.cos(ay) * 2.2) * 0.6 + vnoise(x / 3, y / 3) * 0.4;
      const v = 190 + n * 65;
      const i = (y * W + x) * 4;
      d[i] = v * 0.97; d[i + 1] = v; d[i + 2] = v * 0.9; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const r = seeded(5);
    for (let i = 0; i < 2600; i++) { g.strokeStyle = r() < 0.6 ? 'rgba(40,60,20,.22)' : 'rgba(255,255,230,.18)'; g.lineWidth = 1; const x = r() * W, y = r() * H, a = r() * 6.28, l = 3 + r() * 7; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/* ==========================================================
   WILDFLOWERS: tiny meadow flowers between the grass
   ========================================================== */
export function wildflowerGeometry() {
  const pos = [], col = [], idx = [];
  const green = new THREE.Color('#4f7d36'), white = new THREE.Color('#ffffff'), heart = new THREE.Color('#f2cf5a');
  // stem (thin quad cross)
  [[0, 0], [Math.PI / 2, 0]].forEach(([a]) => {
    const s = pos.length / 3, w = 0.004;
    const cx = Math.cos(a) * w, cz = Math.sin(a) * w;
    pos.push(-cx, 0, -cz, cx, 0, cz, cx, 0.22, cz, -cx, 0.22, -cz);
    for (let i = 0; i < 4; i++) col.push(green.r, green.g, green.b);
    idx.push(s, s + 1, s + 2, s, s + 2, s + 3);
  });
  // five petals around a centre, tilted slightly upward
  const c0 = pos.length / 3;
  pos.push(0, 0.225, 0); col.push(heart.r, heart.g, heart.b);
  for (let k = 0; k <= 10; k++) {
    const a = (k / 10) * Math.PI * 2, rr = (k % 2 ? 0.028 : 0.04);
    pos.push(Math.cos(a) * rr, 0.22 + rr * 0.25, Math.sin(a) * rr); col.push(white.r, white.g, white.b);
    if (k < 10) idx.push(c0, c0 + 1 + k, c0 + 2 + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

/* ==========================================================
   LIGHT SHAFTS: soft beams that lean away from a low sun
   ========================================================== */
export function makeLightShafts(count = 6) {
  const group = new THREE.Group();
  const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, 0.5, 0);
  const beams = [];
  const r = seeded(77);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color() }, uI: { value: 0 }, uT: { value: 0 }, uSeed: { value: r() * 10 } },
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: `uniform vec3 uColor; uniform float uI, uT, uSeed; varying vec2 vUv;
        void main(){
          float across = 1.0 - smoothstep(0.08, 0.5, abs(vUv.x - 0.5));
          float along = smoothstep(0.0, 0.12, vUv.y) * pow(1.0 - vUv.y, 1.6);
          float flick = 0.75 + 0.25 * sin(uT * 0.25 + uSeed * 3.0 + vUv.y * 4.0);
          gl_FragColor = vec4(uColor, across * along * flick * uI);
        }`,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.userData = { off: new THREE.Vector3((r() - 0.5) * 26, 0, 10 + r() * 24), w: 1.6 + r() * 3.4, len: 34 + r() * 20, phase: r() * 6 };
    group.add(mesh); beams.push(mesh);
  }
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(), base = new THREE.Vector3(), toCam = new THREE.Vector3(), mtx = new THREE.Matrix4();
  return {
    group,
    update(camera, lookDir, sunDir, color, intensity, t) {
      group.visible = intensity > 0.002;
      if (!group.visible) return;
      // beams are planted in the half of the scene in front of the camera, toward the sun
      const fwd = new THREE.Vector3(lookDir.x, 0, lookDir.z).normalize();
      const side = new THREE.Vector3(-fwd.z, 0, fwd.x);
      const sunFlat = new THREE.Vector3(sunDir.x, 0, sunDir.z).normalize();
      beams.forEach(b => {
        const u = b.userData;
        base.copy(camera.position).addScaledVector(fwd, u.off.z).addScaledVector(side, u.off.x).addScaledVector(sunFlat, 6);
        base.y = 0;
        Y.copy(sunDir).normalize();
        toCam.subVectors(camera.position, base);
        Z.copy(toCam).addScaledVector(Y, -toCam.dot(Y)).normalize();
        X.crossVectors(Y, Z).normalize();
        mtx.makeBasis(X.multiplyScalar(u.w), Y.clone().multiplyScalar(u.len), Z).setPosition(base);
        b.matrixAutoUpdate = false; b.matrix.copy(mtx); b.matrixWorldNeedsUpdate = true;
        b.material.uniforms.uColor.value.copy(color);
        b.material.uniforms.uI.value = intensity * (0.6 + 0.4 * Math.sin(t * 0.1 + u.phase));
        b.material.uniforms.uT.value = t;
      });
    },
  };
}

/* ==========================================================
   CLIMBING-ROSE BLOSSOM + LEAF (for the garden arch)
   ========================================================== */
export function blossomGeometry() {
  const pos = [], col = [], idx = [];
  const outer = new THREE.Color('#ffffff'), inner = new THREE.Color('#e7a3b9'), heart = new THREE.Color('#f2cf6a');
  const c0 = 0; pos.push(0, 0.012, 0); col.push(heart.r, heart.g, heart.b);
  // two cupped layers of five petals
  [[1, 0, 0.012], [0.62, 0.6, 0.022]].forEach(([sc, rot, lift], layer) => {
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + rot;
      const base = pos.length / 3;
      const pts = [[0, 0], [0.5, 0.42], [1, 0.32], [1.05, 0], [1, -0.32], [0.5, -0.42]];
      pts.forEach(([u, v]) => {
        const r = u * 0.05 * sc, w = v * 0.05 * sc;
        const x = Math.cos(a) * r - Math.sin(a) * w, z = Math.sin(a) * r + Math.cos(a) * w;
        pos.push(x, lift + u * u * 0.018 * sc, z);
        const c = inner.clone().lerp(outer, u * (layer ? 0.6 : 1));
        col.push(c.r, c.g, c.b);
      });
      for (let i = 1; i < 5; i++) idx.push(base, base + i, base + i + 1);
      idx.push(base, base + 5, base + 1);
      if (layer) idx.push(c0, base, base + 1);   // inner layer is lifted; the outer layer's root sits exactly on the centre (zero-area)
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
export function smallLeafGeometry() {
  const g = new THREE.CircleGeometry(0.05, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, x * 0.55, y, -(x * x) * 2.2); }
  g.rotateX(-Math.PI / 2.6); g.computeVertexNormals();
  return g;
}
