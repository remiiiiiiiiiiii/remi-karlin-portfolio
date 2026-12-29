// Surfaces and wear for the Sony a5100 model (sony-body.js, sony-lens.js). Shapes and printing come from lumix-kit.js.
// Sizes in mm: x to the right seen from the front (grip at -x), y up, z out of the lens. z = 0 is the front of the body.
import { THREE, clamp, rng } from './kit.js';
import { PI } from './lumix-kit.js';

export const AXIS = { x: 20, y: -.6 };          // the lens axis
export const DARK = '#66676a';                  // the grey of everything printed on the white body

function noise(n, cells, seed) { // smooth, tileable, 0..1
  const r = rng(seed), G = Float32Array.from({ length: cells * cells }, r), out = new Float32Array(n * n), s = cells / n;
  for (let y = 0; y < n; y++) {
    const fy = y * s, y0 = fy | 0, ty = fy - y0, vy = ty * ty * (3 - 2 * ty), a = y0 % cells * cells, b = (y0 + 1) % cells * cells;
    for (let x = 0; x < n; x++) { const fx = x * s, x0 = fx | 0, tx = fx - x0, vx = tx * tx * (3 - 2 * tx), x1 = (x0 + 1) % cells, p = G[a + x0] + (G[a + x1] - G[a + x0]) * vx, q = G[b + x0] + (G[b + x1] - G[b + x0]) * vx; out[y * n + x] = p + (q - p) * vy }
  }
  return out;
}
/** Leather grain: irregular soft cells with thin creases, a little stretched. */
function grain(n, across, seed) {
  const r = rng(seed), size = n / across, P = []; for (let j = 0; j < across; j++) for (let i = 0; i < across; i++) P.push([(i + .05 + r() * .9) * size, (j + .05 + r() * .9) * size, .5 + r() * .5]);
  const h = new Float32Array(n * n), wx = noise(n, 24, seed + 1), wy = noise(n, 24, seed + 2);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const k = y * n + x, px = (x + (wx[k] - .5) * size * 1.5 + n) % n, py = (y + (wy[k] - .5) * size * 1.5 + n) % n, ci = px / size | 0, cj = py / size | 0; let a = 1e9, b = 1e9, q = 1;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const i = (ci + di + across) % across, j = (cj + dj + across) % across, c = P[j * across + i], ex = (px - c[0] - (ci + di - i) * size) * .82, ey = py - c[1] - (cj + dj - j) * size, e = ex * ex + ey * ey; if (e < a) { b = a; a = e; q = c[2] } else if (e < b) b = e }
    const v = clamp((Math.sqrt(b) - Math.sqrt(a)) / (size * .42)); h[k] = Math.sqrt(v * (2 - v)) * q * size * .2;
  }
  return h;
}
function normals(n, h) {
  const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n), m = n - 1;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const dx = (h[y * n + ((x + 1) & m)] - h[y * n + ((x - 1) & m)]) / 2, dy = (h[((y - 1) & m) * n + x] - h[((y + 1) & m) * n + x]) / 2, l = Math.hypot(dx, dy, 1), i = (y * n + x) * 4; d.data[i] = 128 - dx / l * 127; d.data[i + 1] = 128 - dy / l * 127; d.data[i + 2] = 128 + 127 / l; d.data[i + 3] = 255 }
  g.putImageData(d, 0, 0); return c;
}
const tile = (c, mm) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.repeat.set(1 / mm, 1 / mm); return t };

