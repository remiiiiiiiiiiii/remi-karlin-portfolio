// Geometry, surfaces, wear and printing for the Lumix model (lumix-body.js, lumix-lens.js).
// All sizes are mm. x to the right seen from the front (grip at -x), y up, z forward.
import { THREE, clamp, rng } from './kit.js';

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, D2R = PI / 180;
export const basis = (x, y, z) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));

// ---------------------------------------------------------------- outlines and lofts
/** Closed outline [[a, b, radius], ...] sampled with true circular corners. As many corners always give as many points. */
export function ring(corners, arc = 7, straight = 4) {
  const out = [], n = corners.length, C = corners.map((c, i) => {
    const p = corners[(i + n - 1) % n], q = corners[(i + 1) % n];
    const ux = p[0] - c[0], uy = p[1] - c[1], wx = q[0] - c[0], wy = q[1] - c[1], lu = Math.hypot(ux, uy), lw = Math.hypot(wx, wy);
    const u = [ux / lu, uy / lu], w = [wx / lw, wy / lw], half = Math.max(.02, Math.acos(clamp(u[0] * w[0] + u[1] * w[1], -1, 1)) / 2);
    const t = Math.min((c[2] ?? 1) / Math.tan(half), lu * .5, lw * .5), r = t * Math.tan(half), p0 = [c[0] + u[0] * t, c[1] + u[1] * t], p1 = [c[0] + w[0] * t, c[1] + w[1] * t];
    let bx = u[0] + w[0], by = u[1] + w[1]; const lb = Math.hypot(bx, by);
    if (lb < 1e-4 || t < 1e-4) return { p0, p1, o: null };
    const d = r / Math.sin(half), o = [c[0] + bx / lb * d, c[1] + by / lb * d];
    let a0 = Math.atan2(p0[1] - o[1], p0[0] - o[0]), a1 = Math.atan2(p1[1] - o[1], p1[0] - o[0]), da = a1 - a0;
    while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI;
    return { p0, p1, o, r, a0, da };
  });
  for (let i = 0; i < n; i++) {
    const c = C[i], nx = C[(i + 1) % n];
    for (let k = 0; k <= arc; k++) out.push(c.o ? [c.o[0] + Math.cos(c.a0 + c.da * k / arc) * c.r, c.o[1] + Math.sin(c.a0 + c.da * k / arc) * c.r] : [c.p0[0], c.p0[1]]);
    for (let k = 1; k < straight; k++) out.push([c.p1[0] + (nx.p0[0] - c.p1[0]) * k / straight, c.p1[1] + (nx.p0[1] - c.p1[1]) * k / straight]);
  }
  return out;
}
/** The outline pulled inwards by d. */
export function inset(pts, d) {
  const n = pts.length; let area = 0; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1] }
  const s = area > 0 ? 1 : -1, far = (i, p, dir) => { let j = 1; while (j < n && Math.hypot(pts[(i + dir * j + n) % n][0] - p[0], pts[(i + dir * j + n) % n][1] - p[1]) < 1e-4) j++; return pts[(i + dir * j + n) % n] };
  return pts.map((p, i) => { const a = far(i, p, -1), b = far(i, p, 1), tx = b[0] - a[0], ty = b[1] - a[1], l = Math.hypot(tx, ty) || 1; return [p[0] - s * ty / l * d, p[1] + s * tx / l * d] });
}
/** Skin over a list of rings of [x,y,z] points (all the same length), closed by flat caps. */
export function loft(rings, { cap0 = true, cap1 = true, max = 1e9, deg = 50 } = {}) {
  const tri = [], n = rings[0].length;
  for (let r = 0; r + 1 < rings.length; r++) for (let i = 0; i < n; i++) { const a = rings[r][i], b = rings[r][(i + 1) % n], c = rings[r + 1][(i + 1) % n], d = rings[r + 1][i]; tri.push([a, b, c], [a, c, d]) }
  const flats = [];
  const cap = (ringPts, flip) => {
    const c = [0, 1, 2].map(k => ringPts.reduce((s, p) => s + p[k], 0) / n);
    let nx = 0, ny = 0, nz = 0; for (let i = 0; i < n; i++) { const a = ringPts[i], b = ringPts[(i + 1) % n]; nx += (a[1] - c[1]) * (b[2] - c[2]) - (a[2] - c[2]) * (b[1] - c[1]); ny += (a[2] - c[2]) * (b[0] - c[0]) - (a[0] - c[0]) * (b[2] - c[2]); nz += (a[0] - c[0]) * (b[1] - c[1]) - (a[1] - c[1]) * (b[0] - c[0]) }
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), [u, v] = ax > ay && ax > az ? [1, 2] : ay > az ? [2, 0] : [0, 1];
    const ids = [], flat = []; for (const p of ringPts) { const q = new THREE.Vector2(p[u], p[v]); if (!flat.length || flat[flat.length - 1].distanceTo(q) > 1e-3) { flat.push(q); ids.push(p) } }
    if (flat.length > 2 && flat[0].distanceTo(flat[flat.length - 1]) < 1e-3) { flat.pop(); ids.pop() }
    let area = 0; flat.forEach((a, i) => { const b = flat[(i + 1) % flat.length]; area += a.x * b.y - b.x * a.y });
    const want = (area > 0) !== flip;
    const split = (t, depth) => {
      const L = [0, 1, 2].map(i => Math.hypot(t[i][0] - t[(i + 1) % 3][0], t[i][1] - t[(i + 1) % 3][1], t[i][2] - t[(i + 1) % 3][2])), i = L.indexOf(Math.max(...L));
      if (L[i] <= max || depth > 9) { tri.push(t); return }
      const a = t[i], b = t[(i + 1) % 3], o = t[(i + 2) % 3], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; split([a, m, o], depth + 1); split([m, b, o], depth + 1);
    };
    for (const [a, b, d] of THREE.ShapeUtils.triangulateShape(flat.slice(), [])) { const turned = (flat[b].x - flat[a].x) * (flat[d].y - flat[a].y) - (flat[b].y - flat[a].y) * (flat[d].x - flat[a].x); split((turned > 0) === want ? [ids[a], ids[b], ids[d]] : [ids[a], ids[d], ids[b]], 0) }
  };
  const walls = tri.length;
  if (cap0) cap(rings[0], true); if (cap1) cap(rings[rings.length - 1], false);
  let vol = 0; for (const [a, b, c] of tri) vol += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
  const pos = new Float32Array(tri.length * 9); let o = 0;
  for (const t of tri) for (const p of vol < 0 ? [t[0], t[2], t[1]] : t) { pos[o++] = p[0]; pos[o++] = p[1]; pos[o++] = p[2] }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); return crease(g, deg, max >= 1e9 ? walls : tri.length, walls);
}
/** An outline pushed from t0 to t1 with round edges of radius r0 and r1. map(a, b, t) gives the point in the camera. */
export function puff(outline, t0, t1, map, { r0 = 1, r1 = 1, steps = 4, arc = 7, straight = 4, max = 1e9, deg = 50, mid = 0, shape } = {}) {
  const base = ring(outline, arc, straight), levels = [];
  const at = (d, t) => levels.push((d > 1e-4 ? inset(base, d) : base).map(([a, b]) => map(...(shape ? shape(a, b, t) : [a, b]), t)));
  for (let i = 0; i <= (r0 ? steps : 0); i++) { const f = i / steps * PI / 2; at(r0 * (1 - Math.sin(f)), r0 ? t0 + r0 * (1 - Math.cos(f)) : t0) }
  for (let i = 1; i <= mid; i++) at(0, t0 + r0 + (t1 - r1 - t0 - r0) * i / (mid + 1));
  for (let i = 0; i <= (r1 ? steps : 0); i++) { const f = i / steps * PI / 2; at(r1 * (1 - Math.cos(f)), r1 ? t1 - r1 + r1 * Math.sin(f) : t1) }
  return loft(levels, { max, deg });
}
export const alongX = (a, b, t) => [t, b, a], alongY = (a, b, t) => [a, t, b], alongZ = (a, b, t) => [a, b, t];
export const rect = (w, h, r, x = 0, y = 0) => [[x - w / 2, y - h / 2, r], [x + w / 2, y - h / 2, r], [x + w / 2, y + h / 2, r], [x - w / 2, y + h / 2, r]];

