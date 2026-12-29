// A Paris metro ticket (66 x 30 mm, the white t+). It says where he lives and prints the time there, second by second.
import { THREE, extrude, mesh, canvasTex, rng, seg, ease } from './kit.js';
import { lying, face } from './flat.js';
const W = 66, H = 30, D = .5, PX = 24, INK = '#17181b', BLUE = '#3f9fe0', SANS = '"Helvetica Neue",Arial,sans-serif';
const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', second: '2-digit' });
// the machine prints the time in dots: 5 x 7 for each sign
const DOTS = { 0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202', 5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c', ':': '000c0c000c0c00' };
export async function create({ stage }) {
  const body = new THREE.Group(), q = .9, x0 = -W / 2, y0 = -H / 2, shape = new THREE.Shape(); // square ticket, only the corners are worn
  shape.moveTo(x0 + q, y0).lineTo(-x0 - .5, y0).lineTo(-x0, y0 + .5).lineTo(-x0, -y0 - q).lineTo(-x0 - q, -y0).lineTo(x0 + .4, -y0).lineTo(x0, -y0 - .4).lineTo(x0, y0 + q).closePath();
  const X = v => v * PX, line = (g, v) => g.lineWidth = X(v);
  const plain = document.createElement('canvas'); plain.width = X(W); plain.height = X(H);
  { // everything that does not change
    const g = plain.getContext('2d'); g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, plain.width, plain.height); g.fillStyle = INK; g.textBaseline = 'alphabetic';
    g.save(); g.translate(X(6.1), X(20)); g.rotate(-Math.PI / 2); g.font = `700 ${X(4.3)}px ${SANS}`; const k = X(16.6) / g.measureText('TICKET').width; g.scale(k, 1); g.fillText('TICKET', 0, 0); g.restore();
    // the t and its plus
    g.beginPath(); g.moveTo(X(9), X(3.4)); g.lineTo(X(13.4), X(3.4)); g.lineTo(X(13.4), X(7.4)); g.lineTo(X(16.6), X(7.4)); g.lineTo(X(16.6), X(10)); g.lineTo(X(13.4), X(10)); g.lineTo(X(13.4), X(15.1)); g.quadraticCurveTo(X(13.4), X(16.9), X(15.2), X(16.9)); g.lineTo(X(17.2), X(16.9)); g.lineTo(X(17.2), X(20)); g.lineTo(X(13.6), X(20)); g.quadraticCurveTo(X(9), X(20), X(9), X(15.6)); g.closePath(); g.fill();
    g.fillRect(X(15.4), X(12.9), X(5), X(1.15)); g.fillRect(X(17.32), X(11), X(1.15), X(4.9));
    ['BUS', 'T', 'M', 'RER'].forEach((s, i) => { const x = 27.4 + i * 7.6, y = 6.6; g.strokeStyle = INK; line(g, .42); g.beginPath(); g.arc(X(x), X(y), X(2.7), 0, 7); g.stroke(); g.font = `700 ${X(s.length > 1 ? 1.95 : 3.6)}px ${SANS}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, X(x), X(y + .18)) });
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = `500 ${X(2.3)}px ${SANS}`; g.fillText('dans', X(54.6), X(6.2)); g.fillText('Paris', X(54.6), X(8.6));
    g.fillStyle = BLUE; g.font = `700 ${X(5.6)}px ${SANS}`; g.letterSpacing = `${-X(.13)}px`; g.fillText('Based in Paris', X(24.6), X(17.6)); g.letterSpacing = '0px';
    // used: paper fibres, a soft fold and the mark of the gate
    const r = rng(12); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,80,60,${r() * .06})`; g.fillRect(r() * plain.width, r() * plain.height, 1 + r() * 9, 1 + r() * 2) }
    const f = g.createLinearGradient(X(42.6), 0, X(44.4), 0); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(.45, 'rgba(60,55,45,.13)'); f.addColorStop(.55, 'rgba(255,255,255,.5)'); f.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = f; g.fillRect(X(42.6), 0, X(1.8), plain.height);
  }
  let shown = ''; const tex = canvasTex(plain.width, plain.height, () => { }), g = tex.image.getContext('2d');
  function print(s) {
    if (s === shown) return false; shown = s; g.drawImage(plain, 0, 0); const d = .64; let x = 24.9; const y = 20.6; g.fillStyle = INK;
    for (const c of s) { const rows = DOTS[c]; if (!rows) continue; const wide = c === ':' ? 3 : 5; for (let j = 0; j < 7; j++) { const b = parseInt(rows.substr(j * 2, 2), 16); for (let i = 0; i < 5; i++) if (b >> (4 - i) & 1) { g.beginPath(); g.arc(X(x + (i - (c === ':' ? 1 : 0)) * d + d / 2), X(y + j * d + d / 2), X(d * .56), 0, 7); g.fill() } } x += (wide + 1) * d }
    tex.needsUpdate = true; return true;
  }
  const tick = () => print(clock.format(new Date())); tick();
  body.add(mesh(extrude(shape, D, .06, 1, 4), new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: .85 })));
  const front = face(shape, W, H, new THREE.MeshStandardMaterial({ map: tex, roughness: .72, envMapIntensity: .8 })); front.position.z = D / 2 + .02; body.add(front);
  const o = lying(body, W, H, D, { pitch: 14, yaw: 13 }), lie = o.pose, up = new THREE.Quaternion(), to = new THREE.Vector3(); o.tick = tick;
  // It opens Modessec: it lifts off the page, turns to the front and grows until it covers the film there, which starts in the metro. Then it fades and the film is in its place.
  o.ms = 1500; o.pose = (t, ctx) => {
    lie(0, t > 0 ? { ...ctx, hover: ctx.hover * (1 - seg(t, 0, .2)) } : ctx); const g = ctx.goal; if (!(t > 0) || !g) return; const k = seg(t, 0, .7, ease.inOut), s = Math.max(g.w / W, g.h / H);
    body.quaternion.slerp(up, k); o.root.position.lerp(to.set(g.x, g.y, 0), k); o.root.position.z += Math.sin(k * Math.PI) * ctx.H * .12; const a = o.root.scale.x; o.root.scale.setScalar(a * Math.pow(s / a, k)); o.root.userData.scale = Math.min(3, o.root.scale.x);
  };
  o.reveal = t => ({ o: seg(t, .3, .66), c: 1 - seg(t, .72, 1) }); stage.solid(o.root); return o;
}
