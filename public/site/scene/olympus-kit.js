// Shapes, textures and worn materials for the OM-1N. Units are mm.
import { THREE, clamp, canvasTex, rng } from './kit.js';

const PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';

const geo = (P, N) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); if (N) g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); else g.computeVertexNormals(); return g };
/** Triangle with its winding turned to face the given normals. */
function face(P, N, a, b, c, na, nb, nc) {
  const k = V().subVectors(b, a).cross(V().subVectors(c, a)); if (k.lengthSq() < 1e-12) return;
  if (k.dot(V().addVectors(na, nb).add(nc)) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb] }
  P.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z); N.push(na.x, na.y, na.z, nb.x, nb.y, nb.z, nc.x, nc.y, nc.z);
}

/** An outline [[x, y, cornerRadius]] pushed from z0 to z1 with a truly round edge of radius r, smooth normals. */
export function slab(pts, z0, z1, r = .5, seg = 3, corner = 5) {
  let area = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1] }); if (area < 0) pts = [...pts].reverse();
  const ring = [];
  pts.forEach(([x, y, c = 0], i) => {
    const n = pts.length, a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const d1 = new THREE.Vector2(x - a[0], y - a[1]).normalize(), d2 = new THREE.Vector2(b[0] - x, b[1] - y).normalize();
    const turn = Math.atan2(d1.x * d2.y - d1.y * d2.x, d1.dot(d2)), s = Math.sign(turn) || 1, R = Math.max(c, r + .02), l = R * Math.tan(Math.abs(turn) / 2);
    const n1 = Math.atan2(-d1.x, d1.y), cx = x - d1.x * l - Math.cos(n1) * R * s, cy = y - d1.y * l - Math.sin(n1) * R * s;
    for (let k = 0; k <= corner; k++) { const t = n1 + turn * k / corner, nx = Math.cos(t), ny = Math.sin(t); ring.push({ x: cx + nx * R * s, y: cy + ny * R * s, nx, ny }) }
  });
  const rows = [];
  for (let i = 0; i <= seg; i++) { const f = -PI / 2 + PI / 2 * i / seg; rows.push([r * (1 - Math.cos(f)), z0 + r * (1 + Math.sin(f)), Math.cos(f), Math.sin(f)]) }
  for (let i = 0; i <= seg; i++) { const f = PI / 2 * i / seg; rows.push([r * (1 - Math.cos(f)), z1 - r + r * Math.sin(f), Math.cos(f), Math.sin(f)]) }
  const P = [], N = [], at = (p, q) => V(p.x - p.nx * q[0], p.y - p.ny * q[0], q[1]), nm = (p, q) => V(p.nx * q[2], p.ny * q[2], q[3]);
  for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], p = rows[j], q = rows[j + 1];
    face(P, N, at(a, p), at(b, p), at(b, q), nm(a, p), nm(b, p), nm(b, q)); face(P, N, at(a, p), at(b, q), at(a, q), nm(a, p), nm(b, q), nm(a, q));
  }
  for (const [q, nz] of [[rows[0], -1], [rows[rows.length - 1], 1]]) {
    const c = []; for (const p of ring) { const v = new THREE.Vector2(p.x - p.nx * q[0], p.y - p.ny * q[0]); if (!c.length || v.distanceTo(c[c.length - 1]) > 1e-4) c.push(v) }
    const up = V(0, 0, nz); for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(c, [])) face(P, N, V(c[i].x, c[i].y, q[1]), V(c[j].x, c[j].y, q[1]), V(c[k].x, c[k].y, q[1]), up, up, up);
  }
  return geo(P, N);
}
/** The same seen from above: outline [[x, z, cornerRadius]] from height y0 to y1. */
export const slabY = (pts, y0, y1, r, seg, corner) => slab(pts.map(([x, z, c]) => [x, -z, c]), y0, y1, r, seg, corner).rotateX(-PI / 2);

