// Shared helpers for the 3D objects: easing, rounded shapes, canvas textures, materials.
import * as THREE from '../three.module.js';
export { THREE };

// ---- time ----
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const bez = (a, b, c, d) => { const f = (t, p, q) => 3 * p * t * (1 - t) ** 2 + 3 * q * t * t * (1 - t) + t ** 3; return x => { if (x <= 0) return 0; if (x >= 1) return 1; let l = 0, h = 1, t = x; for (let i = 0; i < 20; i++) { f(t, a, c) < x ? l = t : h = t; t = (l + h) / 2 } return f(t, b, d) } };
export const ease = { natural: bez(.8, 0, .2, 1), smooth: bez(.5, 0, 0, 1), inOut: bez(.65, 0, .35, 1), out: bez(.16, 1, .3, 1), in: bez(.7, 0, .84, 0), lin: x => x };
/** Progress of t between a and b, eased. seg(t,.2,.5) is 0 before .2 and 1 after .5. */
export const seg = (t, a, b, e = ease.inOut) => e(clamp((t - a) / (b - a)));

// ---- geometry ----
/** Box with truly rounded edges. r is the radius, n the segments per corner. */
export function rbox(w, h, d, r = 1, n = 3) {
  r = Math.min(r, w / 2 - .001, h / 2 - .001, d / 2 - .001); const s = n * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, s, s, s).toNonIndexed(), p = g.attributes.position, nn = g.attributes.normal, v = new THREE.Vector3(), q = new THREE.Vector3(), c = [w / 2 - r, h / 2 - r, d / 2 - r];
  const m = 0.5 / s; const uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const a = [v.x, v.y, v.z]; // squash the middle strip so that all segments sit in the corners
    q.set(...a.map(x => { const e = Math.abs(x) <= m + 1e-6 ? 0 : (Math.abs(x) - m) / (.5 - m); return Math.sign(x) * e }));
    const k = [q.x, q.y, q.z], mx = Math.max(...k.map(Math.abs)); // point on a unit cube, bent to a sphere
    const t = new THREE.Vector3(...k.map(x => Math.tan(x * Math.PI / 4))); t.normalize();
    p.setXYZ(i, Math.sign(a[0]) * c[0] + t.x * r, Math.sign(a[1]) * c[1] + t.y * r, Math.sign(a[2]) * c[2] + t.z * r); nn.setXYZ(i, t.x, t.y, t.z);
    const fx = Math.abs(nn.getX(i)), P = [p.getX(i), p.getY(i), p.getZ(i)]; const ax = Math.abs(a[0]) > .4999 ? 0 : Math.abs(a[1]) > .4999 ? 1 : 2;
    ax === 0 ? uv.setXY(i, .5 - Math.sign(a[0]) * P[2] / d, .5 + P[1] / h) : ax === 1 ? uv.setXY(i, .5 + P[0] / w, .5 - Math.sign(a[1]) * P[2] / d) : uv.setXY(i, .5 + Math.sign(a[2]) * P[0] / w, .5 + P[1] / h);
  }
  return g;
}
export function roundShape(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; r = Math.min(r, w / 2, h / 2); s.moveTo(x + r, y).lineTo(x + w - r, y).absarc(x + w - r, y + r, r, -Math.PI / 2, 0).lineTo(x + w, y + h - r).absarc(x + w - r, y + h - r, r, 0, Math.PI / 2).lineTo(x + r, y + h).absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI).lineTo(x, y + r).absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5); return s }
/** A Shape pushed out along z with a soft bevel, centred on z. */
export function extrude(shape, depth, bevel = .8, seg = 3, curve = 24) { const g = new THREE.ExtrudeGeometry(shape, { depth: Math.max(.01, depth - bevel * 2), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: seg, curveSegments: curve }); g.translate(0, 0, -(depth - bevel * 2) / 2); return g }
/** Turned part (lens rings, dials). pts = [[radius, z], ...] from back to front. Axis is z. */
export function lathe(pts, n = 72) { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), n); g.rotateX(Math.PI / 2); return g }
/** Knurled ring: a cylinder along z with n teeth. */
export function knurl(r, depth, n = 60, tooth = .5) { const s = new THREE.Shape(); for (let i = 0; i < n * 4; i++) { const a = i / (n * 4) * Math.PI * 2, q = r - ((i % 4) < 2 ? 0 : tooth); i ? s.lineTo(Math.cos(a) * q, Math.sin(a) * q) : s.moveTo(q, 0) } const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2); return g }
export function mesh(g, m, x = 0, y = 0, z = 0) { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o }