/** Smooth normals across soft angles only, so round edges read as round and real corners stay crisp. Wants non-indexed
 *  triangles. It also marks the tight round edges (attribute "edge", 0..1): that is where paint wears. */
export function crease(g, deg = 50, flatFrom = 1e9, capFrom = 1e9) {
  const p = g.attributes.position.array, n = p.length / 3, nf = n / 3, fn = new Float32Array(nf * 3), fu = new Float32Array(nf * 3), alt = new Float32Array(nf), at = new Map(), key = new Array(n), lim = Math.cos(deg * D2R);
  for (let f = 0; f < nf; f++) {
    const o = f * 9, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, l = Math.hypot(cx, cy, cz);
    fn[f * 3] = cx; fn[f * 3 + 1] = cy; fn[f * 3 + 2] = cz; if (l > 1e-9) { fu[f * 3] = cx / l; fu[f * 3 + 1] = cy / l; fu[f * 3 + 2] = cz / l }
    alt[f] = l / Math.max(1e-6, Math.hypot(ax, ay, az), Math.hypot(bx, by, bz), Math.hypot(bx - ax, by - ay, bz - az));
    for (let k = 0; k < 3; k++) { const i = f * 3 + k, q = (Math.round(p[i * 3] * 200) + 20000) * 1600000000 + (Math.round(p[i * 3 + 1] * 200) + 20000) * 40000 + Math.round(p[i * 3 + 2] * 200) + 20000; key[i] = q; const l2 = at.get(q); l2 ? l2.push(f) : at.set(q, [f]) }
  }
  const out = new Float32Array(n * 3), edge = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const o = (i / 3 | 0) * 3; let x = 0, y = 0, z = 0, low = 1, thin = 1e9;
    for (const f of at.get(key[i])) { const d = fu[f * 3] * fu[o] + fu[f * 3 + 1] * fu[o + 1] + fu[f * 3 + 2] * fu[o + 2]; if (d > lim) { x += fn[f * 3]; y += fn[f * 3 + 1]; z += fn[f * 3 + 2] } if (alt[f] > .02) { if (d < low && d > -.2) low = d; thin = Math.min(thin, alt[f]) } }
    if (i / 3 >= flatFrom) x = y = z = 0;
    let l = Math.hypot(x, y, z); if (!l) { x = fu[o]; y = fu[o + 1]; z = fu[o + 2]; l = 1 } out[i * 3] = x / l; out[i * 3 + 1] = y / l; out[i * 3 + 2] = z / l;
    const th = Math.acos(clamp(low, -1, 1)); edge[i] = th > .12 && i / 3 < capFrom && alt[i / 3 | 0] < 1.7 ? clamp((3.6 - thin / th) / 2) : 0; // only on the round itself, never bleeding over a flat face
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3)); g.setAttribute('edge', new THREE.BufferAttribute(edge, 1)); return g;
}
/** UVs in mm, projected along whichever axis each triangle faces. The surface maps repeat on them. */
export function boxUV(g) {
  const p = g.attributes.position.array, n = p.length / 3, uv = new Float32Array(n * 2);
  for (let f = 0; f < n; f += 3) {
    const o = f * 3, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2], x = Math.abs(ay * bz - az * by), y = Math.abs(az * bx - ax * bz), z = Math.abs(ax * by - ay * bx), [u, v] = x > y && x > z ? [2, 1] : y > z ? [0, 2] : [0, 1];
    for (let k = 0; k < 3; k++) { uv[(f + k) * 2] = p[(f + k) * 3 + u]; uv[(f + k) * 2 + 1] = p[(f + k) * 3 + v] }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
/** A turned part about z with creased normals. pts = [[radius, z], ...]; going out along +z faces away from the axis. */
export function turn(pts, n = 72, deg = 40) {
  const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), n).toNonIndexed(); g.rotateX(PI / 2);
  return crease(g, deg);
}
/** A knurled or ribbed drum about z. kind 'diamond' cuts crossing grooves, 'rib' straight ones. */
export function grooved(r, z0, z1, teeth, depth, kind = 'rib', rows = 4, chamfer = .5) {
  const pos = [], nu = teeth * 4;
  if (kind === 'rib') {
    const at = (i, z, c) => { const a = i / nu * PI * 2, q = r - ((i % 4) < 2 ? 0 : depth) - c; return [Math.cos(a) * q, Math.sin(a) * q, z] };
    const zs = [[z0, chamfer], [z0 + chamfer, 0], [z1 - chamfer, 0], [z1, chamfer]];
    for (let i = 0; i < nu; i++) for (let j = 0; j < 3; j++) { const a = at(i, ...zs[j]), b = at(i + 1, ...zs[j]), c = at(i + 1, ...zs[j + 1]), d = at(i, ...zs[j + 1]); pos.push(...a, ...b, ...c, ...a, ...c, ...d) }
  } else {
    const nv = rows * 4, tri = x => Math.abs((x % 4 + 4) % 4 - 2) / 2;          // 1 at 0, 0 at 2
    const at = (i, j) => { const a = i / nu * PI * 2, h = Math.min(tri(i + j), tri(i - j)), e = j === 0 || j === nv ? chamfer : 0, q = r - depth * (1 - h) - e; return [Math.cos(a) * q, Math.sin(a) * q, z0 + (z1 - z0) * j / nv] };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = at(i, j), b = at(i + 1, j), c = at(i + 1, j + 1), d = at(i, j + 1); if ((i + j) & 1) pos.push(...a, ...b, ...d, ...b, ...c, ...d); else pos.push(...a, ...b, ...c, ...a, ...c, ...d) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return crease(g, kind === 'rib' ? 30 : 20);
}

// ---------------------------------------------------------------- surfaces
function tex(c, tile) { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; if (tile) t.repeat.set(1 / tile, 1 / tile); return t }
function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c }
/** Tileable normal map from a height field h(x, y) in pixels of relief. */
function normals(n, h) {
  const c = canvas(n), g = c.getContext('2d'), d = g.createImageData(n, n), m = n - 1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = (h[y * n + ((x + 1) & m)] - h[y * n + ((x - 1) & m)]) / 2, dy = (h[((y - 1) & m) * n + x] - h[((y + 1) & m) * n + x]) / 2, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
    d.data[i] = 128 - dx / l * 127; d.data[i + 1] = 128 - dy / l * 127; d.data[i + 2] = 128 + 127 / l; d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); return c;
}
/** Smooth tileable noise, `cells` blobs across n pixels, 0..1. */
function noise(n, cells, seed) {
  const r = rng(seed), G = Float32Array.from({ length: cells * cells }, r), out = new Float32Array(n * n), s = cells / n;
  for (let y = 0; y < n; y++) { const fy = y * s, y0 = fy | 0, ty = fy - y0, vy = ty * ty * (3 - 2 * ty), a = y0 % cells * cells, b = (y0 + 1) % cells * cells; for (let x = 0; x < n; x++) { const fx = x * s, x0 = fx | 0, tx = fx - x0, vx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % cells, x2 = x0 % cells; const top = G[a + x2] + (G[a + x1] - G[a + x2]) * vx, bot = G[b + x2] + (G[b + x1] - G[b + x2]) * vx; out[y * n + x] = top + (bot - top) * vy } }
  return out;
}
/** Pebbled grip rubber: irregular rounded grains with narrow valleys. */
function pebbles(n, across, seed) {
  const r = rng(seed), size = n / across, P = []; for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) P.push([(i + .08 + r() * .84) * size, (j + .08 + r() * .84) * size, .55 + r() * .45]);
  const h = new Float32Array(n * n), wx = noise(n, 40, seed + 1), wy = noise(n, 40, seed + 2);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = y * n + x, px = (x + (wx[k] - .5) * size * .7 + n) % n, py = (y + (wy[k] - .5) * size * .7 + n) % n, ci = px / size | 0, cj = py / size | 0; let a = 1e9, b = 1e9, q = 1;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = (ci + di + across) % across, j = (cj + dj + across) % across, c = P[j * across + i]; const ex = px - c[0] - (ci + di - i) * size, ey = py - c[1] - (cj + dj - j) * size, e = ex * ex + ey * ey; if (e < a) { b = a; a = e; q = c[2] } else if (e < b) b = e }
    const v = clamp((Math.sqrt(b) - Math.sqrt(a)) / (size * .5)); h[k] = Math.sqrt(v * (2 - v)) * q * size * .2;
  }
  return h;
}
/** Roughness that varies: smudges, a fine speckle and hairline scratches, which only show in the reflections. */
function smudge(n, seed, lo, hi, hairs = 90) {
  const a = noise(n, 5, seed), b = noise(n, 17, seed + 1), c = noise(n, 320, seed + 2), cv = canvas(n), g = cv.getContext('2d'), d = g.createImageData(n, n), r = rng(seed + 3);
  for (let k = 0; k < n * n; k++) { const v = clamp((a[k] * .55 + b[k] * .3 + c[k] * .15 - .25) * 2), x = 255 * (lo + (hi - lo) * v); d.data[k * 4] = d.data[k * 4 + 1] = d.data[k * 4 + 2] = x; d.data[k * 4 + 3] = 255 }
  g.putImageData(d, 0, 0); g.lineCap = 'round';
  for (let i = 0; i < hairs; i++) { const x = r() * n, y = r() * n, t = r() * PI * 2, len = 8 + r() * r() * n * .16; g.strokeStyle = r() < .6 ? `rgba(70,70,70,${.35 + r() * .5})` : `rgba(255,255,255,${.3 + r() * .4})`; g.lineWidth = .6 + r() * .8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(t) * len * .5 + (r() - .5) * len * .25, y + Math.sin(t) * len * .5 + (r() - .5) * len * .25, x + Math.cos(t) * len, y + Math.sin(t) * len); g.stroke() }
  return cv;
}

