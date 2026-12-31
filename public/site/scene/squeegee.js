// The squeegee he prints the B1NBAGS shirts with: a poplar handle, a yellow blade, blue ink that has dried on both. Units are mm.
// Opening: it swings up to the top of the screen, as wide as the page, and is pulled down once. Behind the blade lies the printed page.
import { THREE, clamp, mix, ease, seg, canvasTex, mesh, lathe, rbox, rng } from './kit.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), D2R = Math.PI / 180, L = 300, TOP = 109, BLADE = 48, TH = 9.4, INK = 0x17519a, LEAN = 38 * D2R;
const sm = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x) };
// smooth noise, -1 to 1
const R0 = rng(41), G = Array.from({ length: 4096 }, () => R0() * 2 - 1), n2 = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = sm(0, 1, x - i), v = sm(0, 1, y - j), h = (a, b) => G[((a * 73 + b * 151) % 4096 + 4096) % 4096]; return mix(mix(h(i, j), h(i + 1, j), u), mix(h(i, j + 1), h(i + 1, j + 1), u), v) }, fbm = (x, y) => n2(x, y) * .55 + n2(x * 2.1 + 9, y * 2.1) * .3 + n2(x * 4.3, y * 4.3 + 5) * .15;

/** The outline of the handle seen from its end, from the slot up the front, over the top and down the back: [z, y]. */
function outline() {
  const c = new THREE.SplineCurve([[16.6, 3], [17.4, 12], [17, 24], [15, 37], [11.6, 50], [10, 60], [10.8, 70], [13.8, 81], [15.8, 90], [15, 99], [10.8, 106], [4, 109], [0, 109.3]].map(p => new THREE.Vector2(...p))).getSpacedPoints(44), a = [[5, 0], [14.2, 0], [15.6, .5], [16.3, 1.6], ...c.map(p => [p.x, p.y])];
  return [...a, ...a.slice(0, -1).reverse().map(([z, y]) => [-z, y])];
}

