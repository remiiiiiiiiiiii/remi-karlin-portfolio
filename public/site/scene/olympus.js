// Rémi's Olympus OM-1N with the Zuiko Auto-W 28mm f/2.8 and Shoe 4, and the movement that opens it.
// One move: the camera turns its back to the viewer, the back opens, the film winds on inside it, and one goes into the frame.
// The last frame that comes along is open: the page is seen through it. The film never leaves the camera, so nothing crosses the door.
// Units are mm. +x is the viewer's right seen from the front (rewind side), +z is out of the lens.
import { THREE, clamp, mix, canvasTex, loadImage, FONT } from './kit.js';
import { materials } from './olympus-kit.js';
import { buildCamera, buildCassette, GY, DECK } from './olympus-body.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), PI = Math.PI, TAU = PI * 2;
const sm = x => { x = clamp(x); return x * x * (3 - 2 * x) };
const sm5 = x => { x = clamp(x); return x * x * x * (x * (6 * x - 15) + 10) };
const win = (p, a, b) => sm((p - a) / (b - a));
const FILM = -13.25, SPOOL = 9; // the film lies on the rails of the gate and is wound on the spool
const PHOTOS = [0, 8, 18, 104, 24, 110, 29, 72, 40, 117, 47, 126, 61, 137, 80, 97];

// ---------------------------------------------------------------- film
async function filmAtlas(base) {
  const imgs = await Promise.all(PHOTOS.map(n => loadImage(base ? `${base}p/${n}.webp` : new URL(`../p/${n}.webp`, import.meta.url).href).catch(() => null)));
  const CW = 512, CH = 471, k = CH / 35;
  return canvasTex(2048, 2048, g => {
    g.fillStyle = '#2b170c'; g.fillRect(0, 0, 2048, 2048);
    g.imageSmoothingQuality = 'high';
    imgs.forEach((img, i) => {
      const x = i % 4 * CW, y = Math.floor(i / 4) * CH, pw = 36 * k, ph = 24 * k, px = x + 1 * k, py = y + 5.5 * k;
      g.save(); g.beginPath(); g.roundRect(px, py, pw, ph, 5); g.clip(); g.fillStyle = '#5a3a22'; g.fillRect(px, py, pw, ph);
      if (img) {
        g.filter = 'sepia(.14) saturate(1.16) contrast(1.04) brightness(1.04)';
        const tall = img.height > img.width, iw = tall ? img.height : img.width, ih = tall ? img.width : img.height, s = Math.max(pw / iw, ph / ih);
        g.translate(px + pw / 2, py + ph / 2); if (tall) g.rotate(-PI / 2);
        g.drawImage(img, -img.width * s / 2, -img.height * s / 2, img.width * s, img.height * s);
      }
      g.restore();
      // edge printing: stock, frame numbers, arrows and the bar code, in the orange of a developed stock
      g.fillStyle = '#e39a3c'; g.font = `600 ${Math.round(1.25 * k)}px ${FONT}`; g.textBaseline = 'middle'; g.textAlign = 'left';
      const n = i + 9, top = y + 4.7 * k, bot = y + CH - 4.7 * k;
      g.fillText(i % 2 ? 'SAFETY  FILM' : 'RK 400', x + 9 * k, top);
      g.fillText(`${n}`, x + 3 * k, bot); g.fillText(`${n}A`, x + 22 * k, bot);
      g.beginPath(); g.moveTo(x + 6.2 * k, bot - .5 * k); g.lineTo(x + 7.6 * k, bot); g.lineTo(x + 6.2 * k, bot + .5 * k); g.fill();
      for (let b = 0; b < 9; b++) g.fillRect(x + (28 + b * .7) * k, bot - .55 * k, (b * 7 % 3 ? .22 : .45) * k, 1.1 * k);
    });
  });
}
const OPEN = 100; // the number of the open frame
const FRAME = `float idx(float f){ return floor(f); }
      bool open_(float f, float v){ if (idx(f) != ${OPEN}.0) return false; vec2 q = abs(vec2((fract(f) - 0.5) * 38.05, (v - 0.5) * 35.0)) - vec2(18.0, 12.0) + 0.6; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) < 0.6; }`;
