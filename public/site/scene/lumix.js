// Rémi's Panasonic Lumix S5II with the bare Lumix S 18mm f/1.8, its SD card, and the movement that opens the Video page.
// Modelled from ref/remi-lumix-*.jpg. Camera units are mm: x to the right seen from the front (the grip and card door are
// at -x), y up, z forward. Parts: lumix-kit.js (shapes, surfaces, wear), lumix-body.js, lumix-lens.js, lumix-card.js.
import { THREE, clamp, mix, ease, seg, canvasTex } from './kit.js';
import { V, PI, D2R, basis, materials, bin, printer, glassRoom } from './lumix-kit.js';
import { buildBody, buildDoor, SLOT, DOOR } from './lumix-body.js';
import { buildLens, element } from './lumix-lens.js';
import { buildCard, T, BEV, EH } from './lumix-card.js';

const REST = { yaw: -32 * D2R, pitch: 21 * D2R };
const MID = V(0, 0, 16);                     // the camera turns about this point

export async function create({ stage, base = '', reduced = false }) {
  const m = materials(stage.photo), B = bin(), P = printer();

  const camera = new THREE.Group(), inner = new THREE.Group(); camera.add(inner);
  buildBody(B, P, m, inner); const room = glassRoom(stage.R); buildLens(B, P, m, inner, room); B.flush(inner);
  { const eye = element(room, 10, 2.2, 0, [.8, .9, 1], .4, 300, 1, 2); eye.rotation.y = PI; eye.scale.y = .66; eye.position.set(8, 28.6, -58.8); inner.add(eye) } // the eyepiece lens
  inner.add(P.mesh(m.M));
  const hinge = new THREE.Group(); hinge.position.set(DOOR.x, 0, DOOR.z); inner.add(hinge);
  buildDoor(B, m); B.flush(hinge);
  const { card, endPrint } = buildCard(B, m);

  // ---------------- rest frame ----------------
  inner.position.copy(MID).negate(); camera.updateMatrixWorld(true);
  const pts = [], box = new THREE.Box3(), rq0 = new THREE.Quaternion().setFromEuler(new THREE.Euler(REST.pitch, REST.yaw, 0)), v0 = V();
  inner.traverse(o => { // the outline at rest, for the size; a few thousand points, to fit it into its slot with true perspective
    if (!o.isMesh) return; const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 700));
    for (let i = 0; i < p.count; i++) { v0.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (i % step === 0) pts.push(v0.clone()); box.expandByPoint(v0.applyQuaternion(rq0)) }
  });
  const bs = box.getSize(V()), size = { w: bs.x, h: bs.y };
  const fit = (q, x, y, s0, D) => { // position and scale that put the projected outline on (x, y), size.w * s0 wide
    const pos = V(x, y, 0), v = V(); let s = s0;
    for (let n = 0; n < 4; n++) {
      let a = 1e9, b = -1e9, c = 1e9, d = -1e9, far = 1e9;
      for (const p of pts) far = Math.min(far, v.copy(p).applyQuaternion(q).z);
      pos.z = -66 - far * s;
      for (const p of pts) { v.copy(p).applyQuaternion(q).multiplyScalar(s).add(pos); const k = D / (D - v.z); a = Math.min(a, v.x * k); b = Math.max(b, v.x * k); c = Math.min(c, v.y * k); d = Math.max(d, v.y * k) }
      const k = (D - pos.z) / D, f = size.w * s0 / (b - a);
      pos.x += (x - (a + b) / 2) * k; pos.y += (y - (c + d) / 2) * k; s *= f;
    }
    return { pos, s };
  };

  { // the height it really has on screen, seen in perspective, for its place on the page
    const D = 1725, q = rq0, { pos, s } = fit(q, 0, 0, 1.8, D), v = V(); let c = 1e9, d = -1e9;
    for (const p of pts) { v.copy(p).applyQuaternion(q).multiplyScalar(s).add(pos); const y = v.y * D / (D - v.z); c = Math.min(c, y); d = Math.max(d, y) }
    size.h = (d - c) / 1.8;
  }

  // soft shadow the resting card drops on the page, past its visible end
  const soft = canvasTex(256, 256, g => { g.shadowColor = 'rgba(0,0,0,1)'; g.shadowBlur = 36; g.shadowOffsetX = 512; g.fillStyle = '#000'; g.fillRect(-512 + 56, 56, 144, 144) });
  const shade = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, opacity: 0 }));

  const root = new THREE.Group(); root.add(camera, card, shade);
  camera.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = !o.material.transparent } });
  card.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = false } });
  stage.solid(root);                          // studio reflections and dark contact areas

  // ---------------- movement: one gesture, one speed up, one slow down ----------------
  const qe = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
  const master = (() => { // a single soft acceleration and deceleration
    const f = (t, p, q) => 3 * p * t * (1 - t) ** 2 + 3 * q * t * t * (1 - t) + t ** 3;
    return x => { x = clamp(x); let l = 0, h = 1; for (let i = 0; i < 24; i++) { const c = (l + h) / 2; f(c, .4, .46) < x ? l = c : h = c } return f((l + h) / 2, .05, .97) };
  })();
  const S = x => { x = clamp(x); return x * x * (3 - 2 * x) }, win = (e, a, b) => S((e - a) / (b - a));
  const inSlot = basis(V(0, 1, 0), V(1, 0, 0), V(0, 0, -1));                                             // label towards the back of the camera, as it loads
  const sideways = qe(0, 0, -PI / 2);
  const RELEASE = .42;                                                                                   // where the card leaves the slot

  const stripOf = ctx => ctx.strip ?? (ctx.W < 700 ? 30 : 56);
  const camZ = ctx => stage.cam.position.z || ctx.H / 2 / Math.tan(14 * D2R);

  /** Where the card rests in the right edge of the screen. */
  function resting(ctx) {
    const D = camZ(ctx), strip = stripOf(ctx), tall = ctx.H * .86, target = ctx.W / 2 - strip;
    let k = tall / 24, yaw = 0, Z = 0, edge = 0;
    for (let i = 0; i < 4; i++) { // the end face shows a little: that is the card's thickness
      edge = strip * .24; yaw = Math.asin(Math.min(1, edge / (T * k))) - Math.atan2(target, D);
      Z = 16 * k * Math.sin(yaw); k = tall / 24 * (D - Z) / D;
    }
    let cx = -1e9;
    for (const z of [T / 2 - .3, -T / 2 + .3]) {
      const off = -16 * k * Math.cos(yaw) + z * k * Math.sin(yaw), pz = 16 * k * Math.sin(yaw) + z * k * Math.cos(yaw);
      cx = Math.max(cx, target * (D - pz) / D - off);
    }
    return { pos: V(cx, 0, 0), q: qe(0, yaw, 0).multiply(sideways), k, yaw, edge, strip };
  }

  /** Everything the camera does, as a function of the eased progress e. */
  function rig(e, ctx, rest0) {
    const { W, H } = ctx, D = camZ(ctx), phone = W < 700, { p0, s0, yaw0, pitch0, lay } = rest0;
    // one turn that never stops or goes back: through the front and the grip to the card door, and on as it leaves
    const turn = 1 - Math.pow(1 - e, 2.1), yaw = yaw0 + (188 * D2R - yaw0) * turn, pitch = mix(pitch0, 29 * D2R, Math.sin(clamp(e / .5) * PI / 2)), away = Math.max(0, (e - .3) / .7);
    const q = qe(pitch, yaw, 0).premultiply(lay);
    const s1 = Math.min(H * .5 / 112, W * (phone ? .74 : .8) / 185), go = Math.sin(clamp(e / .52) * PI / 2);
    // the door pose: just clear of the page, the door a little left of centre so the card has room to travel
    const q1 = qe(29 * D2R, 122 * D2R, 0), zc = Math.max(0, 80 * s1 - 40), k1 = (D - zc) / D;
    const door = V(-73, -26, -20).sub(MID).applyQuaternion(q1).multiplyScalar(s1);
    const p1 = V(W * (phone ? -.1 : -.09) - door.x, -H * .06 - door.y, 0).multiplyScalar(k1); p1.z = zc;
    const pos = p0.clone().lerp(p1, go);
    pos.x -= away ** 2 * W * .5; pos.y -= away ** 2.3 * H * 2.6; pos.z -= away ** 2 * D * .3;           // and out, along the same arc
    const s = mix(s0, s1 * k1, Math.sin(clamp(e / .6) * PI / 2)) * (1 - .18 * away ** 2);
    return { pos, q, s };
  }
  const slide = e => { const u = clamp((e - .2) / (RELEASE - .2)); return 30 * u * u };                   // the card coming out, mm
  function held(e, ctx, rest0) { // the card while the camera still carries it
    const c = rig(e, ctx, rest0), pos = SLOT.clone().add(V(-slide(e), 0, 0)).sub(MID).multiplyScalar(c.s).applyQuaternion(c.q).add(c.pos);
    return { pos, q: c.q.clone().multiply(inSlot), k: c.s };
  }
  const hermite = (u, p0, m0, p1, m1) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * p0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * p1 + (u3 - u2) * m1 };

  function restOf(ctx) { // where the camera lies on the landing page
    const D = camZ(ctx), { slot } = ctx;
    const yaw0 = REST.yaw, pitch0 = REST.pitch, lay = qe(0, 0, slot.r || 0), q = qe(pitch0, yaw0, 0).premultiply(lay);
    const { pos, s } = fit(q, slot.x, slot.y, slot.s, D);
    return { p0: pos, s0: s, yaw0, pitch0, lay };
  }

  /** The left side of a card on screen, in px from the middle. A soft minimum of its corners, so it stays smooth when the leading corner changes. */
  function side({ pos, q, k }, D) {
    const v = V(), xs = [], soft = 5 * k;
    for (const a of [-12, 12]) for (const b of [-16, 16]) { v.set(a, b, 0).applyQuaternion(q).multiplyScalar(k).add(pos); xs.push(v.x * D / Math.max(D * .2, D - v.z)) }
    const lo = Math.min(...xs);
    return lo - soft * Math.log(xs.reduce((n, x) => n + Math.exp((lo - x) / soft), 0));
  }

  /** Where the camera and the card are at time t. A pure function of t and ctx. */
  function state(t, ctx) {
    const e = master(t), R0 = restOf(ctx), cam = rig(e, ctx, R0), end = resting(ctx);
    let c;
    if (e <= RELEASE) c = held(e, ctx, R0);
    else {
      // from the moment it leaves the slot it keeps the speed it had. It grows in full view first, then its left side runs one arc to the right edge
      const h = .004, a = held(RELEASE - h, ctx, R0), b = held(RELEASE, ctx, R0), span = 1 - RELEASE, u = (e - RELEASE) / span, D = camZ(ctx);
      const vin = b.pos.clone().sub(a.pos).multiplyScalar(span / h), pos = V();
      for (const n of ['x', 'y', 'z']) pos[n] = hermite(u, b.pos[n], vin[n], end.pos[n], 0);
      const lk = Math.log(end.k / b.k), m0 = clamp(Math.log(b.k / a.k) * span / h, lk * 1.5, lk * 2.5);
      const k = Math.exp(hermite(u, Math.log(b.k), m0, Math.log(end.k), lk * .1));
      const q = held(RELEASE + (e - RELEASE) * .35, ctx, R0).q.slerp(end.q, S(u / .94));
      const La = side(a, D), Lb = side(b, D), Le = side(end, D), L = hermite(u, Lb, clamp((Lb - La) * span / h, 0, (Le - Lb) * 1.2), Le, (Le - Lb) * 1.1);
      c = { pos, q, k };
      for (let n = 0; n < 3; n++) pos.x += (L - side(c, D)) * (D - pos.z) / D;
    }
    return { e, cam, card: c, end };
  }

  const cardLeft = (st, ctx) => clamp(side(st.card, camZ(ctx)) + ctx.W / 2, 0, ctx.W);

  function pose(t, ctx) {
    const { W, H } = ctx, D = camZ(ctx), live = reduced ? 0 : 1 - seg(t, 0, .12, ease.lin), hov = (ctx.hover || 0) * live;
    const st = state(t, ctx), { e, end } = st;

    // ----- camera, leaning to the pointer at rest -----
    const lean = qe(-(ctx.py || 0) * .07 * live, (ctx.px || 0) * .1 * live + .42 * hov, 0);
    camera.quaternion.copy(st.cam.q).multiply(lean); camera.position.copy(st.cam.pos); camera.position.y += 7 * hov; camera.scale.setScalar(st.cam.s);
    camera.visible = e < .93;

    // ----- door -----
    const swing = win(e, .09, .4);
    hinge.position.z = DOOR.z - Math.max(win(e, .04, .18), hov * .5) * 1.6;
    hinge.rotation.y = Math.max(swing * 100 * D2R, hov * 34 * D2R);

    // ----- card -----
    if (hov > 0 && e < RELEASE) { camera.updateMatrix(); card.position.copy(SLOT).add(V(-slide(e), 0, 0)).sub(MID).applyMatrix4(camera.matrix); card.quaternion.copy(camera.quaternion).multiply(inSlot); card.scale.setScalar(st.cam.s) }
    else { card.position.copy(st.card.pos); card.quaternion.copy(st.card.q); card.scale.setScalar(st.card.k) }
    card.visible = e > .06 || hov > 0;

    const faceMm = (end.strip - end.edge) / end.k, eh = Math.min((faceMm - BEV) * .98, EH);    // the flat part of the face that shows
    endPrint.scale.setScalar(eh / EH); endPrint.position.y = -16 + BEV + (faceMm - BEV) / 2;

    // ----- shadow on the page -----
    const sh = win(e, .9, 1);
    shade.visible = sh > 0; shade.material.opacity = .5 * sh;
    const reach = end.strip * 1.25, zs = -68, kz = (D - zs) / D, hh = H * .86;
    shade.scale.set((reach + 40) * 2 * kz, hh * 1.78 / 1.25 * .815 * kz, 1);
    shade.position.set((W / 2 - end.strip + 34) * kz + (reach + 40) * .28 * kz, -10 * kz, zs);

    root.userData.scale = camera.visible ? st.cam.s : st.card.k;      // px per mm, for the size of the contact areas
  }

  return {
    root, size, ms: 2300, pose, state, cardLeft,
    reveal(t, ctx) { // the page is uncovered from the right, meets the card and runs on ahead of it
      const st = state(t, ctx), a = win(st.e, .5, .86), b = win(st.e, .68, 1);
      if (a <= 0) return null;
      const x = cardLeft(st, ctx), l = ctx.W - (ctx.W - x) * a - x * b;
      return { l: l < .5 ? 0 : l, r: 0 };
    },
    edge(ctx) { const h = ctx.H * .86, w = stripOf(ctx); return { x: ctx.W - w, y: (ctx.H - h) / 2, w, h } },
    dispose() { root.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose() }) }
  };
}
