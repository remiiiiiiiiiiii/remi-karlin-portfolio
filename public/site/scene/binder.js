// The black ring binder: a scrapbook that opens into the Art direction page.
// Book coords (mm): the rings run along y, the back cover lies in the xy plane with its rear face at z = 0, the reader looks down -z.
import { THREE, rbox, mesh, mat, seg, ease, mix, clamp, canvasTex, rng, roundShape, extrude, FONT } from './kit.js';
import { PW, PH, PROJECTS, SPREADS, TABY, RING_Y, MONO, loadArt, paintPage, paintPiece, paintTab, paperColor } from './binder-pages.js';
import { createHover } from './binder-hover.js';

const CW = 205, CH = 290, CT = 3.6, SW = 22, G = 7;           // cover width, height, thickness, spine width, ring axis to page edge
const AX0 = 9, AX1 = -SW / 2;                                  // ring axis, closed and open
const N = SPREADS.length, ZC = 10, RR = 11.5;                  // leaves are 0..N; ring height and radius
const PI = Math.PI, PHONE = 700, TOP = 84, BOT = 76;
const FIRST = PROJECTS.map((p, k) => SPREADS.findIndex(s => s.p === p));
const V = new THREE.Vector3();
/** Join the direct child meshes of a group that share a material (skip those in keep). */
function weld(group, keep = []) {
  const by = new Map(); for (const o of [...group.children]) if (o.isMesh && !keep.includes(o)) (by.get(o.material) || by.set(o.material, []).get(o.material)).push(o);
  for (const [m, list] of by) {
    if (list.length < 2) continue;
    const parts = list.map(o => { o.updateMatrix(); const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); return g.applyMatrix4(o.matrix) }), g = new THREE.BufferGeometry();
    for (const [n, k] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(parts.reduce((t, q) => t + q.attributes.position.count * k, 0)); let at = 0; for (const q of parts) { a.set(q.attributes[n].array, at); at += q.attributes.position.count * k } g.setAttribute(n, new THREE.BufferAttribute(a, k)) }
    list.forEach(o => o.removeFromParent()); group.add(mesh(g, m));
  }
}