/** Convex solid through the given points, every edge and corner rounded with radius r. */
export function solidHull(points, r = .6, seg = 3) {
  const p = points.map(a => V(...a)), faces = [];
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) for (let k = j + 1; k < p.length; k++) {
    const n = V().subVectors(p[j], p[i]).cross(V().subVectors(p[k], p[i])); if (n.lengthSq() < 1e-6) continue; n.normalize(); let d = n.dot(p[i]), lo = 0, hi = 0;
    for (const q of p) { const s = n.dot(q) - d; if (s > .05) hi++; if (s < -.05) lo++ }
    if (hi && lo) continue; if (hi) { n.negate(); d = -d }
    if (faces.some(f => f.n.dot(n) > .9995 && Math.abs(f.d - d) < .1)) continue;
    const ids = p.map((q, a) => Math.abs(n.dot(q) - d) <= .06 ? a : -1).filter(a => a >= 0), c = ids.reduce((s, a) => s.add(p[a]), V()).divideScalar(ids.length);
    const u = V().subVectors(p[ids[0]], c).normalize(), w = V().crossVectors(n, u), ang = a => Math.atan2(V().subVectors(p[a], c).dot(w), V().subVectors(p[a], c).dot(u));
    ids.sort((a, b) => ang(a) - ang(b)); faces.push({ n, d, ids });
  }
  const inner = p.map((v, a) => { // the same solid shrunk by r
    const m = [[1e-4, 0, 0], [0, 1e-4, 0], [0, 0, 1e-4]], b = [0, 0, 0];
    for (const f of faces) if (f.ids.includes(a)) { const n = f.n.toArray(); for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) m[i][j] += n[i] * n[j]; b[i] -= n[i] * r } }
    const M = new THREE.Matrix3().set(...m.flat()).invert(); return V(...b).applyMatrix3(M).add(v);
  });
  const P = [], N = [], at = (a, n) => inner[a].clone().addScaledVector(n, r), slerp = (a, b, t) => V().copy(a).lerp(b, t).normalize();
  for (const f of faces) for (let i = 1; i < f.ids.length - 1; i++) face(P, N, at(f.ids[0], f.n), at(f.ids[i], f.n), at(f.ids[i + 1], f.n), f.n, f.n, f.n);
  const edges = new Map();
  for (const f of faces) f.ids.forEach((a, i) => { const b = f.ids[(i + 1) % f.ids.length], key = a < b ? a + ',' + b : b + ',' + a; (edges.get(key) || edges.set(key, []).get(key)).push(f) });
  for (const [key, fs] of edges) if (fs.length === 2) {
    const [a, b] = key.split(',').map(Number), [f, g] = fs;
    for (let k = 0; k < seg; k++) { const n0 = slerp(f.n, g.n, k / seg), n1 = slerp(f.n, g.n, (k + 1) / seg); face(P, N, at(a, n0), at(b, n0), at(b, n1), n0, n0, n1); face(P, N, at(a, n0), at(b, n1), at(a, n1), n0, n1, n1) }
  }
  p.forEach((_, a) => {
    const near = faces.filter(f => f.ids.includes(a)); if (near.length < 3) return; const c = near.reduce((s, f) => s.add(f.n), V()).normalize();
    for (const [key, fs] of edges) if (fs.length === 2 && key.split(',').map(Number).includes(a)) for (let k = 0; k < seg; k++) { const n0 = slerp(fs[0].n, fs[1].n, k / seg), n1 = slerp(fs[0].n, fs[1].n, (k + 1) / seg); face(P, N, at(a, n0), at(a, n1), at(a, c), n0, n1, c) }
  });
  return geo(P, N);
}

/** Turned part about z, pts = [[radius, z]] running from back to front, with creases kept sharp where the profile turns hard. */
export function turned(pts, n = 72) {
  const P = [], N = [], seg = i => { const a = pts[i], b = pts[i + 1], dr = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dr, dz) || 1; return [dz / l, -dr / l] };
  for (let i = 0; i < pts.length - 1; i++) {
    const s = seg(i), ends = [s, s].map((_, k) => { const j = k ? i + 1 : i - 1; if (j < 0 || j > pts.length - 2) return s; const o = seg(j); if (s[0] * o[0] + s[1] * o[1] < .6) return s; const x = s[0] + o[0], y = s[1] + o[1], l = Math.hypot(x, y); return [x / l, y / l] });
    for (let k = 0; k < n; k++) {
      const t0 = k / n * TAU, t1 = (k + 1) / n * TAU, at = (j, t) => V(Math.cos(t) * pts[j][0], Math.sin(t) * pts[j][0], pts[j][1]), nm = (e, t) => V(Math.cos(t) * ends[e][0], Math.sin(t) * ends[e][0], ends[e][1]);
      face(P, N, at(i, t0), at(i, t1), at(i + 1, t1), nm(0, t0), nm(0, t1), nm(1, t1)); face(P, N, at(i, t0), at(i + 1, t1), at(i + 1, t0), nm(0, t0), nm(1, t1), nm(1, t0));
    }
  }
  return geo(P, N);
}
/** The same standing on y (dials and knobs on the top plate). */
export const turnedY = (pts, n = 56) => turned(pts, n).rotateX(-PI / 2);
/** Short cylinder with small round edges, axis z, centred. */
export const disc = (r, d, b = .4, n = 40) => { b = Math.min(b, d / 2 - .01, r - .01); const a = -d / 2, z = d / 2; return turned([[0, a], [r - b, a], [r - b * .3, a + b * .3], [r, a + b], [r, z - b], [r - b * .3, z - b * .3], [r - b, z], [0, z]], n) };
export const discY = (r, d, b, n) => disc(r, d, b, n).rotateX(-PI / 2);

