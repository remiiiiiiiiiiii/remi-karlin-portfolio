// The a5100 body: shell, grip, top plate, controls, flash hatch, back. Sizes in mm, see sony-kit.js.
import { THREE, clamp, mix } from './kit.js';
import { V, PI, basis, ring, inset, loft, puff, alongX, alongY, alongZ, rect, turn, crease, word, TYPE } from './lumix-kit.js';
import { AXIS, DARK, alphaBadge, drawAlpha, drawSony } from './sony-kit.js';

const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) };
export const TOP = 30, SHUTTER = V(-34.5, 0, -5.8), HATCH = { x: 19.5, w: 26.2, z0: -21.9, z1: .1 };
const FACET = 23, SL = .42;                                           // the front of the top plate leans back above y = 23
const drop = (x, z) => 3.4 * sm(-1, 10, z) * (1 - sm(-27, -21, x));  // the deck rolls off over the grip
/** Height of the top plate at (x, z). */
export const deckY = (x, z) => TOP - drop(x, z);

export function buildBody(B, P, m, group) {
  const put = B.put, { mark } = P;
  const pf = (o, t0, t1, map, mat, opt = {}) => put(puff(o, t0, t1, map, opt), mat);
  const slab = (pts, y0, y1, mat, o) => pf(pts, y0, y1, alongY, mat, o), face = (pts, z0, z1, mat, o) => pf(pts, z0, z1, alongZ, mat, o), flank = (pts, x0, x1, mat, o) => pf(pts, x0, x1, alongX, mat, o);
  const up = [-PI / 2, 0, 0], back = [0, PI, 0], lathe = (p, mat, at, rot, n = 48, deg = 40) => put(turn(p, n, deg), mat, at, rot);
  const flat = (a = 0) => basis(V(Math.cos(a), 0, -Math.sin(a)), V(-Math.sin(a), 0, -Math.cos(a)), V(0, 1, 0)), top = flat(PI);

  // ---------------- shell ----------------
  slab([[-54.4, -22.4, 4], [54.8, -22.4, 4], [54.8, 0, 7], [-24, 0, 1], [-54.4, -9, 1]], -31, FACET, m.shell, { r0: 1.8, r1: .25, steps: 4, arc: 9 });
  slab([[-54, -22, 4], [54.3, -22, 4], [54.3, -.5, 6.5], [-24, -.5, 1], [-54, -1, 6]], FACET - .2, FACET + .3, m.seam, { r0: 0, r1: 0 });
  // top plate, grip side: leans back at the front, leans away from the flash at its end, rolls off over the grip
  const lift = (x, z, y) => y - drop(x, z) * sm(21, 27, y);
  pf([[-54.8, -19, 1], [-54.8, 2.2, 9], [-47.4, 9, 9], [-30.4, 8.4, 7], [-24.6, .3, 5], [6.2, .3, .6], [6.2, -19, .6]], FACET + .15, TOP, (x, z, y) => { const h = Math.max(0, y - FACET), f = sm(-26, -18, x) * sm(-8, 0, z); return [x - (TOP - FACET - h) * SL * sm(-3, 6, x) * sm(-9, -1, z), lift(x, z, y), z - h * SL * f] }, m.deck, { r0: .2, r1: 1, steps: 3, arc: 8, straight: 8, mid: 3, max: 8 });
  // the part of it that hangs over the leather
  pf([[-54.7, -9, 1], [-54.7, 2.1, 9], [-47.4, 8.9, 9], [-30.4, 8.3, 7], [-24.6, .2, 5], [-20, -9, 1]], 20.9, FACET + 1, alongY, m.deck, { r0: .35, r1: 0, arc: 10, straight: 6 });
  // badge side
  pf([[33, -19, .6], [33, .3, .6], [54.8, .3, 7], [54.8, -19, 1]], FACET + .15, TOP, (x, z, y) => { const h = Math.max(0, y - FACET); return [x + (TOP - FACET - h) * SL * (1 - sm(33, 42, x)) * sm(-9, -1, z) - .25 * h * .3 * sm(48, 54, x), y, z - h * SL * sm(-8, 0, z)] }, m.deck, { r0: .2, r1: 1, steps: 3, arc: 8, straight: 6, mid: 3, max: 8 });
  // white behind the slanted ends, up against the flash lid
  for (const [a, b] of [[1, 6.3], [32.9, 38]]) pf([[a, -9, .1], [a, .1, .1], [b, .1, .1], [b, -9, .1]], FACET, TOP - .25, (x, z, y) => [x, y, z - Math.max(0, y - FACET) * SL * sm(-8, 0, z)], m.shell, { r0: 0, r1: .5, steps: 2 });
  // the lower step behind the plates
  slab([[-54.8, -22.6, 5], [-54.8, -17, .5], [6.2, -17, .5], [6.2, -22.6, .5]], FACET + .15, TOP - .7, m.deck, { r0: 0, r1: .5 });
  slab([[33, -22.6, .5], [33, -17, .5], [54.6, -17, .5], [54.6, -22.6, 4]], FACET + .15, TOP - .7, m.deck, { r0: 0, r1: .5 });
  for (const x of [-17, 34.6]) lathe([[.9, 0], [.8, 2.4], [.4, 2.9], [0, 3]], m.deck, [x, TOP - .4, -22], [0, 0, 0], 14);

  // ---------------- grip ----------------
  put((() => {
    const o = ring([[-54.9, -13.8, 3.7], [-54.9, 1.6, 9], [-47.6, 8.8, 9], [-30.6, 8.4, 7], [-23.8, .5, 4], [-22.8, -5, .5], [-26, -13.8, 3.7]], 10, 6), L = [], at = (d, y) => L.push((d > 0 ? inset(o, d) : o).map(([x, z]) => [x, y, z + (z > 0 ? (z / 8) * .9 * Math.sin((y + 31) / 52 * PI) - .5 * z / 8 : 0)]));
    for (let i = 0; i <= 5; i++) { const f = i / 5 * PI / 2; at(3.4 * (1 - Math.sin(f)), -31 + 3.4 * (1 - Math.cos(f))) } for (let y = -23; y < 19; y += 5) at(0, y); at(0, 19.9); at(.25, 20.3); at(.6, 20.6); return loft(L);
  })(), m.leather);
  slab([[-54.3, -21, 3], [-54.3, 1, 9], [-47.4, 8, 9], [-30.6, 7.6, 7], [-24.4, .2, 4], [-24, -21, 1]], 20.4, 21.2, m.seam, { r0: 0, r1: 0, arc: 9 });
  flank(rect(.35, 44, .1, -10.2, -2), -54.75, -54, m.seam, { r0: 0, r1: 0 });

  // ---------------- front: name, badge, lamp, lens release ----------------
  const lean = -Math.atan(SL), on = (x, y, k = .06) => [x, y, .3 - (y - FACET) * SL + k];
  mark(18, 4.4, (g, w, h) => { const H = h * .8, W = H * 4.84; drawSony(g, (w - W) / 2 + h * .02, h * .1 + h * .035, H, 'rgba(255,255,255,.75)'); drawSony(g, (w - W) / 2, h * .1, H, '#3f4043') }, on(-11.4, 26.2), [lean, 0, 0], 46);
  put(alphaBadge(5.4, .22), m.badge, on(45.6, 26.1, .02), [lean, 0, 0]);
  lathe([[2.1, 0], [2, .22], [1.75, .3], [1.6, .1]], m.grey, [-17.6, 18.4, 0], [0, 0, 0], 28); lathe([[1.6, .1], [1.2, .3], [0, .42]], m.glass, [-17.6, 18.4, 0], [0, 0, 0], 28);
  {
    const a = .78, rot = [0, 0, a], p = [-7.4, -18.4, 0]; // the release, tucked against the ring
    put(puff(rect(9.6, 8.8, 3), 0, 1.1, alongZ, { r0: 0, r1: .8 }), m.shell, p, rot); put(puff(rect(7.6, 6.8, 2.2), .9, 1.25, alongZ, { r0: 0, r1: 0 }), m.seam, p, rot); put(puff(rect(6.8, 6, 1.9), .4, 3.4, alongZ, { r0: 0, r1: 1.1 }), m.grey, p, rot);
  }
  mark(10.5, 2.4, word('APS-C', .95, 600, '#9d9c99'), [45.5, -26.6, .06], [0, 0, 0], 18);
  lathe([[.55, 0], [.5, .1], [0, .12]], m.seam, [-21, -6, 0], [0, 0, 0], 10);

  // ---------------- top: shutter with zoom lever, power lever, MOVIE, marks ----------------
  const sx = SHUTTER.x, sz = SHUTTER.z, y0 = TOP, put2 = (w, h, draw, x, z, px = 24) => mark(w, h, draw, [x, deckY(x, z) + .05, z], top, px);
  // the pocket the power lever moves in
  mark(17, 17, (g, w) => { const c = w / 2, k = w / 17; g.beginPath(); g.arc(c, c, 8.15 * k, .02, 1.12); g.arc(c, c, 4 * k, 1.12, .02, true); g.closePath(); const q = g.createRadialGradient(c, c, 4 * k, c, c, 8.3 * k); q.addColorStop(0, '#8c8e90'); q.addColorStop(1, '#c4c6c8'); g.fillStyle = q; g.fill(); g.strokeStyle = 'rgba(90,92,95,.6)'; g.lineWidth = k * .16; g.stroke() }, [sx, y0 + .04, sz], top, 22);
  lathe([[8, 0], [8, .5], [7.7, .7]], m.seam, [sx, y0 - .2, sz], up, 56);
  lathe([[7.7, 0], [7.8, .5], [7.8, 1.6], [7.4, 2.1], [6.1, 3.7], [5.4, 3.95], [5.05, 3.8], [5, 2]], m.dial, [sx, y0 + .2, sz], up, 56, 26);
  lathe([[5.05, 2.4], [4, 2.4]], m.hole, [sx, y0 + .2, sz], up, 40);
  // zoom lever: a ribbed tab at the front
  put(puff(rect(6.2, 4.6, 1), 0, 2.3, alongY, { r0: .2, r1: .7 }), m.lever, [sx, y0 + .3, sz + 8.4]);
  for (let i = -2; i <= 2; i++) put(puff(rect(.62, 3, .3), 0, .5, alongY, { r0: 0, r1: .25, steps: 2 }), m.lever, [sx + i * 1.12, y0 + 2.5, sz + 9]);
  // power lever, at OFF
  put(puff([[-1.9, 5, .6], [1.9, 5, .6], [2.3, 11.4, 1.8], [-2.3, 11.4, 1.8]], 0, 2.7, (a, b, t) => [a, t + Math.max(0, b - 9) * .28, b], { r0: .2, r1: .9 }), m.lever, [sx, y0 + .2, sz], [0, -2.3, 0]);
  lathe([[5.3, 0], [5.3, .3], [5, .5], [4.1, .5], [4, .3]], m.shell, [-45.4, TOP - .75, -20.4], up, 40);
  lathe([[3.9, 0], [3.9, .6], [3.6, .85], [2.9, .85], [2.7, .65], [1.4, .6]], m.button, [-45.4, TOP - .75, -20.4], up, 40); lathe([[1.45, 0], [1.3, .3], [0, .36]], m.red, [-45.4, TOP - .2, -20.4], up, 24);
  const word2 = (s, k = .92) => word(s, k, 600, DARK), dot = (g, w, h) => { g.fillStyle = DARK; g.beginPath(); g.arc(w / 2, h / 2, w * .42, 0, 7); g.fill() };
  mark(6.8, 2, word2('MOVIE'), [-35.9, TOP - .64, -19.9], top, 28);
  put2(3.9, 2.1, word2('ON'), -51, -7.8, 28); put2(1.1, 1.1, dot, -48.2, -7.8, 28); put2(5, 2.1, word2('OFF'), -47.8, -15.2, 28); put2(1.1, 1.1, dot, -44.6, -15.2, 28);
  put2(2, 2.2, word2('T'), -44, -2.4, 28); put2(2.3, 2.3, (g, w) => { g.strokeStyle = DARK; g.lineWidth = w * .1; g.beginPath(); g.arc(w * .56, w * .42, w * .28, 0, 7); g.moveTo(w * .36, w * .64); g.lineTo(w * .14, w * .88); g.moveTo(w * .42, w * .42); g.lineTo(w * .7, w * .42); g.moveTo(w * .56, w * .28); g.lineTo(w * .56, w * .56); g.stroke() }, -46.7, -2.4, 30);
  put2(2.6, 2.2, word2('W'), -24.6, -4.6, 28); put2(2, 2, (g, w) => { g.fillStyle = DARK; g.fillRect(0, 0, w, w); g.fillStyle = '#e4e6e8'; for (const [a, b] of [[.5, .2], [.2, .5], [.5, .8], [.8, .5]]) g.fillRect(w * (a - .11), w * (b - .11), w * .22, w * .22) }, -21.8, -4.6, 28);
  put2(4.6, 3, (g, w, h) => { g.strokeStyle = DARK; g.lineWidth = h * .08; g.beginPath(); g.arc(w / 2, h / 2, h * .34, 0, 7); g.moveTo(w * .04, h / 2); g.lineTo(w * .96, h / 2); g.stroke() }, -13.6, -10.6, 26);
  for (const [x, s] of [[1.2, -1], [37.8, 1]]) { slab(rect(3.2, 1.5, .74, x, -8.3), TOP - .2, TOP + .05, m.hole, { r0: 0, r1: 0 }); put2(1.7, 1.7, (g, w) => { g.strokeStyle = '#8b8984'; g.lineWidth = w * .1; g.strokeRect(w * .12, w * .12, w * .76, w * .76) }, x + s * 4, -8.3, 24) }
  mark(9.2, 2.8, (g, w, h) => { drawAlpha(g, w * .15, h * .52, h * .66, DARK); g.font = `italic 500 ${h * .86}px ${TYPE}`; g.fillStyle = DARK; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText('5100', w * .33, h * .55, w * .64) }, [45, TOP + .05, -14.6], top, 30);
  slab(rect(9.2, 3.4, 1, 42.8, -20.2), TOP - .9, TOP - .62, m.seam, { r0: 0, r1: 0 }); slab(rect(8.6, 2.8, .8, 42.8, -20.2), TOP - .9, TOP - .1, m.deck, { r0: 0, r1: .35 });
  mark(1.6, 2.2, (g, w, h) => { g.fillStyle = DARK; g.beginPath(); [[.62, 0], [.12, .58], [.46, .58], [.34, 1], [.88, .4], [.52, .4]].forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a * w, b * h)); g.fill() }, [42.8, TOP - .04, -20.2], top, 30);

  // ---------------- where the flash sleeps ----------------
  slab([[6.3, -21.9, .3], [6.3, -.4, .3], [32.9, -.4, .3], [32.9, -21.9, .3]], FACET + .2, FACET + .4, m.hole, { r0: 0, r1: 0 });
  for (const x of [6.35, 32.8]) put(new THREE.PlaneGeometry(12.6, 5.6), m.black, [x, FACET + 3, -15.4], [0, x < 19 ? PI / 2 : -PI / 2, 0]);
  put(new THREE.PlaneGeometry(26.4, 5.4), m.black, [19.5, FACET + 2.8, -21.8]);
  for (const x of [9.6, 29.4]) { lathe([[1.9, 0], [1.9, 1.8], [1.4, 2]], m.steel, [x, FACET + .4, -15], up, 20); lathe([[1, 0], [.9, .4], [0, .5]], m.grey, [x + (x < 19 ? 3.4 : -3.4), FACET + .4, -8], up, 14) }

  // ---------------- ends: lugs, covers ----------------
  for (const s of [-1, 1]) {
    flank(rect(5, 4.6, 1.6, -13.4, 25.4), s < 0 ? -55.7 : 54, s < 0 ? -54 : 55.7, m.steel, { r0: .4, r1: .4 });
    put(new THREE.TorusGeometry(2.5, .52, 8, 28), m.steel, [s * 57.2, 25, -13.4], [.25, 0, 0]);
  }
  flank(rect(.3, 46, .1, -8, -5), 54, 54.83, m.seam, { r0: 0, r1: 0 }); flank(rect(.3, 46, .1, -17, -5), 54, 54.83, m.seam, { r0: 0, r1: 0 }); for (const y of [17.8, 6, -28]) flank(rect(9, .3, .1, -12.5, y), 54, 54.83, m.seam, { r0: 0, r1: 0 });
  lathe([[.9, 0], [.8, .12], [0, .16]], m.steel, [-54.75, 24.4, -5.5], [0, -PI / 2, 0], 16);

  // ---------------- back: screen, buttons ----------------
  slab([[-27.2, -26.9, 1], [-27.2, -22.7, .5], [31.6, -22.7, .5], [31.6, -26.9, .5]], 20, TOP - 1.2, m.back, { r0: 0, r1: .7 });
  slab([[32, -27, .5], [32, -22, .5], [53.4, -22, 1], [53.4, -27, 4]], 20, TOP - .9, m.back, { r0: 0, r1: .8 });
  face(rect(80.6, 52.8, 2, 13.1, -3.8), -27.2, -22.2, m.back, { r0: .7, r1: 0 }); face(rect(78.4, 46.4, 1.6, 13.1, -6.2), -27.5, -27, m.screen, { r0: .2, r1: 0 });
  slab([[-54.6, -26.6, 4], [-54.6, -21, 1], [-27.7, -21, .5], [-27.7, -26.6, .5]], -30.6, TOP - 1.2, m.back, { r0: 1.2, r1: 1 });
  const btn = (r, x, y) => lathe([[r + .5, 0], [r + .5, .3], [r, .35], [r, 1], [r - .5, 1.3], [0, 1.4]], m.button, [x, y, -26.5], back, 28);
  btn(3, -32.6, 11); btn(3.2, -32.6, -19.6); btn(3.2, -46.6, -22);
  lathe([[9.6, 0], [9.4, .9], [8, 1.5], [5, 1.3], [4.6, .5]], m.button, [-41, -5.6, -26.5], back, 48); lathe([[4.4, 0], [4.4, 1.2], [4, 1.6], [0, 1.6]], m.button, [-41, -5.6, -26.5], back, 32);
  face([[-52, 8, 2], [-39, 8, 2], [-39, 14, 2], [-34, 18, 2], [-34, 23, 2], [-52, 23, 2]], -27.6, -26.4, m.leather, { r0: .6, r1: 0 });
  mark(9, 2.1, (g, w, h) => drawSony(g, h * .2, h * .15, h * .7, '#8f8f8f'), [14, -28, -27.56], back, 20);
  // underneath: tripod thread, no label
  lathe([[4.4, 0], [4.2, .3], [3.4, .3], [3.3, -.2]], m.steel, [AXIS.x, -30.95, -10], [PI / 2, 0, 0], 32); lathe([[3.3, .1], [0, .1]], m.hole, [AXIS.x, -30.95, -10], [PI / 2, 0, 0], 24);
}

