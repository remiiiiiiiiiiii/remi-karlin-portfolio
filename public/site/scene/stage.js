// One transparent canvas over the page. 1 unit = 1 css pixel on the plane z = 0, origin in the middle, y up.
import { THREE } from './kit.js';
import { Page } from './shadow.js';

/** The studio the objects reflect, painted as a panorama with real light levels. Soft edges on every lamp: that is what makes metal and glass read as photographed.
 *  Directions: +z is the viewer, +y up. A big window high on the left, a narrow strip on the right, a dim warm room, the white page all around below. */
function studio() {
  const w = 512, h = 256, d = new Float32Array(w * h * 4), sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x) };
  const V = (x, y, z) => { const l = Math.hypot(x, y, z); return [x / l, y / l, z / l] }, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // a lamp: direction, half width and height (tangent), softness of the edge, level, colour, falloff towards its lower edge
  const lamps = [[V(-.95, .62, .62), .5, .5, .2, 11, [1, .985, .96], .6], [V(1, .28, .42), .1, .75, .08, 9, [.94, .97, 1], .2], [V(.45, .8, -.75), .5, .22, .22, 3.2, [1, 1, 1], .4], [V(.35, .22, 1), .3, .2, .2, .9, [1, .97, .93], 0], [V(-1, -.05, -.2), .16, .6, .14, 2.2, [1, .96, .9], 0]]
    .map(([n, a, b, s, l, c, f]) => { const u = V(...cross([0, 1, 0], n)); return { n, u, v: cross(n, u), a, b, s, l, c, f } });
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const t = (.5 - (j + .5) / h) * Math.PI, p = ((i + .5) / w - .5) * Math.PI * 2, n = [Math.cos(t) * Math.cos(p), Math.sin(t), Math.cos(t) * Math.sin(p)]; // three's panorama: u = atan(z, x)
    const up = n[1]; let c = up > 0 ? .13 + .1 * up : .13 + .75 * sm(0, -.75, up); const room = [c, c * .985, c * .96]; // dark walls, bright page below
    for (const L of lamps) { const k = dot(n, L.n); if (k <= .05) continue; const x = dot(n, L.u) / k, y = dot(n, L.v) / k, e = (1 - sm(L.a - L.s, L.a + L.s, Math.abs(x))) * (1 - sm(L.b - L.s, L.b + L.s, Math.abs(y))); if (e <= 0) continue; const q = e * L.l * (1 - L.f * sm(L.b, -L.b, y)); room[0] += q * L.c[0]; room[1] += q * L.c[1]; room[2] += q * L.c[2] }
    const o = ((h - 1 - j) * w + i) * 4; d[o] = room[0]; d[o + 1] = room[1]; d[o + 2] = room[2]; d[o + 3] = 1;
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.LinearSRGBColorSpace; t.needsUpdate = true; return t;
}

const QUAD = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }';
/** Dark where parts meet. Solid parts are drawn once more for their depth, corners and gaps are found in it, and the result darkens the picture. */
function Contact(R, scene, cam) {
  const N = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }, rt = new THREE.WebGLRenderTarget(1, 1, { ...N, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) }), a = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }), b = a.clone();
  const eye = cam.clone(); eye.layers.set(1); const plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false });
  const u = { d: { value: rt.depthTexture }, px: { value: new THREE.Vector2() }, inv: { value: cam.projectionMatrixInverse }, k: { value: 1 }, amt: { value: 1 }, foc: { value: 1 } };
  const COMMON = 'precision highp float; varying vec2 v; uniform sampler2D d; uniform vec2 px; uniform mat4 inv; vec3 P(vec2 q){ float z = texture2D(d, q).x; vec4 p = inv * vec4(vec3(q, z) * 2. - 1., 1.); return p.xyz / p.w; }';
  const ao = new THREE.ShaderMaterial({ uniforms: u, vertexShader: QUAD, depthTest: false, depthWrite: false, fragmentShader: COMMON + `uniform float k, foc;
    void main(){ if (texture2D(d, v).x >= 1.) { gl_FragColor = vec4(1.); return; } vec3 p = P(v);
      vec3 r = P(v + vec2(px.x, 0.)) - p, l = p - P(v - vec2(px.x, 0.)), t = P(v + vec2(0., px.y)) - p, o = p - P(v - vec2(0., px.y));
      vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(t.z) < abs(o.z) ? t : o));
      vec2 g = mod(gl_FragCoord.xy, 4.); float s = fract(52.9829189 * fract(dot(g, vec2(.06711056, .00583715)))), s2 = fract(s * 7.31 + g.x * .37 + g.y * .61), sum = 0.;
      for (int q = 0; q < 2; q++) { float R = k * (q == 0 ? 3. : 13.), rs = R * foc / -p.z, acc = 0.; // two sizes: seams, and how parts stand on each other
        for (int i = 0; i < 6; i++) { float A = (float(i) + s) * 1.0471976; vec2 dir = vec2(cos(A), sin(A)); float best = 0.;
          for (int j = 0; j < 4; j++) { float w = (float(j) + .35 + .65 * s2) / 4.; vec2 at = v + dir * max(w * w * rs, 1.01 * float(j + 1)) * px; vec3 e = P(at) - p; float L = length(e); best = max(best, max(0., dot(e, n) / L - .08) * (1. - smoothstep(R * .6, R * 1.4, L))); }
          acc += best; }
        sum += acc / 6. * (q == 0 ? .75 : 1.); }
      gl_FragColor = vec4(vec3(clamp(1. - sum, 0., 1.)), 1.); }` });
  const blur = new THREE.ShaderMaterial({ uniforms: { ...u, m: { value: a.texture } }, vertexShader: QUAD, depthTest: false, depthWrite: false, fragmentShader: COMMON + `uniform sampler2D m; uniform float k; void main(){ float z = P(v).z, s = 0., w = 0.; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 q = v + (vec2(float(x), float(y)) + .5) * px; float g = 1. / (1. + abs(P(q).z - z) / k * 1.5); s += texture2D(m, q).x * g; w += g; } gl_FragColor = vec4(vec3(s / w), 1.); }` });
  const lay = new THREE.ShaderMaterial({ uniforms: { m: { value: b.texture }, amt: u.amt }, vertexShader: QUAD, depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, fragmentShader: 'varying vec2 v; uniform sampler2D m; uniform float amt; void main(){ float o = texture2D(m, v).x; gl_FragColor = vec4(vec3(mix(1., pow(o, 1.35), amt)), 1.); }' });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene(), cam0 = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; flat.add(quad);
  const pass = (m, to) => { quad.material = m; R.setRenderTarget(to); R.render(flat, cam0) };
  return {
    amount: u.amt,
    size(w, h, q) { const x = Math.round(w * q), y = Math.round(h * q); rt.setSize(x, y); a.setSize(x, y); b.setSize(x, y); u.px.value.set(1 / x, 1 / y); u.foc.value = y / 2 / Math.tan(14 * Math.PI / 180) },
    draw(k) {
      eye.copy(cam, false); eye.layers.set(1); u.inv.value = cam.projectionMatrixInverse; u.k.value = k; const keep = [scene.overrideMaterial, scene.environment, R.shadowMap.autoUpdate, R.autoClear];
      scene.overrideMaterial = plain; R.shadowMap.autoUpdate = false; R.setRenderTarget(rt); R.clear(); R.render(scene, eye); scene.overrideMaterial = keep[0]; pass(ao, a); pass(blur, b); R.autoClear = false; pass(lay, null); R.shadowMap.autoUpdate = keep[2]; R.autoClear = keep[3];
    }
  };
}