const RIBBON = `attribute float lead; varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying float vLead;
      void main(){ vUv = uv; vLead = lead; vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
/** flip: the film is seen from its other side */
function filmMaterial(atlas, flip = false) {
  atlas.anisotropy = 12;
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor, uniforms: { map: { value: atlas }, flip: { value: flip ? 1 : 0 } },
    vertexShader: RIBBON,
    fragmentShader: `uniform sampler2D map; uniform float flip; varying vec2 vUv; varying vec3 vN; varying vec3 vW; varying float vLead;
      const vec2 size = vec2(512.0, 471.0) / 2048.0;
      ${FRAME}
      void main(){
        float f = vUv.x, i = mod(floor(f), 16.0), x = clamp(fract(f), .004, .996); if (flip > 0.5) x = 1.0 - x; if (open_(f, vUv.y)) discard;
        vec2 at = vec2((mod(i, 4.0) + x) * size.x, 1.0 - (floor(i / 4.0) + 1.0 - clamp(vUv.y, 0.0, 1.0)) * size.y);
        vec3 col = textureGrad(map, at, dFdx(vUv) * size, dFdy(vUv) * size).rgb;
        // sprocket holes: 8 per frame, really cut out
        float aa = max(fwidth(abs(vUv.y - 0.5) * 35.0), 0.001); vec2 q = vec2((fract(f * 8.0) - 0.5) * 4.75, abs(vUv.y - 0.5) * 35.0 - 15.1), d = abs(q) - vec2(1.05, 1.4) + 0.5;
        float a = smoothstep(-aa, aa, length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.5);
        // the leader is cut to half width
        float cut = max(vLead - 1.15, (vUv.y - 0.47) - 0.3 * smoothstep(0.75, 1.15, vLead));
        a *= smoothstep(-0.004, 0.004, cut);
        if (a < 0.02) discard;
        vec3 V = normalize(cameraPosition - vW), N = normalize(vN); if (dot(N,V) < 0.0) N = -N;
        vec3 R = reflect(-V, N);
        col *= 0.74 + 0.3 * clamp(N.z, 0.0, 1.0);
        float gl = pow(max(dot(R, normalize(vec3(-0.5,0.25,0.83))),0.0), 28.0) * 0.11 + pow(max(dot(R, normalize(vec3(0.42,0.12,0.9))),0.0), 90.0) * 0.13;
        col += vec3(1.0, 0.93, 0.84) * gl;
        gl_FragColor = vec4(col, a);
        #include <colorspace_fragment>
      }`
  });
}
/** Drawn first: it keeps the open frame empty, so what lies behind it in the scene does not cover the page. */
const openMaterial = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, blending: THREE.NoBlending, vertexShader: RIBBON, fragmentShader: `varying vec2 vUv; ${FRAME} void main(){ if (!open_(vUv.x, vUv.y)) discard; gl_FragColor = vec4(0.0); }` });
/** n slices along the film, m rows across it. The rows keep the pictures straight where the film widens: a slice of two triangles would shear them. */
function ribbon(n, mat, m = 1) {
  const g = new THREE.BufferGeometry(), idx = [], r = m + 1;
  for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['lead', 1]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array((n + 1) * r * s), s).setUsage(THREE.DynamicDrawUsage));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * r + j; idx.push(a, a + r, a + 1, a + 1, a + r, a + r + 1) }
  g.setIndex(idx); const o = new THREE.Mesh(g, mat); o.frustumCulled = false; o.renderOrder = 5; o.userData.rows = m; return o;
}
/** f(v) → {p: centre, up: half-width vector, u: frames, lead} */
function shapeRibbon(mesh, f) {
  const g = mesh.geometry, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, L = g.attributes.lead, m = mesh.userData.rows, r = m + 1, n = P.count / r - 1;
  const pts = Array.from({ length: n + 1 }, (_, i) => f(i / n)), t = V(), nn = V();
  pts.forEach((q, i) => {
    t.subVectors(pts[Math.min(n, i + 1)].p, pts[Math.max(0, i - 1)].p); nn.crossVectors(t, q.up).normalize();
    for (let j = 0; j <= m; j++) { const k = i * r + j, s = j / m * 2 - 1; P.setXYZ(k, q.p.x + q.up.x * s, q.p.y + q.up.y * s, q.p.z + q.up.z * s); N.setXYZ(k, nn.x, nn.y, nn.z); U.setXY(k, q.u, j / m); L.setX(k, q.lead) }
  });
  P.needsUpdate = N.needsUpdate = U.needsUpdate = L.needsUpdate = true;
}

// ---------------------------------------------------------------- module
export async function create({ stage, base = '', reduced = false }) {
  if (document.fonts) await Promise.all(['600', '700', '800'].map(w => document.fonts.load(`${w} 20px Nohemi`))).catch(() => { });
  const M = materials(), root = new THREE.Group();
  const { cam, door, rewind, crank, handle } = buildCamera(M), cassette = buildCassette(M);
  stage.solid(cam); stage.solid(cassette);
  const atlas = await filmAtlas(base); await stage.turn(); const film = filmMaterial(atlas);
  const gate = ribbon(90, film); gate.userData.solid = true; // in the depth pass, so nothing behind it shades through
  const pane = new THREE.Mesh(gate.geometry, openMaterial()); pane.frustumCulled = false; pane.renderOrder = -20; pane.userData.solid = false;
  cam.add(gate, pane); root.add(cam, cassette);
  stage.solid(root);

  const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion();
  const turn = (yaw, pitch, roll) => new THREE.Quaternion().copy(qa.setFromAxisAngle(Z, roll)).multiply(qb.setFromAxisAngle(X, pitch)).multiply(qc.setFromAxisAngle(Y, yaw));
  const REST = -.42, PITCH = .5;
  // what the camera covers, for centring it on its slot
  const HULL = []; for (const x of [-77, 77]) for (const y of [-12, 8]) HULL.push(V(x, y, 9)); for (const x of [-68, 68]) for (const y of [-44.5, 15.5]) for (const z of [-20, 14]) HULL.push(V(x, y, z));
  for (const x of [-30, 30]) HULL.push(V(x, GY, 66), V(0, GY + x, 66)); HULL.push(V(-11, 39.5, -16), V(11, 39.5, -16), V(-11, 39.5, 4), V(11, 39.5, 4));
  function bounds(q) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9, e = 1e9; for (const p of HULL) { const v = p.clone().applyQuaternion(q); a = Math.min(a, v.x); b = Math.max(b, v.x); c = Math.min(c, v.y); d = Math.max(d, v.y); e = Math.min(e, v.z) } return { x: (a + b) / 2, y: (c + d) / 2, w: b - a, h: d - c, z: e } }
  const restBox = bounds(turn(REST, PITCH, 0));

  // ---- where everything is at time t. at: the point of the camera that is led along the path, first its middle, then the middle of the film gate
  const GATE = V(0, GY, FILM), MIDDLE = V(restBox.x, restBox.y, 0).applyQuaternion(turn(REST, PITCH, 0).invert()), FRAMES = 4.6;
  function layout(t, ctx) {
    const { W, H, slot, px = 0, py = 0 } = ctx, D = stage.cam.position.z || H / 2 / Math.tan(14 * PI / 180);
    const go = sm5(t / .56), idle = 1 - win(t, 0, .12), hover = (ctx.hover || 0) * idle;
    const sc = Math.min(W * (W < H ? .56 : .36) / 150, H * .5 / 100);
    const q = turn(mix(REST + px * .1 * idle, -PI, go), mix(PITCH - py * .08 * idle, 0, go), mix(slot.r || 0, 0, go));
    const z0 = -60 - restBox.z * slot.s * .9 + hover * 6, k0 = (D - z0) / D, s = mix(slot.s * k0, sc, go);
    // going in: the distance to the frame shrinks by the same share every moment
    const near = D * Math.min(sc * 36 / W, sc * 24 / H) / 1.12, d = D * (near / D) ** (clamp((t - .36) / .64) ** 2);
    const pos = V(mix(slot.x * k0, 0, go), mix((slot.y + hover * 7) * k0, 0, go), mix(z0, 0, go) + D - d);
    pos.sub(MIDDLE.clone().lerp(GATE, go).applyQuaternion(q).multiplyScalar(s));
    // the film winds on, slower and slower, and stops with the open frame in the gate
    const left = FRAMES * (1 - clamp((t - .3) / .52)) ** 2.6;
    return { D, t, hover, q, s, pos, left, m: new THREE.Matrix4().compose(pos, q, V(s, s, s)) };
  }
  /** The film inside the camera: out of the cassette, flat over the gate, round the spool. a: mm from the middle of the gate, to the spool */
  const FROM = -38, TO = 46.7 + PI * SPOOL * .9;
  const inside = a => { const w = Math.max(0, a - 46.7) / SPOOL; return w ? V(-46.7 - SPOOL * Math.sin(w), GY, -4.6 - SPOOL * Math.cos(w)) : V(-a, GY, a > 28 ? mix(FILM, -4.6 - SPOOL, (a - 28) / 18.7) : FILM) };

  /** The outline of the open frame on the screen, in px. null: not to be seen. all: it is larger than the screen. */
  function outline(c, { W, H }) {
    const D = c.D, near = D * .021, a = [], n = 10, at = c.left * -38.05; if (c.t < .3 || at + 18 < FROM) return null;
    for (let i = 0; i <= n; i++) { const p = inside(clamp(at + (i / n - .5) * 36.3, FROM, TO)); a.push(p.clone().setY(GY + 12.2).applyMatrix4(c.m)); a.unshift(p.setY(GY - 12.2).applyMatrix4(c.m)) }
    const inn = []; a.forEach((p, i) => { const q = a[(i + 1) % a.length], dp = D - p.z - near, dq = D - q.z - near; if (dp >= 0) inn.push(p); if (dp >= 0 !== dq >= 0) inn.push(p.clone().lerp(q, dp / (dp - dq))) }); if (inn.length < 3) return null;
    const xy = inn.map(p => { const m = D / (D - p.z); return [W / 2 + p.x * m, H / 2 - p.y * m] });
    const has = (x, y) => { let c = false; for (let i = 0, j = xy.length - 1; i < xy.length; j = i++) { const [xi, yi] = xy[i], [xj, yj] = xy[j]; if (yi > y !== yj > y && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c } return c };
    return { xy, all: has(0, 0) && has(W, 0) && has(0, H) && has(W, H) };
  }

  // The movement ends when the open frame has grown past the edges of the screen. When that is depends on the shape of the screen, so it is looked up once per size.
  let ends = null;
  function clock(t, ctx) {
    const { W, H } = ctx; if (ends?.W !== W || ends.H !== H) { const still = { ...ctx, hover: 0, px: 0, py: 0 }; let e = .8; while (e < 1 && !outline(layout(e, still), still)?.all) e += .004; ends = { W, H, e } }
    return t * ends.e;
  }
  function pose(t0, ctx) {
    const t = clock(t0, ctx), c = layout(t, ctx), through = t0 >= .999 || !!outline(c, ctx)?.all, open = t > .08;
    root.userData.scale = c.s; cam.visible = !through; gate.visible = pane.visible = cassette.visible = open && !through;
    if (through) return;
    cam.position.copy(c.pos); cam.quaternion.copy(c.q); cam.scale.setScalar(c.s); cam.updateMatrix();
    // the knob goes up, which frees the back, and the back swings open
    const unfold = c.hover * .55;
    rewind.position.y = DECK + 1 + 8.5 * win(t, .06, .26) + c.hover * 3.5; crank.rotation.y = 1.38 + c.hover * .9;
    handle.position.set(mix(9.4, 10.2, unfold), mix(.05, .7, unfold), 0); handle.scale.set(mix(1, -1, unfold), 1, 1); handle.userData.knob.visible = unfold > .02; handle.userData.knob.scale.y = Math.max(.02, unfold); handle.userData.knob.position.y = .5 + 2.5 * unfold;
    door.rotation.y = 2.9 * sm5((t - .2) / .42) + c.hover * .035;
    cassette.position.set(46.2, GY, -2).applyMatrix4(cam.matrix); cassette.quaternion.copy(c.q); cassette.scale.setScalar(c.s);
    if (open) shapeRibbon(gate, v => { const a = mix(FROM, TO, v); return { p: inside(a), up: V(0, 17.4, 0), u: OPEN + .5 + a / 38.05 + c.left, lead: 9 } });
  }
  /** The page is only to be seen inside the open frame, until that is larger than the screen. */
  const reveal = (t, ctx) => { if (t >= .999) return { l: 0, r: 0 }; const o = outline(layout(clock(t, ctx), ctx), ctx); return !o ? null : o.all ? { l: 0, r: 0 } : { l: 0, r: 0, clip: o.xy } };

  return {
    root, size: { w: Math.round(restBox.w), h: Math.round(restBox.h) }, ms: reduced ? 1200 : 2300, pose, reveal,
    dispose() { root.traverse(o => { o.geometry?.dispose(); if (o.material) { o.material.map?.dispose(); o.material.normalMap?.dispose(); o.material.dispose() } }) }
  };
}