function wood(name, len, up) { // colour, height and shine of the handle in one go. The lower half of the picture is the front
  const w = 2048, h = 1024, sw = 1024, sh = 512, r = rng(8), small = document.createElement('canvas'), bump = document.createElement('canvas'); small.width = bump.width = sw; small.height = bump.height = sh;
  const g = small.getContext('2d'), b = bump.getContext('2d'), d = g.createImageData(sw, sh), e = b.createImageData(sw, sh), A = [231, 205, 163], B = [188, 145, 94], C = [150, 108, 66];
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    const X = x / sw * 6, Y = y / sh * 9, ring = Y * 2.3 + 2.6 * n2(X * .42 + 3, Y * .5) + .5 * n2(X * 1.3, Y * 1.5 + 7), f = ring - Math.floor(ring), late = f ** 4 * sm(1, .93, f), fibre = n2(x * .03, y * 1.1) * .5 + n2(x * .008, y * .45 + 50) * .5, tone = clamp(.2 + .2 * fbm(X * .6, Y * .4) + .62 * late + .16 * fibre), dirt = .22 * sm(.1, .8, fbm(X * .9 + 20, Y * .8)), i = (y * sw + x) * 4;
    for (let k = 0; k < 3; k++) d.data[i + k] = mix(mix(A[k], B[k], tone), C[k], dirt); d.data[i + 3] = 255; const q = 150 - 46 * late + 26 * fibre; e.data[i] = e.data[i + 1] = e.data[i + 2] = q; e.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0); b.putImageData(e, 0, 0);
  const at = (x, y) => [(x + L / 2) / L * w, h - up(y) * h], px = w / L; // a place on the front, in mm, on the picture
  // dried ink: drops, smears of the thumb, and what ran over the edge when the blade was wiped
  const blot = (c, x, y, q, wild = .3, sx = 1) => { c.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * Math.PI * 2, R = q * (1 + wild * fbm(Math.cos(a) * 1.6 + x, Math.sin(a) * 1.6 + y)); c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * R * sx, y + Math.sin(a) * R) } c.fill() };
  const wipe = document.createElement('canvas'); wipe.width = 512; wipe.height = 160; { const q = wipe.getContext('2d'), m = q.createImageData(512, 160); for (let y = 0; y < 160; y++) for (let x = 0; x < 512; x++) { const u = x / 512, v = y / 160 * 2 - 1, edge = sm(1, .7, Math.abs(v) + .22 * n2(x * .02, 3 + v)), dry = n2(x * .012, y * .22) * .5 + n2(x * .05, y * .5 + 40) * .5, i = (y * 512 + x) * 4; m.data[i] = m.data[i + 1] = m.data[i + 2] = 255; m.data[i + 3] = 255 * edge * sm(0, .06, u) * sm(-.35, .5, dry + .75 - u * 1.5) } q.putImageData(m, 0, 0) }
  const smear = (c, x, y, len, wide, a, al) => { const t = document.createElement('canvas'), q = t.getContext('2d'); t.width = 512; t.height = 160; q.drawImage(wipe, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = c.fillStyle; q.fillRect(0, 0, 512, 160); c.save(); c.translate(x, y); c.rotate(a); c.globalAlpha = al; c.drawImage(t, 0, -wide / 2, len, wide); c.restore() }; // a dry wipe: full at the start, streaky at the end
  const marks = c => {
    let [x, y] = at(-150, 0); c.globalAlpha = .95; c.beginPath(); c.moveTo(0, h); for (let k = 0; k <= 200; k++) { const m = k / 200, u = Math.max(0, .5 + .9 * fbm(m * 9, 2)) * sm(.02, .12, Math.abs(m - .62)) * (m < .5 ? 26 : 44); c.lineTo(m * w, h - u) } c.lineTo(w, h); c.fill();
    for (const [mx, my, q, wl, sx] of [[-118, 27, 5.5, .5, 1], [-108, 20, 2.2, .3, 1], [-126, 40, 1.4, .3, 1], [86, 74, 3.2, .4, 1], [94, 67, 1.3, .3, 1], [78, 83, .9, .2, 1], [38, 24, 2.6, .5, 1.4], [120, 34, 7, .55, .8], [128, 47, 2.1, .3, 1], [-40, 88, 1.6, .3, 1], [-66, 18, 1.2, .2, 1], [4, 92, 1, .2, 1]]) { [x, y] = at(mx, my); c.globalAlpha = .96; blot(c, x, y, q * px, wl, sx) }
    for (const [mx, my, l, wd, an, al] of [[92, 33, 44, 15, -.32, .9], [-140, 80, 38, 15, .12, .85], [-122, 96, 24, 11, .05, .6], [48, 99, 30, 10, -.06, .55]]) { [x, y] = at(mx, my); smear(c, x, y, l * px, wd * px, an, al) }
    c.globalAlpha = 1;
  };
  const colour = canvasTex(w, h, c => {
    c.drawImage(small, 0, 0, w, h); c.strokeStyle = 'rgba(96,66,38,.35)'; for (let k = 0; k < 26; k++) { c.lineWidth = .6 + r() * 1.4; const x = r() * w, y = r() * h; c.beginPath(); c.moveTo(x, y); c.lineTo(x + 20 + r() * 90, y + (r() - .5) * 26); c.stroke() } // scratches
    const [x0, y0] = at(6, 48), z = 164 * px / (name.w || 1); c.save(); c.translate(x0, y0); c.rotate(-.006); c.scale(z, z); c.translate(-name.x - name.w / 2, -name.y - name.h / 2); c.fillStyle = '#b3262c'; c.globalAlpha = .9; name.draw(c); c.restore(); // the name, stamped in red
    c.save(); c.globalCompositeOperation = 'source-over'; for (let k = 0; k < 900; k++) { const x = x0 + (r() - .5) * 176 * px, y = y0 + (r() - .5) * 40 * px; c.fillStyle = `rgba(222,192,148,${.25 + r() * .5})`; c.fillRect(x, y, 2 + r() * 16, .8 + r() * 1.3) } c.restore(); // where the grain took less of it
    c.fillStyle = c.strokeStyle = '#174f97'; marks(c);
  });
  const relief = canvasTex(w, h, c => { c.drawImage(bump, 0, 0, w, h); c.fillStyle = c.strokeStyle = '#e8e8e8'; marks(c) }, { srgb: false }), shine = canvasTex(w / 2, h / 2, c => { c.scale(.5, .5); c.fillStyle = 'rgb(0,176,0)'; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = 'rgb(0,92,0)'; marks(c) }, { srgb: false });
  return { colour, relief, shine };
}

