// The shadow on the page. A picture taken from under the page gives the height of whatever hangs over each point. From that, each point works out how much of the room's light the object hides:
// dark and sharp where something touches the page, pale and wide where it floats, gone when it is far up. More light comes from the upper left, so the shadow leans to the lower right.
import { THREE } from './kit.js';
const QUAD = 'varying vec2 v; void main(){ v = uv; gl_Position = vec4(position.xy, 0., 1.); }', GROUND = -70, NEAR = 30, SPAN = 900;
export function Page(R, scene) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(1, 1, THREE.UnsignedIntType) }), a = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: false }), b = a.clone();
  const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, -NEAR, SPAN - NEAR), plain = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); eye.rotation.y = Math.PI; eye.position.z = GROUND; eye.layers.set(2);
  const u = { d: { value: rt.depthTexture }, px: { value: new THREE.Vector2() }, w: { value: new THREE.Vector2() }, reach: { value: 170 } };
  const find = new THREE.ShaderMaterial({ uniforms: u, vertexShader: QUAD, depthTest: false, depthWrite: false, fragmentShader: `precision highp float; varying vec2 v; uniform sampler2D d; uniform vec2 w; uniform float reach;
    float up(vec2 q){ float z = texture2D(d, vec2(1. - q.x, q.y)).x; return z >= 1. ? 1e5 : max(0., z * ${SPAN}. - ${NEAR}.); }
    void main(){ vec2 g = mod(gl_FragCoord.xy, 4.); float s = fract(52.9829189 * fract(dot(g, vec2(.06711056, .00583715)))), s2 = fract(s * 5.17 + g.y * .29), sum = 0., all = 0.;
      for (int i = 0; i < 14; i++) { float A = (float(i) + s) * .448799; vec2 dir = vec2(cos(A), sin(A)); float hide = 0.;
        for (int j = 0; j < 11; j++) { float k = (float(j) + s2) / 11., r = 1. + reach * pow(k, 1.6), h = up(v + dir * r / w) + .6; hide = max(hide, r * r / (r * r + h * h * 1.5) * (1. - smoothstep(.6, 1., k))); }
        float L = 1. + .85 * dot(dir, vec2(-.6, .8)); sum += hide * L; all += L; }
      gl_FragColor = vec4(vec3(sum / all), 1.); }` });
  const soft = new THREE.ShaderMaterial({ uniforms: { m: { value: a.texture }, px: u.px }, vertexShader: QUAD, depthTest: false, depthWrite: false, fragmentShader: 'precision highp float; varying vec2 v; uniform sampler2D m; uniform vec2 px; void main(){ float s = 0.; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) s += texture2D(m, v + (vec2(float(x), float(y)) + .5) * px).x; gl_FragColor = vec4(vec3(s / 16.), 1.); }' });
  const show = new THREE.ShaderMaterial({ uniforms: { m: { value: b.texture }, amt: { value: .5 } }, transparent: true, depthWrite: false, vertexShader: 'varying vec2 v; void main(){ v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'precision highp float; varying vec2 v; uniform sampler2D m; uniform float amt; float n(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } void main(){ float t = texture2D(m, v).x, o = (1. - exp(-pow(t, 1.45) * 2.6)) * 1.08 * amt; o += (n(gl_FragCoord.xy) - .5) / 255. * step(.002, o); gl_FragColor = vec4(vec3(.055, .05, .048), clamp(o, 0., 1.)); }' });
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), show); plate.position.z = GROUND; plate.renderOrder = -10; scene.add(plate);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), flat = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; flat.add(quad);
  return {
    plate, amount: show.uniforms.amt, reach: u.reach,
    size(w, h) { u.reach.value = Math.min(125, Math.max(64, Math.min(w, h) * .14)); const gw = w * 1.2, gh = h * 1.2, x = Math.round(gw / 2), y = Math.round(gh / 2); Object.assign(eye, { left: -gw / 2, right: gw / 2, top: gh / 2, bottom: -gh / 2 }); eye.updateProjectionMatrix(); eye.updateMatrixWorld(); plate.scale.set(gw, gh, 1); u.w.value.set(gw, gh); for (const t of [rt, a, b]) t.setSize(x, y); u.px.value.set(1 / x, 1 / y) },
    /** Everything opaque that casts a shadow counts. */
    draw() {
      let n = 0; scene.traverseVisible(m => { if (!m.isMesh || m === plate) return; if (m.castShadow && !m.material.transparent) { m.layers.enable(2); n++ } else m.layers.disable(2) }); plate.visible = n > 0 && show.uniforms.amt.value > 0; if (!plate.visible) return;
      const auto = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false; scene.overrideMaterial = plain; R.setRenderTarget(rt); R.clear(); R.render(scene, eye); scene.overrideMaterial = null;
      quad.material = find; R.setRenderTarget(a); R.render(flat, cam); quad.material = soft; R.setRenderTarget(b); R.render(flat, cam); R.setRenderTarget(null); R.shadowMap.autoUpdate = auto;
    }
  };
}