const NOISE = `
  float wH(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float wN(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f); return mix(mix(mix(wH(i), wH(i + vec3(1,0,0)), f.x), mix(wH(i + vec3(0,1,0)), wH(i + vec3(1,1,0)), f.x), f.y), mix(mix(wH(i + vec3(0,0,1)), wH(i + vec3(1,0,1)), f.x), mix(wH(i + vec3(0,1,1)), wH(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

// where dirt sits: x, y, z, reach. Around the MOVIE button, the lens release, the lever, the grip's seams, the flash hatch
const GRIME = [[-38, 29.4, -21, 8], [-47, 29.4, -18, 4], [-7, -18, 0, 7], [-11, -13, 0, 4.5], [-43, 30, -11, 5], [-54, 21, -4, 7], [-24, 20, 1, 4], [16, 30, -15, 6], [24, 28, -5, 3.5], [-54, 25, -22, 6], [54, 24, -8, 6], [48, 29.4, -20, 5], [-30, -30, 6, 8]];
/** White paint that has been used: grey dirt gathers in patches, tight edges are rubbed, small dark scuffs, never yellow. */
function used(m, { dirt = 1, edge = 1, scuff = 1 } = {}) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { sDirt: { value: dirt }, sEdge: { value: edge }, sScuff: { value: scuff }, sGrime: { value: GRIME.map(a => new THREE.Vector4(...a)) } });
    sh.vertexShader = 'attribute float edge; varying float vEdge; varying vec3 vMm;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vEdge = edge; vMm = position;');
    sh.fragmentShader = `varying float vEdge; varying vec3 vMm; uniform float sDirt, sEdge, sScuff; uniform vec4 sGrime[${GRIME.length}]; ${NOISE}\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        float gr = 0.; for (int i = 0; i < ${GRIME.length}; i++) gr = max(gr, 1. - smoothstep(.15, 1., distance(vMm, sGrime[i].xyz) / sGrime[i].w));
        float fine = wN(vMm * 5.5) * .55 + wN(vMm * 13.) * .45, big = wN(vMm * .35);
        float dirtA = sDirt * gr * smoothstep(.5, .74, fine) * (.2 + .8 * big) * .42;
        float rub = sEdge * smoothstep(.3, .9, vEdge) * smoothstep(.72, .86, wN(vMm * .5) * .6 + fine * .4) * .22;
        // scuffs: short thin marks, each cell of 9 mm may hold one
        vec3 cell = floor(vMm / 9.); float pick = wH(cell + 3.7); vec3 loc = fract(vMm / 9.) - .5, dir = normalize(vec3(wH(cell + 1.3), wH(cell + 5.1), wH(cell + 9.4)) - .5);
        float al = dot(loc, dir), aw = length(loc - dir * al); float mk = sScuff * step(.86, pick) * (1. - smoothstep(.006, .02, aw)) * (1. - smoothstep(.03, .16, abs(al))) * smoothstep(.3, .6, fine);
        float spot = sScuff * step(.9955, wH(floor(vMm * 1.7) + 2.)) * (1. - smoothstep(.12, .34, length(fract(vMm * 1.7) - .5)));
        diffuseColor.rgb *= 1. - .035 * (big - .5) - .02 * (wN(vMm * .09) - .5);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .195, .185), clamp(dirtA + rub, 0., .7));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.1, .098, .095), clamp(mk * .6 + spot * .6, 0., .8));`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor * (1. + (wN(vMm * .12) - .5) * .35) + dirtA * .3, .05, 1.);`);
  };
  m.customProgramCacheKey = () => 'used-white'; return m;
}

/** Turned aluminium. The tool marks run round the axis, so a lamp stretches into a streak along the barrel, and the streaks
 *  slide as the lens turns: brightness comes from the direction of the reflection around the axis. */