export function Stage(canvas) {
  const R = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' }); R.setClearColor(0, 0); R.outputColorSpace = THREE.SRGBColorSpace; R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.05; R.shadowMap.enabled = true; R.shadowMap.type = THREE.VSMShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 10, 20000);
  // studio: a big soft window on the left, a strip on the right, a soft ceiling
  const env = new THREE.Scene(); env.background = new THREE.Color(.42, .42, .43); const panel = (w, h, x, y, z, i, c = 0xffffff) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(i), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m) };
  panel(7, 9, -8, 5, 5, 9); panel(2, 10, 9, 1, 4, 6); panel(12, 5, 0, 9, 1, 4); panel(14, 3, 0, -8, 3, .8); panel(5, 5, 3, 3, 10, 1.6); panel(3, 12, -5, 0, -9, .1); panel(3, 12, 6, 0, -9, .1);
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(env, .03).texture; scene.environmentIntensity = .8;
  const pano = studio(), photo = pm.fromEquirectangular(pano).texture; pano.dispose(); // the cameras are lit by this one, see solid()
  const sun = new THREE.DirectionalLight(0xffffff, 1.7); sun.castShadow = true; sun.shadow.radius = 13; sun.shadow.blurSamples = 25; sun.shadow.bias = -.0006; sun.shadow.normalBias = .6; scene.add(sun, sun.target);
  const contact = Contact(R, scene, cam), page = Page(R, scene), solids = new Set(); let W = 1, H = 1;
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true };
  return {
    THREE, R, scene, cam, sun, page, contact, add: o => scene.add(o),
    photo,
    /** Photographic light for an object: it reflects the painted studio and gets dark contact areas. Call once when it is built. Every opaque mesh counts for contact; mesh.userData.solid = true or false overrules.
     *  A material that sets its own envMap keeps it. In pose, keep root.userData.scale = px per mm, it sets the size of the contact areas. */
    solid(root) { solids.add(root); root.traverse(m => { if (!m.isMesh) return; for (const x of [m.material].flat()) if (x.isMeshStandardMaterial && !x.envMap) x.envMap = photo; if (m.userData.solid ?? !m.material.transparent) m.layers.enable(1) }) },
    /** Half size of the visible area at depth z, in units. */
    fit: z => { const k = (cam.position.z - z) / cam.position.z; return { w: W * k, h: H * k } },
    size(w, h, dpr = Math.min(devicePixelRatio || 1, 2)) {
      W = w; H = h; R.setPixelRatio(dpr); R.setSize(w, h, false); contact.size(w, h, Math.min(dpr, 1.5)); page.size(w, h); cam.aspect = w / h; cam.position.z = h / 2 / Math.tan(14 * Math.PI / 180); cam.near = cam.position.z * .02; cam.far = cam.position.z * 3; cam.updateProjectionMatrix();
      const m = Math.max(w, h); sun.position.set(-m * .1, m * .19, m); const s = sun.shadow.camera; s.left = -w * .62; s.right = w * .62; s.top = h * .75; s.bottom = -h * .75; s.near = 1; s.far = m * 2.6; s.updateProjectionMatrix(); const q = 1024; // a small map on purpose: the blur is counted in its pixels, so this is what makes the shadow soft
      if (sun.shadow.mapSize.x !== q) { sun.shadow.mapSize.set(q, q); sun.shadow.map?.dispose(); sun.shadow.map = null }
    },
    render() { page.draw(); R.setRenderTarget(null); R.render(scene, cam); let k = 0; for (const s of solids) if (shown(s)) k = Math.max(k, s.userData.scale || 1.6); if (k && contact.amount.value > 0) contact.draw(k) }
  };
}
