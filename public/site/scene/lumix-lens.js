// The Lumix S 18mm f/1.8: mount, barrel, front ring and the glass stack behind it, with Rémi's step-up ring and variable ND filter. Sizes in mm.
import { THREE } from './kit.js';
import { V, PI, TYPE, INK, turn, grooved, puff, alongX, rect, word, text, rubbed } from './lumix-kit.js';
import { rng } from './kit.js';

export const AXIS = { x: 8, y: -12 };
export const FRONT = 119.2;                 // z of the foremost rim

/** One curved glass surface: black, smooth, added over what lies behind it, so only its reflections show. */
export function element(env, a, sag, z, tint, irid, thick, k, order) {
  const s = Math.abs(sag), R = (a * a + s * s) / (2 * s), pts = [];
  for (let i = 0; i <= 28; i++) { const r = a * (1 - i / 28); pts.push(new THREE.Vector2(Math.max(r, .001), z + Math.sign(sag) * (Math.sqrt(R * R - r * r) - (R - s)))) }
  const g = new THREE.LatheGeometry(pts, 80); g.rotateX(PI / 2);
  const mat = new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: .02, metalness: 0, ior: 1.55, specularColor: new THREE.Color(...tint), specularIntensity: 1, iridescence: irid, iridescenceIOR: 1.38, iridescenceThicknessRange: [thick, thick + 40], transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, envMap: env, envMapIntensity: k });
  const o = new THREE.Mesh(g, mat); o.renderOrder = order; return o;
}
export function buildLens(B, P, m, group, env) {
  const put = B.put, { mark, print } = P, at = [AXIS.x, AXIS.y, 0];
  const lathe = (profile, mat, n = 96, deg = 40) => put(turn(profile, n, deg), mat, at);
  const inner = m.M({ color: 0x0b0b0c, roughness: .6, metalness: .1, envMapIntensity: .22 });
  const nameRing = m.M({ color: 0x18191a, roughness: .42, metalness: .35, envMapIntensity: 1.05 });

  // mount on the body: black collar, thin bright flange
  lathe([[37.2, 12], [37.2, 15.6], [36.4, 16.6], [33.6, 16.8]], m.paint);
  lathe([[33.5, 16.6], [33.5, 18.5], [33.1, 18.9], [31, 18.9]], m.chrome);
  // barrel
  lathe([[31.5, 18.8], [33.2, 19.1], [33.8, 20.2], [34.1, 25.4], [34.6, 26.6], [34.2, 27.2]], m.barrel);
  lathe([[34.2, 27.2], [35.2, 29.4], [35.7, 30.4], [35.9, 31.4]], m.speckle);
  lathe([[35.9, 31.4], [36.05, 33], [36.05, 47.2], [35.6, 48], [34.5, 48.3], [34.5, 49.6], [35.8, 50], [35.8, 85], [34.7, 85.3], [34.7, 86.7], [35.9, 87.1], [36.1, 87.8], [36.2, 97.2], [36.75, 97.8], [36.8, 99.7], [36.35, 100.45], [35.7, 100.65], [34.5, 100.55], [34, 100.1]], m.barrel);
  put(grooved(36.85, 50.5, 84.5, 164, .52, 'rib', 1, .55), m.ribbed, at);
  // filter thread, name ring, stepped baffles, the tube going in
  const thread = [[34, 100.1]]; for (let i = 0; i < 9; i++) thread.push([33.75 - (i % 2) * .45, 99.9 - i * .3]); thread.push([33.1, 97.3]);
  lathe(thread, nameRing, 96, 20);
  lathe([[33.1, 97.3], [32.4, 97.35], [25.4, 97.05], [24.9, 96.6]], nameRing);
  lathe([[24.9, 96.6], [24.2, 95.6], [24.5, 95.2], [23.4, 94.3], [23.7, 93.9], [22.7, 93], [23, 92.6], [22, 91.6], [22.2, 91.1], [21.5, 90.4]], inner, 80, 20);
  lathe([[21.5, 90.4], [19, 86], [19.4, 85], [16.5, 81], [17.4, 79.5], [15, 75], [15.6, 73.5], [13.4, 69], [14, 67.5], [12, 63], [12.6, 61], [11.5, 56], [0, 55]], inner, 64, 25);
  // aperture: nine blades leaving a small round opening, far inside
  {
    const s = new THREE.Shape(); s.absarc(0, 0, 13.6, 0, PI * 2); const h = new THREE.Path(); for (let i = 0; i <= 9; i++) { const a = -i / 9 * PI * 2; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 4.6, Math.sin(a) * 4.6) } s.holes.push(h);
    const blade = m.M({ color: 0x0a0a0c, roughness: .45, metalness: .6, envMapIntensity: .3 });
    put(new THREE.ShapeGeometry(s, 24), blade, [AXIS.x, AXIS.y, 66]);
    for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2, c = 4.6; const g = new THREE.BoxGeometry(8.4, .22, .1); g.translate(4.2, 0, 0); put(g, inner, [AXIS.x + Math.cos(a) * c, AXIS.y + Math.sin(a) * c, 66.12], [0, 0, a + .95]) }
    put(new THREE.CircleGeometry(11, 32), m.M({ color: 0x010102, roughness: 1, envMapIntensity: 0 }), [AXIS.x, AXIS.y, 57]);
  }

  // ---------------- the glass: only its reflections are added on top of what lies behind ----------------
  const glass = (...args) => { const o = element(env, ...args); o.position.set(AXIS.x, AXIS.y, 0); group.add(o) };
  glass(21.6, 5.4, 90.6, [.62, 1, .78], .45, 250, 1.1, 5);      // front element, green coating
  glass(17.2, -5.6, 86.5, [1, .55, .92], .6, 330, 1, 4);       // magenta
  glass(14.2, 5, 72, [1, .76, .42], .5, 420, 1.1, 3);            // amber
  glass(11.6, -3.4, 62, [.55, .7, 1], .5, 190, 1.2, 2);          // faint blue

  // ---------------- engraving on the front ring ----------------
  {
    const n = 1024, span = 66.4, k = n / span, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.translate(n / 2, n / 2);
    const arc = (s, r, mid, px, weight, inward, space = 0) => { // s centred on the angle mid (clockwise from the top)
      g.font = `${weight} ${px * k}px ${TYPE}`; g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
      const w = [...s].map(ch => g.measureText(ch).width + space * k), total = w.reduce((a, b) => a + b, 0); let x = -total / 2;
      [...s].forEach((ch, i) => { const a = mid + (inward ? -1 : 1) * (x + w[i] / 2) / (r * k); g.save(); g.rotate(a); g.translate(0, -r * k); if (inward) g.rotate(PI); g.fillText(ch, 0, 0); g.restore(); x += w[i] });
    };
    arc('LUMIX', 28.8, 0, 3.5, 600, false, .35);
    arc('S 1:1.8 / 18mm  ⌀67', 28.8, PI, 3.1, 500, true, .12);
    g.setTransform(1, 0, 0, 1, 0, 0); rubbed(g, n, n, rng(5), .25);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(span, span), m.M({ map: t, transparent: true, depthWrite: false, roughness: .5, envMapIntensity: .7, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    o.position.set(AXIS.x, AXIS.y, 97.42); group.add(o);
  }

  // ---------------- what is printed and fitted on the barrel (angles from the top, positive towards the badge side) ----------------
  const R = 36.15, pt = (a, z, r = R) => [AXIS.x + Math.sin(a) * r, AXIS.y + Math.cos(a) * r, z];
  const D = PI / 180;
  const round = (a0, z0) => (u, v) => pt(a0 - u / R, z0 + v);                 // reads round the barrel, its top towards the front
  const along = (a0, z0) => (u, v) => pt(a0 - v / R, z0 - u);                 // reads along the barrel towards the mount
  print(7, 7, (g, w, h) => { g.fillStyle = '#7b7d80'; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, w * .14); g.fill(); text(g, 'S', w / 2, h * .53, h * .7, 600, '#131416') }, round(27 * D, 36), 24, 8, 2);
  print(.75, 15.5, (g, w, h) => { g.fillStyle = '#dcdcd6'; g.fillRect(0, 0, w, h) }, (u, v) => pt(2 * D - u / R, 38 + v), 24, 1, 2);
  print(9, 5.8, word('18', .98, 600), round(-24 * D, 38.6), 26, 8, 2);
  print(19, 2.6, word('0.18m/0.59ft-∞', .92, 500), round(-24 * D, 33.2), 26, 16, 2);
  print(14.5, 4, word('LUMIX', .94, 600), round(-88 * D, 37), 24, 12, 2);
  print(10.5, 2.8, (g, w, h) => { text(g, 'AF', w * .16, h / 2, h * .86, 600); text(g, 'MF', w * .8, h / 2, h * .86, 600); g.fillStyle = INK; for (const x of [.4, .5]) g.fillRect(w * x, h * .6, w * .025, h * .16) }, along(80 * D, 37), 26, 2, 8);
  // AF / MF switch
  {
    const a = 96 * D, q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -(a - PI / 2));
    const piece = (w, h, d, r, lift, z, mat) => put(puff(rect(d, h, r), -w / 2, w / 2, alongX, { r0: .25, r1: .25, steps: 2 }), mat, pt(a, z, R + lift), q);
    piece(.9, 6.4, 12.8, 1.4, -.1, 36.6, m.hole); piece(2, 3.2, 6, .7, .6, 38.2, m.dial);
    mark(3.4, .7, (g, w, h) => { g.fillStyle = '#e4e4de'; g.fillRect(0, 0, w, h) }, pt(a, 38.2, R + 1.66), new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 0, -1), V(-Math.cos(a), Math.sin(a), 0), V(Math.sin(a), Math.cos(a), 0))), 30);
  }
  // red mount index
  put(turn([[1.5, 0], [1.3, .7], [0, .95]], 16), m.rec, pt(-92 * D, 21.6, 34), [0, -PI / 2, 0]);

  // ---------------- step-up ring and the variable ND filter ----------------
  lathe([[34.2, 99.6], [34.4, 101], [37.6, 101.2], [38.1, 101.7], [38.2, 102.5], [41.7, 103], [42.3, 103.6], [42.3, 105.3], [41.7, 105.9], [40.8, 106]], m.barrel);
  lathe([[40.8, 105.7], [43.4, 105.9], [43.9, 106.3], [43.9, 106.8]], m.door);
  put(grooved(44.45, 106.7, 109.5, 190, .34, 'rib', 1, .3), m.ribbed, at);                          // the fixed ring, finely knurled
  lathe([[44, 109.3], [43.6, 109.7], [42.7, 109.8], [42.7, 110.7], [44.2, 110.8], [44.8, 111.4], [45, 112.2], [45, 118.2], [44.7, 118.9], [44, 119.2], [43.1, 119.15], [42.7, 118.8]], m.barrel, 128); // the ring that turns
  { const th = [[42.7, 118.8]]; for (let i = 0; i < 7; i++) th.push([42.5 - (i % 2) * .5, 118.4 - i * .34]); th.push([42, 116], [41.4, 115.9], [41.3, 115], [40.2, 114.8], [39.9, 114.4], [39.7, 113.7]); lathe(th, nameRing, 128, 20) }
  { // the glass: brown and purple, nearly black, a flat mirror with dust on it. A little of the lens shows through
    const n = 1024, r = rng(41), c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), gr = g.createLinearGradient(n * .12, n * .05, n * .85, n * .95);
    gr.addColorStop(0, '#6b5a5c'); gr.addColorStop(.42, '#463b3f'); gr.addColorStop(1, '#272024'); g.fillStyle = gr; g.fillRect(0, 0, n, n);
    for (let i = 0; i < 6; i++) { const x = r() * n, y = r() * n, q = 90 + r() * 170, k = g.createRadialGradient(x, y, 0, x, y, q); k.addColorStop(0, `rgba(190,165,170,${.02 + r() * .04})`); k.addColorStop(1, 'rgba(190,165,170,0)'); g.fillStyle = k; g.fillRect(0, 0, n, n) } // where a cloth went over it
    for (let i = 0; i < 95; i++) { g.fillStyle = `rgba(226,218,210,${.12 + r() * .4})`; g.beginPath(); g.ellipse(r() * n, r() * n, .7 + r() * 1.5, .6 + r(), r() * 3, 0, PI * 2); g.fill() }
    const e = g.createRadialGradient(n / 2, n / 2, n * .44, n / 2, n / 2, n * .5); e.addColorStop(0, 'rgba(8,5,8,0)'); e.addColorStop(1, 'rgba(8,5,8,.7)'); g.fillStyle = e; g.fillRect(0, 0, n, n); // the rim shades it
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const mat = new THREE.MeshPhysicalMaterial({ map: t, roughness: .05, metalness: 0, ior: 1.6, specularColor: new THREE.Color(1, .86, .94), iridescence: .25, iridescenceIOR: 1.4, iridescenceThicknessRange: [260, 300], transparent: true, opacity: .955, depthWrite: false, envMap: env, envMapIntensity: .95 });
    const o = new THREE.Mesh(new THREE.CircleGeometry(39.8, 96), mat); o.position.set(AXIS.x, AXIS.y, 114.2); o.renderOrder = 7; o.userData.solid = true; group.add(o);
  }
  { // scale on the side of the ring, and the orange pin that turns it
    const q = a => [AXIS.x + Math.cos(a) * 45.07, AXIS.y + Math.sin(a) * 45.07], wrap = (a0, z0) => (u, v) => { const [x, y] = q(a0 + u / 45); return [x, y, z0 + v] }, pin = PI - .16;
    print(7, 2.3, word('MAX', .98, 700), wrap(pin - .3, 115.2), 26, 8, 1); print(7, 2.3, word('MIN', .98, 700), wrap(pin - 1.32, 115.2), 26, 8, 1);
    for (let i = 1; i < 7; i++) print(1.3, 1.3, (g, w, h) => { g.fillStyle = INK; g.beginPath(); g.arc(w / 2, h / 2, w * .44, 0, PI * 2); g.fill() }, wrap(pin - .3 - i * .146, 115.2), 26, 1, 1);
    print(19, 2.5, word('VARIABLE ND', .96, 600), wrap(.62, 115.1), 24, 18, 1);
    const out = V(Math.cos(pin), Math.sin(pin), 0), turnTo = new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), out), orange = m.M({ color: 0xcf5230, roughness: .3, metalness: .78, envMapIntensity: 1.35 });
    const part = (g, mat, r) => put(g, mat, [AXIS.x + out.x * r, AXIS.y + out.y * r, 115.1], turnTo);
    part(turn([[2, 0], [2, 1.6], [1.7, 1.8]], 24), m.dial, 44.4);
    part(turn([[1.7, 1.4], [2.5, 1.7], [2.75, 2.2], [3.15, 7.4]], 28), orange, 44.4); part(grooved(3.25, 7.2, 10.6, 14, .4, 'rib', 1, .35), orange, 44.4);
    part(turn([[2.9, 10.4], [2.9, 11.2], [3.1, 11.5], [3.1, 12.7], [2.7, 13.2], [1.9, 13.35], [1.7, 13.1], [0, 13.05]], 28), orange, 44.4);
  }
}
