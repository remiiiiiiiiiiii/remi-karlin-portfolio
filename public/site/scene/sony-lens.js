// The Sony E 16mm f/2.8 pancake: mount ring, brushed barrel, ribbed focus ring, bright rim, black front with its small deep glass.
import { THREE, rng } from './kit.js';
import { PI, TYPE, turn, grooved, word, rubbed } from './lumix-kit.js';
import { element } from './lumix-lens.js';
import { AXIS } from './sony-kit.js';

export function buildLens(B, P, m, group, env) {
  const put = B.put, at = [AXIS.x, AXIS.y, 0], D = PI / 180, lathe = (p, mat, n = 96, deg = 35) => put(turn(p, n, deg), mat, at);
  // ring on the body, dark gap, barrel, thin black line, second band
  lathe([[31.6, -.2], [31.6, .5], [31.1, .9], [30.7, 1.2]], m.shell);
  lathe([[30.6, 0], [30.6, 5.9], [30.2, 6.4], [28, 6.4]], m.alu, 100);
  lathe([[29.4, 6], [29.4, 8]], m.hole);
  lathe([[28, 7.4], [30.3, 7.4], [30.75, 7.9], [30.8, 16.3], [30.5, 16.6]], m.alu, 100);
  lathe([[30.2, 16.4], [30.2, 17.2]], m.hole);
  lathe([[30.5, 17], [30.8, 17.3], [30.8, 19.6], [30.4, 20], [29.8, 20]], m.alu, 128);
  put(grooved(31.05, 20, 25.2, 178, .42, 'rib', 1, .3), m.knurl, at);
  lathe([[30.2, 25.1], [30.75, 25.3], [30.8, 26.5], [30.5, 27.2], [29.7, 28.3], [29.1, 28.6], [28.7, 28.5], [28.6, 28]], m.rim, 128);
  // black front: thread, step, lettered ring, cone with concentric grooves, the well of the glass
  const thread = [[28.7, 28.5], [28.5, 29.3], [28, 29.5], [27.5, 29.3]]; for (let i = 0; i < 7; i++) thread.push([27.3 - (i % 2) * .4, 28.9 - i * .32]); thread.push([26.6, 26.4]);
  lathe(thread, m.inner, 72, 20);
  lathe([[26.6, 26.5], [25.6, 26.9], [24.9, 26.6], [24.6, 26]], m.ringIn);
  lathe([[24.6, 26.1], [24.3, 26.35], [17.7, 26.05], [17.4, 25.7]], m.ringIn);
  const cone = [[17.4, 25.8]]; for (let i = 0; i < 13; i++) { const r = 17.2 - i * .5; cone.push([r, 25.75 - i * .13], [r - .3, 25.7 - i * .13], [r - .34, 25.4 - i * .13]) } cone.push([10.7, 24]);
  lathe(cone, m.ringIn, 60, 12);
  lathe([[10.7, 24.1], [10.4, 24.35], [9.9, 24.3], [9.6, 23.4], [8.8, 21.5]], m.satin);
  lathe([[8.8, 21.6], [8.2, 19.6], [8.4, 19.2], [7.2, 16.6], [7.4, 16.2], [6, 13], [6.2, 12.4], [5, 9], [0, 8.8]], m.inner, 64, 20);
  { // seven blades, a small opening
    const s = new THREE.Shape(); s.absarc(0, 0, 6.6, 0, PI * 2); const h = new THREE.Path(); for (let i = 0; i <= 7; i++) { const a = -i / 7 * PI * 2; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 1.5, Math.sin(a) * 1.5) } s.holes.push(h);
    const blade = m.M({ color: 0x26262a, roughness: .4, metalness: .6, envMapIntensity: .5 }); put(new THREE.ShapeGeometry(s, 24), blade, [AXIS.x, AXIS.y, 13.6]);
    for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2, g = new THREE.BoxGeometry(4.8, .12, .06); g.translate(2.4, 0, 0); put(g, m.hole, [AXIS.x + Math.cos(a) * 1.5, AXIS.y + Math.sin(a) * 1.5, 13.66], [0, 0, a + .95]) }
  }
  const glass = (...a) => { const o = element(env, ...a); o.position.x += AXIS.x; o.position.y += AXIS.y; group.add(o) };
  glass(9.5, 2.9, 21.4, [.95, .62, 1], .35, 300, 1.2, 5);        // front element, nearly clear
  glass(7.4, -2.6, 18.6, [.95, .36, .9], .6, 340, 4.6, 4);     // violet
  glass(6, 2.4, 16, [1, .36, .16], .5, 430, 5, 3);           // red to amber
  // lettering on the front ring
  {
    const n = 1024, span = 52, k = n / span, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'); g.translate(n / 2, n / 2);
    const arc = (s, r, mid, px, space) => { g.font = `500 ${px * k}px ${TYPE}`; g.fillStyle = '#cfcfca'; g.textAlign = 'center'; g.textBaseline = 'middle'; const w = [...s].map(ch => g.measureText(ch).width + space * k), all = w.reduce((a, b) => a + b, 0); let x = -all / 2; [...s].forEach((ch, i) => { g.save(); g.rotate(mid + (x + w[i] / 2) / (r * k)); g.translate(0, -r * k); g.fillText(ch, 0, 0); g.restore(); x += w[i] }) };
    arc('E 2.8/16', 20.6, -.02, 3, .16); arc('0.24m/0.8ft', 20.6, 118 * D, 2.7, .1); arc('Ø49', 20.6, 236 * D, 2.6, .12);
    g.setTransform(1, 0, 0, 1, 0, 0); rubbed(g, n, n, rng(5), .2);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const o = new THREE.Mesh(new THREE.PlaneGeometry(span, span), m.M({ map: t, transparent: true, depthWrite: false, roughness: .5, envMapIntensity: .6, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); o.position.set(AXIS.x, AXIS.y, 26.42); group.add(o);
  }
  // red index on the rim, marks engraved in the barrel
  const pt = (a, z, r) => [AXIS.x + Math.sin(a) * r, AXIS.y + Math.cos(a) * r, z];
  P.print(1.5, 1.5, (g, w, h) => { g.fillStyle = '#d3202c'; g.fillRect(0, 0, w, h) }, (u, v) => pt(-.02 + u / 27.4, 29.62, 27.5 + v), 24, 2, 1);
  const round = (a0, z0, r, flip) => (u, v) => pt(a0 + (flip ? -1 : 1) * u / r, z0 + (flip ? 1 : -1) * v, r + .04);
  P.print(9.5, 2.5, word('2.8/16', .95, 500, '#77767a'), round(-.02, 12, 30.8, true), 26, 12, 2);
  P.print(10, 2.6, word('SONY', .95, 600, '#8d8c8e'), round(-98 * D, 12, 30.8, true), 24, 12, 2);
  P.print(2, 2, (g, w, h) => { g.fillStyle = '#efeeea'; g.beginPath(); g.arc(w / 2, h / 2, w * .46, 0, 7); g.fill() }, round(112 * D, 9.8, 30.8), 24, 2, 2);
}
