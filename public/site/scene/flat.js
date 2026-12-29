// Flat things that lie on the landing page and open nothing: a card, a ticket. Shared pose: they lean on the page, lift a little under the cursor and turn with it.
import { THREE, seg } from './kit.js';
const DEG = Math.PI / 180;
/** body: a group built flat, front towards +z, in mm. rest: degrees. pts: corners of the body, for its size and its lowest point. */
export function lying(body, w, h, d, { pitch, yaw, roll = 0 }) {
  const root = new THREE.Group(); root.add(body);
  const quat = (y, p, r) => new THREE.Quaternion().setFromEuler(new THREE.Euler(-p * DEG, y * DEG, r * DEG, 'ZXY')), pts = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => new THREE.Vector3(x * w / 2, y * h / 2, z * d / 2)))), v = new THREE.Vector3();
  const box = new THREE.Box3(), q0 = quat(yaw, pitch, roll); pts.forEach(p => box.expandByPoint(v.copy(p).applyQuaternion(q0)));
  return {
    root, size: { w: box.max.x - box.min.x, h: box.max.y - box.min.y }, ms: 1000, reveal: () => null,
    pose(t, ctx) {
      const { H, slot } = ctx, hv = ctx.hover || 0, s = slot.s * (1 + .03 * hv), q = quat(yaw * (1 - .5 * hv) + (ctx.px || 0) * 8, pitch * (1 - .6 * hv) - (ctx.py || 0) * 8, roll + (slot.r || 0) / DEG);
      body.quaternion.copy(q); let low = 1e9; for (const p of pts) low = Math.min(low, v.copy(p).applyQuaternion(q).z * s);
      const z = -66 - low + 12 * hv, k = H / 2 / Math.tan(14 * DEG), f = (k - z) / k; root.position.set(slot.x * f, (slot.y + 6 * hv) * f, z); root.scale.setScalar(s * f); root.userData.scale = s;
    },
    dispose() { root.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.() }) }
  };
}
/** The printed face of a flat shape, with the picture stretched over w x h. */
export function face(shape, w, h, material, curve = 12) {
  const g = new THREE.ShapeGeometry(shape, curve), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, .5 + p.getX(i) / w, .5 + p.getY(i) / h);
  const m = new THREE.Mesh(g, material); m.receiveShadow = true; return m;
}
