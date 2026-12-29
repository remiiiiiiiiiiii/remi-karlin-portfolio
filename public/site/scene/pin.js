// The push pin that holds the polaroid. It stands on its needle: the point is at 0, the head towards the viewer. Units are mm.
import { THREE, mesh } from './kit.js';
const DEG = Math.PI / 180;
export async function create({ stage }) {
  const root = new THREE.Group(), pin = new THREE.Group(); root.add(pin);
  const turn = pts => { const g = new THREE.LatheGeometry(pts.map(([r, z]) => new THREE.Vector2(r, z)), 56); g.rotateX(Math.PI / 2); return g };
  const red = new THREE.MeshPhysicalMaterial({ color: 0xc8161d, roughness: .26, clearcoat: .7, clearcoatRoughness: .16, envMapIntensity: .75 }), steel = new THREE.MeshStandardMaterial({ color: 0xd4d6d8, roughness: .18, metalness: 1 });
  pin.add(mesh(turn([[0, -1], [.35, 0], [.55, 1.4], [.55, 6]]), steel));
  pin.add(mesh(turn([[0, 4.6], [4.6, 4.6], [5.2, 4.9], [5.35, 5.5], [5.1, 6.1], [4.2, 6.7], [3, 7.6], [2.5, 9], [2.4, 11], [2.6, 13], [3.3, 14.4], [4.4, 15.1], [4.75, 15.7], [4.7, 16.6], [4.2, 17.2], [2.6, 17.5], [0, 17.55]]), red));
  stage.solid(root); const rest = new THREE.Quaternion().setFromEuler(new THREE.Euler(-30 * DEG, 24 * DEG, 0));
  return {
    root, size: { w: 10.7, h: 10.7 }, ms: 1000, reveal: () => null,
    pose(t, { H, slot, lean = { x: 0, y: 0 } }) {
      const z = -66, k = H / 2 / Math.tan(14 * DEG), f = (k - z) / k; root.position.set(slot.x * f, slot.y * f, z); root.scale.setScalar(slot.s * f); root.userData.scale = slot.s;
      pin.quaternion.setFromEuler(new THREE.Euler(lean.x * DEG, lean.y * DEG, 0)).multiply(rest);
    },
    dispose() { root.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.() }) }
  };
}
