// Loose pieces that slide out from between the closed covers on hover. Book coords (mm), as in binder.js.
// Everything is a pure function of the value given to set(h): 0 = all inside and hidden, 1 = all peeking out.
import { THREE, clamp, mix, rng, canvasTex, FONT } from './kit.js';
import { paintPiece, paperColor } from './binder-pages.js';

const PX = 5.47, PI = Math.PI;
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return [c, c.getContext('2d')] };

/** A scrap torn out of a squared notebook. */
function torn(w, h, lines, seed) {
  const P = PX, pad = 7, r = rng(seed), [c, g] = canvas((w + 2 * pad) * P, (h + 2 * pad) * P), W = w * P, H = h * P;
  g.translate(c.width / 2, c.height / 2); g.beginPath(); g.moveTo(-W / 2, -H / 2);
  [[W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2], [-W / 2, -H / 2]].reduce((a, b) => { const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 14); for (let k = 1; k <= n; k++) { const j = k < n ? (r() - .5) * 2.4 * P : 0, t = k / n; g.lineTo(mix(a[0], b[0], t) + (a[0] === b[0] ? j : 0), mix(a[1], b[1], t) + (a[1] === b[1] ? j : 0)) } return b }, [-W / 2, -H / 2]);
  g.shadowColor = 'rgba(30,20,10,.34)'; g.shadowBlur = 1.5 * P; g.shadowOffsetY = 1.1 * P; g.fillStyle = paperColor('grid'); g.fill(); g.shadowColor = 'transparent'; g.save(); g.clip();
  g.strokeStyle = 'rgba(80,110,140,.3)'; g.lineWidth = 1.6; g.beginPath(); for (let x = -W / 2 + 4 * P; x < W / 2; x += 7 * P) { g.moveTo(x, -H / 2); g.lineTo(x, H / 2) } for (let y = -H / 2 + 4 * P; y < H / 2; y += 7 * P) { g.moveTo(-W / 2, y); g.lineTo(W / 2, y) } g.stroke(); g.restore();
  g.fillStyle = '#1b1a18'; g.textAlign = 'center'; g.font = `700 ${9.6 * P}px ${FONT}`; lines.forEach((t, k) => g.fillText(t, 0, -H / 2 + (13 + k * 12) * P));
  return { canvas: c, w: c.width / P, h: c.height / P };
}

/** Stick a second piece (tape, a word) on a painted one. (x, y) in mm from its centre, y down. */
function stuck(a, it, x, y, deg, seed) {
  const t = paintPiece(it, seed), g = a.canvas.getContext('2d');
  g.save(); g.setTransform(1, 0, 0, 1, a.canvas.width / 2 + x * PX, a.canvas.height / 2 + y * PX); g.rotate(deg * PI / 180); g.drawImage(t.canvas, -t.canvas.width / 2, -t.canvas.height / 2); g.restore();
  return a;
}

// paint: the piece. from → to: centre in book coords, inside the covers → peeking out (via = bend of the path). r: turn in degrees, anticlockwise.
// at: the hover value at which it starts to move. curl: how far the free end comes up, mm. Later in the list = higher in the stack.
const tape = (w) => ({ k: 'tape', w, h: w * .34 });
const PIECES = [
  // Outfiters sticker
  { paint: () => paintPiece({ k: 'sticker', img: 'o-circle', w: 76 }, 3), from: [152, 36], via: [205, 30], to: [247, 32], r: [14, -9], at: .2, curl: 7 },
  // Halatia print
  { paint: () => stuck(paintPiece({ k: 'photo', img: 'h-cover', w: 100, m: 3.5 }, 5), tape(30), 40, -25, 38, 7), from: [142, 84], via: [205, 86], to: [248, 104], r: [-6, 8], at: .08, curl: 9 },
  // B1NBAGS polaroid
  { paint: () => stuck(stuck(paintPiece({ k: 'photo', img: 'b-jacket', w: 74, m: 3.5, polaroid: ' ' }, 9), tape(28), 2, -41, -5, 10), { k: 'sticker', img: 'b-word', w: 56 }, 9, 34, -3, 11), from: [152, -90], via: [205, -92], to: [237, -108], r: [3, -12], at: .28, curl: 8 },
  // Ruinarktefact mascot sticker
  { paint: () => paintPiece({ k: 'sticker', img: 'r-mascot', w: 72 }, 13), from: [150, -34], via: [205, -26], to: [245, -36], r: [9, -7], at: .15, curl: 11 },
  // torn scrap, out of the top
  { paint: () => torn(72, 58, ['Sell the', 'creative life.'], 17), from: [168, 100], via: [170, 130], to: [180, 146], r: [2, -6], at: .34, curl: 5 },
  // Halatia paint chip, out of the bottom
  { paint: () => paintPiece({ k: 'chip', c: '#f4592f', label: '#F4592F', w: 36, h: 48 }, 19), from: [156, -108], via: [158, -135], to: [166, -149], r: [-3, 9], at: .4, curl: 4 }
];
const SPAN = .58;                                              // share of the hover one piece needs for its way out