export async function create({ stage, base = new URL('../', import.meta.url).href, reduced = false }) {
  const svg = await (await fetch(base + 's/b1nbags.svg')).text(); await stage.turn();
  const doc = new DOMParser().parseFromString(svg, 'image/svg+xml'), letters = [...doc.querySelectorAll('#t path')].map(p => [new Path2D(p.getAttribute('d')), +(/translate\(([-\d.]+)/.exec(p.getAttribute('transform') || '')?.[1] || 0)]);
  const name = { x: -9540, y: -2921, w: 19080, h: 2980, draw: c => letters.forEach(([p, x]) => { c.save(); c.translate(x, 0); c.fill(p); c.restore() }) };
  const root = new THREE.Group(), body = new THREE.Group(), inner = new THREE.Group(); root.add(body); body.add(inner); const add = (g, m, ...p) => { const o = mesh(g, m, ...p); inner.add(o); return o };

  // ---- handle ----
  const line = outline(), arc = [0]; for (let i = 1; i < line.length; i++) arc.push(arc[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1])); const all = arc.at(-1), half = line.length >> 1;
  const up = y => { for (let i = 4; i < half; i++) if (line[i + 1][1] >= y) return mix(arc[i], arc[i + 1], clamp((y - line[i][1]) / (line[i + 1][1] - line[i][1]))) / all; return .5 }, tex = wood(name, all, up);
  const pine = new THREE.MeshStandardMaterial({ map: tex.colour, bumpMap: tex.relief, bumpScale: 1.1, roughnessMap: tex.shine, roughness: 1, envMapIntensity: .75 });
  const cut = [[0, 1.5], [.45, .45], [1.5, 0]], xs = [...cut.map(([a, b]) => [-L / 2 + a, b]), [-L / 6, 0], [L / 6, 0], ...cut.map(([a, b]) => [L / 2 - a, b]).reverse()], P = [], U = [], I = [], m = line.length, inset = (i, q) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(m - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [line[i][0] - (b[1] - a[1]) / l * q, line[i][1] + (b[0] - a[0]) / l * q] };
  xs.forEach(([x, q]) => { for (let i = 0; i < m; i++) { const [z, y] = inset(i, q); P.push(x, y, z); U.push((x + L / 2) / L, arc[i] / all) } }); for (let k = 0; k < xs.length - 1; k++) for (let i = 0; i < m - 1; i++) { const a = k * m + i, b = a + m; I.push(a, b, a + 1, b, b + 1, a + 1) }
  const side = new THREE.BufferGeometry(); side.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); side.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); side.setIndex(I); side.computeVertexNormals(); add(side, pine);
  // the two cut ends show the year rings
  const rings = canvasTex(256, 512, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = Math.hypot(x - 420, (y - 700) * .8) / 15 + .5 * n2(x / 40, y / 40), f = q - Math.floor(q), t = f ** 3, n = n2(x * .9, y * .9) * 12, i = (y * w + x) * 4; d.data[i] = mix(186, 128, t) + n; d.data[i + 1] = mix(146, 92, t) + n; d.data[i + 2] = mix(100, 58, t) + n; d.data[i + 3] = 255 } g.putImageData(d, 0, 0) });
  const end = new THREE.MeshStandardMaterial({ map: rings, roughness: .9, envMapIntensity: .6 }), face = new THREE.Shape(line.map((_, i) => new THREE.Vector2(...inset(i, 1.5))));
  for (const s of [-1, 1]) { const g = new THREE.ShapeGeometry(face), t = g.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) / 40 + .5, t.getY(i) / 112); const o = add(g, end, s * L / 2, 0, 0); o.rotation.y = s * Math.PI / 2 }

  // ---- blade ----
  const stain = canvasTex(1024, 220, (g, w, h) => { g.fillStyle = '#f8d104'; g.fillRect(0, 0, w, h); const r = rng(3); for (let k = 0; k < 420; k++) { const x = r() * w, y = h * (.5 + r() * .55), q = .03 + r() * .14; g.fillStyle = `rgba(28,92,120,${q})`; g.fillRect(x, y, 8 + r() * 90, 1 + r() * 7) } for (let k = 0; k < 60; k++) { g.fillStyle = `rgba(140,96,0,${r() * .16})`; g.fillRect(r() * w, r() * h, 30 + r() * 160, 1 + r() * 2) } });
  add(rbox(L - .6, BLADE + 22, TH, .9, 3), new THREE.MeshPhysicalMaterial({ map: stain, color: 0xffffff, roughness: .34, clearcoat: .25, clearcoatRoughness: .4, emissive: 0xffd000, emissiveIntensity: .1, envMapIntensity: .7 }), 0, -BLADE + (BLADE + 22) / 2, 0);
  // the ink on it is a skin with real thickness; where it is thinner than nothing it lies inside the blade, which gives it a ragged edge
  const ink = new THREE.MeshPhysicalMaterial({ color: INK, roughness: .3, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .8 });
  const NX = 260, NS = 64, F = 40, B = 24, SUM = F + TH + B, ip = [], ii = [];
  for (let i = 0; i <= NX; i++) for (let j = 0; j <= NS; j++) {
    const x = (i / NX - .5) * (L - .4), s = j / NS * SUM, front = s < F, low = front ? F - s : s < F + TH ? 0 : s - F - TH; // low: mm above the edge
    const drag = 8 * fbm(x * .028, 1) + 4.5 * n2(x * .11, 3) + 1.1 * n2(x * .4, 8), reach = (front ? 24 : 10) + drag, thick = 1.5 * sm(-1.5, 5, reach - low) * (1 + .3 * fbm(x * .05, s * .07)) + (front ? 2.1 : .8) * Math.exp(-(((low - 3) / 5) ** 2)) * (1 + .6 * n2(x * .045, 20)) - .55 - .5 * sm(3, -4, reach - low), e = sm(0, 5, L / 2 - Math.abs(x)), q = mix(-.5, thick, .35 + .65 * e);
    const y = -BLADE + low, z = front ? TH / 2 + q : s < F + TH ? TH / 2 - (s - F) : -TH / 2 - q; ip.push(x, front || s >= F + TH ? y - (low < 2 ? q * .5 * (1 - low / 2) : 0) : y - q * .8, z);
    if (i < NX && j < NS) { const a = i * (NS + 1) + j, b = a + NS + 1; ii.push(a, a + 1, b, b, a + 1, b + 1) }
  }
  const skin = new THREE.BufferGeometry(); skin.setAttribute('position', new THREE.Float32BufferAttribute(ip, 3)); skin.setIndex(ii); skin.computeVertexNormals(); add(skin, ink);
  // the roll of ink that builds up in front of the blade while it is pulled
  const roll = new THREE.CylinderGeometry(1, 1, L - 8, 18, 150); roll.rotateZ(Math.PI / 2); { const p = roll.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), w = Math.atan2(p.getZ(i), p.getY(i)), k = (5.4 + 1.5 * n2(x * .03, 31) + .9 * n2(x * .07 + 2 * Math.cos(w), 12 + 1.4 * Math.sin(w))) * Math.sqrt(sm(0, 12, L / 2 - 3 - Math.abs(x))); p.setXYZ(i, x, p.getY(i) * k, p.getZ(i) * k) } roll.computeVertexNormals() } const bead = add(roll, ink, 0, -BLADE + 3.5, TH / 2 + 2);

  // ---- three screws ----
  const steel = new THREE.MeshStandardMaterial({ color: 0xc8ccd0, roughness: .24, metalness: 1 }), dark = new THREE.MeshStandardMaterial({ color: 0x1c1e22, roughness: .6, metalness: .6 }), headG = lathe([[0, -1], [5.4, -1], [5.4, .2], [5, .9], [3.6, 1.9], [1.8, 2.4], [0, 2.5]], 40), slot = rbox(4.6, 1.1, 1, .2, 1);
  for (const [x, a] of [[-126, .4], [0, 1.1], [126, .15]]) { const h = new THREE.Group(); h.position.set(x, 13, 17.3); h.rotation.z = a; h.add(mesh(headG, steel), mesh(slot, dark, 0, 0, 2.15)); const k = mesh(slot, dark, 0, 0, 2.15); k.rotation.z = Math.PI / 2; h.add(k); inner.add(h) }
  stage.solid(root);

  // ---- place and movement ----
  const MID = V(0, (TOP - BLADE) / 2, 0); inner.position.copy(MID).negate(); const quat = (yaw, pitch, roll) => new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, roll, 'ZXY'));
  const REST = [-27 * D2R, 20 * D2R, -21 * D2R], pts = [], v0 = V(); for (const x of [-L / 2, L / 2]) for (let i = 0; i < m; i += 3) pts.push(V(x, line[i][1], line[i][0]).sub(MID)); for (const x of [-L / 2, L / 2]) for (const z of [-TH / 2, TH / 2]) pts.push(V(x, -BLADE - 2, z).sub(MID));
  const box = new THREE.Box3(), q0 = quat(...REST); for (const p of pts) box.expandByPoint(v0.copy(p).applyQuaternion(q0)); const mid = box.getCenter(V()).setZ(0), size = { w: box.max.x - box.min.x, h: box.max.y - box.min.y }, EDGE = V(0, -BLADE - 2, 0).sub(MID);
  const S5 = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10) }, UP = .34, run = x => (x < .3 ? x * x / .6 : x - .15) / .85; // until UP it goes to the top of the screen, then it is pulled
  function place(t, ctx) {
    const { W, H, slot } = ctx, D = H / 2 / Math.tan(14 * D2R), live = 1 - seg(t, 0, .12, ease.lin), hov = (ctx.hover || 0) * live, a = S5(t / (UP + .04)), pull = run(clamp((t - UP + .04) / (1.04 - UP))), s = Math.exp(mix(Math.log(slot.s * (1 + .03 * hov)), Math.log(W * 1.1 / L), a));
    const q = quat(mix(REST[0], 0, a) + ((ctx.px || 0) * .13 + .1 * hov) * live, mix(REST[1], LEAN, a) - ((ctx.py || 0) * .09 + .12 * hov) * live, (REST[2] + (slot.r || 0)) * (1 - S5(t / UP)));
    let low = 1e9; for (const p of pts) low = Math.min(low, v0.copy(p).applyQuaternion(q).z); const z = -66 - low * s + 7 * hov, tip = v0.copy(EDGE).applyQuaternion(q), k = (D - z) / D;
    // at the end only the edge of the blade counts: it starts near the top, where the handle still covers all that is above it, and leaves far enough below to take the handle along
    const kt = (D - z - tip.z * s) / D, y0 = Math.min(70 * s, H * .2), y1 = H / 2 - y0 - pull * (H - y0 + 158 * s), rest = V((slot.x - mid.x * s) * k, (slot.y + 6 * hov - mid.y * s) * k, z), go = V(0, y1 * kt - tip.y * s, z);
    return { q, s, pos: rest.lerp(go, a), edge: y1, a, pull };
  }
  function pose(t, ctx) { const p = place(t, ctx); body.quaternion.copy(p.q); body.scale.setScalar(p.s); body.position.copy(p.pos); root.userData.scale = Math.min(p.s, 3); const b = sm(.02, .3, p.pull); bead.visible = b > 0; bead.scale.set(1, .2 + .8 * b, .2 + .8 * b); bead.rotation.x = p.pull * 5 }
  /** y: how much of the page is printed, in px from the top. */
  const reveal = (t, ctx) => { if (t >= 1) return { l: 0, r: 0 }; const p = place(t, ctx); return p.pull > 0 ? { y: clamp(ctx.H / 2 - p.edge, 0, ctx.H) } : null };
  return { root, size, ms: reduced ? 900 : 2300, pose, reveal, dispose() { root.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.dispose() } }) } };
}
