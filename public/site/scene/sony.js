// Rémi's white Sony a5100 with the silver E 16mm f/2.8, and the movement that opens Photography: it comes forward, turns to
// face you, the flash springs up on the way, the shutter goes down, and the flash fires. The page is there under the white.
// Modelled from ref/a5100. Units are mm. Parts: sony-kit.js (surfaces, wear), sony-body.js, sony-lens.js.
import { THREE, clamp, mix, ease, seg, canvasTex, rbox } from './kit.js';
import { V, PI, D2R, bin, printer, glassRoom, puff, alongZ, rect } from './lumix-kit.js';
import { AXIS, materials } from './sony-kit.js';
import { buildBody, hatchLid, HATCH, SHUTTER, TOP } from './sony-body.js';
import { buildLens } from './sony-lens.js';

const REST = { yaw: 33 * D2R, pitch: 27 * D2R }, MID = V(0, 0, 0);
const FIRE = .56, GONE = .6;

export async function create({ stage, base = '', reduced = false }) {
  const m = materials(stage.photo), B = bin(), P = printer(), root = new THREE.Group(), camera = new THREE.Group(), inner = new THREE.Group(); root.add(camera); camera.add(inner);
  buildBody(B, P, m, inner); buildLens(B, P, m, inner, glassRoom(stage.R)); B.flush(inner); inner.add(P.mesh(m.M));

  // the shutter button, brushed in circles, goes down on its own
  const cap = canvasTex(256, 256, (g, w) => { const q = g.createConicGradient(.5, w / 2, w / 2); [[0, .62], [.1, .98], [.2, .6], [.33, .74], [.46, .6], [.58, 1], [.7, .62], [.84, .78], [1, .62]].forEach(([a, v]) => q.addColorStop(a, `rgb(${v * 255 | 0},${v * 253 | 0},${v * 250 | 0})`)); g.fillStyle = q; g.fillRect(0, 0, w, w); for (let r = 4; r < w * .72; r += 1.5) { g.strokeStyle = `rgba(${r * 37 % 2 ? '255,255,255' : '40,40,40'},${.05 + (r * 13 % 7) / 90})`; g.beginPath(); g.arc(w / 2, w / 2, r, 0, 7); g.stroke() } });
  const button = new THREE.Mesh(new THREE.CylinderGeometry(4.45, 4.5, 3, 48), m.M({ color: 0xd2d8de, roughness: .3, metalness: 1, envMapIntensity: .9 })), face = new THREE.Mesh(new THREE.CircleGeometry(4.25, 48).rotateX(-PI / 2), m.M({ map: cap, color: 0xcfd6de, roughness: .36, metalness: .25, envMapIntensity: .95 }));
  face.position.y = 1.52; button.add(face); inner.add(button);

  // ---------------- flash: lid with the lamp under it, on a folding arm ----------------
  const head = new THREE.Group(), armA = new THREE.Group(), armB = new THREE.Group(); inner.add(head, armA, armB);
  B.put(hatchLid(), m.hatch); B.put(puff(rect(23.6, 5.4, 1.2, 0, 23), -9, -1.6, alongZ, { r0: .6, r1: .6, steps: 2 }), m.black); B.put(puff(rect(19, 3, .6, 0, 20), -10, -4, alongZ, { r0: .4, r1: .4, steps: 2 }), m.black); B.put(puff(rect(16.8, 4.9, .5, 0, 23.1), -1.8, -1.3, alongZ, { r0: 0, r1: .2, steps: 2 }), m.satin); B.flush(head);
  const lamp = canvasTex(256, 80, (g, w, h) => { // reflector behind a ribbed window
    const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#57512f'); q.addColorStop(.25, '#cfc79c'); q.addColorStop(.5, '#8b8358'); q.addColorStop(.72, '#ded8b4'); q.addColorStop(1, '#6a6340'); g.fillStyle = q; g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 4) { g.fillStyle = `rgba(${x * 7 % 3 ? '40,36,18' : '255,250,220'},${.1 + (x * 13 % 11) / 60})`; g.fillRect(x, 0, 1.6, h) } g.fillStyle = 'rgba(255,253,235,.75)'; g.fillRect(w * .06, h * .44, w * .88, h * .07); g.fillStyle = 'rgba(30,26,14,.55)'; g.fillRect(0, 0, w * .035, h); g.fillRect(w * .965, 0, w * .035, h) });
  const tube = new THREE.Mesh(new THREE.PlaneGeometry(15.4, 4.2), m.M({ map: lamp, roughness: .18, metalness: .1, envMapIntensity: .8, emissive: 0xffffff, emissiveMap: lamp, emissiveIntensity: 0 })); tube.position.set(0, 23.1, -1.24); head.add(tube);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: canvasTex(256, 256, (g, w) => { const q = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.14, 'rgba(255,253,244,.85)'); q.addColorStop(.4, 'rgba(255,248,228,.28)'); q.addColorStop(1, 'rgba(255,246,222,0)'); g.fillStyle = q; g.fillRect(0, 0, w, w) }), transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, opacity: 0 })); glow.position.set(0, 23.1, 0); glow.visible = false; glow.renderOrder = 20; head.add(glow);
  const LEN = 15.5, arm = (g, w, mat) => { const b = rbox(w, LEN + 2.4, 1.7, .5, 2); b.translate(0, LEN / 2, 0); B.put(b, mat); for (const s of [-1, 1]) { const c = new THREE.CylinderGeometry(1.5, 1.5, 1.4, 18); c.rotateZ(PI / 2); B.put(c, m.satin, [s * (w / 2 - .1), 0, 0]) } B.flush(g) };
  { const c = []; for (let i = 0; i <= 90; i++) c.push(V(-5.4 + i * .12, 14 + Math.cos(i * 1.05) * .75, 1.2 + Math.sin(i * 1.05) * .75)); B.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c), 120, .16, 4), m.steel) } arm(armA, 14.4, m.black); arm(armB, 12.4, m.satin);
  const HIP = V(HATCH.x, 22.4, -14.5);

  inner.traverse(x => { if (x.isMesh) x.castShadow = x.receiveShadow = !x.material.transparent });
  inner.traverse(x => { if (x.material === m.badge) { x.castShadow = false; x.userData.solid = false } }); // flat metal let into the body: no dark outline
  tube.castShadow = false; stage.solid(root);

  /** Lid position for k = 0 shut, 1 up. It goes up first, then forward, and tips back a touch. */
  function raise(k) {
    const a = k * k * .4 + k * .6; head.position.set(HATCH.x, 23.4 * k, 15.5 * a); head.rotation.x = -.1 * k; head.updateMatrix();
    const hand = V(0, 20.4, -7).applyMatrix4(head.matrix), dy = hand.y - HIP.y, dz = hand.z - HIP.z, L = Math.min(LEN * 1.998, Math.hypot(dy, dz)), dir = Math.atan2(dz, dy), bend = Math.acos(clamp(L / 2 / LEN, -1, 1));
    armA.position.copy(HIP); armA.rotation.x = dir + bend; armB.position.set(HATCH.x, HIP.y + Math.cos(dir + bend) * LEN, HIP.z + Math.sin(dir + bend) * LEN); armB.rotation.x = dir - bend; /* the knee folds down, inside the body */ armA.visible = armB.visible = k > .12;
  }
  raise(0);

  // ---------------- rest frame, fitted with true perspective ----------------
  inner.position.copy(MID).negate(); camera.updateMatrixWorld(true);
  const pts = [], v0 = V(), rq = new THREE.Quaternion().setFromEuler(new THREE.Euler(REST.pitch, REST.yaw, 0)), box = new THREE.Box3();
  inner.traverse(o => { if (!o.isMesh || o === tube || !o.visible || o.parent === armA || o.parent === armB) return; const p = o.geometry.attributes.position, step = Math.max(1, Math.floor(p.count / 700)); for (let i = 0; i < p.count; i++) { v0.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (i % step === 0) pts.push(v0.clone()); box.expandByPoint(v0.applyQuaternion(rq)) } });
  const size = { w: box.max.x - box.min.x, h: 0 };
  const fit = (q, x, y, s0, D) => {
    const pos = V(x, y, 0), v = V(); let s = s0, hh = 0;
    for (let n = 0; n < 4; n++) {
      let a = 1e9, b = -1e9, c = 1e9, d = -1e9, far = 1e9; for (const p of pts) far = Math.min(far, v.copy(p).applyQuaternion(q).z); pos.z = -66 - far * s;
      for (const p of pts) { v.copy(p).applyQuaternion(q).multiplyScalar(s).add(pos); const k = D / (D - v.z); a = Math.min(a, v.x * k); b = Math.max(b, v.x * k); c = Math.min(c, v.y * k); d = Math.max(d, v.y * k) }
      const k = (D - pos.z) / D; pos.x += (x - (a + b) / 2) * k; pos.y += (y - (c + d) / 2) * k; hh = d - c; s *= size.w * s0 / (b - a);
    }
    return { pos, s, h: hh };
  };
  size.h = fit(rq, 0, 0, 1.8, 1725).h / 1.8;

  // ---------------- movement ----------------
  const camZ = ctx => stage.cam.position.z || ctx.H / 2 / Math.tan(14 * D2R), qe = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z)), S5 = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10) };
  const spring = u => u <= 0 ? 0 : u >= 1 ? 1 : 1 - Math.exp(-6.2 * u) * (Math.cos(9.4 * u) + .5 * Math.sin(9.4 * u)) * (1 - u * u * u); // up, a little too far, back
  const lit = t => t > GONE + .02 ? 0 : t < FIRE ? .16 * seg(t, .38, FIRE - .02) : seg(t, FIRE, FIRE + .012, ease.out); // it charges, then it fires

  function place(t, ctx) { // where the camera is
    const { W, H, slot } = ctx, D = camZ(ctx), p = S5(t / .54), live = reduced ? 0 : 1 - seg(t, 0, .12, ease.lin), hov = (ctx.hover || 0) * live;
    const lay = qe(0, 0, (slot.r || 0) * (1 - p)), f = fit(qe(REST.pitch, REST.yaw, 0).premultiply(qe(0, 0, slot.r || 0)), slot.x, slot.y, slot.s, D);
    const phone = W < 700, s1 = Math.min(W * (phone ? .66 : .4) / 110, H * .42 / 64), z1 = Math.min(D * .12, 120), k1 = (D - z1) / D;
    // it swings a little past the front and settles, so it looks at you; the kick of the shutter pushes it back
    const kick = seg(t, FIRE - .01, FIRE + .03, ease.out) * 6 * D2R, q = qe(mix(REST.pitch, 9 * D2R, p) - (ctx.py || 0) * .07 * live - kick * .5, mix(REST.yaw, -4 * D2R, p) + (ctx.px || 0) * .1 * live - .16 * hov, 0).premultiply(lay);
    const at = V(-AXIS.x * .45 * s1, -H * .06 - 4 * s1, 0).multiplyScalar(k1); at.z = z1;
    const pos = f.pos.clone().lerp(at, p); pos.y += Math.sin(p * PI) * H * .035 + 7 * hov; pos.z += Math.sin(p * PI) * 40 + 5 * hov;
    return { pos, q, s: mix(f.s, s1 * k1, p), hov, D };
  }
  const opening = (t, hov) => Math.max(spring((t - .18) / .3), .07 * hov);
  function pose(t, ctx) {
    const c = place(t, ctx); camera.position.copy(c.pos); camera.quaternion.copy(c.q); camera.scale.setScalar(c.s); root.userData.scale = c.s; camera.visible = t < GONE;
    raise(opening(t, c.hov)); if (c.hov > 0 && t < .18) head.rotation.x = -.16 * c.hov;
    button.position.set(SHUTTER.x, TOP + 3.1 - 1.3 * seg(t, FIRE - .05, FIRE), SHUTTER.z);
    const l = lit(t); tube.material.emissiveIntensity = l * 5; glow.visible = l > 0; glow.material.opacity = l; glow.scale.setScalar(20 + 95 * l);
  }
  return {
    root, size: { w: size.w, h: size.h }, ms: reduced ? 1200 : 2400, pose,
    /** The light of the flash, drawn by the page. x, y: the tube, px from the middle, y up. dim: the room goes dark while the lamp charges, so that the flash can be seen on a white page. star: the rays of the burst. r, a: how far the white has spread and how strong it is. ghost: the spot it leaves in your eye. */
    flash(t, ctx) {
      const e = Math.min(t, GONE), c = place(e, ctx); raise(opening(e, c.hov)); const v = V(0, 23.1, -1).applyMatrix4(head.matrix).sub(MID).multiplyScalar(c.s).applyQuaternion(c.q).add(c.pos), k = c.D / (c.D - v.z), u = clamp((t - .665) / .335);
      return { x: v.x * k, y: v.y * k, r: seg(t, FIRE + .008, FIRE + .045, ease.in), a: t < FIRE ? 0 : Math.pow(1 - u, 2.2), dim: .7 * seg(t, .26, .5), charge: seg(t, .36, FIRE - .01), star: t < FIRE ? 0 : seg(t, FIRE, FIRE + .03, ease.out), ghost: t < FIRE + .05 ? 0 : Math.sin(Math.PI * Math.pow(u, .6)) };
    },
    reveal: t => t < FIRE + .046 ? null : { l: 0, r: 0 },
    dispose() { root.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.normalMap?.dispose(); o.material.dispose() } }) }
  };
}