/** Diamond knurling: little pyramids on a cylinder about z. */
export function diamonds(r, z0, z1, around = 72, rows = 7, h = 1.1) {
  const P = [], a = PI / around, b = (z1 - z0) / rows, at = (t, z, q) => V(Math.cos(t) * q, Math.sin(t) * q, clamp(z, z0, z1));
  for (let j = 0; j <= rows; j++) for (let i = 0; i < around; i++) {
    const t = (i + (j % 2) * .5) * 2 * a, z = z0 + j * b, edge = j === 0 || j === rows;
    const c = [at(t - a, z, r), at(t, z - b, r), at(t + a, z, r), at(t, z + b, r)], tip = at(t, z, edge ? r + h * .25 : r + h);
    for (let k = 0; k < 4; k++) { const u = c[k], v = c[(k + 1) % 4]; if (Math.abs(u.z - v.z) < 1e-5 && edge) continue; P.push(u.x, u.y, u.z, v.x, v.y, v.z, tip.x, tip.y, tip.z) }
  }
  return geo(P);
}
/** Square knurling (the film speed dial): flat topped blocks in rows. */
export function checks(r, z0, z1, around = 44, rows = 3, h = .5) {
  const P = [], da = TAU / around, b = (z1 - z0) / rows, at = (t, z, q) => V(Math.cos(t) * q, Math.sin(t) * q, z);
  const quad = (a, c, d, e) => P.push(...[a, c, d, a, d, e].flatMap(v => [v.x, v.y, v.z]));
  for (let j = 0; j < rows; j++) for (let i = 0; i < around; i++) {
    const t = i * da, z = z0 + j * b, lo = [at(t, z, r), at(t + da, z, r), at(t + da, z + b, r), at(t, z + b, r)], hi = [at(t + da * .22, z + b * .2, r + h), at(t + da * .78, z + b * .2, r + h), at(t + da * .78, z + b * .8, r + h), at(t + da * .22, z + b * .8, r + h)];
    quad(...hi); for (let k = 0; k < 4; k++) quad(lo[k], lo[(k + 1) % 4], hi[(k + 1) % 4], hi[k]);
  }
  return geo(P);
}
/** Fine straight ribs about z, between the angles a0 and a1 (from +x, counter clockwise). */
export function ribs(r, z0, z1, n = 150, h = .45, a0 = 0, a1 = TAU) {
  const P = [], N = [], d = TAU / n, at = (t, z, q) => V(Math.cos(t) * q, Math.sin(t) * q, z), out = t => V(Math.cos(t), Math.sin(t), 0), side = (t, s) => V(-Math.sin(t) * s + Math.cos(t) * .5, Math.cos(t) * s + Math.sin(t) * .5, 0).normalize(), front = V(0, 0, 1);
  for (let t = a0; t < a1 - d * .5; t += d) {
    const c = [[t, r], [t + d * .3, r + h], [t + d * .6, r + h], [t + d * .9, r], [t + d, r]], ns = [side(t + d * .15, -1), out(t + d * .45), side(t + d * .75, 1), out(t + d * .95)];
    for (let k = 0; k < 4; k++) { const [u, q] = c[k], [v, s] = c[k + 1]; face(P, N, at(u, z0, q), at(v, z0, s), at(v, z1, s), ns[k], ns[k], ns[k]); face(P, N, at(u, z0, q), at(v, z1, s), at(u, z1, q), ns[k], ns[k], ns[k]) }
    face(P, N, at(t, z1, r), at(t + d * .3, z1, r + h), at(t + d * .6, z1, r + h), front, front, front); face(P, N, at(t, z1, r), at(t + d * .6, z1, r + h), at(t + d * .9, z1, r), front, front, front);
  }
  return geo(P, N);
}