// ---- textures ----
export function canvasTex(w, h, draw, { srgb = true, repeat = 0 } = {}) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat) } return t }
export const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src });
export async function loadTex(src) { const t = new THREE.Texture(await loadImage(src)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t }
export function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
/** Height map of pebbled leatherette, tileable. Use as bumpMap; UVs of extruded parts are in mm, so set repeat to about 1/12. */
let hide; export function leatherMap() {
  if (hide) return hide; const n = 256, r = rng(7), cells = Array.from({ length: 420 }, () => [r() * n, r() * n, .6 + r() * .4]);
  hide = canvasTex(n, n, g => { const d = g.createImageData(n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let a = 1e9, b = 1e9, k = 1; for (const c of cells) { let dx = Math.abs(x - c[0]), dy = Math.abs(y - c[1]); dx = Math.min(dx, n - dx); dy = Math.min(dy, n - dy); const q = dx * dx + dy * dy; if (q < a) { b = a; a = q; k = c[2] } else if (q < b) b = q } const e = clamp((Math.sqrt(b) - Math.sqrt(a)) / 5), v = 255 * Math.sqrt(e) * k; const i = (y * n + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255 } g.putImageData(d, 0, 0) }, { srgb: false });
  hide.wrapS = hide.wrapT = THREE.RepeatWrapping; return hide;
}
let grain; export function grainMap() { if (grain) return grain; const r = rng(3); grain = canvasTex(256, 256, g => { const d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = 110 + r() * 60; d.data[i + 3] = 255 } g.putImageData(d, 0, 0) }, { srgb: false }); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; return grain }
/** Flat printed label with a transparent background. Size in mm. draw(g, w, h) paints in px. */
export function decal(w, h, draw, { px = 12, x = 0, y = 0, z = 0, rough = .5, metal = 0 } = {}) { const t = canvasTex(Math.round(w * px), Math.round(h * px), draw), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: rough, metalness: metal, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, y, z); return m }

// ---- materials (make once, share) ----
const M = {}; export function mat(name) {
  if (M[name]) return M[name]; const S = (o) => new THREE.MeshStandardMaterial(o), P = o => new THREE.MeshPhysicalMaterial(o), g = grainMap();
  return M[name] = {
    blackPlastic: () => S({ color: 0x17181a, roughness: .55, metalness: .1, bumpMap: g, bumpScale: .15 }), rubber: () => S({ color: 0x0e0e0f, roughness: .85 }),
    leather: () => { const t = leatherMap().clone(); t.repeat.set(1 / 14, 1 / 14); t.needsUpdate = true; return S({ color: 0x141415, roughness: .62, bumpMap: t, bumpScale: 1.6 }) },
    silver: () => S({ color: 0xc9cacb, roughness: .32, metalness: 1, bumpMap: g, bumpScale: .08 }), chrome: () => S({ color: 0xe8e9ea, roughness: .12, metalness: 1 }), darkMetal: () => S({ color: 0x2a2b2d, roughness: .35, metalness: .9 }),
    spaceBlack: () => S({ color: 0x232427, roughness: .42, metalness: .85, bumpMap: g, bumpScale: .05 }), glass: () => P({ color: 0x0a0c12, roughness: .04, metalness: 0, clearcoat: 1, clearcoatRoughness: .02, iridescence: .7, iridescenceIOR: 1.7, iridescenceThicknessRange: [180, 420] }), white: () => S({ color: 0xf4f3f0, roughness: .8 })
  }[name]();
}
export const FONT = 'Nohemi, "Helvetica Neue", Arial, sans-serif';