/* Wear that is placed in the camera itself, so it never repeats or mirrors: paler paint on tight edges (more of it where
   hands and bags touch), rubber polished where fingers sit, soft handling marks in the reflections, a few specks of dust. */
const HANDLED = [ // x, y, z, radius: edges that get touched
  [-12, 45, 18, 20], [27, 40, -2, 17], [-8, 47, -30, 13], [13, 50, -40, 14], [-72, -49, 24, 22], [-70, -49, -36, 18], [58, -48, 10, 17],
  [-72, 21, -34, 16], [60, 22, -34, 14], [-60, 24, 33, 14], [-24, 34, -13, 12], [52, 35, -10, 9], [-74, -18, -36, 22], [-8, -44, 100, 17], [42, -2, 99, 9],
  [-14, 28, 117, 17], [50, 6, 116, 15], [2, -56, 118, 18], [-32, -36, 116, 14]]; // the last row is the filter
const POLISHED = [[-52, -6, 36, 20], [-60, -30, 33, 15], [-66, -14, -40, 17], [-55, -34, -41, 12], [-70, 4, 22, 13]];
const vec4s = list => list.map(a => new THREE.Vector4(...a));
function worn(m, { edge = 1, tone = 0x6f6c66, polish = 0, smear = 1, dust = 1 } = {}) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { wEdge: { value: edge }, wTone: { value: new THREE.Color(tone) }, wPolish: { value: polish }, wSmear: { value: smear }, wDust: { value: dust }, wHand: { value: vec4s(HANDLED) }, wTouch: { value: vec4s(POLISHED) } });
    sh.vertexShader = 'attribute float edge; varying float vEdge; varying vec3 vMm;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vEdge = edge; vMm = position;');
    sh.fragmentShader = `varying float vEdge; varying vec3 vMm; uniform float wEdge, wPolish, wSmear, wDust; uniform vec3 wTone; uniform vec4 wHand[${HANDLED.length}], wTouch[${POLISHED.length}];
      float wH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      float wN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(wH(i), wH(i + vec3(1,0,0)), f.x), mix(wH(i + vec3(0,1,0)), wH(i + vec3(1,1,0)), f.x), f.y), mix(mix(wH(i + vec3(0,0,1)), wH(i + vec3(1,0,1)), f.x), mix(wH(i + vec3(0,1,1)), wH(i + vec3(1,1,1)), f.x), f.y), f.z); }
      float wRub, wSpk;\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float hand = 0.; for (int i = 0; i < ${HANDLED.length}; i++) hand = max(hand, 1. - smoothstep(.45, 1., distance(vMm, wHand[i].xyz) / wHand[i].w));
        float patchy = wN(vMm * .23) * .65 + wN(vMm * .9) * .35;
        float flecks = smoothstep(.5, .8, wN(vMm * 2.6) * .6 + wN(vMm * 7.) * .4);
        wRub = wEdge * smoothstep(.15, .7, vEdge) * clamp(smoothstep(.66 - .26 * hand, .92 - .24 * hand, patchy) * (.4 + .6 * flecks) + hand * flecks * .35, 0., 1.);
        wSpk = wDust * step(.9965, wH(floor(vMm * 2.3))) * step(.45, wN(vMm * .11)) * (1. - smoothstep(.18, .42, length(fract(vMm * 2.3) - .5)));
        diffuseColor.rgb = mix(diffuseColor.rgb, wTone, wRub * .7);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.3, .28, .25), wSpk * .8);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float touch = 0.; for (int i = 0; i < ${POLISHED.length}; i++) touch = max(touch, 1. - smoothstep(.2, 1., distance(vMm, wTouch[i].xyz) / wTouch[i].w));
        roughnessFactor *= 1. + wSmear * ((wN(vMm * .075) - .5) * .42 + (wN(vMm * .31) - .5) * .2);
        roughnessFactor -= wPolish * touch * (.55 + .45 * wN(vMm * .5)) * .24;
        roughnessFactor = mix(roughnessFactor, .3, wRub); roughnessFactor = clamp(roughnessFactor + wSpk, .05, 1.);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n metalnessFactor = mix(metalnessFactor, .75, wRub);');
  };
  m.customProgramCacheKey = () => 'worn'; return m;
}

/** What the glass mirrors: a dim room with a paned window, a small warm lamp and the pale page below. */
export function glassRoom(renderer) {
  const w = 1024, h = 512, d = new Float32Array(w * h * 4), V3 = (x, y, z) => new THREE.Vector3(x, y, z).normalize();
  const lamps = [ // direction, half width, half height, level, colour, panes
    [V3(-.74, .2, .64), .18, .21, 5, [.95, .98, 1], 1], [V3(-.3, -.17, .94), .035, .05, 9, [1, .9, .74], 0], [V3(-.93, -.22, .3), .07, .34, 4, [1, 1, 1], 0], [V3(-.62, -.5, .6), .09, .05, 3.5, [.9, .94, 1], 0],
    [V3(.5, .6, .62), .22, .09, 3, [1, 1, 1], 0], [V3(.75, -.05, .66), .06, .28, 3.5, [.85, .92, 1], 0], [V3(.5, -.36, .79), .08, .06, 4, [1, .93, .82], 0]
  ].map(([n, a, b, l, c, p]) => { const u = V3(n.z, 0, -n.x); return { n, u, v: n.clone().cross(u), a, b, l, c, p } });
  const n = new THREE.Vector3(), sm = (e, x) => clamp((e - x) / .07 + .5);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const t = (.5 - (j + .5) / h) * PI, q = ((i + .5) / w - .5) * PI * 2; n.set(Math.cos(t) * Math.cos(q), Math.sin(t), Math.cos(t) * Math.sin(q));
    const base = .006 + .09 * clamp(-n.y - .25), c = [base, base, base];
    for (const L of lamps) { const k = n.dot(L.n); if (k <= .2) continue; const x = n.dot(L.u) / k, y = n.dot(L.v) / k; let e = sm(L.a, Math.abs(x)) * sm(L.b, Math.abs(y)); if (L.p) e *= (1 - sm(.012, Math.abs(x))) * (1 - sm(.012, Math.abs(y + L.b * .25))); if (e > 0) for (let m = 0; m < 3; m++) c[m] += e * L.l * L.c[m] * (1 - .35 * clamp((L.b - y) / (2 * L.b))) }
    const o = ((h - 1 - j) * w + i) * 4; d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 1;
  }
  const tx = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); tx.mapping = THREE.EquirectangularReflectionMapping; tx.magFilter = tx.minFilter = THREE.LinearFilter; tx.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer), out = pm.fromEquirectangular(tx).texture; tx.dispose(); pm.dispose(); return out;
}
export function materials(env) {
  const M = (o, phys) => { const m = new (phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(o); m.envMap = env; return m };
  const n = 512, p1 = noise(n, 128, 11), p2 = noise(n, 256, 12), peel = new Float32Array(n * n); for (let k = 0; k < n * n; k++) peel[k] = p1[k] * 1.6 + p2[k] * .7; // fine orange-peel paint
  const paintN = normals(n, peel), pebN = normals(n, pebbles(n, 24, 5)), rough = smudge(1024, 21, .72, 1, 260), bare = smudge(512, 31, .5, 1, 130);
  const bump = (k, tile) => ({ normalMap: tex(paintN, tile), normalScale: new THREE.Vector2(k, k) });
  const paint = (color, roughness, grain, extra = {}, wear) => worn(M({ color, roughness, metalness: .32, ...bump(grain, 11), roughnessMap: tex(rough, 83), envMapIntensity: 1.1, ...extra }), wear);
  return {
    M,
    paint: paint(0x1a1b1d, .47, .55, { envMapIntensity: 1.1 }, { smear: .7 }),                                   // body shell
    plate: paint(0x1b1c1e, .42, .4, { envMapIntensity: 1.05 }, { smear: .6 }),                                   // top deck, smoother where hands polish it
    hump: paint(0x191a1c, .46, .72, { envMapIntensity: .95 }, { smear: .55 }),
    barrel: paint(0x17181a, .42, .13, { metalness: .4 }, { edge: .45, tone: 0x55534f, smear: .9 }), // satin lens tube
    speckle: paint(0x151618, .6, .5, {}, { edge: .4 }),                 // rear collar of the lens, coarser
    leather: worn(M({ color: 0x1d1c1c, roughness: .61, metalness: .06, normalMap: tex(pebN, 30), normalScale: new THREE.Vector2(1.35, 1.35), roughnessMap: tex(rough, 61), envMapIntensity: .95 }), { edge: .15, tone: 0x3a3836, polish: 1, smear: .7 }),
    rubber: worn(M({ color: 0x19191a, roughness: .66, metalness: 0, ...bump(.2, 8), envMapIntensity: .85 }), { edge: .2, tone: 0x3c3b39, polish: .7, dust: 1 }),
    ribbed: worn(M({ color: 0x18191a, roughness: .55, metalness: .1, roughnessMap: tex(rough, 67), envMapIntensity: .95 }), { edge: .12, tone: 0x3e3d3b, smear: 1.2 }),
    door: worn(M({ color: 0x1c1d1f, roughness: .52, metalness: .15, ...bump(.15, 14), roughnessMap: tex(rough, 71), envMapIntensity: 1 }), { edge: 1.3 }),
    plastic: M({ color: 0x1d1e20, roughness: .45, metalness: .1, envMapIntensity: .9 }),
    dial: worn(M({ color: 0x17181a, roughness: .36, metalness: .7, envMapIntensity: 1.25 }), { edge: .5, tone: 0x77736c, dust: .5 }),
    gloss: M({ color: 0x0e0f10, roughness: .16, metalness: .2, envMapIntensity: 1 }),
    steel: M({ color: 0x77736b, roughness: .44, metalness: 1, roughnessMap: tex(bare, 9), envMapIntensity: .8 }),
    chrome: M({ color: 0x97938b, roughness: .32, metalness: 1, roughnessMap: tex(bare, 13), envMapIntensity: .85 }),
    brass: M({ color: 0xc69a45, roughness: .3, metalness: 1 }),
    gun: M({ color: 0x55575b, roughness: .32, metalness: 1, roughnessMap: tex(bare, 11), envMapIntensity: 1.1 }),
    red: M({ color: 0x8e0d26, roughness: .3, metalness: .75, envMapIntensity: 1.3 }),
    rec: M({ color: 0xa5070f, roughness: .24, metalness: .45, envMapIntensity: 1 }),
    hole: M({ color: 0x050506, roughness: .9, metalness: 0, envMapIntensity: .15, side: THREE.DoubleSide }),
    screen: M({ color: 0x0c0d0f, roughness: .34, metalness: .2, roughnessMap: tex(rough, 90), envMapIntensity: .8 }),
    back: worn(M({ color: 0x151618, roughness: .42, metalness: .15, ...bump(.12, 9), envMapIntensity: .95 }), { edge: .6, smear: .45 }),
  };
}

// ---------------------------------------------------------------- building
/** Collects parts and merges them into one mesh per material. */
export function bin() {
  const bins = new Map();
  const put = (g, m, p, r, s) => {
    const n = g.index ? g.toNonIndexed() : g.clone();
    if (p || r || s) { const q = r?.isQuaternion ? r : new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))); n.applyMatrix4(new THREE.Matrix4().compose(V(...(p || [0, 0, 0])), q, V(...(s || [1, 1, 1])))) }
    if (!n.attributes.normal) n.computeVertexNormals();
    if (!n.attributes.edge) n.setAttribute('edge', new THREE.BufferAttribute(new Float32Array(n.attributes.position.count), 1));
    boxUV(n); (bins.get(m) || bins.set(m, []).get(m)).push(n);
  };
  const flush = group => {
    for (const [m, list] of bins) {
      const g = new THREE.BufferGeometry();
      for (const [k, size] of [['position', 3], ['normal', 3], ['uv', 2], ['edge', 1]]) {
        const a = new Float32Array(list.reduce((s, l) => s + l.attributes.position.count * size, 0)); let o = 0;
        for (const l of list) { a.set(l.attributes[k].array, o); o += l.attributes.position.count * size }
        g.setAttribute(k, new THREE.BufferAttribute(a, size));
      }
      const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; group.add(o);
    }
    bins.clear();
  };
  return { put, flush };
}

// ---------------------------------------------------------------- printing: every mark on the camera shares one sheet
export const INK = '#c6c6c0', TYPE = '"Helvetica Neue", Helvetica, Arial, sans-serif';
export function text(g, s, x, y, size, weight = 500, fill = INK, align = 'center', font = TYPE) { g.font = `${weight} ${size}px ${font}`; g.fillStyle = fill; g.textAlign = align; g.textBaseline = 'middle'; g.fillText(s, x, y) }
/** A label in the middle of its mark, size = font size as a share of the mark's height. */
export const word = (s, size = .9, weight = 600, fill) => (g, w, h) => { let px = h * size; g.font = `${weight} ${px}px ${TYPE}`; const m = g.measureText(s).width; if (m > w * .98) px *= w * .98 / m; text(g, s, w / 2, h * .54, px, weight, fill) };
/** Takes a little of the paint off whatever was just drawn in the w x h box. */
export function rubbed(g, w, h, r, amount = 1) {
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < w * h / 160 * amount; i++) { g.fillStyle = `rgba(0,0,0,${.2 + r() * .55})`; g.beginPath(); g.arc(r() * w, r() * h, .4 + r() * r() * 2.6, 0, PI * 2); g.fill() }
  g.lineWidth = .9; for (let i = 0; i < 1 + w * h / 5000 * amount; i++) { g.strokeStyle = `rgba(0,0,0,${.3 + r() * .4})`; const x = r() * w, y = r() * h, t = r() * PI; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * w * .3, y + Math.sin(t) * h * .3); g.stroke() }
  g.globalCompositeOperation = 'source-over';
}

export function printer() {
  const sheet = canvas(2048), ink = sheet.getContext('2d'), list = [], wear = rng(91); let cx = 2, cy = 2, row = 0;
  /** draw(g, w, h) paints in px. place(u, v) turns a point of the w x h mm mark (u right, v up, from its middle) into [x, y, z]. */
  const print = (w, h, draw, place, px = 14, nx = 1, ny = 1) => {
    const pw = Math.ceil(w * px), ph = Math.ceil(h * px);
    if (cx + pw > 2046) { cx = 2; cy += row + 4; row = 0 }
    ink.save(); ink.translate(cx, cy); ink.beginPath(); ink.rect(0, 0, pw, ph); ink.clip(); draw(ink, pw, ph); rubbed(ink, pw, ph, wear); ink.restore();
    const g = new THREE.PlaneGeometry(w, h, nx, ny), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) { uv.setXY(i, (cx + uv.getX(i) * pw) / 2048, 1 - (cy + (1 - uv.getY(i)) * ph) / 2048); p.setXYZ(i, ...place(p.getX(i), p.getY(i))) }
    g.computeVertexNormals(); list.push(g.toNonIndexed()); cx += pw + 4; row = Math.max(row, ph);
  };
  /** A flat mark at p, facing +z before it is turned by rot (Euler array or quaternion). */
  const mark = (w, h, draw, p, rot = [0, 0, 0], px = 14) => {
    const q = rot.isQuaternion ? rot : new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), v = V();
    print(w, h, draw, (u, t) => v.set(u, t, 0).applyQuaternion(q).add(V(...p)).toArray(), px);
  };
  const mesh = M => {
    const t = new THREE.CanvasTexture(sheet); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const g = new THREE.BufferGeometry();
    for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(list.reduce((s, l) => s + l.attributes[k].count * n, 0)); let o = 0; for (const l of list) { a.set(l.attributes[k].array, o); o += l.attributes[k].count * n } g.setAttribute(k, new THREE.BufferAttribute(a, n)) }
    return new THREE.Mesh(g, M({ map: t, transparent: true, depthWrite: false, roughness: .5, metalness: 0, envMapIntensity: .7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  };
  return { print, mark, mesh };
}