/** Merge everything that shares a parent and a material into one mesh, with uvs in mm. */
export function Kit(M) {
  const buckets = new Map();
  const put = (parent, key, g0, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
    const g = g0.index ? g0.toNonIndexed() : g0.clone();
    g.applyMatrix4(new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(1, 1, 1)));
    let b = buckets.get(parent); if (!b) buckets.set(parent, b = {}); (b[key] ||= []).push(g);
  };
  const build = () => {
    for (const [parent, b] of buckets) for (const key in b) {
      let n = 0; for (const g of b[key]) n += g.attributes.position.count;
      const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
      for (const g of b[key]) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); o += g.attributes.position.count; g.dispose() }
      for (let i = 0; i < n; i++) {
        const ax = Math.abs(N[i * 3]), ay = Math.abs(N[i * 3 + 1]), az = Math.abs(N[i * 3 + 2]), a = ax > ay && ax > az ? [2, 1] : ay > az ? [0, 2] : [0, 1];
        U[i * 2] = P[i * 3 + a[0]]; U[i * 2 + 1] = P[i * 3 + a[1]];
      }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2));
      const m = new THREE.Mesh(g, M[key]); m.castShadow = m.receiveShadow = true; m.name = key; parent.add(m);
    }
  };
  return { put, build };
}

// ---------------------------------------------------------------- textures
/** Tileable normal map from a height array (0..1), strength in height units per texel. */
function normalTex(n, h, k, mm) {
  const t = canvasTex(n, n, g => {
    const d = g.createImageData(n, n);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const H = (i, j) => h[(j + n) % n * n + (i + n) % n], dx = (H(x + 1, y) - H(x - 1, y)) * k, dy = (H(x, y + 1) - H(x, y - 1)) * k, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4;
      d.data[i] = 127.5 - dx / l * 127.5; d.data[i + 1] = 127.5 + dy / l * 127.5; d.data[i + 2] = 127.5 + 127.5 / l; d.data[i + 3] = 255;
    }
    g.putImageData(d, 0, 0);
  }, { srgb: false });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / mm, 1 / mm); return t;
}
/** Pebbled leatherette: irregular cells about 0.7 mm across with fine creases between them. */
function leatherNormal() {
  const n = 512, mm = 19, cell = n / mm * .88, G = Math.round(n / cell), c = n / G, r = rng(11);
  const pts = Array.from({ length: G * G }, (_, i) => [(i % G + .1 + r() * .8) * c, (Math.floor(i / G) + .1 + r() * .8) * c, .55 + r() * .45]);
  const h = new Float32Array(n * n);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const wx = x + Math.sin(y * TAU / n * 23) * 1.6, wy = y + Math.sin(x * TAU / n * 31) * 1.6, gx = Math.floor(wx / c), gy = Math.floor(wy / c); let a = 1e9, b = 1e9, k = 1;
    for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
      const u = (gx + i + G * 2) % G, v = (gy + j + G * 2) % G, q = pts[v * G + u], dx = q[0] + (gx + i - u) * c - wx, dy = q[1] + (gy + j - v) * c - wy, d = dx * dx + dy * dy;
      if (d < a) { b = a; a = d; k = q[2] } else if (d < b) b = d;
    }
    h[y * n + x] = Math.sqrt(clamp((Math.sqrt(b) - Math.sqrt(a)) / (c * .7))) * k + r() * .05;
  }
  return normalTex(n, h, 1.5, mm);
}
/** Bead blasted chrome with a faint upright grain. */
function satinNormal() {
  const n = 512, r = rng(23), a = new Float32Array(n * n).map(() => r()), h = new Float32Array(n * n), col = new Float32Array(n).map(() => r());
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) h[y * n + x] = (a[y * n + x] * 2 + a[y * n + (x + 1) % n] + a[(y + 1) % n * n + x]) / 4 + col[x] * .07;
  return normalTex(n, h, .34, 11);
}