export function createHover(book, { reduced, cw, ch }) {
  let parts = null;
  const grid = (map, order) => {
    const g = new THREE.PlaneGeometry(1, 1, 14, 14); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }));
    m.renderOrder = order; m.frustumCulled = false; m.visible = false; book.add(m); return m;
  };
  const tex = c => { const t = canvasTex(c.width, c.height, g => g.drawImage(c, 0, 0)); return t };
  const build = () => parts ||= PIECES.map((p, i) => {
    const a = p.paint(), M = 8, [sc, sg] = canvas((a.w + 2 * M) * PX / 3, (a.h + 2 * M) * PX / 3);   // M mm more all round: room for the blur
    sg.shadowColor = 'rgba(25,18,10,.42)'; sg.shadowBlur = 1.5 * PX; sg.shadowOffsetX = 4000; sg.drawImage(a.canvas, M * PX / 3 - 4000, M * PX / 3, a.canvas.width / 3, a.canvas.height / 3);
    return { p, w: a.w, h: a.h, sw: { w: a.w + 2 * M, h: a.h + 2 * M }, z: 12.8 + i * 1.35, mesh: grid(tex(a.canvas), 31 + i * 2), shadow: grid(tex(sc), 30 + i * 2) };
  });

  /** Lay one sheet with its centre at (x, y). Flat while under the cover, the part outside curls up and is lit, the edge of the cover shades it. */
  function lay(m, P, x, y, a, z, curl, shade) {
    const geo = m.geometry, pos = geo.attributes.position, col = geo.attributes.color, uv = geo.attributes.uv, ca = Math.cos(a), sa = Math.sin(a);
    for (let i = 0; i < pos.count; i++) {
      const lx = (uv.getX(i) - .5) * P.w, ly = (uv.getY(i) - .5) * P.h, X = x + lx * ca - ly * sa, Y = y + lx * sa + ly * ca;
      const out = Math.hypot(Math.max(0, X - cw), Math.max(0, Math.abs(Y) - ch / 2)), u = out / 80;
      pos.setXYZ(i, X, Y, z + curl * u * u);
      const s = shade ? mix(.7, 1, clamp(out / 16)) - .05 * clamp(u - .5) : 1; col.setXYZ(i, s, s, s);
    }
    pos.needsUpdate = col.needsUpdate = true;
  }

  function set(h) {
    if (h <= .002 && !parts) return;
    for (const P of build()) {
      const p = P.p, x = clamp((h - p.at) / SPAN), k = reduced ? .74 : x * x * (3 - 2 * x), on = reduced ? h > .002 : x > 0;
      P.mesh.visible = P.shadow.visible = on; if (!on) continue;
      const q = i => (1 - k) ** 2 * p.from[i] + 2 * k * (1 - k) * p.via[i] + k * k * p.to[i], a = mix(p.r[0], p.r[1], k) * PI / 180, curl = p.curl * k;
      lay(P.mesh, P, q(0), q(1), a, P.z, curl, true); lay(P.shadow, P.sw, q(0) + 2.2 * k + 1, q(1) - 4 * k - 1, a, P.z - .5, curl * .5, false);
      const fade = reduced ? clamp(h) : 1; P.mesh.material.opacity = fade; P.shadow.material.opacity = .85 * fade;
    }
  }
  const idle = setTimeout(build, 600);                         // paint them in a quiet moment, so the first hover is smooth
  return { set, dispose: () => clearTimeout(idle) };
}
