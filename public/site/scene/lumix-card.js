// The SD card (mm, portrait: contacts end up, label towards +z), with the light scratches of a card in daily use.
import { THREE, roundShape, extrude, canvasTex, FONT, rng } from './kit.js';
import { V, PI, text, rubbed } from './lumix-kit.js';
const say = (g, s, x, y, size, wt = 500, fill = '#f4f4f1', align = 'center') => text(g, s, x, y, size, wt, fill, align, FONT);

export const T = 2.1, BEV = .26, EW = 23, EH = EW / 18;

export function buildCard(B, m) {
  const M = m.M, put = B.put, hole = m.hole, box = (w, h, d, r) => extrude(roundShape(w, h, Math.min(r, w / 2, h / 2)), d, Math.min(r, d / 3), 2, 4);
  const scratches = (g, w, h, r, n, dark, light) => { g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, a = r() * 7, l = w * (.03 + r() * r() * .4); g.strokeStyle = r() < .5 ? dark : light; g.lineWidth = w / 700 * (.5 + r()); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke() } };
  const marks = (seed, base) => { const t = canvasTex(512, 640, (g, w, h) => { const r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${r() * .08})`; g.beginPath(); g.ellipse(r() * w, r() * h, 10 + r() * 50, 6 + r() * 30, r() * 3, 0, 7); g.fill() } scratches(g, w, h, r, 70, 'rgba(70,70,70,.8)', 'rgba(255,255,255,.7)') }, { srgb: false }); return t };
  // ---------------- the SD card (mm, portrait: contacts end up, label towards +z) ----------------
  const card = new THREE.Group();
  const shellWear = marks(41, '#d8d8d8'); shellWear.wrapS = shellWear.wrapT = THREE.RepeatWrapping; shellWear.repeat.set(1 / 30, 1 / 40);
  const shell = M({ color: 0x232529, roughness: .44, metalness: .2, roughnessMap: shellWear, envMapIntensity: 1.1 });
  const gold = M({ color: 0xd9ad52, roughness: .28, metalness: 1 }), ivory = M({ color: 0xd8d6cf, roughness: .45 });
  {
    const s = new THREE.Shape();
    s.moveTo(-11.1, -16).lineTo(11.1, -16).quadraticCurveTo(12, -16, 12, -15.1);
    s.lineTo(12, -3.4).lineTo(11.45, -2.85).lineTo(11.45, 1.0).lineTo(12, 1.55);                              // right notch
    s.lineTo(12, 11.3).quadraticCurveTo(12, 11.8, 11.65, 12.15).lineTo(8.15, 15.65).quadraticCurveTo(7.8, 16, 7.3, 16); // cut corner
    s.lineTo(-11.2, 16).quadraticCurveTo(-12, 16, -12, 15.2);
    s.lineTo(-12, 9.6).lineTo(-11, 9.0).lineTo(-11, 1.6).lineTo(-12, 1.0);                                    // lock switch notch
    s.lineTo(-12, -15.1).quadraticCurveTo(-12, -16, -11.1, -16);
    put(extrude(s, T, BEV, 3, 8), shell);
    put(box(1.25, 3.1, 1.15, .3), ivory, [-11.35, 6.6, 0]);                                                  // the lock
    for (let i = -1; i <= 1; i++) put(box(.35, .35, 1.3, .15), ivory, [-11.95, 6.6 + i * .9, 0]);
    // thumb ridge near the contacts end, and the moulding seam around the edge
    put(box(17, .5, .3, .14), shell, [-1.6, 14.4, T / 2 + .02]);
    for (const x of [-12.0, 12.0]) put(box(.05, 11, .1, .02), hole, [x, -9.5, 0]);
    put(box(20, .1, .05, .02), hole, [0, -16.0, 0]);
    // back: nine contacts between moulded ribs
    for (let i = 0; i < 9; i++) {
      const x = 8.9 - i * 2.35 - (i > 6 ? .1 : 0), y = i === 0 ? 10.6 : i === 8 ? 10.9 : 11.7, h = i === 0 || i === 8 ? 5.4 : 6.6;
      put(box(1.75, h, .14, .06), hole, [x, y, -T / 2 + .03]); put(box(1.35, h - .5, .14, .06), gold, [x, y, -T / 2 - .02]);
      if (i < 8) put(box(.45, 7.6, .34, .15), shell, [x - 1.17, 11.6, -T / 2 - .07]);
    }
    for (let i = 0; i < 8; i++) put(box(1.5, 2.4, .12, .05), gold, [7.6 - i * 2.15, 3.6, -T / 2 - .01]);       // second row (UHS-II)
  }
  B.flush(card);
  { // label: black, a red band above the end that stays outside the slot
    const W0 = 22.4, H0 = 27.6, k = 46, t = canvasTex(Math.round(W0 * k), Math.round(H0 * k), (g, w, h) => {
      g.fillStyle = '#0c0c0d'; g.beginPath(); g.roundRect(0, 0, w, h, k * .7); g.fill();
      const x = k * 1.8, r = w - k * 1.8, t = (s, y, px, wt = 400, c = '#f4f4f1', a = 'left') => say(g, s, a === 'left' ? x : r, y * k, px * k, wt, c, a);
      // class marks
      t('SDXC  UHS-II', 2.2, 1.25, 600); t('300 MB/s', 2.2, 1.1, 400, '#b9b9b6', 'right');
      g.strokeStyle = '#f4f4f1'; g.lineWidth = k * .16; g.beginPath(); g.arc(x + k * .95, 4.7 * k, k * .9, .55, PI * 2 - .55); g.stroke(); say(g, '10', x + k * 1.05, 4.75 * k, k * .9, 600);
      g.beginPath(); g.moveTo(x + k * 2.5, 3.8 * k); g.lineTo(x + k * 2.5, 4.9 * k); g.arc(x + k * 3.4, 4.9 * k, k * .9, PI, 0, true); g.lineTo(x + k * 4.3, 3.8 * k); g.stroke(); say(g, '3', x + k * 3.4, 4.7 * k, k * .95, 700);
      t('V90', 4.75, 2.2, 700, '#f4f4f1', 'right');
      // capacity and title
      t('256', 9.7, 6.1, 700, '#ee3540'); g.font = `700 ${6.1 * k}px ${FONT}`; const n = g.measureText('256').width; say(g, 'GB', x + n + k * .45, 10.75 * k, 2.3 * k, 600, '#ee3540', 'left');
      t('Video', 16.4, 6.8, 700);
      g.fillStyle = '#c3121f'; g.fillRect(0, 20.6 * k, w, 5 * k);
      t('Remi Karlin', 23.15, 2.75, 600, '#fff');
      const rn = rng(77); rubbed(g, w, h, rn, .12); g.globalCompositeOperation = 'source-atop'; scratches(g, w, h, rn, 22, 'rgba(0,0,0,.5)', 'rgba(255,255,255,.16)'); g.globalCompositeOperation = 'source-over';
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W0, H0), M({ map: t, alphaTest: .5, roughness: .55, roughnessMap: marks(43, '#e6e6e6'), envMapIntensity: .55, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(0, -15.74 + H0 / 2, T / 2 + .012); card.add(m);
  }
  // the end that stays outside the slot: its own print, sized to the strip the page asks for
  const endTex = canvasTex(2048, Math.round(2048 / 18), (g, w, h) => {
    say(g, 'Video', w * .32, h * .53, h * .86, 600); say(g, 'Eject', w * .68, h * .53, h * .86, 400, '#c9c9c5');
    g.fillStyle = '#e0222a'; g.fillRect(w * .5 - h * .36, h * .34, h * .72, h * .32);
  });
  const endPrint = new THREE.Mesh(new THREE.PlaneGeometry(EW, EH), M({ map: endTex, transparent: true, depthWrite: false, roughness: .5, envMapIntensity: .6, polygonOffset: true, polygonOffsetFactor: -4 })); endPrint.position.set(0, -15, T / 2 + .03); card.add(endPrint);

  return { card, endPrint };
}
