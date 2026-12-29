// The roll of Kodak Gold: a 135 cassette with its leader out. Units are mm.
import { THREE, mesh, canvasTex, rng, clamp } from './kit.js';
import { lying } from './flat.js';
const R = 12.1, H = 34, SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';

/** The printed label, once round the cassette. The front of it is in the middle of the picture. */
export function kodakLabel() {
  return canvasTex(2048, 928, (g, w, h) => {
    const k = w / (2 * Math.PI * R), ink = '#17130f', gold = '#f0a51c'; g.fillStyle = gold; g.fillRect(0, 0, w, h);
    const say = (s, x, y, size, o = {}) => { g.save(); g.translate(x * k, y * k); g.rotate(o.turn || 0); g.scale(o.wide || 1, 1); g.fillStyle = o.ink || ink; g.font = `${o.weight || 700} ${size * k}px ${SANS}`; g.textAlign = o.align || 'left'; g.textBaseline = 'alphabetic'; g.letterSpacing = `${(o.space || 0) * k}px`; g.fillText(s, 0, 0); g.restore() };
    const L = 28.4, box = (x, y, a, b, c = ink) => { g.fillStyle = c; g.fillRect(x * k, y * k, a * k, b * k) };
    // front
    say('Kodak', L - .2, 9.6, 7.4, { space: -.25 });
    box(L, 11.2, 20.4, 8.2); say('Gold', L + 10.2, 17.8, 7.6, { ink: '#fbf6ea', align: 'center', space: -.3 });
    for (let i = 0; i < 4; i++) box(L, 20.3 + i * .85, 20.4, .6 - i * .13);
    say('35 mm FILM FOR', L + 20.4, 25.8, 2.35, { align: 'right', space: -.02 }); say('COLOR PRINTS', L + 20.4, 28.3, 2.35, { align: 'right', space: -.02 });
    say('PROCESS C-41', L, 32, 1.6); say('DX', L + 20.4, 32.4, 4.2, { align: 'right', weight: 800, space: -.3 });
    say('200', L - 1.6, 27.4, 7.6, { turn: -Math.PI / 2, wide: .92, space: -.3 });
    // round the side: the number again, the length, the silver squares a camera reads
    box(50.6, 0, .35, H); say('200', 58.6, 31.4, 9.4, { turn: -Math.PI / 2, space: -.4 }); say('36 exp.', 63.6, 31.2, 4, { turn: -Math.PI / 2 }); box(65.4, 0, .35, H);
    box(4, 1.4, 14.4, 31, '#1b1815'); [1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 0].forEach((v, i) => v && box(4.5 + i % 2 * 6.9, 2 + Math.floor(i / 2) * 5, 6.5, 4.7, '#c9c7c0'));
    for (let i = 0; i < 22; i++) box(66.8 + i * .38, 3, i * 7 % 3 ? .2 : .32, 11);
    // it has been carried around: rubbed edges, fine scratches
    const r = rng(12); for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(255,246,222,${.08 + r() * .22})`; g.lineWidth = .6 + r() * 1.4; g.beginPath(); const x = r() * w, y = r() * h, a = r() * 7, l = 10 + r() * 70; g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * .5); g.stroke() }
    for (let i = 0; i < 260; i++) { const y = r() < .5 ? r() ** 2 * 26 : h - r() ** 2 * 26; g.fillStyle = `rgba(214,208,192,${r() * .7})`; g.fillRect(r() * w, y, 1 + r() * 5, 1 + r() * 2.5) }
  });
}

/** The leader: a strip with real sprocket holes, cut to half its width, curling a little. It starts at x = 0. */
function leader(len, bend) {
  const PITCH = 4.75, xs = [], P = [], N = [], I = [], top = x => { const t = clamp((x - 9) / 9), e = t * t * (3 - 2 * t); return 17.5 - e * 15 };
  const at = new Set([len]); for (let x = 0; x < len; x += PITCH) for (const q of [0, .7, 1.4, 2.1, 2.8, 3.5, 4.1]) x + q < len && at.add(x + q);
  for (const q of [2.6, 2, 1.4, .8, .4, .1]) at.add(len - q);
  for (const x of [...at].sort((a, b) => a - b)) { const q = x % PITCH; xs.push([x, q > 1.39 && q < 2.79]) }
  const ys = [-17.5, -16.5, -13.7, -6, 2, 8, 13.7, 16.5, 17.5];
  xs.forEach(([x]) => ys.forEach(y => { const round = Math.max(0, x - len + 3), y0 = -17.5 + (3 - Math.sqrt(Math.max(0, 9 - round * round))), y1 = top(x) - (3 - Math.sqrt(Math.max(0, 9 - round * round))); P.push(x, clamp(y, y0, y1), bend(x)); const s = (bend(x + .1) - bend(x - .1)) / .2, l = Math.hypot(1, s); N.push(-s / l, 0, 1 / l) }));
  const n = ys.length; for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < n; j++) { const hole = xs[i][1] && (j === 1 || j === 6) && !(j === 6 && top(xs[i][0]) < 17.4); if (hole) continue; const a = i * n + j; I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); return g;
}

export async function create({ stage }) {
  const body = new THREE.Group(), can = new THREE.Group(), S = o => new THREE.MeshStandardMaterial(o), LEN = 44; body.add(can); can.position.x = -LEN / 2 - 1;
  const turn = pts => new THREE.LatheGeometry([...pts].reverse().map(([r, y]) => new THREE.Vector2(r, y)), 64);
  const shell = mesh(new THREE.CylinderGeometry(R, R, H, 72, 1, true), new THREE.MeshPhysicalMaterial({ map: kodakLabel(), roughness: .36, metalness: .12, clearcoat: .35, clearcoatRoughness: .3, envMapIntensity: .5 })); shell.rotation.y = Math.PI - .4; can.add(shell);
  const cap = S({ color: 0x17171a, roughness: .38, metalness: .55 }), plastic = S({ color: 0x101012, roughness: .55 }), felt = S({ color: 0x0c0c0d, roughness: 1 });
  const rim = [[0, .4], [7.6, .4], [8.2, .9], [10.8, .9], [11.6, 1.5], [12.4, 1.4], [12.75, .8], [12.75, -1.2], [12.3, -1.7], [11, -1.7]];
  for (const s of [-1, 1]) { const c = mesh(turn(rim), cap, 0, s * H / 2, 0); if (s < 0) c.rotation.x = Math.PI; can.add(c) }
  can.add(mesh(turn([[0, 6.4], [2, 6.4], [2, 5.9], [4.9, 5.9], [5.4, 5.4], [5.4, 0], [0, 0]]), plastic, 0, H / 2 + .3, 0), mesh(turn([[0, .8], [5, .8], [5.3, .4], [5.3, -.6], [4.4, -1], [4, -.6], [0, -.6]]), plastic, 0, -H / 2 - .9, 0));
  // the lip the film leaves by
  const lip = mesh(new THREE.BoxGeometry(6, H - 1.2, 2.6), S({ color: 0xc98a18, roughness: .4, metalness: .15, envMapIntensity: .5 }), R - .6, 0, -3.2), mouth = mesh(new THREE.BoxGeometry(.5, H - 2.4, 1.2), felt, R + 2.3, 0, -3.2); can.add(lip, mouth);
  const film = mesh(leader(LEN, x => 5 * Math.sin(x / LEN * 2.5) - 7 * (x / LEN) ** 2.4), S({ color: 0x5d4438, roughness: .3, metalness: 0, envMapIntensity: .55, side: THREE.DoubleSide }), R + 1.4, 0, -3.2); can.add(film);
  const o = lying(body, LEN + 27, 45, 25, { pitch: -22, yaw: 14, roll: 9 }); stage.solid(o.root); return o;
}
