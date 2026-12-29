// Space black MacBook Pro 14 with stickers: rest closed, flips round, opens, and we move into the screen.
// Laptop frame (mm): x right, y up, z towards the front edge (finger notch). The hinge is at -z.
import { THREE, clamp, mix, ease, seg, extrude, roundShape, canvasTex, loadImage, mesh, grainMap, rng, FONT } from './kit.js';

const BW = 312.6, BD = 221.2, FOOT = .9, TOP = 11, LID = 4.3, GAP = .2;
const HY = TOP + .1, HZ = -BD / 2 + 4.5;                 // hinge axis
const DW = 302.6, DH = 196.5, DTOP = BD / 2 - 4.6, DCZ = DTOP - DH / 2; // display, in closed-lid z
const NOTCH_W = 34, NOTCH_H = 6.4, OPEN = 108, DEG = Math.PI / 180;
const REST = { yaw: -23, pitch: 57, roll: 3 };
const UI = '-apple-system, "SF Pro Text", "Helvetica Neue", Arial, sans-serif';

// ---------- geometry ----------
/** Rounded rectangle in the xz plane, with extra points along the front edge for the finger notch. */
function contour(w, d, r, inset) {
  const hw = w / 2 - inset, hd = d / 2 - inset, q = Math.max(.6, r - inset), P = [];
  const arc = (cx, cz, a) => { for (let i = 0; i <= 10; i++) { const t = a + i / 10 * Math.PI / 2; P.push([cx + q * Math.cos(t), cz + q * Math.sin(t)]) } };
  arc(hw - q, hd - q, 0);
  for (const x of [80, 48, 45, 43, 41, 39, 37, 35, 32, 20, 0, -20, -32, -35, -37, -39, -41, -43, -45, -48, -80]) P.push([x, hd]);
  arc(-hw + q, hd - q, Math.PI / 2); arc(-hw + q, -hd + q, Math.PI); arc(hw - q, -hd + q, Math.PI * 1.5);
  return P;
}
/** Slab lofted through rings [y, inset], closed by flat caps. */
function slab(w, d, r, rings, notch = () => 0) {
  const R = rings.map(([y, ins]) => contour(w, d, r, ins).map(([x, z]) => [x, y, z > d / 2 - 14 ? z - notch(x, y) : z]));
  const n = R[0].length, pos = R.flat(2), idx = [];
  for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n) }
  const side = new THREE.BufferGeometry(); side.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); side.setIndex(idx); side.computeVertexNormals();
  const cap = (ring, up) => {
    const tri = THREE.ShapeUtils.triangulateShape(ring.map(p => new THREE.Vector2(p[0], p[2])), []), P = [], N = [], U = [];
    for (let t of tri) {
      const [a, b, c] = t.map(i => ring[i]), ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
      if ((ny > 0) !== up) t = [t[0], t[2], t[1]];
      for (const i of t) { const p = ring[i]; P.push(...p); N.push(0, up ? 1 : -1, 0); U.push(p[0] / w + .5, .5 - p[2] / d) }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); return g;
  };
  return [side, cap(R[0], false), cap(R[R.length - 1], true)];
}
function merge(list) {
  const P = [], N = [];
  for (let g of list) { if (g.index) g = g.toNonIndexed(); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g;
}
/** Flat shape lying on a horizontal face at height y. up=false faces down. */
function flat(shape, y, m, x = 0, z = 0, up = true) {
  const g = new THREE.ShapeGeometry(shape, 8); g.rotateX(up ? -Math.PI / 2 : Math.PI / 2);
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; return o;
}
function plane(w, d, y, m, x = 0, z = 0) { const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.receiveShadow = true; return o }

// ---------- signs of use ----------
/** What a year in a bag does to the lid: finger marks and wipe marks in the shine, hairlines, and paint rubbed pale along the rim and corners. Two maps, colour and roughness. */
function used(seed, W = 2048) {
  const H = Math.round(W * BD / BW), px = W / BW;
  const paint = shine => (g, w, h) => {
    const R = rng(seed), G = v => `rgb(${v},${v},${v})`; g.fillStyle = shine ? G(150) : G(214); g.fillRect(0, 0, w, h);
    const blot = (x, y, a, b, rot, v, o) => { g.save(); g.translate(x * px, y * px); g.rotate(rot); g.scale(1, b / a); const q = g.createRadialGradient(0, 0, 0, 0, 0, a * px); q.addColorStop(0, `rgba(${v},${v},${v},${o})`); q.addColorStop(.6, `rgba(${v},${v},${v},${o * .55})`); q.addColorStop(1, `rgba(${v},${v},${v},0)`); g.fillStyle = q; g.fillRect(-a * px, -a * px, a * 2 * px, a * 2 * px); g.restore() };
    for (let i = 0; i < 46; i++) { const x = R() * BW, y = R() * BD, a = 14 + R() * 46, b = a * (.3 + R() * .6), t = R() * 3; blot(x, y, a, b, t, shine ? (R() < .6 ? 235 : 70) : (R() < .5 ? 255 : 170), shine ? .16 + R() * .2 : .05 + R() * .06) }
    // the hand that opens it: finger marks along the front edge, a palm at one side
    for (let i = 0; i < 9; i++) { const x = BW / 2 + (R() - .5) * 90, y = BD - 5 - R() * 26, a = 6 + R() * 3; blot(x, y, a, a * 1.4, R() - .5, shine ? 245 : 235, shine ? .42 : .06); if (shine) { g.save(); g.translate(x * px, y * px); g.strokeStyle = 'rgba(90,90,90,.16)'; g.lineWidth = .28 * px; for (let k = 1; k < 7; k++) { g.beginPath(); g.ellipse(0, 0, k * .85 * px, k * 1.15 * px, 0, 0, 7); g.stroke() } g.restore() } }
    // long soft wipe marks
    if (shine) for (let i = 0; i < 16; i++) { const x = R() * BW, y = R() * BD, l = 50 + R() * 120, t = -.35 + R() * .3; g.save(); g.translate(x * px, y * px); g.rotate(t); g.strokeStyle = `rgba(240,240,240,${.05 + R() * .06})`; g.lineWidth = (2 + R() * 7) * px; g.lineCap = 'round'; g.beginPath(); g.moveTo(-l / 2 * px, 0); g.quadraticCurveTo(0, (R() - .5) * 26 * px, l / 2 * px, 0); g.stroke(); g.restore() }
    // hairlines
    for (let i = 0; i < 150; i++) { const x = R() * BW, y = R() * BD, l = 3 + R() ** 3 * 70, t = R() * 3.14, o = R(); g.strokeStyle = shine ? `rgba(255,255,255,${.12 + o * .3})` : `rgba(255,250,244,${.05 + o * .14})`; g.lineWidth = (.07 + R() * .13) * px; g.beginPath(); g.moveTo(x * px, y * px); g.quadraticCurveTo((x + Math.cos(t) * l / 2 + R() * 3) * px, (y + Math.sin(t) * l / 2 + R() * 3) * px, (x + Math.cos(t) * l) * px, (y + Math.sin(t) * l) * px); g.stroke() }
    // the rim: bare metal shows in small uneven rubs, most of it on the corners
    if (!shine) for (let i = 0; i < 950; i++) { const c = R() < .55, side = Math.floor(R() * 4), k = c ? (R() < .5 ? R() * .13 : 1 - R() * .13) : R(), d = 1.7 + R() ** 2 * 2.2, [x, y] = [[k * BW, d], [k * BW, BD - d], [d, k * BD], [BW - d, k * BD]][side]; g.fillStyle = `rgba(255,248,238,${.1 + R() * .5})`; g.beginPath(); g.ellipse(x * px, y * px, (.15 + R() * (c ? 1.1 : .7)) * px, (.08 + R() * .22) * px, side < 2 ? 0 : 1.57, 0, 7); g.fill() }
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(255,255,255,${.1 + R() * .25})`; g.fillRect(R() * w, R() * h, 1 + R() * 2, 1 + R() * 2) } // dust
  };
  return { map: canvasTex(W, H, paint(false)), rough: canvasTex(W, H, paint(true), { srgb: false }) };
}

// ---------- stickers ----------
// [file, centre x, centre y, width (all mm on the lid, y down from the hinge side), degrees, own border mm]
const STICKERS = [ // what he built with AI: that is what this page holds
  ['hago-race.svg', 62, 50, 132, -8, 1.6],
  ['keep-it-reel.svg', -70, -26, 116, -6, 5.5],
  ['poker-chips.svg', 82, -48, 104, 9, 2.4],
];
async function stickerTex(base) {
  const imgs = await Promise.all(STICKERS.map(s => loadImage(base + 's/' + s[0])));
  const px = 2048 / BW;
  return canvasTex(2048, Math.round(BD * px), (g, W, H) => {
    g.beginPath(); g.roundRect(1.3 * px, 1.3 * px, W - 2.6 * px, H - 2.6 * px, 10.5 * px); g.clip();
    STICKERS.forEach(([, x, y, w, rot, border], i) => {
      const im = imgs[i], iw = Math.round(w * px), ih = Math.round(iw * im.naturalHeight / im.naturalWidth), b = Math.round(border * px), p = b + 2;
      const c = document.createElement('canvas'); c.width = iw + p * 2; c.height = ih + p * 2; const k = c.getContext('2d');
      if (b) { for (const r of [b, b * .6]) for (let a = 0; a < 120; a++) k.drawImage(im, p + Math.cos(a / 120 * 6.2832) * r, p + Math.sin(a / 120 * 6.2832) * r, iw, ih); k.globalCompositeOperation = 'source-in'; k.fillStyle = '#f6f4ef'; k.fillRect(0, 0, c.width, c.height); k.globalCompositeOperation = 'source-over' }
      k.drawImage(im, p, p, iw, ih);
      // rubbed: tiny losses along the edge, a few scratches, a crease, slightly yellowed
      const R = rng(40 + i), cw = c.width, ch = c.height; k.globalCompositeOperation = 'destination-out';
      const a = k.getImageData(0, 0, cw, ch).data, solid = (X, Y) => X >= 0 && Y >= 0 && X < cw && Y < ch && a[((Y | 0) * cw + (X | 0)) * 4 + 3] > 200;
      for (let n = 0, m = 0; n < 9000 && m < 64; n++) { const X = R() * cw, Y = R() * ch, e = .9 * px; if (!solid(X, Y) || (solid(X + e, Y) && solid(X - e, Y) && solid(X, Y + e) && solid(X, Y - e))) continue; m++; k.fillStyle = `rgba(0,0,0,${.35 + R() * .6})`; k.beginPath(); k.ellipse(X, Y, (.1 + R() ** 3 * .9) * px, (.08 + R() * .3) * px, R() * 3, 0, 7); k.fill() }
      for (let n = 0; n < 16; n++) { const X = R() * cw, Y = R() * ch, l = (3 + R() ** 2 * 26) * px, t = R() * 3; k.strokeStyle = `rgba(0,0,0,${.1 + R() * .28})`; k.lineWidth = (.08 + R() * .14) * px; k.beginPath(); k.moveTo(X, Y); k.lineTo(X + Math.cos(t) * l, Y + Math.sin(t) * l); k.stroke() }
      k.globalCompositeOperation = 'source-atop'; k.fillStyle = 'rgba(196,164,110,.09)'; k.fillRect(0, 0, cw, ch);
      for (let n = 0; n < 7; n++) { const X = R() * cw, Y = R() * ch, q = k.createRadialGradient(X, Y, 0, X, Y, (6 + R() * 16) * px); q.addColorStop(0, `rgba(70,58,44,${.05 + R() * .07})`); q.addColorStop(1, 'rgba(70,58,44,0)'); k.fillStyle = q; k.fillRect(0, 0, cw, ch) }
      { const X = cw * (.78 + R() * .1); k.strokeStyle = 'rgba(255,255,255,.5)'; k.lineWidth = .22 * px; k.beginPath(); k.moveTo(X, 0); k.lineTo(X + (R() - .3) * 14 * px, ch); k.stroke(); k.strokeStyle = 'rgba(0,0,0,.16)'; k.translate(.24 * px, 0); k.stroke(); k.translate(-.24 * px, 0) }
      k.globalCompositeOperation = 'source-over';
      g.save(); g.translate(W / 2 + x * px, H / 2 + y * px); g.rotate(rot * DEG);
      g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 1.3 * px; g.shadowOffsetY = .6 * px; g.drawImage(c, -c.width / 2, -c.height / 2); g.restore();
    });
  });
}

// ---------- keyboard ----------
const U = 19, KB = U * 14.5, KZ = -90, KD = U * 6;
function keyList() {
  const rows = [
    [['esc', 1.5], ...Array.from({ length: 12 }, (_, i) => ['F' + (i + 1), 1]), ['id', 1]],
    [...'§1234567890-='.split('').map((c, i) => [['±', '!', '@', '£', '$', '%', '^', '&', '*', '(', ')', '_', '+'][i] + '\n' + c, 1]), ['delete', 1.5]],
    [['tab', 1.5], ...'QWERTYUIOP'.split('').map(c => [c, 1]), ['{\n[', 1], ['}\n]', 1], ['|\n\\', 1]],
    [['caps lock', 1.75], ...'ASDFGHJKL'.split('').map(c => [c, 1]), [':\n;', 1], ['"\n\'', 1], ['return', 1.75]],
    [['shift', 2.25], ...'ZXCVBNM'.split('').map(c => [c, 1]), ['<\n,', 1], ['>\n.', 1], ['?\n/', 1], ['shift ', 2.25]],
    [['fn', 1], ['⌃\ncontrol', 1], ['⌥\noption', 1], ['⌘\ncommand', 1.25], ['', 5], ['⌘\ncommand ', 1.25], ['⌥\noption ', 1], ['◀', 1], ['▲▼', 1], ['▶', 1]],
  ];
  const out = [];
  rows.forEach((row, j) => {
    let x = -KB / 2;
    for (const [l, w] of row) {
      const cx = x + w * U / 2, cz = KZ + j * U + U / 2, kw = w * U - 2.7, kd = U - 2.7, half = kd / 2 - .4;
      if (l === '▲▼') { out.push(['▲', cx, cz - kd / 4 - .2, kw, half], ['▼', cx, cz + kd / 4 + .2, kw, half]) }
      else if (l === '◀' || l === '▶') out.push([l, cx, cz + kd / 4 + .2, kw, half]);
      else out.push([l, cx, cz, kw, kd]);
      x += w * U;
    }
  });
  return out;
}
function legendTex(keys) {
  const W = KB + 4, D = KD + 4, px = 2048 / W;
  return canvasTex(2048, Math.round(D * px), g => {
    g.fillStyle = g.strokeStyle = '#e4e2de'; g.textBaseline = 'middle';
    const T = (s, x, y, size, align = 'center') => { g.font = `500 ${size * px}px ${UI}`; g.textAlign = align; g.fillText(s, x * px, y * px) };
    for (const [l, cx, cz, w, d] of keys) {
      const x = cx + W / 2, y = cz - (KZ + KD / 2) + D / 2, L = x - w / 2 + 2, R = x + w / 2 - 2, B = y + d / 2 - 3;
      const s = l.trim();
      if (s === 'id') { g.lineWidth = .35 * px; g.beginPath(); g.arc(x * px, y * px, 5.2 * px, 0, 7); g.stroke() }
      else if (l.includes('\n')) { const [a, b] = s.split('\n'); if (b.length > 1) { const right = l.endsWith(' '), left = !right; T(a, left ? R : L, y - d / 2 + 3.6, 3.6, left ? 'right' : 'left'); T(b, x, B, 2.7) } else { T(a, x, y - 3, 4); T(b, x, y + 3.4, 4.6) } }
      else if ('◀▶▲▼'.includes(s) && s) T(s, x, y, 2.4);
      else if (s.length === 1) T(s, x, y, 5.6);
      else if (/^F\d/.test(s)) T(s, x, B + .4, 2.9);
      else if (s === 'esc' || s === 'fn') T(s, L, B, 3, 'left');
      else if (s === 'tab' || s === 'caps lock') T(s, L, B, 3, 'left');
      else if (l === 'shift') T(s, L, B, 3, 'left');
      else if (s) T(s, R, B, 3, 'right');
    }
  });
}

export async function create({ stage, base = new URL('../', import.meta.url).href } = {}) {
  const grain = grainMap().clone(); grain.repeat.set(1 / 5, 1 / 5); grain.needsUpdate = true;
  const S = o => new THREE.MeshStandardMaterial(o);
  const alu = S({ color: 0x413f3e, roughness: .38, metalness: .88, envMapIntensity: 1.25 });
  const deckMat = S({ color: 0x55524f, roughness: .44, metalness: .82, envMapIntensity: 1.9 });
  const black = S({ color: 0x08080a, roughness: .62, metalness: .2 }), keyMat = S({ color: 0x222224, roughness: .42, metalness: .05 });
  const rubber = S({ color: 0x0c0c0d, roughness: .85 }), dark = S({ color: 0x050506, roughness: .35, metalness: .5 });
  const over = m => (m.polygonOffset = true, m.polygonOffsetFactor = -1, m.polygonOffsetUnits = -2, m);

  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const low = new THREE.Group(), pivot = new THREE.Group(), lid = new THREE.Group();
  pivot.position.set(0, HY, HZ); lid.position.set(0, -HY + TOP + GAP, -HZ); pivot.add(lid); body.add(low, pivot);

  // ----- base -----
  const bell = x => { const e = clamp((44 - Math.abs(x)) / 9); return e * e * (3 - 2 * e) };
  const [bs, bb, bt] = slab(BW, BD, 12, [[FOOT, 5], [FOOT + .25, 3.2], [FOOT + 1.1, 1.6], [FOOT + 2.4, .55], [FOOT + 4, 0], [8.6, 0], [TOP - .9, 0], [TOP - .35, .25], [TOP, .85]], (x, y) => 3.2 * bell(x) * clamp((y - 7.6) / 3));
  low.add(mesh(merge([bs, bb]), alu), mesh(bt, deckMat));
  const foot = new THREE.CylinderGeometry(8, 7.2, 1.2, 28);
  for (const [x, z] of [[-128, -84], [128, -84], [-128, 84], [128, 84]]) low.add(mesh(foot, rubber, x, .6, z));
  // keyboard well and keys
  low.add(flat(roundShape(KB + 4, KD + 4, 5), TOP + .03, over(black), 0, KZ + KD / 2));
  const keys = keyList();
  const caps = keys.map(([, x, z, w, d]) => { const g = extrude(roundShape(w, d, Math.min(2, d / 3)), 1.1, .35, 2, 4); g.rotateX(-Math.PI / 2); g.translate(x, TOP + .35, z); return g });
  low.add(mesh(merge(caps), keyMat));
  low.add(plane(KB + 4, KD + 4, TOP + .93, new THREE.MeshBasicMaterial({ map: legendTex(keys), transparent: true, color: 0xe0deda, depthWrite: false }), 0, KZ + KD / 2));
  // trackpad
  low.add(flat(roundShape(132, 82, 5), TOP + .02, over(S({ color: 0x1b1a19, roughness: .5, metalness: .6 })), 0, 65));
  low.add(flat(roundShape(131, 81, 4.6), TOP + .04, over(S({ color: 0x5a5653, roughness: .3, metalness: .84, envMapIntensity: 1.5 })), 0, 65));
  // speakers
  const holes = canvasTex(128, 1152, (g, w, h) => { g.fillStyle = '#060606'; for (let j = 0; j * 9 < h - 6; j++) for (let i = 0; i < 8; i++) { g.beginPath(); g.arc(8 + i * 15.6 + (j % 2) * 7.8, 6 + j * 9, 4.3, 0, 7); g.fill() } });
  const sp = over(S({ map: holes, transparent: true, roughness: .7, metalness: .2 }));
  for (const x of [-148, 148]) low.add(plane(11.6, 109, TOP + .05, sp, x, KZ + KD / 2));
  // hinge barrel
  const bar = new THREE.CylinderGeometry(3.6, 3.6, 254, 24); bar.rotateZ(Math.PI / 2); low.add(mesh(bar, S({ color: 0x0e0e0f, roughness: .42, metalness: .4 }), 0, TOP - 2.6, HZ - 2.4));
  // ports: [z, length, height, round]
  const port = (side, z, len, h, r = h / 2) => {
    const x = side * (BW / 2 + .06), y = 6.6;
    for (const [s, m, o] of [[roundShape(len + 1, h + 1, r + .5), S({ color: 0x6a6662, roughness: .3, metalness: .9 }), 0], [roundShape(len, h, r), dark, .05]]) {
      const p = new THREE.Mesh(new THREE.ShapeGeometry(s, 6), m); p.rotation.y = side * Math.PI / 2; p.position.set(x + side * o, y, z); low.add(p);
    }
  };
  port(-1, -80, 17, 3.6); port(-1, -55, 9, 3.2); port(-1, -38, 9, 3.2); port(-1, -18, 4.4, 4.4);
  port(1, -72, 15, 4.6, 1.2); port(1, -48, 9, 3.2); port(1, -20, 25, 2.4, .7);

  // ----- lid (in its own frame: y from 0 = inner face to LID = outer face) -----
  const [ls, lb, lt] = slab(BW, BD, 12, [[0, .8], [.25, .25], [.8, 0], [2.5, 0], [3.4, .3], [4, .9], [LID, 1.9]]);
  const wear = used(11), top = S({ color: 0x4b4847, map: wear.map, roughness: .74, roughnessMap: wear.rough, metalness: .86, envMap: stage?.photo, envMapIntensity: .62 });
  { // corners of the rim are rubbed too
    const R = rng(5), p = ls.attributes.position, col = new Float32Array(p.count * 3).fill(1);
    for (let i = 0; i < p.count; i++) { const cx = Math.max(0, Math.abs(p.getX(i)) - BW / 2 + 16) / 16, cz = Math.max(0, Math.abs(p.getZ(i)) - BD / 2 + 16) / 16, v = 1 + (p.getY(i) > 2 ? 1 : .4) * (cx * cz * 2.2 * R() + (R() < .2 ? .35 : 0)); col.set([v, v * .985, v * .96], i * 3) }
    ls.setAttribute('color', new THREE.BufferAttribute(col, 3));
  }
  const rim = S({ color: 0x413f3e, roughness: .38, metalness: .88, envMapIntensity: 1.25, vertexColors: true });
  lid.add(mesh(ls, rim), mesh(lt, top), mesh(lb, alu));
  const decals = await stickerTex(base);
  const st = new THREE.MeshPhysicalMaterial({ map: decals, transparent: true, roughness: .55, metalness: 0, clearcoat: .35, clearcoatRoughness: .18, envMapIntensity: .35, specularIntensity: .5, color: 0xcfcfcf }); over(st);
  lid.add(plane(BW, BD, LID + .06, st));
  // bezel, display, notch
  const bez = flat(roundShape(BW - 3.4, BD - 3.6, 10.4), -.03, over(S({ color: 0x030304, roughness: .16, metalness: 0, envMapIntensity: .35 })), 0, 0, false); lid.add(bez);
  const dShape = new THREE.Shape(), a = DW / 2, b = DH / 2, c = 4.2;
  dShape.moveTo(-a, -b).lineTo(a, -b).lineTo(a, b - c).absarc(a - c, b - c, c, 0, Math.PI / 2).lineTo(-a + c, b).absarc(-a + c, b - c, c, Math.PI / 2, Math.PI).lineTo(-a, -b);
  const dGeo = new THREE.ShapeGeometry(dShape, 10), dPos = dGeo.attributes.position, dUV = dGeo.attributes.uv;
  const local = Array.from({ length: dPos.count }, (_, i) => [dPos.getX(i), dPos.getY(i)]);
  dGeo.rotateX(Math.PI / 2);
  const blank = canvasTex(2, 2, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 2, 2) });
  const scr = over(new THREE.MeshBasicMaterial({ map: blank, toneMapped: false, color: 0 })); scr.polygonOffsetUnits = -6;
  const display = new THREE.Mesh(dGeo, scr); display.position.set(0, -.08, DCZ); lid.add(display);
  const sheen = new THREE.MeshStandardMaterial({ color: 0, roughness: .1, metalness: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, envMapIntensity: .5 }); over(sheen).polygonOffsetUnits = -8;
  const gloss = new THREE.Mesh(dGeo, sheen); gloss.position.set(0, -.1, DCZ); lid.add(gloss);
  const nShape = new THREE.Shape(), n = NOTCH_W / 2, nr = 2.4;
  nShape.moveTo(-n, 1).lineTo(-n, -NOTCH_H + nr).absarc(-n + nr, -NOTCH_H + nr, nr, Math.PI, Math.PI * 1.5).lineTo(n - nr, -NOTCH_H).absarc(n - nr, -NOTCH_H + nr, nr, Math.PI * 1.5, Math.PI * 2).lineTo(n, 1).lineTo(-n, 1);
  const nm = over(new THREE.MeshBasicMaterial({ color: 0x020203 })); nm.polygonOffsetUnits = -10;
  const ng = new THREE.ShapeGeometry(nShape, 6); ng.rotateX(Math.PI / 2);
  const notch = new THREE.Mesh(ng, nm); notch.position.set(0, -.14, DTOP); lid.add(notch);
  const lm = over(new THREE.MeshBasicMaterial({ color: 0x17202e })); lm.polygonOffsetUnits = -12;
  lid.add(flat(roundShape(2.6, 2.6, 1.3), -.17, lm, 0, DTOP - 3, false));
  // the line of light seen when the lid is cracked open: on the deck and on the lid's front edge
  const lineTex = canvasTex(256, 64, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, e = Math.min(1, Math.min(x, w - 1 - x) / 50), v = Math.exp(-(((y - h / 2) / 11) ** 2)); d.data[i] = 140; d.data[i + 1] = 188; d.data[i + 2] = 255; d.data[i + 3] = 255 * v * e } g.putImageData(d, 0, 0) });
  const glow = new THREE.MeshBasicMaterial({ map: lineTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0, blending: THREE.AdditiveBlending });
  const line = plane(304, 14, TOP + .12, glow, 0, BD / 2 - 6); low.add(line);

  // ----- posing -----
  const corners = []; // [isLid, point]
  for (const x of [-BW / 2 + 4, BW / 2 - 4]) for (const z of [-BD / 2 + 2, BD / 2 - 2]) { corners.push([0, x, 0, z], [0, x, TOP, z], [1, x, TOP + GAP, z], [1, x, TOP + GAP + LID, z]) }
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
  const quat = (yaw, pitch, roll) => new THREE.Quaternion().setFromAxisAngle(Z, roll * DEG).multiply(new THREE.Quaternion().setFromAxisAngle(X, pitch * DEG)).multiply(new THREE.Quaternion().setFromAxisAngle(Y, yaw * DEG));
  /** A point of the closed lid after opening by `open` degrees. */
  const swung = (x, y, z, open) => { const a = open * DEG, dy = y - HY, dz = z - HZ; return new THREE.Vector3(x, HY + dy * Math.cos(a) + dz * Math.sin(a), HZ - dy * Math.sin(a) + dz * Math.cos(a)) };
  const closedC = new THREE.Vector3(0, TOP / 2 + 2.4, 0);
  // what the rest pose covers on screen, and where its middle is
  const q0 = quat(REST.yaw, REST.pitch, REST.roll), box = new THREE.Box3();
  for (const [, x, y, z] of corners) box.expandByPoint(new THREE.Vector3(x, y, z).sub(closedC).applyQuaternion(q0));
  const bc = box.getCenter(new THREE.Vector3()), size = { w: box.max.x - box.min.x + 4, h: box.max.y - box.min.y + 4 };
  const restPivot = bc.clone().setZ(0).applyQuaternion(q0.clone().invert()).add(closedC);

  function pose(t, ctx) {
    const { W, H, slot } = ctx, still = 1 - seg(t, 0, .12), hv = (ctx.hover || 0) * still;
    const go = seg(t, .02, .7, ease.natural), rise = seg(t, 0, .6);
    const open = mix(5.5 * hv, OPEN, seg(t, .06, .62));
    pivot.rotation.x = -open * DEG;
    const yaw = mix(REST.yaw, -360, go) + (ctx.px || 0) * 5 * still;
    const pitch = mix(REST.pitch, OPEN - 90, seg(t, .04, .66)) - (ctx.py || 0) * 4 * still;
    const q = quat(yaw, pitch, mix(REST.roll + (slot.r || 0) / DEG, 0, seg(t, 0, .5)));
    body.quaternion.copy(q);

    // apparent size: a little larger in the air, then into the screen
    const sEnd = 1.012 * Math.max(W / (DW - 9), H / (DH - 2 * NOTCH_H - 1));
    const sMid = Math.max(slot.s, Math.min(W * .62 / BW, H * .5 / 230));
    let ls = mix(Math.log(slot.s), Math.log(sMid), rise);
    ls = mix(ls, Math.log(sEnd), seg(t, .5, 1));
    const s = Math.exp(ls) * (1 + .012 * hv);

    const disp = swung(0, TOP + GAP - .08, DCZ, open);
    const at = restPivot.clone().lerp(disp, seg(t, .2, .72));
    let minZ = 1e9;
    for (const [isLid, x, y, z] of corners) minZ = Math.min(minZ, (isLid ? swung(x, y, z, open) : new THREE.Vector3(x, y, z)).sub(at).applyQuaternion(q).z * s);
    const floor = -63 - minZ, z = Math.max(mix(floor, 0, seg(t, 0, .6)), floor) + 7 * hv;
    const k = H / 2 / Math.tan(14 * DEG); // the stage camera distance
    const f = (k - z) / k, m = seg(t, 0, .66);
    // solve so that the pivot (at depth z) lands on the wanted place on the page
    const sx = mix(slot.x, 0, m), sy = mix(slot.y + 5 * hv, 0, m);
    root.position.set(sx * f, sy * f, z); root.scale.setScalar(s * f);
    body.position.copy(at).multiplyScalar(-1).applyQuaternion(q);

    // screen: dark, then awake; cover fit while small, the page itself at the end
    const wake = seg(t, .26, .56, ease.inOut), lit = Math.max(wake, hv * .85);
    if (ctx.screen && scr.map !== ctx.screen) scr.map = ctx.screen;
    scr.color.setScalar(t >= 1 ? 1 : lit);
    gloss.visible = wake < 1; sheen.envMapIntensity = .5 * (1 - wake);
    // mm of display per page px: the page fills the width while the screen is small (the picture is painted taller than the page, so there is more of it above and below);
    // once the screen outgrows the page, the page holds still at 1:1
    const room = 1 + .03 * (1 - seg(t, .75, 1)), need = (dim, page, off) => Math.min(dim / page, (1 + 2 * Math.abs(off) / page) * room / s);
    const im = scr.map?.image, HP = im?.width ? W * im.height / im.width : H, tex = Math.max(need(DW, W, sx), 1 / sEnd);
    for (let i = 0; i < local.length; i++) dUV.setXY(i, .5 + local[i][0] / (W * tex), .5 + local[i][1] / (HP * tex));
    dUV.needsUpdate = true;
    glow.opacity = hv; line.visible = hv > .002;
    root.updateMatrixWorld(true);
  }

  return {
    root, size, ms: 2300, pose,
    reveal: t => t >= 1 ? { l: 0, r: 0 } : null,
    dispose() { root.traverse(o => { o.geometry?.dispose(); const m = o.material; if (m) { if (m.map && m !== scr) m.map.dispose(); m.dispose() } }) },
  };
}
