// The S5II body: shell, grip, viewfinder, controls, back, card compartment and door. Sizes in mm, see lumix-kit.js.
import { THREE, clamp, mix, rng } from './kit.js';
import { V, PI, basis, ring, inset, loft, puff, alongX, alongY, alongZ, rect, turn, grooved, text, word, INK, TYPE } from './lumix-kit.js';

export const SLOT = V(-53.7, -31.5, -27);                 // centre of the card when it sits in the lower slot
export const DOOR = { x: -73.4, z: -4, y0: -46, y1: 12 };
const AX = 8;                                             // the viewfinder sits over the lens axis
const slope = z => Math.max(0, z - 6) * .23, lean = Math.atan(.23);
const fall = (y, z) => y - slope(z) * clamp((y + 10) / 30); // the grip top falls away to the shutter
const along = (keys, x) => { if (x <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (x <= keys[i][0]) return mix(keys[i - 1][1], keys[i][1], (x - keys[i - 1][0]) / (keys[i][0] - keys[i - 1][0])); return keys[keys.length - 1][1] };

export function buildBody(B, P, m, camera) {
  const put = B.put, { mark, print } = P;
  const pf = (outline, t0, t1, map, mat, o = {}) => put(puff(outline, t0, t1, map, o), mat);
  const slab = (pts, y0, y1, mat, o) => pf(pts, y0, y1, alongY, mat, o);                               // outline in (x, z)
  const face = (pts, z0, z1, mat, o) => pf(pts, z0, z1, alongZ, mat, o);                               // outline in (x, y)
  const flank = (pts, x0, x1, mat, o) => pf(pts, x0, x1, alongX, mat, o);                              // outline in (z, y)
  const up = [-PI / 2, 0, 0], back = [0, PI, 0];
  const lathe = (profile, mat, p, rot, n = 48) => put(turn(profile, n), mat, p, rot);
  const flat = (a = 0) => basis(V(Math.cos(a), 0, -Math.sin(a)), V(-Math.sin(a), 0, -Math.cos(a)), V(0, 1, 0)); // lying on a top face
  const top = flat(PI);                                                                                  // read by the one holding the camera
  const radial = (dx, dz) => { const r = V(-dx, 0, -dz), u = V(0, 1, 0).cross(r); return basis(r, u, V(0, 1, 0)) }; // on a dial: reads towards its centre
  const tube = (pts, r, mat, closed = true, seg = 40) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed, 'catmullrom', .5), seg, r, 8, closed), mat);

  // ---------------- dial tops: brushed in circles, their own little sheet ----------------
  const tops = [];
  const dialTop = (x, y, z, r) => { const g = new THREE.CircleGeometry(r, 56); g.rotateX(-PI / 2); g.translate(x, y, z); tops.push(g.toNonIndexed()) };

  // ---------------- shell ----------------
  const plan = [[-44, -38, 3], [60, -38, 6.5], [60, 8, 5.5], [54.5, 14, 4], [-44, 14, 2]];
  const gap = [[-44, -37.4, 3], [59.4, -37.4, 6], [59.4, 7.7, 5], [54.2, 13.4, 4], [-44, 13.4, 2]];
  slab(plan, -46.8, 21.2, m.paint, { r0: .6, r1: .6, steps: 2 });
  slab(gap, 21, 22, m.hole, { r0: 0, r1: 0 });                                                          // seam under the top plate
  slab(plan, 21.7, 25.6, m.plate, { r0: .5, r1: 2.1, steps: 5 });
  slab(gap, -47.4, -46.6, m.hole, { r0: 0, r1: 0 });
  slab(plan, -51, -47.2, m.paint, { r0: 2, r1: .4, steps: 4 });

  // ---------------- grip ----------------
  const gripZ = y => along([[-49, -3.6], [-42, -1.4], [-32, 0], [-17, -1.9], [-5, -1.5], [6, 0], [13, .9], [20, -.3]], y);
  const gripX = y => along([[-49, 1.8], [-40, .5], [-20, 0], [0, .3], [20, -.2]], y);
  put((() => {
    const base = ring([[-74, -4, .6], [-74, 14, 8], [-69.5, 30, 12], [-57.5, 36, 11], [-46, 33, 9], [-39, 21, 6], [-33.5, 13, 4], [-29, 10, 2], [-29, -4, .6]], 10, 5), levels = [];
    const at = (d, y) => levels.push((d > 0 ? inset(base, d) : base).map(([x, z]) => { const w = clamp(z / 34), zz = z + gripZ(y) * w, xx = x + gripX(y) * clamp((-44 - x) / 28); return [xx, fall(y, zz), zz] }));
    for (let i = 0; i <= 6; i++) { const f = i / 6 * PI / 2; at(4.6 * (1 - Math.sin(f)), -49.4 + 4.6 * (1 - Math.cos(f))) }
    for (let y = -41; y < 18; y += 4.2) at(0, y);
    for (let i = 0; i <= 3; i++) { const f = i / 3 * PI / 2; at(1.3 * (1 - Math.cos(f)), 18.4 + 1.3 * Math.sin(f)) }
    return loft(levels);
  })(), m.leather);
  // top deck of the grip, one glossy shell that runs down to the shutter
  const mound = (x, z) => 1.3 * Math.exp(-((x + 57) ** 2 + (z - 25) ** 2) / 90);
  pf([[-74, -38.6, 5], [-74.1, 15, 8], [-69.6, 30.3, 12], [-57.2, 36.2, 11], [-45.6, 33.5, 9], [-39.8, 22, 6], [-36, 8, 3], [-33, -38, 2]], 19, 25.6,
    (x, z, y) => [x, fall(y, z) + (y > 23 ? mound(x, z) : 0), z], m.plate, { r0: 1.2, r1: 3, steps: 6, arc: 9, straight: 12, max: 6 });
  slab([[-73, -37, 5], [-73, 14, 7], [-68.5, 28, 13], [-57, 33.5, 12], [-46, 32, 9], [-40, 14, 4], [-33, -37, 2]], -51, -47, m.paint, { r0: 2, r1: .4 });
  // behind it the card compartment, sunk into the grip end: floor at x = -70, a rubber lip at the back
  slab([[-70, -38, 1], [-70, -3, .5], [-29, -3, .5], [-29, -38, 3]], -49, 21, m.paint);
  slab([[-74.2, -34.6, 1.2], [-69.5, -34.6, .5], [-69.5, -38.8, 2], [-72.5, -38.8, 2]], -48, 20, m.rubber, { r0: 1.2, r1: 1.2 });
  slab([[-74.2, -38.2, 2], [-74.2, -3, .5], [-68, -3, .5], [-68, -38, 3]], 12.4, 21, m.plate, { r0: .8, r1: 1.2 });
  slab([[-74.2, -38.2, 2], [-74.2, -3, .5], [-68, -3, .5], [-68, -38, 3]], -50, -46.4, m.plate);
  // thumb rest: textured back of the grip and the ridge it climbs to
  face([[-72.6, -46.5, 3], [-33, -46.5, 1], [-33, -2, 1], [-72.6, -2, 2]], -39.2, -37.6, m.leather, { r0: .8, r1: 0 });
  face([[-72.8, -46, 3], [-56, -46, 6], [-58, -30, 14], [-61, -8, 10], [-54, 4, 8], [-49.5, 10, 3], [-60, 20, 4], [-72.8, 20, 3]], -41.6, -37.6, m.leather, { r0: 2.6, r1: 0, steps: 6 });
  // leatherette beside the mount and in the hollow of the grip, the S5II plate
  face([[40.8, -45.5, 3], [58.4, -45.5, 4], [58.4, 3.2, 2], [40.8, 3.2, 2]], 13.4, 15.3, m.leather, { r0: 0, r1: 1 });
  face([[-29.5, -45, 2], [-23, -45, 2], [-23, 0, 2], [-29.5, 8, 2]], 13.4, 15.2, m.leather, { r0: 0, r1: .9 });
  face(rect(15.2, 9, 1.6, 47, 11), 13.5, 15.7, m.gloss, { r0: 0, r1: .7 });
  mark(13.6, 7.2, (g, w, h) => {
    g.font = `500 ${h * .78}px ${TYPE}`; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; const a = g.measureText('S5').width, tall = h * .562, top_ = h * .22, stem = h * .085, serif = h * .2, bar = h * .072, sp = h * .075, x = (w - a - h * .13 - serif * 2 - sp) / 2;
    g.fillStyle = INK; g.fillText('S5', x, top_ + tall);
    g.fillStyle = '#d3202b'; for (let i = 0; i < 2; i++) { const l = x + a + h * .13 + i * (serif + sp); g.fillRect(l + (serif - stem) / 2, top_, stem, tall); g.fillRect(l, top_, serif, bar); g.fillRect(l, top_ + tall - bar, serif, bar) }
  }, [47, 11, 15.76], [0, 0, 0], 32);
  lathe([[1.6, 0], [1.3, .7], [0, .9]], m.gloss, [55.4, 17.5, 13.6], [0, .45, 0], 20);
  // buttons on the front: lens release, function button
  lathe([[6.6, 0], [6.6, 1.8], [5.6, 2.6], [4.9, 2.6], [4.9, 1.6]], m.paint, [-30.6, -16, 13.4]);
  lathe([[4.6, 0], [4.6, 3.6], [3.9, 4.4], [2, 4.7], [0, 4.75]], m.gloss, [-30.6, -16, 13.4]);
  lathe([[4, 0], [3.8, .9], [3, 1.2], [2.9, .8], [2.4, 1.7], [0, 1.9]], m.dial, [-31.5, -36, 13.6]);
  flank(rect(4, 14, 1.6, 14.6, -33), -28, -26.6, m.plate, { r0: .6, r1: .6 });

  // ---------------- port covers on the other end ----------------
  flank(rect(40, 66, 5, -15, -13), 59.4, 60.7, m.leather, { r0: 0, r1: .9 });
  for (const [y, h, label] of [[2.6, 16.5, 'MIC'], [-17, 20, 'HDMI'], [-37.4, 15, 'USB']]) {
    flank(rect(16.4, h + 1.4, 3.6, -9, y), 60.1, 60.95, m.hole, { r0: 0, r1: 0 });
    flank(rect(15, h, 3, -9, y), 60.2, 61.9, m.rubber, { r0: 0, r1: .9 });
    mark(10, 2.6, word(label, .85, 600, '#77797c'), [61.97, y, -9], basis(V(0, -1, 0), V(0, 0, -1), V(1, 0, 0)), 16);
  }
  // REMOTE cover, high on the grip end
  flank(rect(17.4, 8.8, 2, 6.5, 15.4), -75.1, -73.6, m.rubber, { r0: .7, r1: 0 });
  mark(13, 3, word('REMOTE', .78, 700, '#6d6f73'), [-75.16, 15.4, 6.5], [0, -PI / 2, 0], 22);

  // ---------------- viewfinder hump ----------------
  {
    const sec = (yb, wb, ym, wm, yt, wt, r, zOf, d = 0) => inset(ring([[-wb, yb, 1], [wb, yb, 1], [wm, ym, r], [wt, yt, r], [-wt, yt, r], [-wm, ym, r]], 6, 3), d).map(([x, y]) => [AX + x, y, zOf(y)]);
    const F = [27, 22.3, 32.6, 21.8, 44.2, 18.4, 1.1], fz = y => 23 - (y - 27) * .27, z = v => () => v;
    put(loft([
      sec(24.5, 15.5, 36, 15.5, 45.4, 11.6, 2.4, z(-47.4), .2), sec(24, 16.5, 36, 16.5, 46.2, 12.6, 2, z(-46)), sec(22, 24, 33, 21, 47, 13, 2, z(-33)),
      sec(22, 26, 32, 23.4, 47, 13.2, 1.3, z(-22)), sec(23, 26, 31.6, 24, 46.5, 13.8, 1.1, z(-5)), sec(24.5, 25, 31, 23.4, 45, 17, 1, z(8)),
      sec(...F, y => fz(y) - .9), sec(...F, y => fz(y) - .25, .3), sec(...F, fz, 1)], { deg: 48 }), m.hump);
    face([[AX - 17.5, 20, 2], [AX + 17.5, 20, 2], [AX + 21, 28.5, 1], [AX - 21, 28.5, 1]], -2, 18, m.paint, { r0: 0, r1: .8 });
    // LUMIX, drawn letter by letter: wide, even strokes
    mark(31, 6.9, (g, w, h) => {
      const H = w / 5.2, s = H * .165, y0 = (h - H) / 2; let x = (w - H * (.72 + .9 + 1.1 + .22 + .98 + 4 * .25)) / 2;
      g.fillStyle = '#bebeb9';
      const poly = pts => { g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](x + a, y0 + b)); g.closePath(); g.fill() };
      poly([[0, 0], [s, 0], [s, H - s], [H * .72, H - s], [H * .72, H], [0, H]]); x += H * .97;                       // L
      { const W = H * .9; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + s, y0); g.lineTo(x + s, y0 + H * .62); g.bezierCurveTo(x + s, y0 + H * .9, x + W * .3, y0 + H - s, x + W / 2, y0 + H - s); g.bezierCurveTo(x + W * .7, y0 + H - s, x + W - s, y0 + H * .9, x + W - s, y0 + H * .62); g.lineTo(x + W - s, y0); g.lineTo(x + W, y0); g.lineTo(x + W, y0 + H * .63); g.bezierCurveTo(x + W, y0 + H * .9, x + W * .8, y0 + H, x + W / 2, y0 + H); g.bezierCurveTo(x + W * .2, y0 + H, x, y0 + H * .9, x, y0 + H * .63); g.fill(); x += W + H * .25 }
      { const W = H * 1.1; poly([[0, 0], [s * 1.25, 0], [W / 2, H * .7], [W - s * 1.25, 0], [W, 0], [W, H], [W - s, H], [W - s, s * 1.5], [W / 2 + s * .55, H], [W / 2 - s * .55, H], [s, s * 1.5], [s, H], [0, H]]); x += W + H * .25 }
      poly([[0, 0], [s, 0], [s, H], [0, H]]); x += H * .47;                                                           // I
      { const W = H * .98; poly([[0, 0], [s * 1.25, 0], [W / 2, H * .37], [W - s * 1.25, 0], [W, 0], [W / 2 + s * .66, H / 2], [W, H], [W - s * 1.25, H], [W / 2, H * .63], [s * 1.25, H], [0, H], [W / 2 - s * .66, H / 2]]) }
    }, [AX, 35.9, 23 - 8.9 * .27 + .07], [-Math.atan(.27), 0, 0], 26);
    // vent slots and the white index mark on the upper side facets
    for (const s of [-1, 1]) {
      const on = (f, z) => V(AX + s * (23.7 - f * 9.9), 31.7 + f * 15, z), dir = V(-s * .55, .835, 0), n = V(s * .835, .55, 0), q = basis(dir.clone().cross(n), dir, n);
      for (let i = 0; i < 4; i++) put(new THREE.BoxGeometry(1.1, 6.6, .5), m.hole, on(.24, -5.5 - i * 2.7).addScaledVector(n, .06).toArray(), q);
      mark(.9, 3.6, (g, w, h) => { g.fillStyle = INK; g.fillRect(0, 0, w, h) }, on(.7, -10).addScaledVector(n, .09).toArray(), q, 20);
    }
  }
  // hot shoe: bare metal rails, worn, with five contacts
  slab(rect(23.4, 25.5, 1.4, AX, -34.6), 45.4, 48.7, m.hump, { r0: 0, r1: .8 });
  slab(rect(18.4, 20.5, .5, AX, -35.2), 48.4, 49.15, m.steel, { r0: 0, r1: .2 });
  for (const s of [-1, 1]) {
    slab(rect(1.9, 21, .4, AX + s * 10, -35.2), 48.5, 51.5, m.steel, { r0: 0, r1: .3 });
    slab(rect(4.3, 21, .8, AX + s * 8.75, -35.2), 51.2, 52.3, m.chrome, { r0: .15, r1: .35 });
  }
  lathe([[3.5, 0], [3.3, .25], [2.9, .25]], m.hole, [AX, 49.15, -32], up, 32);
  lathe([[2.5, 0], [2.4, .55], [1.8, .7], [0, .72]], m.chrome, [AX, 49.15, -32], up, 32);
  for (const [dx, dz, gold] of [[2.3, -4.6, 0], [2.3, -8.2, 1], [-2.6, -4.6, 0], [-2.6, -8.2, 0]]) lathe([[1.05, 0], [.95, .5], [0, .55]], gold ? m.brass : m.chrome, [AX + dx, 49.15, -32 + dz], up, 16);
  lathe([[.7, 0], [.6, .3], [0, .3]], m.hole, [AX, 49.15, -27.4], up, 12);
  slab(rect(8, 2.2, .6, AX, -40.4), 49, 49.5, m.hole, { r0: 0, r1: 0 });

  // ---------------- eyepiece, eyecup, diopter wheel ----------------
  face(rect(36.5, 23, 5, AX, 33), -56, -42, m.paint, { r0: 1.6, r1: 1 });
  {
    const cup = (w, h, r, z) => ring(rect(w, h * .94, r, AX, 28.6), 12, 6).map(([x, y]) => [x, y, z]);
    put(loft([cup(43, 30, 11, -51.5), cup(45.6, 32.6, 13, -54), cup(47.2, 34.4, 14, -61), cup(46.4, 33.6, 13.6, -63.2), cup(44, 31.4, 12.6, -64.4), cup(40, 28, 11.5, -64.5), cup(34.5, 23.5, 9, -63.4), cup(31, 21.5, 7.5, -61.6), cup(28.6, 20, 6, -58.2)], { deg: 62 }), m.rubber);
    face(rect(27.6, 18, 5.6, AX, 28.6), -58.6, -58, m.gloss, { r0: 0, r1: 0 });
    face(rect(20, 12.8, 3, AX, 28.6), -59.3, -58.6, m.hole, { r0: 0, r1: 0 });
    face(rect(5, 1.3, .6, AX, 42.4), -63, -58, m.rubber, { r0: .5, r1: .3 });
  }
  put(grooved(5.6, 0, 4.4, 34, .5), m.dial, [AX + 18.2, 32.5, -48], [0, PI / 2, 0]);
  lathe([[4, 0], [3.6, .7], [0, .8]], m.gloss, [AX + 22.6, 32.5, -48], [0, PI / 2, 0], 24);
  mark(15.5, 3.1, word('Panasonic', .95, 700, '#85878a'), [AX, 45.07, -51], top, 24);
  for (const s of [-1, 1]) slab(rect(3, 1.1, .5, AX + s * 11, -51), 44.6, 45.06, m.hole, { r0: 0, r1: 0 });

  // ---------------- top, badge side: drive dial with its crimson ring ----------------
  {
    const x = 45.5, z = -14.5;
    lathe([[12.1, 0], [12.1, 1], [11.2, 1.7], [10.4, 1.7]], m.plate, [x, 25.3, z], up, 56);
    lathe([[10.9, 0], [11.45, .35], [11.45, .9], [10.9, 1.25], [10, 1.25]], m.red, [x, 26.8, z], up, 72);
    put(grooved(11.1, 0, 5.8, 62, .5, 'diamond', 4), m.dial, [x, 28, z], up);
    lathe([[10.9, 0], [10.95, .5], [10.4, 1], [0, 1]], m.dial, [x, 33.75, z], up, 64);
    dialTop(x, 34.79, z, 10.2);
    const icon = [(g, w) => { g.strokeRect(w * .24, w * .14, w * .52, w * .72) },
      (g, w) => { g.strokeRect(w * .16, w * .3, w * .52, w * .56); g.strokeRect(w * .32, w * .14, w * .52, w * .56); g.fillRect(w * .34, w * .42, w * .1, w * .34) },
      (g, w) => { g.strokeRect(w * .16, w * .3, w * .52, w * .56); g.strokeRect(w * .32, w * .14, w * .52, w * .56); for (const k of [.28, .46]) g.fillRect(w * k, w * .42, w * .09, w * .34) },
      (g, w) => { g.fillRect(w * .14, w * .2, w * .72, w * .6); g.fillStyle = '#141517'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) g.fillRect(w * (.2 + i * .16), w * (.26 + j * .17), w * .09, w * .09) },
      (g, w) => { g.beginPath(); g.arc(w / 2, w / 2, w * .32, -1.15, 4.3); g.stroke(); g.beginPath(); g.moveTo(w / 2, w * .1); g.lineTo(w / 2, w * .52); g.stroke() },
      (g, w) => { g.beginPath(); g.arc(w / 2, w / 2, w * .32, -1.15, 4.3); g.stroke(); g.beginPath(); g.moveTo(w / 2, w * .1); g.lineTo(w / 2, w * .5); g.moveTo(w / 2, w * .52); g.lineTo(w * .66, w * .62); g.stroke() }];
    [-90, -52, -14, 20, 58, 92].forEach((deg, i) => { const a = deg * PI / 180, dx = Math.sin(a), dz = Math.cos(a); mark(3.7, 3.7, (g, w) => { g.strokeStyle = g.fillStyle = INK; g.lineWidth = w * .09; icon[i](g, w) }, [x + dx * 7.3, 34.86, z + dz * 7.3], radial(dx, dz), 24) });
    mark(1.6, .5, (g, w, h) => { g.fillStyle = INK; g.fillRect(0, 0, w, h) }, [x - 3.5, 34.86, z + 1.6], flat(.5), 20);
  }
  // ---------------- top, grip side ----------------
  {
    const x = -27, z = -13;
    lathe([[12.9, 0], [12.9, 1], [12, 1.8], [11, 1.8]], m.plate, [x, 25.3, z], up, 56);
    put(grooved(12.2, 0, 7, 58, .62, 'diamond', 5), m.dial, [x, 27, z], up);
    lathe([[12, 0], [12.1, .7], [11.4, 1.35], [0, 1.35]], m.dial, [x, 33.95, z], up, 72);
    dialTop(x, 35.34, z, 11.2);
    [['iA', 270], ['P', 236], ['A', 203], ['S', 165], ['M', 128], ['▮M', 92], ['S&Q', 57], ['C1', 22], ['C2', -16], ['C3', -54]].forEach(([s, deg]) => {
      const a = deg * PI / 180, dx = Math.sin(a), dz = Math.cos(a);
      mark(s.length > 2 ? 5.2 : 4.2, 3.5, s === '▮M' ? (g, w, h) => { g.strokeStyle = g.fillStyle = INK; g.lineWidth = h * .08; g.strokeRect(w * .08, h * .34, h * .34, h * .34); g.beginPath(); g.arc(w * .17, h * .22, h * .09, 0, 7); g.arc(w * .34, h * .22, h * .09, 0, 7); g.fill(); text(g, 'M', w * .73, h * .54, h * .78, 600) } : word(s, s.length > 2 ? .68 : .9, 500),
        [x + dx * 8.1, 35.42, z + dz * 8.1], radial(dx, dz), 24);
    });
  }
  // on/off lever under the mode dial
  put(puff(rect(5.4, 9.6, 2), 0, 3.4, alongY, { r0: .2, r1: 1.1 }), m.dial, [-39.6, 25.5, -19.5], [0, -.62, 0]);
  mark(.8, 3, (g, w, h) => { g.fillStyle = '#d9c9a0'; g.fillRect(0, 0, w, h) }, [-40.4, 28.95, -20.6], flat(-.62), 22);
  mark(5.6, 2.4, word('OFF', .96, 600), [-47.6, 25.66, -23], top, 26);
  mark(4.4, 2.4, word('ON', .96, 600), [-47.6, 25.66, -16.6], top, 26);
  // record button, lamp, focal plane mark
  lathe([[5.3, 0], [5.3, .8], [4.6, 1.35], [4, 1.35], [3.9, .6]], m.gloss, [-54.8, 25.3, -6.5], up, 40);
  lathe([[3.6, 0], [3.6, 1.9], [3.1, 2.5], [1.6, 2.75], [0, 2.8]], m.rec, [-54.8, 25.3, -6.5], up, 40);
  lathe([[1, 0], [.9, .4], [0, .45]], m.gun, [-46.6, 25.5, -5], up, 16);
  mark(3.4, 5, (g, w, h) => { g.strokeStyle = INK; g.lineWidth = w * .09; g.beginPath(); g.arc(w / 2, h / 2, w * .28, 0, 7); g.moveTo(w / 2, h * .08); g.lineTo(w / 2, h * .92); g.stroke() }, [-66, 25.67, -8], top, 20);
  // WB, ISO, exposure on their raised ridge
  {
    const lift = (y, z) => y - slope(z) * .9;
    pf([[-73.6, 2.6, 3], [-44.5, 2.6, 2.6], [-44.5, 14, 3], [-73.6, 14, 4]], 23.5, 26.7, (x, z, y) => [x, lift(y, z), z], m.plate, { r0: 0, r1: 1.6, steps: 5, straight: 8, max: 6 });
    [['WB', -50.4], ['ISO', -59.7], ['±', -69]].forEach(([s, x]) => {
      const rot = [-PI / 2 + .2, 0, 0], y = lift(26.5, 8.4), n = V(0, Math.cos(.2), Math.sin(.2));
      lathe([[4.4, 0], [4.3, .7], [3.7, .7], [3.6, .1]], m.hole, [x, y, 8.4], rot, 32);
      lathe([[3.5, 0], [3.5, 1.3], [3, 1.9], [0, 2.05]], m.gloss, [x, y, 8.4], rot, 32);
      mark(5.8, 4.4, s === '±' ? (g, w, h) => { g.fillStyle = INK; g.fillRect(w * .22, h * .1, w * .56, h * .8); g.strokeStyle = '#101112'; g.lineWidth = h * .07; g.beginPath(); g.moveTo(w * .22, h * .9); g.lineTo(w * .78, h * .1); g.moveTo(w * .3, h * .3); g.lineTo(w * .5, h * .3); g.moveTo(w * .4, h * .2); g.lineTo(w * .4, h * .42); g.moveTo(w * .52, h * .72); g.lineTo(w * .7, h * .72); g.stroke() } : word(s, s === 'ISO' ? .6 : .66, 700),
        V(x, y, 8.4).addScaledVector(n, 2.14).toArray(), new THREE.Quaternion().setFromEuler(new THREE.Euler(.2, 0, 0)).multiply(flat(PI)), 30);
    });
  }
  // shutter button inside the front dial, leaning with the grip
  {
    const at = k => [-57, 25.4 - slope(25) + mound(-57, 25) - .6 + Math.cos(lean) * k, 25 + Math.sin(lean) * k], tilt = [-PI / 2 + lean, 0, 0];
    lathe([[11, -3], [11, .6], [10.2, 1.2], [9, 1.2]], m.plate, at(0), tilt, 64);
    put(grooved(10.1, .6, 4.6, 46, .7), m.dial, at(0), tilt);
    lathe([[9.5, 0], [9.2, .55], [7.4, .7], [6.9, -.4]], m.dial, at(4.4), tilt, 64);
    lathe([[6.3, 0], [6.25, 2.2], [5.7, 2.9], [4.7, 2.8], [3, 2.35], [0, 2.2]], m.gloss, at(3.9), tilt, 56);
  }
  // the plain rear dial
  lathe([[10.6, 0], [10.6, .8], [9.8, 1.5], [9, 1.5]], m.plate, [-65, 25.2, -28.5], up, 48);
  put(grooved(9.9, 0, 5.6, 66, .42), m.dial, [-65, 26.4, -28.5], up);
  lathe([[9.6, 0], [9.6, .4], [9, .9], [0, .9]], m.dial, [-65, 31.95, -28.5], up, 56);
  dialTop(-65, 32.89, -28.5, 8.8);

  // ---------------- strap lugs, bare: nothing hangs on them ----------------
  slab(rect(4.6, 13, 2, -72.6, -15), 24.4, 26.9, m.dial, { r0: .2, r1: .9 });
  tube([[-73.6, 25.6, -19.6], [-76.6, 27, -18.6], [-77.6, 27.6, -15], [-76.6, 27, -11.4], [-73.6, 25.6, -10.4], [-73.4, 25.4, -15]], .85, m.gun);
  flank(rect(11, 8, 2.6, -15, 17), 59.5, 62.2, m.dial, { r0: 0, r1: .9 });
  tube([[61.6, 17, -20], [64.8, 16.4, -19], [66, 16.2, -15], [64.8, 16.4, -11], [61.6, 17, -10], [61.4, 17, -15]], .9, m.gun);

  // ---------------- back: closed screen ----------------
  face(rect(80.5, 51.5, 3, 7, -22.6), -43.8, -38.2, m.back, { r0: 1.1, r1: .3 });
  face(rect(79, 50, 2, 7, -22.6), -38.3, -37.6, m.hole, { r0: 0, r1: 0 });
  face(rect(2.2, 48, 1, 43, -22.6), -44.4, -43.6, m.door, { r0: .5, r1: 0 });
  for (const y of [-39.6, -22.6, -5.6]) face(rect(10.4, 16, 1.6, 53.4, y), -44, -37.6, m.plate, { r0: 1.8, r1: 0, steps: 5 });
  mark(32, 7.4, (g, w, h) => { g.translate(w / 2, h / 2); g.scale(1.2, 1); g.letterSpacing = `${h * .06}px`; text(g, 'LUMIX', 1.6, 2.2, h * .82, 700, '#020203'); text(g, 'LUMIX', 0, 0, h * .82, 700, '#37393d') }, [7, -22.6, -43.86], back, 18);

  // ---------------- back: buttons, joystick, wheel ----------------
  const button = (label, r, x, y, z, size = [1.8, 1.4]) => {
    lathe([[r + 1.3, 0], [r + 1.2, 1], [r + .45, 1], [r + .3, .2]], m.paint, [x, y, z], back, 32);
    lathe([[r, 0], [r, 1.5], [r - .55, 2.1], [0, 2.25]], m.gloss, [x, y, z], back, 32);
    if (label) mark(r * size[0], r * size[1], label, [x, y, z - 2.33], back, 30);
  };
  face(rect(27, 16.5, 3, 45, 13.6), -40, -37.4, m.paint, { r0: 1.4, r1: 0 });
  button((g, w, h) => { g.strokeStyle = g.fillStyle = INK; g.lineWidth = h * .09; g.strokeRect(w * .2, h * .16, w * .6, h * .68); g.beginPath(); g.moveTo(w * .4, h * .32); g.lineTo(w * .66, h * .5); g.lineTo(w * .4, h * .68); g.fill() }, 3.4, 51.4, 13.6, -39.8);
  button(word('LVF', .66, 600), 3.4, 39.8, 13.6, -39.8);
  // focus mode lever with the AF area button in it
  lathe([[9, 0], [9, 2], [8.4, 2.6], [8.3, 6.4], [7.4, 7.2], [5, 7.2]], m.dial, [-29, 11, -37.6], back, 56);
  button((g, w, h) => { g.strokeStyle = INK; g.lineWidth = h * .07; g.strokeRect(w * .18, h * .16, w * .64, h * .68); g.beginPath(); g.moveTo(w * .5, h * .24); g.lineTo(w * .5, h * .76); g.moveTo(w * .26, h * .5); g.lineTo(w * .74, h * .5); g.stroke() }, 3.8, -29, 11, -44.6, [1.4, 1.4]);
  face(rect(3, 5.4, 1.4, -36.4, 7.5), -44.4, -40, m.dial, { r0: 1, r1: 0 });
  print(11.5, 2.4, word('S C MF', .95, 600), (u, v) => { const a = -u / 8.45 + .12; return [-29 + Math.sin(a) * 8.45, 11 + Math.cos(a) * 8.45, -42 + v] }, 28, 14, 1);
  mark(.8, 2.8, (g, w, h) => { g.fillStyle = INK; g.fillRect(0, 0, w, h) }, [-24.5, 25.67, -35.5], flat(0), 22);
  // AF ON, joystick, Q, rear wheel, playback and DISP
  lathe([[7.4, 0], [7.2, 3.6], [6.2, 4.2], [5.2, 3.6]], m.paint, [-52.5, 14, -37.8], back);
  button((g, w, h) => text(g, 'AF ON', w / 2, h * .54, h * .5, 700), 4.3, -52.5, 14, -41.2, [1.9, 1.1]);
  lathe([[7, 0], [6.8, 3.2], [5.6, 4.2], [5, 3], [4.6, 2.4]], m.plate, [-43.6, 3.6, -37.8], back);
  put(grooved(3.9, -2.4, 2.4, 22, .45), m.rubber, [-43.6, 3.6, -43]);
  lathe([[3.6, 0], [3.3, .5], [0, .6]], m.rubber, [-43.6, 3.6, -45.4], back, 24);
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i * i + j * j < 6) lathe([[.45, 0], [.3, .4], [0, .45]], m.rubber, [-43.6 + i * 1.25, 3.6 + j * 1.25, -45.95], back, 8);
  button(word('Q', .82, 700), 3.5, -46.6, -9.4, -40.6, [1.6, 1.6]);
  lathe([[12.2, 0], [12, 3], [11.2, 3.4], [10.6, 2.6]], m.paint, [-50, -25.8, -38.6], back, 56);
  put(grooved(10.4, -1.9, 1.9, 30, 1.15), m.dial, [-50, -25.8, -43]);
  lathe([[9.4, 0], [9, .6], [5.6, .9], [5.3, .2]], m.dial, [-50, -25.8, -44.8], back, 56);
  lathe([[4.9, 0], [4.9, 1.7], [4.2, 2.3], [0, 2.4]], m.gloss, [-50, -25.8, -44.8], back, 40);
  mark(8, 7.4, (g, w, h) => { text(g, 'MENU', w / 2, h * .34, h * .27, 700); text(g, '/SET', w / 2, h * .68, h * .27, 700) }, [-50, -25.8, -47.3], back, 28);
  button((g, w, h) => { g.strokeStyle = g.fillStyle = INK; g.lineWidth = h * .11; g.beginPath(); g.moveTo(w * .34, h * .3); g.lineTo(w * .62, h * .3); g.arc(w * .62, h * .52, h * .22, -PI / 2, PI / 2); g.lineTo(w * .34, h * .74); g.stroke(); g.beginPath(); g.moveTo(w * .16, h * .3); g.lineTo(w * .38, h * .1); g.lineTo(w * .38, h * .5); g.fill() }, 3, -42.4, -41, -39, [1.7, 1.7]);
  button(word('DISP', .7, 700), 3.2, -54.4, -40.6, -40.4, [1.8, 1.1]);
  mark(2.6, 3.2, (g, w, h) => { g.strokeStyle = INK; g.lineWidth = w * .1; g.strokeRect(w * .2, h * .3, w * .6, h * .6); g.beginPath(); g.moveTo(w * .06, h * .2); g.lineTo(w * .94, h * .2); g.moveTo(w * .36, h * .08); g.lineTo(w * .64, h * .08); g.stroke() }, [-36.8, -41.4, -39.3], back, 24);

  // ---------------- card compartment ----------------
  const side = (w, h, r, d, bevel, mat, x, y, z) => flank(rect(w, h, r, z, y), x - d / 2, x + d / 2, mat, { r0: bevel, r1: bevel, steps: 2 });
  side(29.5, 58.4, 2, .4, .1, m.hole, -69.9, -17, -19.2);                                                  // the recess behind the door
  side(9, 57, 1.5, 1, .4, m.paint, -70.2, -17, -27.5);                                                     // rib that carries the two slots
  for (const y of [-6, SLOT.y]) { // two tall slots, one above the other
    side(6.2, 25.6, 1.4, 1.2, .4, m.plastic, -70.5, y, SLOT.z); side(2.9, 24.6, .9, .4, .1, m.hole, -71.1, y, SLOT.z);
    mark(2.6, 4, word(y > -20 ? '1' : '2', .7, 700, '#777a7e'), [-70.75, y + 6, -22], [0, -PI / 2, 0], 20);
  }
  for (const y of [8, -17, -42]) side(9, 7, 1.2, 3, .6, m.plastic, -70.6, y, -9);                           // hinge posts
  for (const y of [-6, -26]) { // two springs
    lathe([[.7, -8], [.7, 8]], m.chrome, [-72, y, -10], up, 8);
    for (let i = 0; i < 9; i++) put(new THREE.TorusGeometry(1.35, .34, 5, 12), m.chrome, [-72, y - 4 + i, -10], up);
  }
  side(3, 52, 1, .8, .25, m.plate, -70.5, -17, -15.5);

  // the brushed dial tops
  {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = rng(17);
    const k = g.createConicGradient(.4, 128, 128); [['#141518', 0], ['#2a2b2f', .11], ['#121316', .24], ['#18191c', .4], ['#303236', .6], ['#131417', .73], ['#1c1d20', .9], ['#141518', 1]].forEach(([col, at]) => k.addColorStop(at, col));
    g.fillStyle = k; g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 160; i++) { g.strokeStyle = r() < .5 ? 'rgba(0,0,0,.22)' : 'rgba(190,195,200,.07)'; g.lineWidth = .7; g.beginPath(); const a = r() * 7; g.arc(128, 128, r() * 126, a, a + .5 + r() * 2.5); g.stroke() }
    for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(200,195,185,${.1 + r() * .3})`; g.fillRect(r() * 256, r() * 256, 1.2, 1.2) }  // dust
    for (let i = 0; i < 7; i++) { g.strokeStyle = 'rgba(180,180,185,.22)'; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 40 - 20, y + r() * 14 - 7); g.stroke() }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const geo = new THREE.BufferGeometry();
    for (const [key, n] of [['position', 3], ['normal', 3], ['uv', 2]]) geo.setAttribute(key, new THREE.Float32BufferAttribute(tops.flatMap(o => Array.from(o.attributes[key].array)), n));
    const o = new THREE.Mesh(geo, m.M({ map: t, roughness: .46, metalness: .4, envMapIntensity: .8 })); o.castShadow = o.receiveShadow = true; camera.add(o);
  }
}

/** The card door, hinged at its front edge. Built around the hinge line; u runs from there towards the back. */
export function buildDoor(B, m) {
  const put = B.put, { y0, y1 } = DOOR;
  const edge = k => { const s = new THREE.Shape(); s.moveTo(k, y0 + k).lineTo(k, y1 - k).lineTo(29 - k, y1 - k).quadraticCurveTo(34.5 - k, y1 - 2 - k, 33.5 - k, -4).bezierCurveTo(32.5 - k, -14, 26.5 - k, -18, 27 - k, -28).bezierCurveTo(27.5 - k, -36, 33 - k, -39, 31.5 - k, y0 + 2 + k).quadraticCurveTo(30 - k, y0 + k, 27 - k, y0 + k).lineTo(k, y0 + k); return s };
  const plate = (shape, x0, x1, r, mat) => {
    const pts = []; for (const p of shape.getPoints(12)) if (!pts.length || Math.hypot(p.x - pts[pts.length - 1][0], p.y - pts[pts.length - 1][1]) > .01) pts.push([p.x, p.y]);
    if (Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) < .01) pts.pop();
    const levels = []; const at = (d, x) => levels.push(inset(pts, d).map(([u, v]) => [x, v, -u]));
    for (let i = 0; i <= 4; i++) { const f = i / 4 * PI / 2; at(r * (1 - Math.sin(f)), x0 + r * (1 - Math.cos(f))) }
    at(0, x1 - .2); at(.2, x1);
    put(loft(levels), mat);
  };
  plate(edge(0), -1.1, 1.1, .9, m.door);                                                                   // outer skin
  plate(edge(1.6), .95, 1.65, .15, m.plastic);                                                             // inner face, ribbed
  const bar = (w, h, d, r = .3) => puff(rect(w, h, r), -d / 2, d / 2, alongX, { r0: r, r1: r, steps: 1, arc: 2, straight: 1 });
  const rib = (u, y, w, h, d = 1.6) => put(bar(w, h, d, .4), m.plastic, [1.4 + d / 2, y, -u]);
  rib(9.5, -17, 1.6, 52, 2.4); rib(16.5, -17, 1.6, 52, 2.4); rib(13, 9, 8.6, 1.6, 2.4); rib(13, -43, 8.6, 1.6, 2.4); rib(13, -19, 6, 1, 1.8); // the long raised bar
  rib(3.2, -17, 1.1, 50); rib(23, -3, 1, 30); for (const y of [2, -30]) rib(27, y, 2.6, 5, 1.2);
  for (const y of [5, -12, -29]) rib(2.4, y, 3.4, 4, 2.4);
  put(bar(.9, 13, .3, .1), m.hole, [-1.15, -18, -22]); put(bar(.5, 13, .3, .1), m.rubber, [-1.15, -18, -23.8]);   // thumb groove outside
  for (const s of [-1, 1]) put(bar(.3, 2.6, .25, .1), m.plastic, [-1.15, -17.2 + s * .9, -15], [s * .9, 0, 0]);    // the open arrow
}