function turned(m, cx, cy, { fine = 1, dirt = 0, lift = 1 } = {}) {
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { tAxis: { value: new THREE.Vector2(cx, cy) }, tFine: { value: fine }, tDirt: { value: dirt }, tLift: { value: lift } });
    sh.vertexShader = 'varying vec3 vMm; varying vec3 vEye; varying vec3 vNl;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMm = position; vNl = normal; vEye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz - position;');
    sh.fragmentShader = `varying vec3 vMm; varying vec3 vEye; varying vec3 vNl; uniform vec2 tAxis; uniform float tFine, tDirt, tLift; ${NOISE}
      float lobe(float a, float c, float w){ float d = abs(mod(a - c + 3.14159265, 6.2831853) - 3.14159265); return exp(-d * d / (w * w)); }\n` + sh.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 nl = normalize(vNl), ey = normalize(vEye), rf = reflect(-ey, nl); vec2 pv = vMm.xy - tAxis; float az = atan(rf.x, rf.y), rad = length(pv);
        float st = .5 + 1.05 * lobe(az, -.62, .3) + .5 * lobe(az, -1.35, .2) + .62 * lobe(az, .34, .13) + .85 * lobe(az, 1.15, .26) + .42 * lobe(az, 2.1, .3) + .5 * lobe(az, -2.4, .35);
        float hair = wN(vec3(rad * 9., vMm.z * 15., 1.)) - .5, hair2 = wN(vec3(rad * 26., vMm.z * 41., 7.)) - .5; // the tool marks themselves
        st *= 1. + tFine * (hair * .16 + hair2 * .2); st += .07 * (wN(vec3(az * 9., vMm.z * .5, 3.)) - .5);
        diffuseColor.rgb *= clamp(st * tLift, .16, 1.6);
        float wearA = smoothstep(.62, .8, wN(vMm * .42) * .55 + wN(vMm * 2.1) * .45), scr = step(.985, wH(vec3(floor(vMm.z * 8.), floor(az * 6.), 4.))) * step(.5, wN(vMm * 3.));
        diffuseColor.rgb *= 1. - .18 * wearA - .16 * scr; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.14, .14, .14), tDirt * clamp(wearA * .75 + smoothstep(.6, .85, wN(vMm * 6.)) * .3, 0., .8));`);
  };
  m.customProgramCacheKey = () => 'turned-alu'; return m;
}

export function materials(env) {
  const M = (o, phys) => { const m = new (phys ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)(o); m.envMap = env; return m }, v2 = k => new THREE.Vector2(k, k);
  const p1 = noise(256, 64, 11), p2 = noise(256, 128, 12), peel = p1.map((v, i) => v * 1.3 + p2[i] * .7), peelN = normals(256, peel), hide = normals(512, grain(512, 22, 9));
  const white = (color, roughness, k, wear, extra) => used(M({ color, roughness, metalness: 0, normalMap: tile(peelN, 9), normalScale: v2(k), envMapIntensity: .8, ...extra }), wear);
  return {
    M,
    shell: white(0xd3d5d7, .5, .16), deck: white(0xd5d7d9, .44, .12), hatch: white(0xd5d7d9, .46, .12, { dirt: 1.2 }), back: white(0xd1d3d5, .5, .12),
    leather: white(0xced0d2, .47, 1, { dirt: .6, edge: .2, scuff: .4 }, { normalMap: tile(hide, 17), normalScale: v2(1), envMapIntensity: .8 }),
    seam: M({ color: 0x5c5d5f, roughness: .9, envMapIntensity: .3 }), hole: M({ color: 0x050506, roughness: .9, envMapIntensity: .12, side: THREE.DoubleSide }),
    alu: turned(M({ color: 0xd9dbde, roughness: .3, metalness: 1, envMapIntensity: .95 }), AXIS.x, AXIS.y),
    rim: turned(M({ color: 0xe6e8ea, roughness: .2, metalness: 1, envMapIntensity: 1.1 }), AXIS.x, AXIS.y, { fine: .6, lift: 1.1 }),
    knurl: turned(M({ color: 0xd6d8da, roughness: .34, metalness: 1, envMapIntensity: 1 }), AXIS.x, AXIS.y, { fine: .3, dirt: 1, lift: 1.15 }),
    dial: M({ color: 0xdcdee0, roughness: .27, metalness: 1, envMapIntensity: .9 }), lever: M({ color: 0xc6c8ca, roughness: .42, metalness: .85, envMapIntensity: .9 }),
    steel: M({ color: 0xaeb0b2, roughness: .3, metalness: 1, envMapIntensity: .9 }), badge: M({ color: 0xa6a8ab, roughness: .5, metalness: .9, envMapIntensity: .68 }),
    grey: M({ color: 0x45474a, roughness: .42, metalness: .2, envMapIntensity: .8 }), button: M({ color: 0x76787b, roughness: .36, metalness: .6, envMapIntensity: 1 }),
    red: M({ color: 0xc01420, roughness: .35, metalness: .1, envMapIntensity: .8 }),
    black: M({ color: 0x111214, roughness: .5, metalness: .1, envMapIntensity: .7 }), satin: M({ color: 0x17181a, roughness: .36, metalness: .3, envMapIntensity: .8 }),
    inner: M({ color: 0x0c0c0e, roughness: .55, metalness: .1, envMapIntensity: .32 }), ringIn: M({ color: 0x141517, roughness: .44, metalness: .2, envMapIntensity: .6 }),
    screen: M({ color: 0x0c0d0f, roughness: .14, metalness: .1, envMapIntensity: .7 }), glass: M({ color: 0x23211d, roughness: .12, metalness: .2, envMapIntensity: .9 })
  };
}

/** The alpha: one stroke that crosses itself. Points in units of its height, with the half width of the stroke. */
export const ALPHA = (() => {
  const c = new THREE.CatmullRomCurve3([[.74, .46], [.5, .1], [.2, -.32], [-.12, -.49], [-.45, -.4], [-.6, -.1], [-.5, .22], [-.24, .45], [.03, .47], [.2, .25], [.3, -.1], [.42, -.4], [.6, -.49], [.76, -.36]].map(p => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal');
  return c.getPoints(56).map((p, i) => { const k = i / 56; return [p.x, p.y, .05 + .055 * Math.sin(clamp(k * 1.05) * PI) + (k > .22 && k < .5 ? .035 * Math.sin((k - .22) / .28 * PI) : 0)] });
})();
export function drawAlpha(g, x, y, h, fill) { // for printed ones
  g.strokeStyle = g.fillStyle = fill; g.lineCap = g.lineJoin = 'round';
  for (let i = 1; i < ALPHA.length; i++) { const a = ALPHA[i - 1], b = ALPHA[i]; g.lineWidth = (a[2] + b[2]) * h; g.beginPath(); g.moveTo(x + a[0] * h, y - a[1] * h); g.lineTo(x + b[0] * h, y - b[1] * h); g.stroke() }
}
/** The metal one: a raised band with sloping sides, h high, lifted by d. */
export function alphaBadge(h, d) {
  const pos = [], q = ALPHA.map((p, i) => { const a = ALPHA[Math.max(0, i - 1)], b = ALPHA[Math.min(ALPHA.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l; return [[1.06, 0], [.98, d], [-.98, d], [-1.06, 0]].map(([k, z]) => [(p[0] + nx * p[2] * k) * h, (p[1] + ny * p[2] * k) * h, z]) });
  for (let i = 1; i < q.length; i++) for (let j = 0; j < 3; j++) { const a = q[i - 1][j], b = q[i][j], c = q[i][j + 1], e = q[i - 1][j + 1]; pos.push(...a, ...c, ...b, ...a, ...e, ...c) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
}

/** SONY, drawn: wide slab letters. x0, y0 = left and top, h = height of the capitals. Total width is 4.84 h. */
export function drawSony(g, x0, y0, h, fill) {
  g.fillStyle = g.strokeStyle = fill; const X = v => x0 + v * h, Y = v => y0 + v * h, poly = p => { g.beginPath(); p.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](X(a), Y(b))); g.closePath(); g.fill() };
  // S
  g.save(); g.lineCap = 'butt'; g.beginPath(); g.moveTo(X(.83), Y(.32)); g.bezierCurveTo(X(.8), Y(.12), X(.62), Y(.06), X(.47), Y(.06)); g.bezierCurveTo(X(.25), Y(.06), X(.13), Y(.15), X(.13), Y(.27)); g.bezierCurveTo(X(.13), Y(.55), X(.83), Y(.42), X(.83), Y(.73)); g.bezierCurveTo(X(.83), Y(.87), X(.68), Y(.94), X(.48), Y(.94)); g.bezierCurveTo(X(.27), Y(.94), X(.1), Y(.84), X(.07), Y(.65)); g.lineWidth = h * .12; g.stroke();
  g.beginPath(); g.moveTo(X(.13), Y(.25)); g.bezierCurveTo(X(.14), Y(.56), X(.83), Y(.4), X(.83), Y(.74)); g.lineWidth = h * .215; g.stroke(); g.restore();
  poly([[.76, .02], [.88, .02], [.88, .36], [.8, .36]]); poly([[.03, .62], [.11, .62], [.15, .98], [.03, .98]]);
  // O
  g.beginPath(); g.ellipse(X(1.72), Y(.5), h * .63, h * .515, 0, 0, 7); g.ellipse(X(1.72), Y(.5), h * .33, h * .42, 0, 0, 7); g.fill('evenodd');
  // N
  poly([[2.47, .01], [2.86, .01], [3.4, .68], [3.4, .11], [3.24, .11], [3.24, .01], [3.68, .01], [3.68, .11], [3.52, .11], [3.52, .99], [3.38, .99], [2.74, .2], [2.74, .89], [2.9, .89], [2.9, .99], [2.47, .99], [2.47, .89], [2.62, .89], [2.62, .11], [2.47, .11]]);
  // Y
  poly([[3.76, .01], [4.27, .01], [4.27, .11], [4.16, .11], [4.36, .43], [4.56, .11], [4.44, .11], [4.44, .01], [4.84, .01], [4.84, .11], [4.7, .11], [4.4, .57], [4.4, .89], [4.54, .89], [4.54, .99], [3.98, .99], [3.98, .89], [4.13, .89], [4.13, .57], [3.87, .11], [3.76, .11]]);
}