export async function create({ stage, base = '', reduced = false }) {
  await Promise.all([loadArt(base), document.fonts.load('700 40px Nohemi'), document.fonts.load('500 40px Nohemi')]); await stage.turn();
  const root = new THREE.Group(), holder = new THREE.Group(), book = new THREE.Group(); root.add(holder); holder.add(book);
  const right = new THREE.Group(), left = new THREE.Group(), front = new THREE.Group(), spine = new THREE.Group(), flying = new THREE.Group();
  book.add(right, left, front, spine, flying);

  // ---------------- materials ----------------
  const brushed = (seed, base_, spread) => canvasTex(1024, 1024, (g, w, h) => { const r = rng(seed); g.fillStyle = `rgb(${base_},${base_},${base_ + 1})`; g.fillRect(0, 0, w, h); for (let i = 0; i < 5200; i++) { const v = base_ + (r() - .5) * spread; g.strokeStyle = `rgba(${v},${v},${v + 1},.55)`; g.lineWidth = .6 + r() * 1.6; const y = r() * h, x = r() * w - 200; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 80 + r() * 600, y); g.stroke() } });
  const metalTex = brushed(5, 92, 84), bumpTex = brushed(9, 128, 150); bumpTex.colorSpace = THREE.NoColorSpace;
  // wear. The cover plate: fine scratches, finger smudges that show in the reflections, the brushing rubbed bright at the corners.
  // All three maps are drawn from the same marks, in mm on the plate.
  const PLATE = [CW - 30, CH - 9], MW = 1024, MH = 1536, kx = MW / PLATE[0], ky = MH / PLATE[1];
  const marks = (() => {
    const r = rng(77), scratches = Array.from({ length: 70 }, (_, i) => { const x = r() * PLATE[0], y = r() * PLATE[1], a = i % 3 ? -.9 + r() * .5 : r() * PI, n = i < 6 ? 30 + r() * 40 : 3 + r() * 14; return [x, y, x + Math.cos(a) * n, y + Math.sin(a) * n, (r() - .5) * 5, .16 + r() * .4, .1 + r() * .16] });
    const smudges = [[140, 232], [152, 222], [163, 236], [52, 150], [96, 262], [40, 94]].map(([x, y]) => [x, y, 7 + r() * 9, r() * PI]);
    const scuffs = []; for (const [cx, cy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) for (let i = 0; i < 90; i++) { const d = r() ** 2 * 17, a = r() * PI / 2; scuffs.push([cx ? PLATE[0] - Math.cos(a) * d : Math.cos(a) * d, cy ? PLATE[1] - Math.sin(a) * d : Math.sin(a) * d, .25 + r() * 1.3, (.1 + r() * .3) * (1 - d / 22)]) }
    return { scratches, smudges, scuffs };
  })();
  const draw = (g, scratch, smudge, scuff) => {
    g.save(); g.scale(kx, ky); g.lineCap = 'round';
    for (const [x, y, w, a] of marks.smudges) { g.save(); g.translate(x, y); g.rotate(a); g.scale(1, .68); const q = g.createRadialGradient(0, 0, 0, 0, 0, w); q.addColorStop(0, smudge(.5)); q.addColorStop(.7, smudge(.3)); q.addColorStop(1, smudge(0)); g.fillStyle = q; g.beginPath(); g.arc(0, 0, w, 0, 7); g.fill(); g.restore() }
    for (const [x0, y0, x1, y1, bend, a, width] of marks.scratches) { g.strokeStyle = scratch(a); g.lineWidth = width * 1.6; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + bend, (y0 + y1) / 2, x1, y1); g.stroke() }
    for (const [x, y, w, a] of marks.scuffs) { g.fillStyle = scuff(a); g.beginPath(); g.ellipse(x, y, w, w * .55, x + y, 0, 7); g.fill() }
    g.restore();
  };
  const plateMap = canvasTex(MW, MH, (g, w, h) => { g.drawImage(metalTex.image, 0, 0, w, h); draw(g, a => `rgba(196,198,200,${a})`, a => `rgba(150,140,124,${a * .1})`, a => `rgba(205,204,200,${a * 1.3})`) });
  const plateRough = canvasTex(MW / 2, MH / 2, g => { g.scale(.5, .5); g.fillStyle = 'rgb(182,182,182)'; g.fillRect(0, 0, MW, MH); draw(g, a => `rgba(90,90,90,${a})`, a => `rgba(95,95,95,${a})`, a => `rgba(255,255,255,${a})`) }, { srgb: false });
  const coverMetal = new THREE.MeshStandardMaterial({ map: plateMap, roughnessMap: plateRough, bumpMap: bumpTex, bumpScale: .7, roughness: .57, metalness: .66, color: 0xd4d6da });
  // leatherette rubbed grey along the edges and at the corners
  const hideWear = (w, h, seed) => {
    const t = canvasTex(512, 720, (g, W, H) => {
      const r = rng(seed); g.fillStyle = '#141415'; g.fillRect(0, 0, W, H); g.scale(W / w, H / h);
      const rub = (x, y, s, a) => { g.fillStyle = `rgba(138,128,114,${a})`; g.beginPath(); g.ellipse(x, y, s, s * (.4 + r() * .5), r() * 3, 0, 7); g.fill() };
      for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) { const big = .6 + r() * .6; for (let i = 0; i < 130; i++) { const d = r() ** 2 * 13 * big, a = r() * PI * 2; rub(x + Math.cos(a) * d, y + Math.sin(a) * d, .2 + r() * 1.5, (.2 + r() * .55) * (1 - d / 16)) } }
      for (let i = 0; i < 520; i++) { const v = r() < .5, far = r() < .5, d = r() ** 3 * 2.4, q = r(); rub(v ? (far ? w - d : d) : q * w, v ? q * h : (far ? h - d : d), .15 + r() * .9, .08 + r() * .3) }
    });
    const m = mat('leather').clone(); m.map = t; m.color.set(0xffffff); return m;
  };
  const leather = hideWear(CW, CH, 14), dark = mat('darkMetal');
  // metal parts gone dull, unevenly
  const tarnish = canvasTex(256, 256, (g, w, h) => { const r = rng(52); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 150; i++) { const x = r() * w, y = r() * h, s = 3 + r() ** 2 * 30, q = g.createRadialGradient(x, y, 0, x, y, s); q.addColorStop(0, `rgba(122,104,80,${.05 + r() * .13})`); q.addColorStop(1, 'rgba(122,104,80,0)'); g.fillStyle = q; g.fillRect(x - s, y - s, 2 * s, 2 * s) } }, { repeat: 1 });
  const dull = (m, rough, rep = 1) => { const c = m.clone(), t = tarnish.clone(); t.repeat.set(rep, rep); t.needsUpdate = true; c.map = t; c.roughness = rough; return c };
  const silver = dull(mat('silver'), .44, 1 / 9), chrome = dull(mat('chrome'), .28);
  const clipMat = dull(new THREE.MeshStandardMaterial({ color: 0x61646a, roughness: .5, metalness: 1 }), .54, 1 / 30);
  const edgeMat = k => new THREE.MeshBasicMaterial({ color: new THREE.Color(paperColor(k)).multiplyScalar(.93), toneMapped: false });

  // ---------------- covers ----------------
  const slab = (w, h, t, m) => mesh(rbox(w, h, t, 1.5, 3), m);
  const backCover = slab(CW, CH, CT, leather); backCover.position.set(CW / 2, 0, CT / 2); book.add(backCover);
  // front cover group: its origin is the hinge at the end of the spine, +x goes to the outer edge, +z is the outer face
  const fc = slab(CW, CH, CT, leather); fc.position.x = CW / 2; front.add(fc);
  const plate = mesh(rbox(CW - 30, CH - 9, 1.6, .7, 2), coverMetal, 25 + (CW - 30) / 2, 0, CT / 2 + .3); front.add(plate);
  const Zf = CT / 2 + 1.1;
  const screwG = new THREE.CylinderGeometry(2.5, 2.8, 1.4, 20).rotateX(PI / 2), slotG = new THREE.BoxGeometry(3.2, .7, .4);
  const screw = (x, y, z, a, p = front) => { p.add(mesh(screwG, silver, x, y, z)); const s = mesh(slotG, dark, x, y, z + .75); s.rotation.z = a; p.add(s) };
  [[31, CH / 2 - 11], [CW - 11, CH / 2 - 11], [31, -CH / 2 + 11], [CW - 11, -CH / 2 + 11]].forEach(([x, y], i) => screw(x, y, Zf, i * 1.3 + .4));
  // name plate, embossed
  const nameTex = canvasTex(1320, 330, (g, w, h) => {
    g.drawImage(brushed(21, 58, 56).image, 0, 0, w, h); const T = (s, y, f, sp) => { g.font = f; g.letterSpacing = sp; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(0,0,0,.85)'; g.fillText(s, w / 2 - 3, y - 4); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillText(s, w / 2 + 3, y + 4); g.fillStyle = '#c3c4c6'; g.fillText(s, w / 2, y) };
    T('REMI KARLIN', 128, `700 128px ${FONT}`, '6px'); T('ART DIRECTION', 248, `48px ${MONO}`, '16px');
  });
  const nameW = 134, nameX = 25 + (CW - 30) / 2, nameY = CH / 2 - 52;
  front.add(mesh(rbox(nameW + 5, 38.5, 2, .9, 3), dark, nameX, nameY, Zf + .4));
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(nameW, 33.5), new THREE.MeshStandardMaterial({ map: nameTex, roughness: .4, metalness: .55 })); nm.position.set(nameX, nameY, Zf + 1.55); front.add(nm);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) front.add(mesh(new THREE.SphereGeometry(1.2, 12, 8), silver, nameX + sx * (nameW / 2 - 4), nameY + sy * 13, Zf + 1.6));
  // three ring loops through the spine edge, and two hinge plates
  const loopG = new THREE.TorusGeometry(5.6, 1.15, 10, 36, PI).rotateX(PI / 2), holeG = extrude(roundShape(15, 5, 2.5), .8, .3, 1, 8);
  const LOOPS = [78, -4, -86];
  for (const y of LOOPS) { front.add(mesh(holeG, mat('rubber'), 16, y, Zf - .2)); front.add(mesh(loopG, chrome, 16, y, Zf)) }
  const hingeG = extrude(roundShape(17, 30, 2), 2.4, .7, 2, 6);
  for (const y of [59, -67]) { front.add(mesh(hingeG, silver, 6, y, Zf)); for (const dx of [-4, 4]) for (const dy of [-8, 8]) screw(6 + dx, y + dy, Zf + 1.3, dx * dy) }
  // cord anchor on the outer edge
  front.add(mesh(extrude(roundShape(11, 26, 2), 2.6, .8, 2, 6), silver, CW - 7, -26, Zf + .5));
  screw(CW - 7, -18, Zf + 1.9, .7); screw(CW - 7, -34, Zf + 1.9, -.4);
  // spine
  const sp = slab(SW + CT, CH, CT, hideWear(SW + CT, CH, 63)); sp.position.x = SW / 2; spine.add(sp);
  const stitch = canvasTex(64, 1024, (g, w, h) => { g.strokeStyle = 'rgba(190,188,182,.55)'; g.lineWidth = 3; g.setLineDash([16, 10]); for (const x of [8, 56]) { g.beginPath(); g.moveTo(x, 10); g.lineTo(x, h - 10); g.stroke() } });
  const st = new THREE.Mesh(new THREE.PlaneGeometry(SW - 2, CH - 8), new THREE.MeshStandardMaterial({ map: stitch, transparent: true, roughness: .8 })); st.position.set(SW / 2, 0, CT / 2 + .06); st.rotation.y = PI; st.position.z = -CT / 2 - .06; spine.add(st);

  // ---------------- ring mechanism ----------------
  const rings = new THREE.Group(); book.add(rings);
  rings.add(mesh(rbox(13, CH - 14, 3, 1.2, 2), new THREE.MeshStandardMaterial({ color: 0x8e9196, roughness: .38, metalness: 1 }), 0, 0, -ZC + CT + 1.6));
  const ringG = new THREE.TorusGeometry(RR, 1.75, 12, 48).rotateX(PI / 2);
  const ringMat = dull(new THREE.MeshStandardMaterial({ color: 0xaeb0b2, roughness: .36, metalness: 1 }), .36, 1);
  for (const y of RING_Y) { rings.add(mesh(ringG, ringMat, 0, PH / 2 - y, 0)) }
  for (const s of [-1, 1]) rings.add(mesh(new THREE.CylinderGeometry(3.6, 3.6, 2, 20).rotateX(PI / 2), chrome, 0, s * (CH / 2 - 16), -ZC + CT + 3.6));

  // ---------------- cord and charms ----------------
  const cord = new THREE.Group(); front.add(cord);
  const cordMat = new THREE.MeshStandardMaterial({ color: 0xd9d6cd, roughness: .75 });
  let cordMesh = null, cordAt = -1;
  const charms = new THREE.Group(); cord.add(charms);
  { const jump = mesh(new THREE.TorusGeometry(4, .75, 8, 24), chrome, 0, -4, 1); charms.add(jump);
    const gem = mesh(new THREE.IcosahedronGeometry(8.5, 0), new THREE.MeshPhysicalMaterial({ color: 0xf4592f, roughness: .08, clearcoat: 1, metalness: .1, flatShading: true }), -5, -19, 3); gem.scale.set(1, 1.2, .65); charms.add(gem);
    const tagG = extrude(roundShape(9, 23, 2.5), 1.6, .5, 2, 6);
    [['#2a6c4a', 6, -20, .3], ['#fff2c5', 11, -18, .62]].forEach(([c, x, y, a], i) => { const t = mesh(tagG, new THREE.MeshStandardMaterial({ color: c, roughness: .45 }), x, y, 1 + i); t.rotation.z = a; charms.add(t) });
    charms.add(mesh(new THREE.TorusGeometry(3, .8, 8, 24), silver, 1, -33, 2)) }
  weld(front, [fc, plate]); weld(charms);
  // a clip and a folded proof left on the back board, seen above the closed book
  const topClip = mesh(extrude(roundShape(42, 26, 4), 4, 1.2, 3, 8), clipMat, 62, CH / 2 + 2, CT + 9), eye = (() => { const s = roundShape(14, 22, 7), h = new THREE.Path(); h.absarc(0, 4, 3, 0, PI * 2, true); s.holes.push(h); return mesh(extrude(s, 1.6, .5, 2, 14), clipMat, 62, CH / 2 + 19, CT + 9) })();
  right.add(topClip, eye);
  const cordStart = new THREE.Vector3(16, 78, Zf + 5);
  function setCord(k) {                                        // k: 0 = stretched across the cover, 1 = slipped off, hanging by the spine
    if (Math.abs(k - cordAt) < 1e-4) return; cordAt = k;
    const end = new THREE.Vector3(mix(CW - 7, 30, ease.inOut(k)) + 34 * Math.sin(k * PI), mix(-26, -CH / 2 + 26, ease.in(k)), Zf + 2.6 + 16 * Math.sin(k * PI));
    const mid = cordStart.clone().lerp(end, .5); mid.y -= 9 + 14 * Math.sin(k * PI); mid.z += 2.4 + 10 * Math.sin(k * PI);
    const curve = new THREE.QuadraticBezierCurve3(cordStart, mid, end), g = new THREE.TubeGeometry(curve, 40, 1.15, 8);
    if (!cordMesh) { cordMesh = mesh(g, cordMat); cord.add(cordMesh); cordMesh.userData.end = mesh(rbox(7, 4.2, 3.4, 1.4, 2), chrome); cord.add(cordMesh.userData.end) } else { cordMesh.geometry.dispose(); cordMesh.geometry = g }
    const e = cordMesh.userData.end; e.position.copy(end); const d = curve.getTangent(1); e.rotation.z = Math.atan2(d.y, d.x);
    charms.position.copy(cordStart); charms.position.x += 4; charms.position.y -= 2;
  }

  weld(rings); 
  // ---------------- paper stacks under the two top pages ----------------
  const stacks = [1, -1].map(side => {
    const g = new THREE.Group(); (side > 0 ? right : left).add(g);
    const kinds = side > 0 ? ['grid', 'pink', 'kraft', 'blue', 'grid'] : ['grid', 'blue', 'pink', 'grid', 'kraft'], r = rng(side > 0 ? 4 : 8);
    const sheets = kinds.map((k, i) => { const m = mesh(new THREE.BoxGeometry(PW - 1, PH - 1, .7), edgeMat(k)); m.castShadow = false; m.userData = { dx: r() * 4.4 - .6, dy: (r() - .5) * 5.4, a: (r() - .5) * .016 }; g.add(m); return m });
    // things that peek out from pages further down
    const peek = (it, seed, f) => { const a = paintPiece(it, seed), t = canvasTex(a.canvas.width, a.canvas.height, x => x.drawImage(a.canvas, 0, 0)); const m = new THREE.Mesh(new THREE.PlaneGeometry(a.w, a.h), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, depthWrite: false })); m.userData = { x: it.x, y: it.y, f }; m.rotation.z = -it.r * PI / 180; m.renderOrder = -5; g.add(m); return m };
    const peeks = side > 0 ? [
      peek({ k: 'ticket', a: 'ART DIRECTION', b: 'ARCHIVE', x: 120, y: 274, w: 34, h: 70, r: -4 }, 31, 1), peek({ k: 'denim', x: 172, y: 266, w: 46, h: 58, r: -6 }, 32, 2),
      peek({ k: 'card', c: '#f4592f', x: 184, y: 190, w: 30, h: 40, r: 5 }, 33, 0), peek({ k: 'chip', c: '#fff2c5', label: '#FFF2C5', x: 76, y: 1, w: 30, h: 38, r: 9 }, 34, 1)
    ] : [
      peek({ k: 'denim', c: '#c6392b', x: 24, y: 262, w: 44, h: 60, r: 8 }, 41, 2), peek({ k: 'card', c: '#e9e4d6', x: 3, y: 150, w: 28, h: 70, r: -4 }, 42, 1), peek({ k: 'card', c: '#2a6c4a', x: 110, y: 270, w: 46, h: 24, r: 3 }, 43, 0)
    ];
    return { g, side, sheets, peeks };
  });

  // ---------------- faces (built on demand, freed when far) ----------------
  const basic = (map, extra) => new THREE.MeshBasicMaterial({ map, vertexColors: true, toneMapped: false, ...extra });
  const tex = c => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t };
  const gridGeo = (nx, ny) => { const g = new THREE.PlaneGeometry(1, 1, nx, ny); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(1), 3)); g.userData.uv0 = g.attributes.uv.array.slice(); return g };
  const free = m => { m.geometry.dispose(); m.material.map?.dispose(); m.material.dispose(); m.removeFromParent() };
  const moved = new Map();                                     // where stickers were dragged to
  const hardG = {
    body: (() => { const s = new THREE.Shape(); s.moveTo(-17, -11).lineTo(17, -11).lineTo(15, 7).quadraticCurveTo(14.6, 9, 12, 9).lineTo(-12, 9).quadraticCurveTo(-14.6, 9, -15, 7).closePath(); return extrude(s, 4.2, 1.2, 3, 8) })(),
    lip: new THREE.CylinderGeometry(2.3, 2.3, 34, 16).rotateZ(PI / 2),
    handle: (() => { const s = roundShape(12, 20, 6), h = new THREE.Path(); h.absarc(0, 3.5, 2.7, 0, PI * 2, true); s.holes.push(h); return extrude(s, 1.5, .5, 2, 14) })(),
    paper: new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[2, 6], [2, -9], [0, -11.5], [-2.6, -9], [-2.6, 10], [0, 13], [3.8, 10.5], [3.8, -12], [0, -15.5], [-4, -12], [-4, 5]].map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'catmullrom', .25), 110, .65, 6)
  };
  const hardware = it => {
    const g = new THREE.Group();
    if (it.k === 'clip') { g.add(mesh(hardG.body, clipMat, 0, -3, 3), mesh(hardG.lip, clipMat, 0, -13.5, 2.4), mesh(hardG.handle, clipMat, 0, 13, 2.6)) }
    else g.add(mesh(hardG.paper, chrome, 0, 0, 1.2));
    weld(g); g.traverse(o => { o.castShadow = false }); return g;
  };
  const faces = new Map();
  function face(leaf, isFront) {
    const i = isFront ? leaf - 1 : leaf; if (i < 0 || i >= N) return null;
    const key = (isFront ? 'R' : 'L') + i; let f = faces.get(key); if (f) return f;
    const sd = SPREADS[i], side = isFront ? 1 : -1, def = isFront ? sd.right : sd.left;
    f = { key, i, side, leaf, front: isFront, group: new THREE.Group(), pieces: [], hard: [] };
    f.page = new THREE.Mesh(gridGeo(34, 12), basic(tex(paintPage(sd, i, side)), { alphaTest: .5 })); f.page.userData = { X: PW / 2, y: PH / 2, w: PW, h: PH, a: 0, lift: .25 }; f.page.frustumCulled = false; f.group.add(f.page);
    let n = 0;
    def.items.forEach((it, k) => {
      if (it.k === 'clip' || it.k === 'paperclip') { const o = hardware(it); f.group.add(o); f.hard.push({ it, o }); return }
      const art = paintPiece(it, i * 40 + k * 3 + (isFront ? 1 : 0)), id = key + ':' + k, at = moved.get(id) || { x: it.x, y: it.y, top: 0 };
      const P = { id, it, art, at, lift: 0, order: k };
      const mk = (cv, extra) => { const m = new THREE.Mesh(gridGeo(8, 8), basic(tex(cv), { transparent: true, depthWrite: false, ...extra })); m.frustumCulled = false; f.group.add(m); return m };
      if (art.shadow) P.shadow = mk(art.shadow);
      P.mesh = mk(art.canvas); f.pieces.push(P); n++;
    });
    f.group.visible = false; faces.set(key, f); return f;
  }
  function drop(f) { f.group.removeFromParent(); free(f.page); for (const { it, o } of f.hard) if (it.k === 'clip') o.traverse(m => m.geometry?.dispose()); for (const p of f.pieces) { free(p.mesh); if (p.shadow) free(p.shadow) } faces.delete(f.key) }

  // ---------------- leaves ----------------
  const leaves = Array.from({ length: N + 1 }, (_, i) => ({ i, p: i ? 0 : 1, to: i ? 0 : 1, a: null, bend: 0, twist: 0, show: true }));
  const tabs = PROJECTS.map((p, k) => {
    const ms = [true, false].map(isFront => { const m = new THREE.Mesh(gridGeo(6, 4), basic(tex(paintTab(k, !isFront)), { transparent: true })); m.frustumCulled = false; m.castShadow = false; m.userData = { X: isFront ? PW + 7 : -7, y: TABY(k), w: 27, h: 34, a: 0, lift: isFront ? .1 : .1 }; return m });
    return { k, leaf: FIRST[k], meshes: ms };
  });
  // shadow thrown by a turning page on the pages under it
  const castTex = canvasTex(256, 8, (g, w, h) => { const l = g.createLinearGradient(0, 0, w, 0); l.addColorStop(0, 'rgba(0,0,0,.5)'); l.addColorStop(.5, 'rgba(0,0,0,.85)'); l.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h) });
  const casts = [right, left].map(par => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, PH), new THREE.MeshBasicMaterial({ map: castTex, transparent: true, depthWrite: false, toneMapped: false })); m.renderOrder = 400; m.visible = false; par.add(m); return m });
  // soft shadow of the open book on the white page
  const softTex = canvasTex(512, 384, (g, w, h) => { g.shadowColor = 'rgba(20,18,16,.5)'; g.shadowBlur = 40; g.shadowOffsetX = 2000; g.fillStyle = '#000'; g.beginPath(); g.roundRect(46 - 2000, 44, w - 92, h - 88, 14); g.fill() });
  const soft = new THREE.Mesh(new THREE.PlaneGeometry((2 * CW + SW) * 1.2, CH * 1.25), new THREE.MeshBasicMaterial({ map: softTex, transparent: true, depthWrite: false, toneMapped: false })); soft.position.set(AX1 + 3, -7, -1.5); soft.renderOrder = -20; book.add(soft);

  // loose pieces that peek out of the closed book on hover
  const loose = createHover(book, { reduced, cw: CW, ch: CH });

  // ---------------- page curve ----------------
  const M = 56, SMAX = G + PW + 56, DS = SMAX / M, rowsV = [0, .5, 1];
  // tilt: dragging the space around the open book turns it a little in the hands. to = where the drag wants it, at / v = where it is and how fast.
  const TILT = [10 * PI / 180, 14 * PI / 180], tilt = { to: [0, 0], at: [0, 0], v: [0, 0] };
  let tx = 0, ty = 0, lit = 1;                                  // the angles in use now (about x, about y), and how much light the paper gets at them
  const level = () => { for (const k of ['to', 'at', 'v']) tilt[k].fill(0) };
  const curve = () => rowsV.map(() => ({ x: new Float32Array(M + 1), z: new Float32Array(M + 1), a: new Float32Array(M + 1) }));
  const zTop = side => { let n = 0; for (const l of leaves) n += side > 0 ? 1 - l.p : l.p; return CT + 2.2 + .62 * clamp(n, 0, N) };
  function bake(out, p, bend, twist, zr, zl, ax, lift) {
    const s0 = Math.sin(p * PI), zh = mix(zr, zl, p) + lift;
    for (let r = 0; r < 3; r++) {
      const C = out[r], k = bend * s0 * 1.25 * (1 + twist * (rowsV[r] - .5) * 1.1); let x = ax, z = zh;
      for (let i = 0; i <= M; i++) {
        const s = i * DS, u = clamp((s - G) / PW, 0, 1.2), th = clamp(p * PI - k * Math.pow(u, 1.25) + bend * s0 * .34 * (1 - u), 0, PI);
        const arch = 3.4 * Math.exp(-Math.max(0, s - G) / 13) * (1 - s0);
        C.x[i] = x; C.z[i] = z + arch; C.a[i] = th;
        const thm = clamp(p * PI - k * Math.pow(clamp((s + DS / 2 - G) / PW, 0, 1.2), 1.25) + bend * s0 * .34 * (1 - u), 0, PI);
        x += Math.cos(thm) * DS; z += Math.sin(thm) * DS;
      }
    }
  }
  const P3 = [0, 0, 0, 0];                                     // x, z, angle, slope
  function sample(C, s, v) {
    const t = v < .5 ? v * 2 : v * 2 - 1, r = v < .5 ? 0 : 1, f = s / DS, i = clamp(Math.floor(f), 0, M - 1), k = f - i;
    const q = (R, n) => R[n][i] + (R[n][i + 1] - R[n][i]) * k;
    P3[0] = mix(q(C[r], 'x'), q(C[r + 1], 'x'), t); P3[1] = mix(q(C[r], 'z'), q(C[r + 1], 'z'), t); P3[2] = mix(q(C[r], 'a'), q(C[r + 1], 'a'), t);
    P3[3] = -3.4 / 13 * Math.exp(-Math.max(0, s - G) / 13);
    return P3;
  }
  // A sheet in the air starts almost on the page under it, closer than the things stuck to that page stand. It is drawn `over` mm nearer to the eye,
  // along the line of sight: the picture does not move, only the depth test sees it. The paper itself stays put by the gutter (byRings),
  // so the rings still pass through it; what is stuck on it does not reach that far.
  const camAt = new THREE.Vector3(); let over = 0;
  /** Lay a flat grid (page coords) onto the curve. */
  function lay(m, C, isFront, X, y, w, h, a, lift, scale = 1, byRings = false) {
    const geo = m.geometry, pos = geo.attributes.position, col = geo.attributes.color, uv = geo.userData.uv0, ca = Math.cos(a), sa = Math.sin(a), sg = isFront ? 1 : -1;
    for (let i = 0; i < pos.count; i++) {
      const lx = (uv[i * 2] - .5) * w * scale, ly = (.5 - uv[i * 2 + 1]) * h * scale, px = X + lx * ca - ly * sa, py = y + lx * sa + ly * ca;
      const s = Math.max(0, isFront ? G + px : G + PW - px), q = sample(C, s, clamp(py / PH, 0, 1)), th = q[2], nx = -Math.sin(th) * sg, nz = Math.cos(th) * sg;
      let vx = q[0] + nx * lift, vy = PH / 2 - py, vz = q[1] + nz * lift;
      if (over) { const k = over * (byRings ? clamp((s - 10) / 3) : 1) / camAt.z; vx += (camAt.x - vx) * k; vy += (camAt.y - vy) * k; vz += (camAt.z - vz) * k }
      pos.setXYZ(i, vx, vy, vz);
      const flat = 1 - Math.abs(Math.sin(th)), sh = clamp(.6 + .4 * Math.max(0, nz) + .05 * nx + q[3] * .5 * flat * Math.abs(nz), .5, 1);
      // a tilted book: the whole sheet takes the light differently, and its far side falls off
      const k = tx || ty ? lit * (1 - .9 * clamp(((vx - AX1) * Math.sin(ty) - vy * Math.sin(tx)) / 260, 0, .4)) : 1;
      col.setXYZ(i, sh * k, sh * k, sh * k);
    }
    pos.needsUpdate = col.needsUpdate = true;
  }

  // ---------------- state ----------------
  let spread = 0, side = 0, focus = 0, nudge = 0, ctx = null, T = 0, dirty = true, lastPick = 0;
  const change = [], picks = [], state = () => ({ id: SPREADS[spread].p.id, spread, spreads: N, side }), flip = v => { side = v; dirty = true; change.forEach(f => f(state())); return state() }; // flip: a phone shows one page at a time, this goes to the other one
  const curves = Array.from({ length: N + 1 }, curve);

  function layPages() {
    const ax = AX1, zr = zTop(1), zl = zTop(-1), turning = leaves.filter(l => l.p > 1e-4 && l.p < 1 - 1e-4);
    let topL = 0, topR = N; for (const l of leaves) if (l.p >= 1 - 1e-4 && l.show) topL = l.i; for (let i = N; i >= 1; i--) if (leaves[i].p <= 1e-4 && leaves[i].show) topR = i;
    const want = new Set();
    // how far over the flat pages a sheet in the air is drawn; sheets above other sheets get more
    const air = l => { if (!turning.includes(l) || !l.show) return 0; const r = l.p < .5; return 9 + 5 * turning.filter(m => m.show && (m.p < .5) === r && (r ? m.i > l.i : m.i < l.i)).length };
    // what stands out over the edge (clips, patches) slips in behind the paper when its side ends face down or gets covered, so nothing goes in one frame
    const under = right => Math.max(0, ...turning.filter(l => l.show).map(l => seg(right ? 1 - l.p : l.p, .5, .93, ease.inOut)));
    const tuck = (k, x, y, w, h) => { if (!k) return [x, y]; const e = 3, inn = (v, half, max) => v - half < e ? e + half : v + half > max - e ? max - e - half : v; return [mix(x, inn(x, w / 2, PW), k), mix(y, inn(y, h / 2, PH), k)] };
    const put = (l, isFront, parent, order) => {
      const f = face(l.i, isFront); if (!f) return; want.add(f.key); const C = curves[l.i];
      if (f.group.parent !== parent) parent.add(f.group); f.group.visible = true; f.page.renderOrder = order; over = air(l);
      const hide = parent === flying ? seg(isFront ? l.p : 1 - l.p, .5, .93, ease.inOut) : under(isFront), u = f.page.userData; lay(f.page, C, isFront, u.X, u.y, u.w, u.h, 0, u.lift, 1, true);
      f.pieces.forEach(p => {
        const it = p.it, up = p.at.top || it.z, a = it.r * PI / 180, h = Math.min(up, 10), lift = .45 + h * .24 + p.lift * 7, rank = order + up * 20 + p.order * .5 + (p.at.top ? 200 : 0) + p.lift * 500, [X, Y] = tuck(hide, p.at.x, p.at.y, p.art.w, p.art.h);
        if (p.shadow) { const d = .9 + p.lift * 7; lay(p.shadow, C, isFront, X + d * .55, Y + d, p.art.w, p.art.h, a, .4 + h * .2, 1 + p.lift * .05); p.shadow.renderOrder = rank - .2; p.shadow.material.opacity = 1 - p.lift * .3 }
        lay(p.mesh, C, isFront, X, Y, p.art.w, p.art.h, a, lift, 1 + p.lift * .06); p.mesh.renderOrder = rank;
      });
      for (const { it, o } of f.hard) {
        const s = isFront ? G + it.x : G + PW - it.x, iy = it.y + (it.y < 24 ? hide * 38 : 0), q = sample(C, s, clamp(iy / PH, 0, 1)), th = q[2], sg = isFront ? 1 : -1;
        const n = V.set(-Math.sin(th) * sg, 0, Math.cos(th) * sg), X = new THREE.Vector3(Math.cos(th) * sg, 0, Math.sin(th) * sg), Y = new THREE.Vector3(0, 1, 0);
        o.position.set(q[0] + n.x * 2.2, PH / 2 - iy, q[1] + n.z * 2.2); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, n)); o.rotateZ(-it.r * PI / 180);
        const k = over / camAt.z; o.position.lerp(camAt, k); o.scale.setScalar(1 - k);
      }
    };
    for (const l of leaves) {
      const turns = l.p > 1e-4 && l.p < 1 - 1e-4, under = l.p <= 1e-4 ? -.3 * Math.max(0, l.i - topR) : l.p >= 1 - 1e-4 ? -.3 * Math.max(0, topL - l.i) : 0;
      // each side keeps its own stack height, a turning leaf travels from one to the other
      bake(curves[l.i], l.p, l.bend, l.twist, zr, zl, ax, turns ? .6 + 3.6 * Math.sin(l.p * PI) : under);
      if (turns && l.show) { put(l, true, flying, 600 + (N - l.i)); put(l, false, flying, 600 + l.i) }
    }
    put(leaves[topL], false, left, 10); put(leaves[topR], true, right, 10);
    for (const f of faces.values()) { if (want.has(f.key)) continue; f.group.visible = false; if (Math.abs(f.i - spread) > 1) drop(f) }
    for (const t of tabs) {
      const l = leaves[t.leaf], turns = l.p > 1e-4 && l.p < 1 - 1e-4, par = turns ? flying : l.p > .5 ? left : right;
      t.meshes.forEach((m, k) => { if (m.parent !== par) par.add(m); const u = m.userData; m.visible = turns || (k === 0) === (l.p < .5); over = air(l); m.renderOrder = turns ? 590 : 5; lay(m, curves[t.leaf], k === 0, u.X, u.y, u.w, u.h, 0, turns ? .1 : (l.i === topL || l.i === topR ? .1 : -.1 - .05 * t.k)) });
    }
    over = 0;
    // shadow of the page in the air
    casts.forEach((c, k) => {
      let o = 0, reach = 0; for (const l of turning) { if (!l.show || (k === 0) !== (l.p < .5)) continue; const tip = sample(curves[l.i], G + PW, .5); o = Math.max(o, Math.sin(l.p * PI)); reach = Math.max(reach, Math.abs(tip[0] - ax) + 26) }
      c.visible = o > .01; if (!c.visible) return; const w = Math.min(reach, PW + 4), sg = k ? -1 : 1; c.scale.set(sg * w, 1, 1); c.position.set(ax + sg * (G + w / 2), 0, (k ? zl : zr) + 3); c.material.side = THREE.DoubleSide; c.material.opacity = .3 * o;
    });
    for (const s of stacks) {
      const z = s.side > 0 ? zr : zl, th = (z - CT) / s.sheets.length;
      s.sheets.forEach((m, i) => { const u = m.userData; m.position.set(ax + s.side * (G + PW / 2 + u.dx), u.dy, CT + th * (i + .5) - .5); m.scale.z = Math.max(.3, th / .7 * .9); m.rotation.z = u.a });
      s.peeks.forEach(m => { m.material.color.setScalar(lit); const u = m.userData, X = s.side > 0 ? G + u.x : -(G + PW - u.x); m.position.set(ax + X, PH / 2 - u.y, CT + th * (u.f + 1.2)) });
    }
  }

  // ---------------- pose ----------------
  const viewS = c => c.W < PHONE ? Math.min(c.W * .95 / (PW + 36), (c.H - TOP - BOT) / (CH + 30)) : Math.min(c.W * .96 / (2 * CW + SW + 40), (c.H - TOP - BOT) / (CH + 34));
  const size = { w: CW + 30, h: CH + 40 };
  // one page at a time only when the whole spread would not fit (a short, wide-enough space keeps both pages)
  const single = c => c.W < PHONE && viewS(c) * (2 * CW + SW + 36) > c.W * 1.03;
  function apply(t, c) {
    ctx = c; T = t; const rest = 1 - seg(t, 0, .2, ease.out), hov = c.hover * rest;
    const held = seg(t, .75, 1); tx = tilt.at[0] * held; ty = tilt.at[1] * held;
    // the light comes from high on the left: (-.35, .45, .82)
    lit = clamp(1 + 1.1 * (-.35 * Math.sin(ty) * Math.cos(tx) - .45 * Math.sin(tx) + .82 * (Math.cos(ty) * Math.cos(tx) - 1)), .8, 1);
    const go = seg(t, 0, .62, ease.inOut), open = seg(t, .2, .9, ease.natural), grow = seg(t, .16, .95, ease.inOut), slip = seg(t, .03, .34, ease.lin);
    const g = open * PI + hov * .065, beta = PI / 2 + clamp(open * 1.15) * PI / 2;
    // front cover and everything stuck to its inside
    const hx = SW * Math.cos(beta), hz = CT / 2 + SW * Math.sin(beta);
    front.position.set(hx, 0, hz); front.rotation.y = -g;
    spine.position.set(0, 0, CT / 2); spine.rotation.y = -beta;
    const q = g - PI, c0 = Math.cos(q), s0 = Math.sin(q), ox = -SW, oz = CT / 2;
    left.rotation.y = -q; left.position.set(hx - (c0 * ox - s0 * oz) + 9 * (1 - clamp(open * 1.15)), 0, hz - (s0 * ox + c0 * oz));
    const close = 1 - seg(t, .2, .62, ease.inOut);
    right.position.set((AX0 - AX1) * close, 0, 0); flying.position.copy(right.position);
    // while closed the left side must fit under the cover
    left.visible = true;
    rings.position.set(mix(AX0, AX1, 1 - close), 0, ZC);
    setCord(slip);
    loose.set(c.hover * (1 - seg(t, 0, .1)));
    soft.material.opacity = .55 * seg(t, .55, 1, ease.out); soft.visible = soft.material.opacity > .005;
    // placing
    const S0 = c.slot.s, S1 = viewS(c), S = mix(S0, S1, grow) * (1 + .03 * hov);
    const fx = single(c) ? AX1 + (focus * 2 - 1 + nudge * (side ? -1 : 1)) * (G + PW / 2 + 2) : AX1;
    const cx = mix(CW / 2 + 5, fx, seg(t, .08, .85, ease.inOut)), cy = mix(-3, -2, go), cz = mix(14, 14, go);
    book.position.set(-cx, -cy, -cz);
    const sway = reduced ? 0 : 1;
    const rx = mix(-.16, 0, go) + (-c.py * .07 * rest) * sway, ry = mix(.36, 0, seg(t, 0, .5, ease.inOut)) + c.px * .09 * rest * sway, rz = mix(.035 + c.slot.r, 0, go);
    holder.rotation.set(rx + tx, ry + ty, rz);
    const sx = c.slot.x, sy = c.slot.y, lift = Math.sin(go * PI);
    const zRest = -66 + (Math.abs(Math.sin(ry)) * size.w / 2 + Math.abs(Math.sin(rx)) * size.h / 2 + 15) * S0 + 8 * hov, zOpen = -(zTop(1) + 1 - 14) * S1;
    // tilted, the book comes forward by as much as its far edge would sink (into the shadow plane), and shrinks to look the same size
    const off = Math.abs(cx - AX1), deep = Math.abs(Math.sin(ty)) * (CW + SW / 2 + off) + Math.abs(Math.sin(tx)) * CH / 2, z = mix(zRest, zOpen, go) + lift * 60, k = deep * S / (stage.cam.position.z - z);
    holder.scale.setScalar(S / (1 + k)); holder.position.set(mix(sx, 0, go), mix(sy + 5 * hov, (BOT - TOP) / 2, go), z + deep * S / (1 + k));
    // the soft shadow stays flat on the page behind, and slides away from the side that lifts
    soft.quaternion.copy(holder.quaternion).invert();
    if (!tx && !ty) { soft.quaternion.identity(); soft.position.set(AX1 + 3, -7, -1.5); soft.scale.setScalar(1) } else {
      soft.position.set(-90 * Math.sin(ty), 90 * Math.sin(tx), -deep - off * Math.abs(Math.sin(ty))).applyQuaternion(soft.quaternion); soft.position.x += AX1 + 3; soft.position.y -= 7; soft.position.z -= 1.5;
      soft.scale.setScalar(1 + deep / 700); soft.material.opacity *= 1 - deep / 300;
    }
    root.updateMatrixWorld(); stage.cam.updateMatrixWorld(); book.worldToLocal(camAt.setFromMatrixPosition(stage.cam.matrixWorld));
    layPages(); curl();
  }

  // ---------------- the corner ----------------
  // The lower right corner of the right-hand page stands up a little, and now and then it lifts further, so it is clear that the page turns. Pointed at, it lifts more; a click turns the page.
  // What is seen: the next page under it, this page bending up along a fold, and the back of this page.
  const REST = 15, WAVE = 25, OPEN = 28, peel = { at: 0, hov: false, t: 0, on: false }, PN = 18, R2 = Math.SQRT1_2;
  const sheetG = () => gridGeo(2, PN), flap = [['under', {}], ['shade', { color: 0x000000, opacity: .15, side: THREE.DoubleSide }], ['front', {}], ['back', { side: THREE.BackSide }]].map(([n, x], i) => {
    const m = new THREE.Mesh(sheetG(), basic(null, { depthTest: false, depthWrite: false, transparent: true, ...x })); m.renderOrder = 380 + i; m.frustumCulled = false; m.castShadow = m.receiveShadow = false; m.visible = false; right.add(m); return [n, m];
  });
  const canPeel = () => T >= 1 && spread < N - 1 && !leaves.some(l => l.a || (l.p > 1e-4 && l.p < 1 - 1e-4)) && (!single(ctx) || focus > .9);
  function curl() {
    const maps = { under: faces.get('R' + (spread + 1)), front: faces.get('R' + spread), back: faces.get('L' + (spread + 1)) }, L = peel.at, on = L > 1.5 && canPeel() && maps.under && maps.front && maps.back; peel.on = !!on;
    for (const [, m] of flap) m.visible = !!on; if (!on) return;
    const C = curves[spread + 1], r = Math.max(2.4, L * .2), TM = 2.55, aM = r * Math.sin(TM), hM = r * (1 - Math.cos(TM));
    for (const [n, m] of flap) {
      if (maps[n]) { const t = maps[n].page.material.map; if (m.material.map !== t) { m.material.map = t; m.material.needsUpdate = true } }
      const pos = m.geometry.attributes.position, col = m.geometry.attributes.color, uv = m.geometry.attributes.uv, bent = n !== 'under';
      for (let i = 0; i <= PN; i++) for (let j = 0; j <= 2; j++) {
        const v = i * 3 + j, e = L * i / PN, k = L - e, th = Math.min(e / r, TM), over_ = Math.max(0, e - TM * r), a = !bent ? e : e < TM * r ? r * Math.sin(th) : aM + over_ * Math.cos(TM), h = !bent ? 0 : e < TM * r ? r * (1 - Math.cos(th)) : hM + over_ * Math.sin(TM);
        const w = (j - 1) * k, d = a - L, fx = PW + (-k) * R2 + w * R2, fy = PH + (-k) * R2 - w * R2, x = PW + d * R2 + w * R2 + (n === 'shade' ? h * .3 : 0), y = PH + d * R2 - w * R2 + (n === 'shade' ? h * .4 : 0), lift = n === 'shade' ? .3 : h + .5;
        const q = sample(C, G + Math.min(x, PW + 20), clamp(y / PH, 0, 1)); pos.setXYZ(v, q[0] - Math.sin(q[2]) * lift, PH / 2 - y, q[1] + Math.cos(q[2]) * lift);
        uv.setXY(v, n === 'back' ? 1 - fx / PW : fx / PW, 1 - fy / PH);
        const s = (n === 'under' ? .62 + .38 * clamp(e / L * 1.25) : n === 'front' ? 1 - .22 * clamp(th / 1.57) : n === 'back' ? .74 + .26 * clamp((th - 1.4) / (TM - 1.4)) : 1) * lit; col.setXYZ(v, s, s, s);
      }
      pos.needsUpdate = col.needsUpdate = uv.needsUpdate = true;
    }
  }
  const onCorner = h => peel.on && h.sd > 0 && h.X < PW + 6 && h.Y < PH + 6 && (PW - h.X + PH - h.Y) * R2 < Math.max(30, peel.at + 4);
  function wave() { if (!ctx || T < 1 || drag || reduced || peel.t || peel.hov) return false; if (single(ctx) && !side) { peel.t = -1; return true } if (!canPeel()) return false; peel.t = 1; return true }

  // ---------------- turning ----------------
  const DUR = reduced ? 1 : 780;
  function send(l, to, dur, delay = 0) { l.a = { from: l.p, to, t: -delay, dur }; l.to = to; dirty = true }
  function setSpread(i) { if (i !== spread) { spread = i; change.forEach(f => f(state())) } }
  function fan(to, fast) {
    to = clamp(to, 0, N - 1); const fwd = to > spread, ids = []; if (to === spread) return 0;
    if (fwd) for (let i = spread + 1; i <= to; i++) ids.push(i); else for (let i = spread; i > to; i--) ids.push(i);
    const n = ids.length, keep = new Set([ids[0], ids[n >> 1], ids[n - 1]]), dur = fast ? 340 : n > 1 ? 620 : DUR, step = fast ? 22 : Math.min(95, 300 / n);
    ids.forEach((i, k) => { const l = leaves[i]; l.show = keep.has(i) || fast; if (fast) l.show = k === 0; l.twist = .25; send(l, fwd ? 1 : 0, dur, k * step) });
    setSpread(to); return dur + step * (n - 1);
  }
  function snap() { for (const l of leaves) { if (l.a) { l.p = l.a.to; l.a = null } l.bend = 0; l.show = true } }
  function turn(d) {
    if (ctx && single(ctx)) {
      if (d > 0 && side === 0) return flip(1); if (d < 0 && side === 1) return flip(0);
      if (spread + d < 0 || spread + d >= N) return state(); side = d > 0 ? 0 : 1;
    }
    const to = spread + d; if (to < 0 || to >= N) return state();
    const l = leaves[d > 0 ? to : spread]; l.show = true; l.twist = .35; send(l, d > 0 ? 1 : 0, DUR); setSpread(to); return state();
  }
  function goTo(id) { const k = PROJECTS.findIndex(p => p.id === id); if (k < 0) return state(); flip(0); fan(FIRST[k]); return state() }
  function rewind() { side = 0; return fan(0, true) }

  // ---------------- pointer ----------------
  let drag = null;
  /** Page px → book coords on the plane of the open pages (works wherever the page has put the root). */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), inv = new THREE.Matrix4();
  function toBook(x, y, z) {
    stage.cam.updateMatrixWorld(); book.updateWorldMatrix(true, false);
    ray.setFromCamera(ndc.set(x / ctx.W * 2 - 1, 1 - y / ctx.H * 2), stage.cam); ray.ray.applyMatrix4(inv.copy(book.matrixWorld).invert());
    const k = (z - ray.ray.origin.z) / ray.ray.direction.z;
    return { x: ray.ray.origin.x + ray.ray.direction.x * k, y: ray.ray.origin.y + ray.ray.direction.y * k };
  }
  function hit(x, y) {
    const sd = toBook(x, y, zTop(1)).x >= AX1 ? 1 : -1, z = zTop(sd), b = toBook(x, y, z), X = sd > 0 ? b.x - AX1 - G : b.x - AX1 + G + PW, Y = PH / 2 - b.y;
    for (let k = 0; k < PROJECTS.length; k++) { const u = sd > 0 ? X : PW - X, ty = TABY(k); if (u > PW && u < PW + 24 && Math.abs(Y - ty) < 17 && (leaves[FIRST[k]].p < .5) === (sd > 0)) return { tab: k, sd, b, X, Y } }
    const l = sd > 0 ? leaves.find(l => l.i && l.p <= 1e-4 && l.show) : [...leaves].reverse().find(l => l.p >= 1 - 1e-4 && l.show);
    const f = l && faces.get(sd > 0 ? 'R' + (l.i - 1) : 'L' + l.i); let piece = null;
    if (f) for (const p of [...f.pieces].sort((a, b) => b.mesh.renderOrder - a.mesh.renderOrder)) {
      const a = -p.it.r * PI / 180, dx = X - p.at.x, dy = Y - p.at.y, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a);
      if (Math.abs(lx) > p.art.w / 2 || Math.abs(ly) > p.art.h / 2) continue;
      const cv = p.art.canvas, px = clamp(Math.floor((lx / p.art.w + .5) * cv.width), 0, cv.width - 1), py = clamp(Math.floor((ly / p.art.h + .5) * cv.height), 0, cv.height - 1);
      if (cv.getContext('2d').getImageData(px, py, 1, 1).data[3] > 140) { piece = p; break }
    }
    const reach = Math.abs(b.x - AX1) - G;                     // distance from the inner edge
    return { piece, f, sd, b, X, Y, reach, inPage: reach > -G && reach < PW + 20 && Y > -12 && Y < PH + 12 };
  }
  const canTurn = sd => sd > 0 ? spread < N - 1 : spread > 0;
  /** The empty space around the open book (nothing of it under the pointer). */
  const around = h => !h.piece && h.tab === undefined && (h.b.x < -CW - SW - 4 || h.b.x > CW + 5 || h.b.y < -CH / 2 - 5 || h.b.y > CH / 2 + 30);
  function down(x, y) {
    if (!ctx || T < 1) return; const h = hit(x, y);
    drag = { x0: x, y0: y, x, t: performance.now(), v: 0, h, mode: null };
    if (around(h)) { drag.mode = 'tilt'; dirty = true; return }
    if (onCorner(h)) { drag.corner = true; return }
    if (h.piece?.it.k === 'sticker') { drag.mode = 'sticker'; drag.off = { x: h.piece.at.x - h.X, y: h.piece.at.y - h.Y }; h.piece.at.top = ++lastPick % 40 + 10; h.piece.at = { ...h.piece.at }; h.piece.target = 1; dirty = true }
  }
  function move(x, y) {
    if (!drag) return; const h = drag.h, dx = x - drag.x0, dy = y - drag.y0, now = performance.now();
    if (drag.mode === 'tilt') {                                 // tanh: it gives less the further it is pulled
      tilt.to = [TILT[0] * Math.tanh(dy / (ctx.H * .24)), TILT[1] * Math.tanh(dx / (ctx.W * .22))]; dirty = true; return;
    }
    if (drag.mode === 'sticker') {
      if (Math.hypot(dx, dy) > 5) drag.moved = true; const b = toBook(x, y, zTop(h.sd)), p = h.piece, X = h.sd > 0 ? b.x - AX1 - G : b.x - AX1 + G + PW;
      p.at.x = clamp(X + drag.off.x, 16, PW - 6); p.at.y = clamp(PH / 2 - b.y + drag.off.y, 6, PH - 6); moved.set(p.id, p.at); dirty = true; return;
    }
    if (!drag.mode) {
      if (Math.hypot(dx, dy) < 7) return;
      const one = single(ctx);
      if (h.inPage && Math.abs(dx) > Math.abs(dy) * .7) {
        const fwd = dx < 0;
        if (one) { drag.mode = 'swipe'; return }
        if ((fwd ? 1 : -1) === h.sd && h.reach > PW * .38 && canTurn(h.sd)) {
          drag.mode = 'turn'; drag.l = leaves[fwd ? spread + 1 : spread]; drag.l.a = null; drag.l.show = true; drag.fwd = fwd;
          drag.dist = Math.max(60, Math.abs(h.b.x - AX1)); drag.l.twist = clamp(h.Y / PH - .5, -.5, .5) * 1.6;
        } else drag.mode = 'none';
      } else drag.mode = 'none';
    }
    const dt = Math.max(8, now - drag.t); drag.v = mix(drag.v, (x - drag.x) / dt, .6); drag.x = x; drag.t = now;
    if (drag.mode === 'turn') {
      const b = toBook(x, y, zTop(1)), k = clamp((b.x - AX1) / drag.dist, -1, 1), p = clamp(Math.acos(k) / PI, .001, .999);
      drag.l.bend = mix(drag.l.bend, drag.fwd ? 1 : -1, .25); drag.l.p = p; dirty = true;
    }
  }
  function up(x, y) {
    if (!drag) return; const d = drag; drag = null; const h = d.h, tap = Math.hypot(x - d.x0, y - d.y0) < 7;
    if (performance.now() - d.t > 120) d.v = 0;
    if (d.mode === 'tilt') { tilt.to = [0, 0]; dirty = true; return }
    if (d.mode === 'sticker') { h.piece.target = 0; dirty = true; if (!d.moved && tap) picks.forEach(f => f(SPREADS[h.f.i].p.id)); return }
    if (d.mode === 'swipe') { if (Math.abs(x - d.x0) > 40 || Math.abs(d.v) > .4) turn(x < d.x0 ? 1 : -1); return }
    if (d.mode === 'turn') {
      const l = d.l, done = d.fwd ? (d.v < -.35 || (l.p > .5 && d.v < .35)) : (d.v > .35 || (l.p < .5 && d.v > -.35));
      const to = done ? (d.fwd ? 1 : 0) : (d.fwd ? 0 : 1), left_ = Math.abs(to - l.p);
      send(l, to, reduced ? 1 : Math.max(220, DUR * Math.sqrt(left_) * clamp(1 - Math.abs(d.v) * .25, .55, 1))); l.a.coast = true;
      if (done) setSpread(spread + (d.fwd ? 1 : -1)); return;
    }
    if (tap && d.corner) { const l = leaves[spread + 1]; turn(1); if (l?.a) { l.a.from = l.p = .06; l.twist = .9; l.bend = .8 } return } // the page leaves from the lifted corner, not from flat
    if (tap) {
      if (h.tab !== undefined) { goTo(PROJECTS[h.tab].id); return }
      if (h.piece) picks.forEach(f => f(SPREADS[h.f.i].p.id));
    }
  }
  function cursor(x, y) {
    if (!ctx || T < 1) return 'default'; if (drag?.mode === 'turn' || drag?.mode === 'sticker') return 'grabbing';
    if (drag?.mode === 'tilt') return 'grabbing';
    const h = hit(x, y); if ((peel.hov = onCorner(h))) return 'pointer'; if (around(h)) return 'grab'; if (h.tab !== undefined) return 'pointer'; if (h.piece?.it.k === 'sticker') return 'grab'; if (h.piece) return 'pointer';
    return h.inPage && h.reach > PW * .38 && canTurn(h.sd) ? (h.sd > 0 ? 'w-resize' : 'e-resize') : 'default';
  }
  function frame(dt, c) {
    ctx = c; dt = clamp(dt > 1 ? dt : dt * 1000, 0, 50);       // accepts seconds or ms
    let busy = false, lively = false;
    for (const l of leaves) {
      if (l.a) {
        const a = l.a; a.t += dt; busy = true;
        if (a.t > 0) {
          const k = clamp(a.t / a.dur), was = l.p; l.p = mix(a.from, a.to, (a.coast ? ease.out : ease.inOut)(k));
          l.bend = mix(l.bend, Math.sign(a.to - a.from) * (k < .7 ? 1 : .2), a.coast ? .08 : .2);
          if (k >= 1) { l.p = a.to; l.a = null; l.bend = 0 }
        }
      }
    }
    if (busy && !leaves.some(l => l.a)) leaves.forEach(l => l.show = true);
    for (const f of faces.values()) for (const p of f.pieces) if (p.target !== undefined) { const d = p.target - p.lift; if (Math.abs(d) > .01) { p.lift += d * Math.min(1, dt / 70); busy = true } else if (p.lift !== p.target) { p.lift = p.target; busy = true } }
    // a critically damped spring: it follows softly, and is home about half a second after letting go. Reduced motion: no easing.
    const w = drag?.mode === 'tilt' ? .02 : .013;
    for (const i of [0, 1]) {
      const d = tilt.at[i] - tilt.to[i]; if (!d && !tilt.v[i]) continue; busy = true;
      const e = Math.exp(-w * dt), q = (tilt.v[i] + w * d) * dt;
      tilt.v[i] = (tilt.v[i] - w * q) * e; tilt.at[i] = tilt.to[i] + (d + q) * e;
      if (reduced || Math.abs(tilt.at[i] - tilt.to[i]) < 2e-4 && Math.abs(tilt.v[i]) < 2e-5) { tilt.at[i] = tilt.to[i]; tilt.v[i] = 0 }
    }
    { // the corner: a slow lift and back, or up while it is pointed at
      const ok = canPeel() && !drag; let to = ok ? (peel.hov ? OPEN : REST) : 0; if (peel.t) { const s = peel.t < 0; peel.w = (peel.w || 0) + dt; const k = clamp(peel.w / (s ? 1100 : 1500)), a = Math.sin(k * PI) ** 2; if (s) { nudge = side ? 0 : a * .16; dirty = true } else if (ok && !peel.hov) to = mix(REST, WAVE, a); if (k >= 1 || (!s && !ok)) { peel.t = peel.w = nudge = 0; dirty = true } busy = true }
      if (!ok && !canPeel()) { if (peel.at) { peel.at = 0; dirty = true } } else if (Math.abs(to - peel.at) > .05) { peel.at += (to - peel.at) * (1 - Math.exp(-dt / 90)); curl(); lively = true } else if (ok && !peel.on && peel.at) curl();
    }
    const want = side; if (Math.abs(want - focus) > .002) { focus += (want - focus) * Math.min(1, dt / 130); busy = true } else if (focus !== want) { focus = want; busy = true }
    const out = busy || dirty; dirty = false;
    if (out) apply(1, c); else prebuild();
    return out || lively;
  }
  let pre = 0;
  function prebuild() {                                        // one neighbouring page per quiet moment
    if (pre) return; const todo = [[spread + 1, true], [spread + 1, false], [spread + 2, true], [spread, true], [spread - 1, false]].find(([i, fr]) => i >= 0 && i <= N && (fr ? i > 0 : i < N) && !faces.has((fr ? 'R' + (i - 1) : 'L' + i)));
    if (todo) pre = setTimeout(() => { pre = 0; face(...todo) }, 30);
  }

  face(0, false); face(1, true);
  return {
    root, size, ms: reduced ? 500 : 2100, live: true,
    pose(t, c) { if (t < 1 && leaves.some(l => l.a)) snap(); if (t < 1) { drag = null; tilt.to = [0, 0]; if (t < .75) level() } if (t <= 0) { side = 0; focus = 0 } apply(t, c) },
    reveal: t => t < .75 ? null : { l: 0, r: 0 },
    frame, down, move, up, cursor, wave, out() { peel.hov = false }, turn, goTo, rewind, state,
    onChange: f => change.push(f), onPick: f => picks.push(f),
    dispose() { clearTimeout(pre); loose.dispose(); for (const f of [...faces.values()]) drop(f); root.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.map?.dispose() } }); root.removeFromParent() }
  };
}