/** The white lid of the flash, around the middle of its place in the top plate. Its back half is flat, the front falls away from a curved ridge. */
export function hatchLid() {
  const { w, z0, z1 } = HATCH, nx = 20, nz = 24, r = .55, pos = [], hx = w / 2;
  const height = (x, z) => { const u = x / hx, zc = -11 - 2.6 * u ** 4, t = clamp((z - zc) / (z1 - zc)); return 29.95 - .25 * u * u - (t > 0 ? (.25 * sm(0, .06, t) + (2.2 + 1.3 * u * u) * t ** 1.15) : 0) };
  const at = (i, j) => { // round edge: the outer rows bend down
    const ease = q => .5 - .5 * Math.cos(q * PI), x = mix(-hx, hx, i / nx * .6 + ease(i / nx) * .4), z = mix(z0, z1, j / nz * .7 + ease(j / nz) * .3), e = Math.min(hx - Math.abs(x), z - z0, z1 - z), d = e < r ? r - Math.sqrt(Math.max(0, r * r - (r - e) ** 2)) : 0; return [x, height(x, z) - d, z];
  };
  const G = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j) => at(i, j))), quad = (a, b, c, d) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) quad(G[i][j], G[i][j + 1], G[i + 1][j + 1], G[i + 1][j]);
  // walls: lower at the back, as the side of the lid is a wedge
  const low = p => [p[0] * .985, mix(24.2, Math.min(p[1] - 1.1, 25.6), sm(z0 + 5, -7, p[2])), p[2]], edge = [];
  for (let j = 0; j <= nz; j++) edge.push(G[0][j]); for (let i = 1; i <= nx; i++) edge.push(G[i][nz]); for (let j = nz - 1; j >= 0; j--) edge.push(G[nx][j]); for (let i = nx - 1; i > 0; i--) edge.push(G[i][0]);
  edge.forEach((a, k) => { const b = edge[(k + 1) % edge.length]; quad(a, low(a), low(b), b) });
  // underside
  for (let k = 1; k < edge.length - 1; k++) { const a = low(edge[0]), b = low(edge[k]), c = low(edge[k + 1]); pos.push(...a, ...c, ...b) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return crease(g, 38);
}
