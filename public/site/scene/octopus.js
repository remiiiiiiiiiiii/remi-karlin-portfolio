// Hong Kong Octopus card (85.6 x 54 mm) with the b1nbags koi and turtle stuck on it. The artwork comes from tools/octopus.py.
import { THREE, roundShape, extrude, mesh, canvasTex, loadTex, loadImage } from './kit.js';
import { lying, face } from './flat.js';
const W = 85.6, H = 54, D = 1.1, R = 3.3;
export async function create({ stage, base = new URL('../', import.meta.url).href }) {
  const [art, koi] = await Promise.all([loadTex(base + 'm/octopus.webp'), loadImage(base + 's/b1nbags-koi.webp')]); await stage.turn();
  const body = new THREE.Group(), shape = roundShape(W, H, R);
  body.add(mesh(extrude(shape, D, .22, 3, 12), new THREE.MeshStandardMaterial({ color: 0xf1f1f3, roughness: .45 })));
  const front = face(shape, W, H, new THREE.MeshPhysicalMaterial({ map: art, roughness: .42, clearcoat: .18, clearcoatRoughness: .2, specularIntensity: .25, envMapIntensity: .06 })); front.scale.setScalar(.996); front.position.z = D / 2 + .02; body.add(front);
  // the sticker: its own thin sheet, with the small shadow of its edge
  const w = 34, h = w * koi.naturalHeight / koi.naturalWidth, pad = 1.5, px = 18;
  const tex = canvasTex(Math.round((w + pad * 2) * px), Math.round((h + pad * 2) * px), g => { g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = .7 * px; g.shadowOffsetY = .3 * px; g.drawImage(koi, pad * px, pad * px, w * px, h * px) });
  const st = new THREE.Mesh(new THREE.PlaneGeometry(w + pad * 2, h + pad * 2), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: .6, envMapIntensity: .06, polygonOffset: true, polygonOffsetFactor: -2 })); st.position.set(21.5, -6.4, D / 2 + .12); st.rotation.z = -.12; st.receiveShadow = true; body.add(st);
  const o = lying(body, W, H, D, { pitch: 16, yaw: -15 }); stage.solid(o.root); return o;
}
