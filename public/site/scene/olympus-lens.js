// Zuiko Auto-W 28mm f/2.8 and the shutter speed ring it sits in. Axis is z, the origin on the lens axis at z = 0 of the body.
import { THREE, canvasTex } from './kit.js';
import { turned, disc, diamonds, ribs, slab, arcLabel, label, fleck, SANS } from './olympus-kit.js';

const PI = Math.PI, TAU = PI * 2, D = PI / 180;

export function buildLens(M, put, lens) {
  const tube = (key, r, z0, z1, b = .45, t = 2.6) => put(lens, key, turned([[r - t, z0], [r - b, z0], [r - b * .3, z0 + b * .3], [r, z0 + b], [r, z1 - b], [r - b * .3, z1 - b * .3], [r - b, z1], [r - t, z1]], 80));
  const ink = '#141415', font = (px, w = 500) => `${w} ${px}px ${SANS}`;
  /** A digit group at an angle, squeezed like engraved figures. */
  const say = (g, s, x, y, size, colour, sx = .84) => { g.save(); g.translate(x, y); g.scale(sx, 1); g.fillStyle = colour; g.font = font(size, 500); g.fillText(s, 0, 0); g.restore() };

  // ---- the shutter speed ring with its two grips
  tube('chrome', 29.7, 23.2, 24.1, .35);
  tube('silver', 29.3, 24.1, 30.8, .5);
  for (const s of [-1, 1]) {
    for (let i = -5; i <= 5; i++) { const a = s * (PI / 2 + i * 1.95 * D); put(lens, 'silver', slab([[-.34, -1.1, .25], [.34, -1.1, .25], [.34, 1.1, .25], [-.34, 1.1, .25]], 24.3, 30.6, .3, 2, 3), Math.sin(a) * 29.9, Math.cos(a) * 29.9, 0, 0, 0, -a) }
  }
  arcLabel(lens, 29.34, 24.6, 30.4, -46, 98, (g, X, H) => {
    ['B', '1', '2', '4', '8', '15', '30', '60', '125', '250', '500', '1000'].forEach((s, i) => say(g, s, X(78 - i * (i > 7 ? 9.6 : 8.6) - (i > 7 ? -7.7 : 0)), H * .52, H * .46, i < 4 ? '#23466f' : ink));
  });
  tube('chrome', 29, 30.8, 31.9, .4);
  put(lens, 'red', slab([[-.55, -.75, .2], [.55, -.75, .2], [.55, .75, .2], [-.55, .75, .2]], 28.6, 29.2, .15, 1, 2).rotateX(-PI / 2), 0, 0, 31.3);

  // ---- depth of field ring, the lens release on its flank
  tube('silver', 28.3, 31.9, 38.4, .45);
  arcLabel(lens, 28.34, 32.1, 38.3, -44, 44, (g, X, H, mm) => {
    for (const [s, a] of [['22', 24], ['11', 12.8], ['5.6', 5.4]]) for (const k of [-1, 1]) say(g, s, X(k * a), H * .56, H * .36, ink);
    g.strokeStyle = ink; g.lineWidth = mm * .22; g.lineCap = 'round';
    for (const [a, b] of [[24, 30], [12.8, 17], [5.4, 7]]) for (const k of [-1, 1]) { g.beginPath(); g.moveTo(X(k * a), H * .34); g.lineTo(X(k * (a + 1)), H * .23); g.lineTo(X(k * b), H * .1); g.stroke() }
    g.strokeStyle = g.fillStyle = '#c8241c'; g.lineWidth = mm * .45; g.beginPath(); g.moveTo(X(0), H * .1); g.lineTo(X(0), H * .55); g.stroke(); g.beginPath(); g.arc(X(0), H * .62, mm * .95, 0, TAU); g.fill();
  });
  { const a = 52 * D; put(lens, 'silver', slab([[-3.6, -1.1, .8], [3.6, -1.1, .8], [3.6, 1.1, .8], [-3.6, 1.1, .8]], 32.6, 37.6, .5, 2, 4), Math.sin(a) * 29, Math.cos(a) * 29, 0, 0, 0, -a); for (let i = -2; i <= 2; i++) { const b = a + i * 2.3 * D; put(lens, 'chrome', slab([[-.3, -.4, .15], [.3, -.4, .15], [.3, .4, .15], [-.3, .4, .15]], 33.1, 37.1, .2, 1, 2), Math.sin(b) * 30.1, Math.cos(b) * 30.1, 0, 0, 0, -b) } }

  // ---- distance scale on black: metres white, feet orange
  tube('satinBlack', 28.5, 38.4, 42.6, .3);
  arcLabel(lens, 28.54, 38.5, 42.5, -58, 92, (g, X, H) => {
    const W = '#e9e7df', O = '#e08a25';
    for (const [s, a, c, k] of [['ft', -40, O, .42], ['m', -30, W, .42], ['∞', -9.5, W, .72], ['3', -1, W], ['6', 4.8, O], ['4', 9.6, O], ['1', 14.8, W], ['2', 26, O], ['0.7', 21, W], ['0.5', 34, W], ['1.25', 45, O], ['0.3', 68, W]]) say(g, s, X(a), H * .52, H * (k || .5), c);
  });

  // ---- focus grip
  tube('rubber', 28.7, 42.6, 43.2, .2);
  put(lens, 'rubber', diamonds(28.6, 43.2, 51.6, 70, 7, 1.25));
  tube('rubber', 28.7, 51.6, 52.3, .2);
  tube('black', 27.2, 52.3, 53.1, .2);

  // ---- aperture ring: figures on the upper side, fine ribs elsewhere and along the front
  tube('satinBlack', 27.7, 53.1, 60, .4);
  put(lens, 'satinBlack', ribs(27.65, 57.3, 59.8, 170, .42));
  put(lens, 'satinBlack', ribs(27.65, 53.4, 57.3, 170, .42, 165 * D, (360 + 66) * D));
  arcLabel(lens, 27.76, 53.2, 57.4, -68, 23, (g, X, H) => {
    ['22', '16', '11', '8', '5.6', '4', '2.8'].forEach((s, i) => say(g, s, X([14.5, 5.4, -3.4, -11.6, -20.6, -29.6, -39][i]), H * .52, H * .58, '#efede5', .88));
    g.strokeStyle = '#efede5'; g.lineWidth = 3; g.beginPath(); g.moveTo(X(-34.6), H * .2); g.lineTo(X(-35.6), H * .72); g.stroke();
    say(g, '28mm', X(-55), H * .52, H * .54, '#4fae7a', .88);
  });
  put(lens, 'chrome', turned([[.2, 0], [.55, .1], [0, .3]], 10).rotateX(-PI / 2), 0, 28.2, 52.8);

  // ---- front: barrel, filter thread, the engraved ring
  put(lens, 'satinBlack', turned([[23, 60], [26.4, 60], [26.9, 60.5], [26.9, 61], [26.3, 61.3], [26.3, 65.6], [26, 66.1], [25.2, 66.3], [24.6, 65.9], [24.5, 65.2]], 88));
  put(lens, 'black', turned([[24.5, 65.2], [24.1, 65], [24.4, 64.7], [23.9, 64.4], [24.2, 64.1], [23.7, 63.8], [24, 63.5], [23.3, 63], [23.1, 62.4]], 88));
  const ring = canvasTex(1024, 1024, (g, w) => {
    const c = w / 2; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#e7e5de'; g.font = `500 ${c * .104}px ${SANS}`;
    const say = (s, mid, k = 1) => {
      const rad = c * .845, gap = c * .006, widths = [...s].map(ch => g.measureText(ch).width * k + gap), total = widths.reduce((a, b) => a + b, 0); let a = mid * D - total / rad / 2;
      [...s].forEach((ch, i) => { const b = a + widths[i] / rad / 2; g.save(); g.translate(c + Math.sin(b) * rad, c - Math.cos(b) * rad); g.rotate(b); g.scale(k, 1); g.fillText(ch, 0, 0); g.restore(); a += widths[i] / rad });
    };
    say('Japan', -14); say('OLYMPUS', 40); say('OM-SYSTEM', 101); say('ZUIKO  AUTO-W', 180); say('28mm', 244); say('1:2.8', 285);
    fleck(g, w, w, .25);
  });
  put(lens, 'black', turned([[23.1, 62.4], [17.2, 62.4]], 88));
  { const m = new THREE.Mesh(new THREE.RingGeometry(17.2, 23, 96, 1), new THREE.MeshStandardMaterial({ map: ring, transparent: true, depthWrite: false, roughness: .4, metalness: .1, polygonOffset: true, polygonOffsetFactor: -3 })); const p = m.geometry.attributes.position, u = m.geometry.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, .5 + p.getX(i) / 46, .5 + p.getY(i) / 46); m.position.z = 62.45; lens.add(m) }

  // ---- inside: stepped baffles running back to the diaphragm
  const steps = [[17.2, 62.4], [16.4, 62], [16.2, 61.2], [15.4, 61]];
  for (let i = 0; i < 9; i++) { const r = 15.2 - i * .72, z = 60.4 - i * 1.25; steps.push([r, z], [r - .5, z - .15]) }
  steps.push([8, 47], [0, 46.8]);
  put(lens, 'inner', turned(steps, 72));
  put(lens, 'chrome', turned([[16.3, 61.9], [16.15, 62.25], [15.9, 61.9]], 72));
  // diaphragm: six blades round a small opening
  { const hole = new THREE.Shape(); hole.absarc(0, 0, 9.4, 0, TAU, false); const p = new THREE.Path(); for (let i = 0; i <= 6; i++) { const a = -i / 6 * TAU + .3; i ? p.lineTo(Math.cos(a) * 3.6, Math.sin(a) * 3.6) : p.moveTo(Math.cos(a) * 3.6, Math.sin(a) * 3.6) } hole.holes.push(p);
    put(lens, 'plate', new THREE.ShapeGeometry(hole, 32), 0, 0, 49.2);
    for (let i = 0; i < 6; i++) { const a = -i / 6 * TAU + .3; put(lens, 'grey', new THREE.PlaneGeometry(6.4, .1), Math.cos(a) * 3.6 + Math.cos(a - 1.25) * 3, Math.sin(a) * 3.6 + Math.sin(a - 1.25) * 3, 49.25, 0, 0, a - 1.25) }
    put(lens, 'inner', new THREE.CircleGeometry(5, 24), 0, 0, 48.6) }

  // ---- glass: curved skins that add only their reflections. Different curve and coating each, so they part as you move.
  const skin = (rad, R, z, tint, gain, o = {}) => {
    const s = Math.sign(R), a = Math.asin(rad / Math.abs(R)), g = new THREE.SphereGeometry(Math.abs(R), 64, 14, 0, TAU, 0, a); g.rotateX(PI / 2); g.translate(0, 0, -Math.abs(R));
    if (s < 0) { g.scale(1, 1, -1); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t } g.computeVertexNormals() }
    const m = new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: .015, metalness: 0, ior: 1.75, specularColor: new THREE.Color(tint), envMapIntensity: gain, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o }));
    m.position.z = z; m.renderOrder = 3; lens.add(m); return m;
  };
  skin(15.7, 24, 64.3, 0xd9dcff, 1.3);
  skin(13, -34, 58.4, 0xffb255, .55);
  skin(11.4, 15.5, 57.2, 0xc890ff, .2, { iridescence: .25, iridescenceIOR: 1.6, iridescenceThicknessRange: [260, 420] });
  skin(8.6, -13, 52.6, 0x5a86ff, .65);
  skin(7, 9.5, 52, 0xffc37a, .8);
  // a faint warm depth, the colour of the coating seen into
  { const t = canvasTex(256, 256, (g, w) => { const q = g.createRadialGradient(w * .5, w * .62, 0, w * .5, w * .55, w * .5); q.addColorStop(0, 'rgba(74,48,26,.34)'); q.addColorStop(.55, 'rgba(30,24,34,.18)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w) });
    const m = new THREE.Mesh(new THREE.CircleGeometry(12, 40), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.position.z = 55; m.renderOrder = 2; lens.add(m) }
}