// ---------------------------------------------------------------- wear
// Everything is worked out from the position on the object, so no mark ever repeats.
const NOISE = `varying vec3 vO;
float H3(vec3 p){ p = fract(p * .3183099 + vec3(.71,.113,.419)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float N3(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(H3(i),H3(i+vec3(1,0,0)),f.x), mix(H3(i+vec3(0,1,0)),H3(i+vec3(1,1,0)),f.x), f.y), mix(mix(H3(i+vec3(0,0,1)),H3(i+vec3(1,0,1)),f.x), mix(H3(i+vec3(0,1,1)),H3(i+vec3(1,1,1)),f.x), f.y), f.z); }
float SCR(vec3 p, vec3 a, vec3 b, vec3 c, float px){ vec3 q = vec3(dot(p,a)*.22, dot(p,b)*7., dot(p,c)*.9); float v = N3(q); float w = max(px*7., .025);
  return (1. - smoothstep(0., w, abs(v - .5))) * smoothstep(.66, .8, N3(q*vec3(1.4,.12,.6) + 9.)) * min(1., .03/w); }
`;
const WEAR = {
  silver: `diffuseColor.rgb *= .975 + .05 * N3(vO*.09) - .02 * smoothstep(.6,.9,N3(vO*.31+4.)); diffuseColor.rgb *= .98 + .04 * N3(vO*5.5);
    roughnessFactor *= .92 + .18 * smoothstep(.3,.72,n1) + .18 * (N3(vO*3.3) - .5);
    float finger = smoothstep(.66,.8,N3(vO*.16+2.)) * (.5 + .5*N3(vO*vec3(2.,3.5,2.))); roughnessFactor = mix(roughnessFactor, .24, finger*.28);
    roughnessFactor -= scr * .2; diffuseColor.rgb += scr * .09;
    float rub = edge * smoothstep(.55,.8,N3(vO*.21+11.));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5,.4,.24), rub*.7); roughnessFactor = mix(roughnessFactor, .2, max(rub, edge*.3));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.25,.23,.2), speck*.8);`,
  chrome: `roughnessFactor = roughnessFactor * (.7 + 1.1 * smoothstep(.45,.8,n1)) + scr * .15;
    diffuseColor.rgb *= .94 + .1*N3(vO*.4);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.62,.5,.32), edge * smoothstep(.62,.84,N3(vO*.25+3.)) * .55);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2), speck*.7);`,
  paint: `roughnessFactor *= .75 + .8 * smoothstep(.35,.75,n1); roughnessFactor = mix(roughnessFactor, .1, scr*.6);
    diffuseColor.rgb += scr * .02 + speck * .12;
    float brass = .55 * edge * smoothstep(.68,.86,N3(vO*.27+5.) * .75 + N3(vO*1.7) * .25);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33,.23,.09), brass); metalnessFactor = mix(metalnessFactor, .9, brass); roughnessFactor = mix(roughnessFactor, .3, brass);`,
  leather: `float held = smoothstep(.38,.75,N3(vO*.07+1.)) * smoothstep(30.,62.,abs(vO.x)) + .45*smoothstep(.55,.8,N3(vO*.11+8.));
    roughnessFactor = mix(roughnessFactor*(.94+.12*n1), .3, clamp(held,0.,1.)*.75);
    diffuseColor.rgb *= .85 + .35*N3(vO*.35);
    diffuseColor.rgb += scr * .025 + speck * .14 + edge * .02;`,
  metal: `roughnessFactor *= .8 + .6*n1; diffuseColor.rgb *= .92 + .14*N3(vO*.5); diffuseColor.rgb += speck*.1;`
};
/** A standard material that looks used. kind picks how it wears. */
export function worn(kind, o) {
  const m = new THREE.MeshStandardMaterial(o);
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 vO;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vO = position;');
    s.fragmentShader = NOISE + s.fragmentShader.replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
    { float mm = max(length(fwidth(vO)), 1e-4); float edge = smoothstep(.22, .8, length(fwidth(vNormal)) / mm);
      float n1 = N3(vO*.13) * .7 + N3(vO*.55) * .3;
      float scr = max(SCR(vO, vec3(.94,.3,.17), vec3(-.31,.95,.02), vec3(-.16,-.07,.98), mm), SCR(vO+31., vec3(.5,-.62,.6), vec3(.78,.62,.0), vec3(-.37,.47,.8), mm));
      if (vO.y < -43.) scr = max(scr, max(SCR(vO*.7+5., vec3(1,0,0), vec3(0,0,1), vec3(0,1,0), mm), SCR(vO*1.3, vec3(.7,0,.7), vec3(-.7,0,.7), vec3(0,1,0), mm)) * 1.3);
      vec3 cell = floor(vO*2.6); float speck = step(.9988, H3(cell)) * (1. - smoothstep(.12,.3,length(fract(vO*2.6)-.5))) * clamp(1.6 - mm*5., 0., 1.);
      ${WEAR[kind]}
      roughnessFactor = clamp(roughnessFactor, .06, 1.); }`);
  };
  m.customProgramCacheKey = () => 'om-wear-' + kind;
  return m;
}

export function materials() {
  const satin = satinNormal(), hide = leatherNormal(), n = (t, s) => ({ normalMap: t, normalScale: new THREE.Vector2(s, s) });
  return {
    silver: worn('silver', { color: 0xbdbfc0, roughness: .41, metalness: 1, ...n(satin, .8), envMapIntensity: .76 }),
    chrome: worn('chrome', { color: 0xd8d9d8, roughness: .13, metalness: 1, envMapIntensity: .95 }),
    leather: worn('leather', { color: 0x0e0e0f, roughness: .38, metalness: 0, ...n(hide, 2.8), envMapIntensity: .8 }),
    black: worn('paint', { color: 0x0a0a0b, roughness: .2, metalness: .1, envMapIntensity: .8 }),
    satinBlack: worn('paint', { color: 0x0d0d0e, roughness: .4, metalness: .35, ...n(satin, .25) }),
    rubber: worn('metal', { color: 0x34363a, roughness: .2, metalness: .75, envMapIntensity: 1.1 }),
    inner: new THREE.MeshStandardMaterial({ color: 0x060606, roughness: .7, envMapIntensity: .07 }),
    plate: worn('metal', { color: 0x202124, roughness: .36, metalness: .65 }),
    grey: worn('metal', { color: 0x3c3e42, roughness: .55, metalness: .2 }),
    brass: worn('metal', { color: 0x9b8252, roughness: .35, metalness: 1 }),
    gold: worn('metal', { color: 0xc9a14a, roughness: .28, metalness: 1 }),
    red: new THREE.MeshStandardMaterial({ color: 0xb0241a, roughness: .4 })
  };
}

// ---------------------------------------------------------------- print
/** Paint that has lost a few flecks, as engraved lettering does. */
export function fleck(g, w, h, amount = 1, seed = 5) {
  const r = rng(seed + w * 3 + h); g.save(); g.globalCompositeOperation = 'destination-out';
  for (let i = 0, n = w * h / 190 * amount; i < n; i++) { g.globalAlpha = .12 + r() * .5; const s = .6 + r() * r() * 2.4; g.fillRect(r() * w, r() * h, s, s) }
  g.restore();
}
/** Flat lettering lying on a part. Size in mm, draw(g, w, h) paints in px. */
export function label(parent, w, h, draw, { px = 26, at = [0, 0, 0], rot = [0, 0, 0], rough = .42, metal = .15, worn: wornBy = 1 } = {}) {
  const t = canvasTex(Math.round(w * px), Math.round(h * px), (g, a, b) => { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, a, b); if (wornBy) fleck(g, a, b, wornBy) });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: rough, metalness: metal, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  m.position.set(...at); m.rotation.set(rot[0], rot[1], rot[2], 'YXZ'); parent.add(m); return m;
}
/** Lettering wrapped round the lens. Angles are in degrees from the top towards +x. It reads for the photographer
 *  behind the camera: text runs towards -x and its top points out of the lens. draw(g, X, H, mm) gets X(deg) in px. */
export function arcLabel(parent, r, z0, z1, a0, a1, draw, { px = 22, rough = .4, metal = .15 } = {}) {
  const W = Math.min(2048, Math.round((a1 - a0) * PI / 180 * r * px)), H = Math.round((z1 - z0) * px);
  const t = canvasTex(W, H, g => { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, a => (a1 - a) / (a1 - a0) * W, H, W / ((a1 - a0) * PI / 180 * r)); fleck(g, W, H, .5) });
  const n = 64, P = [], N = [], U = [], I = [];
  for (let i = 0; i <= n; i++) { const a = (a1 - (a1 - a0) * i / n) * PI / 180, s = Math.sin(a), c = Math.cos(a); for (const [z, v] of [[z0, 0], [z1, 1]]) { P.push(s * r, c * r, z); N.push(s, c, 0); U.push(i / n, v) } }
  for (let i = 0; i < n; i++) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  const g = geo(P, N); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: rough, metalness: metal, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }));
  parent.add(m); return m;
}
