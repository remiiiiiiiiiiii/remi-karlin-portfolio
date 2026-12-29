// Page artwork for the binder: the paper, every taped or stuck piece, and the nine spreads. Units are mm, origin top left of a page.
import { rng, loadImage, FONT } from './kit.js';

export const PW = 190, PH = 274, PX = 5.47;           // page size and canvas px per mm (1500 px long side)
export const MONO = 'ui-monospace, Menlo, monospace';
const ALL = [
  { id: 'halatia', name: 'HALATIA', tab: '#f4592f', ink: '#161616' },
  { id: 'the-outfiters', name: 'OUTFITERS', tab: '#224530', ink: '#fff2c5' },
  { id: 'b1nbags', name: 'B1NBAGS', tab: '#a9c3e4', ink: '#111c33' },
  { id: 'ruinarktefact', name: 'RUINARKTEFACT', tab: '#c6281c', ink: '#fff' }
];
// Case studies added with the portfolio's add tool: one plain spread each, from window.BOOK. Work that is hidden leaves the book.
const MORE = globalThis.BOOK || [], shown = p => !globalThis.PROJECTS || globalThis.PROJECTS.some(x => x.id === p.id);
export const PROJECTS = [...ALL.filter(shown), ...MORE];

const FILES = 'h-cover h-water h-halo h-film h-mood h-story h-mono h-word h-oval o-oval o-circle o-star o-flag o-cap o-phones o-street o-mood b-jeans b-jacket b-hood b-hoodie b-back b-tee b-look b-print b-guitar b-films b-koi b-word r-mascot r-3d r-vrk r-letters r-mascots r-draw r-fire r-bts r-board r-scene'.split(' ');
const IMG = {};
export const loadArt = base => Promise.all(FILES.map(async n => { IMG[n] = await loadImage(base ? `${base}b/${n}.webp` : new URL(`../b/${n}.webp`, import.meta.url).href).catch(() => null) }).concat(MORE.flatMap(p => p.pics).map(async q => { IMG[q.src] = await loadImage(base ? base + q.src : new URL('../' + q.src, import.meta.url).href).catch(() => null) })));

// ---- pieces. (x, y) = centre on the page, w = width, r = degrees clockwise, z = layer ----
const photo = (img, x, y, w, r = 0, o = {}) => ({ k: 'photo', img, x, y, w, r, z: 2, m: 3, ...o });
const sticker = (img, x, y, w, r = 0, o = {}) => ({ k: 'sticker', img, x, y, w, r, z: 7, ...o });
const note = (lines, x, y, w, r = 0, o = {}) => ({ k: 'note', lines, x, y, w, r, z: 5, ...o });
const tape = (x, y, w, r = 0, o = {}) => ({ k: 'tape', x, y, w, h: w * .34, r, z: 9, ...o });
const chip = (c, label, x, y, r = 0, o = {}) => ({ k: 'chip', c, label, x, y, w: 27, h: 36, r, z: 5, ...o });
const ticket = (a, b, x, y, r = 0, o = {}) => ({ k: 'ticket', a, b, x, y, w: 36, h: 84, r, z: 6, ...o });
const swatch = (x, y, w, h, r = 0, o = {}) => ({ k: 'denim', x, y, w, h, r, z: 4, ...o });
const card = (x, y, w, h, c, r = 0, o = {}) => ({ k: 'card', x, y, w, h, c, r, z: 3, ...o });
export const clip = (x, y = 0, r = 0) => ({ k: 'clip', x, y, r });
export const paperclip = (x, y, r = 0) => ({ k: 'paperclip', x, y, r });

const big = (t, size = 9, o = {}) => ({ t, size, weight: 700, ...o }), body = (t, o = {}) => ({ t, size: 4.1, mono: true, ...o }), gap = h => ({ t: '', size: h });
const H = ALL[0], O = ALL[1], B = ALL[2], R = ALL[3];

const MADE = [
  { p: H, left: { paper: 'grid', items: [
    photo('h-cover', 98, 68, 168, -1.6, { m: 4 }), tape(20, 24, 34, -38), tape(175, 112, 34, -34),
    note([big('Halatia Paris', 11), body('eau de parfum'), gap(3), body('I came up with the name and did all the art direction. Friends led product and business.'), gap(3), body('It never reached production.')], 64, 194, 96, 1.2, { c: '#fffdf8', staple: true, z: 3 }),
    sticker('h-mono', 150, 177, 42, 7), sticker('h-word', 118, 243, 100, -4), clip(52, 2, -3), swatch(20, 244, 30, 52, 9, { c: '#f4592f', z: 2 })
  ] }, right: { paper: 'pink', items: [
    photo('h-halo', 112, 90, 122, 2.2, { m: 4 }), tape(112, 16, 44, 3),
    photo('h-water', 48, 190, 68, -5, { z: 3 }), tape(48, 144, 30, -8),
    note([big('halation', 10), body('light spreading beyond its proper boundaries'), gap(2), body('the metaphor behind the name')], 132, 186, 82, -2, { c: '#fff', holes: true }),
    sticker('h-oval', 122, 238, 108, 3), paperclip(166, 164, -12)
  ] } },
  { p: H, left: { paper: 'kraft', items: [
    photo('h-mood', 94, 62, 166, 1.4), tape(16, 20, 32, -40), tape(172, 22, 32, 40),
    chip('#f4592f', '#F4592F', 33, 134, -3), chip('#f0872b', '#F0872B', 63, 137, 2), chip('#161616', '#161616', 93, 133, -1), chip('#fdfaf6', '#FDFAF6', 123, 136, 3), chip('#2a6c4a', '#2A6C4A', 153, 133, -2), chip('#0b3fb7', '#0B3FB7', 63, 176, 4, { z: 4 }),
    note([big('Helvetica Now', 11, { c: '#e6501f' }), body('headers'), gap(4), { t: 'Migra', size: 12, serif: true }, body('subheaders and paragraphs')], 122, 214, 98, -2.4, { c: '#fffdf8', staple: true }),
    swatch(40, 258, 46, 50, -7, { c: '#e96a22' })
  ] }, right: { paper: 'grid', items: [
    photo('h-film', 92, 66, 168, -2), tape(92, 16, 46, -2),
    photo('h-story', 76, 154, 122, 2.6, { z: 3 }), paperclip(124, 118, 8),
    note([big('Orange', 13, { c: '#e6501f' }), body('optimism, confidence, warmth and energy'), gap(2), body('with a vintage film look drawn from Paris')], 68, 230, 100, -1.5, { c: '#fff' }),
    ticket('HALATIA', 'PARIS · 2025', 158, 208, 5), clip(150, 0, 4)
  ] } },
  { p: O, left: { paper: 'grid', items: [
    photo('o-street', 106, 176, 132, 2.4), tape(52, 134, 30, -30), tape(162, 217, 30, -36),
    sticker('o-oval', 94, 68, 164, -5),
    note([body('Vietnamese streetwear for European buyers.'), gap(2), body('Started with friends. I came up with the name and did all the art direction.'), gap(2), big('It never took off.', 8)], 62, 236, 100, -2, { c: '#fff2c5', staple: true }),
    clip(148, 0, 3)
  ] }, right: { paper: 'blue', items: [
    photo('o-mood', 98, 104, 164, -1.4, { m: 4 }), tape(98, 30, 52, 1.5),
    note([big('Mood board', 10), body('the style and lifestyle the brand was meant to stand for, built to frame the Vietnamese labels it would sell')], 104, 212, 118, 1.8, { c: '#fff', holes: true }),
    sticker('o-flag', 32, 168, 42, -8), ticket('THE OUTFITERS', 'ART DIRECTION', 172, 206, -6), paperclip(70, 185, -20)
  ] } },
  { p: O, left: { paper: 'pink', items: [
    sticker('o-circle', 66, 64, 100, -8), sticker('o-cap', 128, 138, 96, 9), sticker('o-star', 46, 176, 58, -12, { z: 8 }),
    note([big('asterisk', 11), body('/ˈast(ə)rɪsk/'), gap(3), body('the star in the middle of the name, and the mark on its own')], 108, 229, 108, -1.6, { c: '#fef9f6', staple: true }),
    swatch(174, 34, 34, 46, 11, { c: '#c6392b' })
  ] }, right: { paper: 'kraft', items: [
    photo('o-phones', 92, 72, 166, 1.8, { m: 4 }), tape(20, 30, 32, -34), tape(166, 28, 32, 36),
    note([body('idea: a new profile picture for every client, holding one of their products')], 118, 138, 96, -3, { c: '#fff', z: 6 }),
    chip('#c6392b', '#C6392B', 34, 190, -4), chip('#fff2c5', '#FFF2C5', 64, 193, 1), chip('#224530', '#224530', 94, 189, -2), chip('#eb2410', '#EB2410', 124, 192, 3), chip('#000000', '#000000', 154, 188, -1),
    note([big('Helvetica Now', 9), body('headers'), gap(2), { t: 'Migra', size: 10, serif: true }, body('paragraphs')], 74, 242, 86, 2, { c: '#fef9f6' })
  ] } },
  { p: B, left: { paper: 'grid', items: [
    photo('b-jeans', 92, 100, 156, -2.4, { m: 4, polaroid: 'screen-printed by hand' }), tape(92, 14, 48, 4),
    swatch(154, 248, 56, 62, 8), sticker('b-word', 80, 208, 122, -5),
    note([body('A label I started in Hong Kong in 2023: reworked vintage and second-hand jeans, jackets, hoodies and t-shirts.')], 62, 243, 98, 1.6, { c: '#fff', staple: true }),
    clip(42, 0, -4)
  ] }, right: { paper: 'kraft', items: [
    sticker('b-koi', 80, 82, 132, -3),
    note([body('the prints come from patterns of mythical creatures on old Hong Kong dollar bills')], 138, 148, 84, 2.4, { c: '#fffdf8', holes: true }),
    photo('b-jacket', 58, 206, 90, -4, { polaroid: 'jacket, back' }), tape(58, 156, 30, -6),
    photo('b-hood', 143, 214, 80, 5, { z: 3, polaroid: 'hood' }), paperclip(146, 166, 6)
  ] } },
  { p: B, left: { paper: 'blue', items: [
    photo('b-print', 98, 78, 170, 1.8, { m: 4 }), tape(16, 34, 34, -42), tape(178, 122, 34, -38),
    photo('b-tee', 58, 190, 92, -5, { polaroid: 't-shirt' }),
    note([big('Screen printing', 8), body('water-based paint, pushed through the screen by hand, then cured so it stays on the fabric')], 135, 204, 86, 2.5, { c: '#fff', staple: true }),
    swatch(150, 258, 48, 40, -9, { c: '#35507a' })
  ] }, right: { paper: 'grid', items: [
    photo('b-guitar', 94, 82, 168, -1.4, { m: 4 }), tape(94, 22, 48, -3), clip(160, 2, 5),
    photo('b-look', 62, 198, 82, 3.6, { polaroid: 'the lifestyle' }), tape(64, 140, 30, 8),
    note([big('Sell the creative life, not the product.', 8.5)], 144, 190, 74, -3, { c: '#fff2c5' }),
    ticket('B1NBAGS', 'HONG KONG 23–25', 154, 244, 82)
  ] } },
  { p: B, left: { paper: 'pink', items: [
    photo('b-films', 76, 104, 128, -2, { m: 4 }), tape(76, 36, 46, 2),
    note([big('Films', 11), body('shot on a Lumix S5II'), body('graded in DaVinci Resolve with film emulation')], 138, 204, 86, 3, { c: '#fff', holes: true, z: 6 }),
    sticker('b-word', 74, 236, 92, -7), paperclip(160, 176, 14)
  ] }, right: { paper: 'grid', items: [
    photo('b-hoodie', 96, 92, 150, 2.4, { m: 4, polaroid: 'hoodie' }), tape(30, 22, 34, -40), tape(166, 28, 34, 40),
    photo('b-back', 60, 208, 80, -6, { z: 3 }), tape(58, 167, 30, -4),
    note([body('paused in 2024 for university, restarted in 2025, on pause again for now')], 140, 222, 76, -2, { c: '#fffdf8', staple: true }),
    swatch(176, 160, 34, 52, 6)
  ] } },
  { p: R, left: { paper: 'grid', items: [
    sticker('r-mascot', 100, 102, 158, -4),
    note([big('Ruinarktefact', 10), body('a year-long BDE campaign at ESSEC, 2024/25'), gap(2), body('my role: lead on film and creative production')], 72, 216, 112, -1.4, { c: '#fff', staple: true }),
    photo('r-letters', 116, 250, 112, 2, { z: 4 }), tape(172, 243, 28, 74), clip(38, 0, -5)
  ] }, right: { paper: 'kraft', items: [
    sticker('r-3d', 96, 44, 164, 3), sticker('r-vrk', 94, 100, 156, -3),
    photo('r-draw', 58, 182, 84, -4, { polaroid: 'first in Procreate' }), tape(58, 132, 30, -5),
    photo('r-mascots', 137, 195, 38, 3, { m: 2 }), tape(137, 134, 28, 5),
    note([body('mascot and lettering, made with teammates')], 70, 249, 98, 2, { c: '#fffdf8' }), paperclip(92, 141, 10)
  ] } },
  { p: R, left: { paper: 'blue', items: [
    photo('r-fire', 96, 62, 172, -1.6, { m: 3 }), tape(18, 22, 32, -40), tape(176, 100, 32, -40),
    photo('r-bts', 108, 150, 134, 3, { z: 3, polaroid: 'on set' }), paperclip(62, 118, -12),
    note([big('Declaration film', 9), body('20 minutes. I shot and edited the campaign films: this one, rap videos, event aftermovies and teasers.')], 70, 228, 112, -2, { c: '#fff', holes: true }),
    ticket('DECLARATION', 'FILM · CERGY', 166, 227, 4)
  ] }, right: { paper: 'grid', items: [
    photo('r-board', 94, 66, 170, 1.6, { m: 3 }), tape(94, 26, 46, -2), clip(34, 6, -6),
    photo('r-scene', 84, 156, 138, -2.6, { z: 3 }), tape(22, 126, 30, -42),
    note([big('Five large school events', 8), body('two teams of 35, thousands of students')], 118, 222, 112, 1.6, { c: '#fff2c5', staple: true }),
    sticker('r-mascot', 38, 240, 48, -9)
  ] } }
];
/** A plain spread for a case study whose pages nobody has composed yet: the cover and a note, then up to three more pictures. */
function plain(p, k) {
  const fit = (q, x, y, w, h, r, o) => photo(q.src, x, y, Math.min(w, h * q.ar), r, o), [a, b, c, d] = p.pics, papers = [['grid', 'kraft'], ['blue', 'grid']][k % 2];
  const words = [note([big(p.title, 11), body(p.about)], 74, 214, 112, -1.6, { c: '#fff', staple: true, z: 6 }), clip(150, 0, 3)];
  const label = ticket(p.name, p.foot.toUpperCase(), 160, 214, 5), roles = note(p.roles ? [big(p.roles, 8), body(p.foot)] : [big(p.foot, 8)], 70, b ? 236 : 120, 104, 1.8, { c: '#fffdf8', holes: true, z: 6 });
  return { p, left: { paper: papers[0], items: [fit(a, 95, 92, 162, 138, -1.6, { m: 4 }), tape(95, 18, 46, 3), ...words] },
    right: { paper: papers[1], items: [...b ? [fit(b, 96, 78, 160, 112, 1.8, { m: 4 }), tape(96, 20, 44, -3)] : [], ...c ? [fit(c, 62, 174, 88, 76, -4, { z: 3 }), tape(62, 136, 28, -6)] : [], ...d ? [fit(d, 140, 172, 70, 70, 4)] : [], ...d ? [] : [label], roles, ...c ? [paperclip(118, 208, 8)] : []] } };
}
export const SPREADS = [...MADE.filter(s => shown(s.p)), ...MORE.map(plain)];
/** Tabs down the side of the book: four sit 58 mm apart, more of them move closer. */
export const TABY = k => 36 + k * Math.min(58, 202 / Math.max(1, PROJECTS.length - 1));

// ---- painting ----
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return [c, c.getContext('2d')] };
let GRAIN;
function grain(g, w, h, a) {
  if (!GRAIN) { const [c, x] = canvas(256, 256), r = rng(11), d = x.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = r() < .5 ? 0 : 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = r() * 26 } x.putImageData(d, 0, 0); GRAIN = c }
  g.save(); g.globalAlpha = a; g.fillStyle = g.createPattern(GRAIN, 'repeat'); g.fillRect(0, 0, w, h); g.restore();
}
const PAPER = { grid: ['#f4f2ed', 'rgba(80,110,140,.17)'], blue: ['#d3dfe9', 'rgba(255,255,255,.65)'], pink: ['#f1d8da', 'rgba(255,255,255,.55)'], kraft: ['#c2a47b', null] };
export const paperColor = k => PAPER[k][0];

/** The printed sheet itself. side -1 = left page (rings on its right), 1 = right page. */
export function paintPage(spread, i, side) {
  const P = PX, [c, g] = canvas(PW * P, PH * P), def = side < 0 ? spread.left : spread.right, [bg, line] = PAPER[def.paper], r = rng(i * 7 + side + 3);
  g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
  if (line) { g.strokeStyle = line; g.lineWidth = 1.4; const step = 7 * P; g.beginPath(); for (let x = step / 2; x < c.width; x += step) { g.moveTo(x, 0); g.lineTo(x, c.height) } for (let y = step / 2; y < c.height; y += step) { g.moveTo(0, y); g.lineTo(c.width, y) } g.stroke() }
  if (def.paper === 'kraft') for (let k = 0; k < 2600; k++) { g.fillStyle = r() < .5 ? 'rgba(80,55,25,.22)' : 'rgba(255,240,210,.25)'; g.fillRect(r() * c.width, r() * c.height, 1 + r() * 6, 1 + r() * 1.5) }
  grain(g, c.width, c.height, .5);
  const inner = side < 0 ? c.width : 0, dir = side < 0 ? -1 : 1;
  const sh = g.createLinearGradient(inner, 0, inner + dir * 24 * P, 0); sh.addColorStop(0, 'rgba(40,30,20,.22)'); sh.addColorStop(.35, 'rgba(40,30,20,.07)'); sh.addColorStop(1, 'rgba(40,30,20,0)'); g.fillStyle = sh; g.fillRect(0, 0, c.width, c.height);
  for (const y of RING_Y) { const hx = inner + dir * 4.6 * P, hy = y * P; g.fillStyle = '#3a3936'; g.beginPath(); g.arc(hx, hy, 2.3 * P, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(hx, hy + 1.5, 2.45 * P, .2, 2.9); g.stroke() }
  g.fillStyle = 'rgba(30,28,26,.62)'; g.font = `${3.3 * P}px ${MONO}`; g.textBaseline = 'alphabetic'; g.textAlign = side < 0 ? 'left' : 'right';
  g.fillText(side < 0 ? `ART DIRECTION  ${String(i * 2 + 1).padStart(2, '0')}` : `${spread.p.name}  ${String(i * 2 + 2).padStart(2, '0')}`, side < 0 ? 9 * P : c.width - 9 * P, c.height - 6 * P);
  wear(g, c.width, c.height, side, rng(i * 31 + side * 5 + 9));
  return c;
}
/** A year in a bag: edges gone a little brown and not quite straight, a thumb mark, one corner folded over. */
function wear(g, w, h, side, r) {
  const P = PX, out = side < 0 ? 0 : w, dir = side < 0 ? 1 : -1;
  for (const [x0, y0, x1, y1] of [[out, 0, out + dir * 7 * P, 0], [0, 0, 0, 5 * P], [0, h, 0, h - 5 * P]]) { const l = g.createLinearGradient(x0, y0, x1, y1); l.addColorStop(0, 'rgba(120,88,40,.17)'); l.addColorStop(1, 'rgba(120,88,40,0)'); g.fillStyle = l; g.fillRect(0, 0, w, h) }
  const tx = out + dir * (9 + r() * 8) * P, ty = h * (.66 + r() * .24), t = g.createRadialGradient(tx, ty, 0, tx, ty, 15 * P); t.addColorStop(0, 'rgba(90,66,40,.09)'); t.addColorStop(.6, 'rgba(90,66,40,.045)'); t.addColorStop(1, 'rgba(90,66,40,0)'); g.fillStyle = t; g.fillRect(0, 0, w, h);
  // the free edge, nicked here and there
  g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000';
  for (let y = 0; y < h;) { const n = (2 + r() * 9) * P, d = r() < .12 ? (.6 + r() * .8) * P : r() * .4 * P; g.beginPath(); g.moveTo(out, y); g.lineTo(out + dir * d, y + n * r()); g.lineTo(out, y + n); g.fill(); y += n }
  // the folded corner
  const top = r() < .5, cy = top ? 0 : h, v = top ? 1 : -1, a = (6 + r() * 5) * P, b = a * (.65 + r() * .5), tri = (p, q, s) => { g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.lineTo(...s); g.closePath(); g.fill() };
  tri([out, cy], [out + dir * a, cy], [out, cy + v * b]); g.restore();
  g.save(); g.shadowColor = 'rgba(50,35,15,.34)'; g.shadowBlur = 1.6 * P; g.fillStyle = 'rgba(236,228,210,.96)';
  const k = 2 * a * b / (a * a + b * b); tri([out + dir * a, cy], [out, cy + v * b], [out + dir * k * b * .96, cy + v * k * a * .96]); g.restore();
}
export const RING_Y = [40, 62, 84, 190, 212, 234];

function wrap(g, text, max) { const out = []; let l = ''; for (const w of text.split(' ')) { const t = l ? l + ' ' + w : w; if (g.measureText(t).width > max && l) { out.push(l); l = w } else l = t } out.push(l); return out }
const fontOf = (l, P) => l.mono ? `${l.size * P}px ${MONO}` : l.serif ? `italic ${l.size * P}px "Cormorant Garamond", "Times New Roman", serif` : `${l.weight || 500} ${l.size * P}px ${FONT}`;

/** A torn or cut shape path, centred. */
function ragged(g, w, h, amp, r, sides = [1, 1, 1, 1]) {
  const P = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]; g.beginPath(); g.moveTo(...P[0]);
  for (let s = 0; s < 4; s++) { const a = P[s], b = P[(s + 1) % 4], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = sides[s] ? Math.ceil(len / 9) : 1; for (let k = 1; k <= n; k++) { const t = k / n, j = k === n ? 0 : (r() - .5) * amp; g.lineTo(a[0] + (b[0] - a[0]) * t + (s % 2 ? j : 0), a[1] + (b[1] - a[1]) * t + (s % 2 ? 0 : j)) } }
  g.closePath();
}

/** One piece as a canvas. Returns { canvas, w, h } in mm including its margin; stickers also get { shadow } and their height. */
export function paintPiece(it, seed) {
  const P = PX, r = rng(seed), pad = 7;
  if (it.k === 'sticker') {
    const im = IMG[it.img], w = it.w * P, h = w * (im ? im.height / im.width : 1), e = 2.1 * P, p = pad * P, [c, g] = canvas(w + 2 * p, h + 2 * p);
    const [sil, s] = canvas(w, h); if (im) s.drawImage(im, 0, 0, w, h); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#fff'; s.fillRect(0, 0, w, h);
    for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; g.drawImage(sil, p + Math.cos(a) * e, p + Math.sin(a) * e) }
    g.drawImage(sil, p, p); if (im) g.drawImage(im, p, p, w, h);
    const [sc, sg] = canvas(c.width / 3, c.height / 3); sg.shadowColor = 'rgba(25,18,10,.55)'; sg.shadowBlur = 1.5 * P; sg.shadowOffsetX = 4000; sg.drawImage(c, -4000, 0, sc.width, sc.height);
    return { canvas: c, shadow: sc, w: c.width / P, h: c.height / P };
  }
  const im = it.img && IMG[it.img]; let w = it.w, h = it.h;
  const lines = [];
  if (it.k === 'photo') { const m = it.m ?? 3, iw = w - 2 * m; h = iw * (im ? im.height / im.width : .7) + 2 * m + (it.polaroid ? 11 : 0) }
  if (it.k === 'note') { const [, mg] = canvas(2, 2); let y = 7; for (const l of it.lines) { if (!l.t) { y += l.size; continue } mg.font = fontOf(l, P); for (const t of wrap(mg, l.t, (w - (it.holes ? 16 : 12)) * P)) { lines.push({ ...l, t, y: y + l.size * .82 }); y += l.size * 1.34 } } h = y + 5 }
  const [c, g] = canvas((w + 2 * pad) * P, (h + 2 * pad) * P); g.translate(c.width / 2, c.height / 2);
  const W = w * P, Hh = h * P, shadow = (a = .34, b = 1.5) => { g.shadowColor = `rgba(30,20,10,${a})`; g.shadowBlur = b * P; g.shadowOffsetX = .5 * P; g.shadowOffsetY = 1.1 * P }, flat = () => { g.shadowColor = 'transparent' };
  const staple = () => { g.save(); g.translate(0, -Hh / 2 + 3.4 * P); g.rotate((r() - .5) * .2); g.lineCap = 'round'; g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.3 * P; g.beginPath(); g.moveTo(-5.5 * P, .5 * P); g.lineTo(5.5 * P, .5 * P); g.stroke(); g.strokeStyle = '#b9bbbd'; g.lineWidth = 1 * P; g.beginPath(); g.moveTo(-5.5 * P, 0); g.lineTo(5.5 * P, 0); g.stroke(); g.restore() };

  if (it.k === 'photo') {
    const m = (it.m ?? 3) * P, iw = W - 2 * m, ih = Hh - 2 * m - (it.polaroid ? 11 * P : 0);
    shadow(); g.fillStyle = '#fbfaf7'; g.fillRect(-W / 2, -Hh / 2, W, Hh); flat();
    if (im) g.drawImage(im, -W / 2 + m, -Hh / 2 + m, iw, ih);
    const gl = g.createLinearGradient(-W / 2, -Hh / 2, W / 2, Hh / 2); gl.addColorStop(.3, 'rgba(255,255,255,0)'); gl.addColorStop(.5, 'rgba(255,255,255,.07)'); gl.addColorStop(.72, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.fillRect(-W / 2, -Hh / 2, W, Hh);
    if (it.polaroid) { g.fillStyle = '#222'; g.font = `${4 * P}px ${MONO}`; g.textAlign = 'center'; g.fillText(it.polaroid, 0, Hh / 2 - m - 2.6 * P) }
  } else if (it.k === 'note') {
    shadow(); g.fillStyle = it.c || '#fff'; ragged(g, W, Hh, 1.1 * P, r, [0, 0, 1, 0]); g.fill(); flat();
    g.save(); g.clip(); grain(g.canvas.getContext('2d'), 0, 0, 0); g.restore();
    if (it.holes) for (const y of [-.28, .28]) { g.fillStyle = 'rgba(70,60,50,.45)'; g.beginPath(); g.arc(-W / 2 + 4.6 * P, Hh * y, 1.8 * P, 0, 7); g.fill() }
    g.textAlign = 'left'; g.textBaseline = 'alphabetic';
    for (const l of lines) { g.font = fontOf(l, P); g.fillStyle = l.c || '#1b1a18'; g.fillText(l.t, -W / 2 + (it.holes ? 10 : 6) * P, -Hh / 2 + l.y * P) }
    if (it.staple) staple();
  } else if (it.k === 'tape') {
    g.globalAlpha = 1; shadow(.16, .8); const silver = seed % 3 === 0;
    g.fillStyle = silver ? 'rgba(170,168,160,.93)' : 'rgba(221,196,128,.7)'; ragged(g, W, Hh, 2.6 * P, r, [0, 1, 0, 1]); g.fill(); flat(); g.save(); g.clip();
    for (let k = 0; k < (silver ? 46 : 18); k++) { const y = -Hh / 2 + r() * Hh; g.strokeStyle = r() < .5 ? 'rgba(255,255,255,.28)' : 'rgba(60,60,60,.14)'; g.lineWidth = .5 + r() * 2.4; g.beginPath(); g.moveTo(-W / 2, y); g.lineTo(W / 2, y + (r() - .5) * 8); g.stroke() }
    // handled: a few dull patches, and the glue gone amber at one end
    for (let k = 0; k < 16; k++) { g.fillStyle = `rgba(120,86,30,${.06 + r() * .1})`; g.beginPath(); g.ellipse((r() - .5) * W, (r() - .5) * Hh, (.3 + r() * 1.6) * P, (.3 + r()) * P, r() * 3, 0, 7); g.fill() }
    const am = g.createLinearGradient(-W / 2, 0, W / 2, 0); am.addColorStop(0, 'rgba(160,110,20,.2)'); am.addColorStop(.35, 'rgba(160,110,20,0)'); g.fillStyle = am; g.fillRect(-W / 2, -Hh / 2, W, Hh);
    g.restore();
  } else if (it.k === 'chip') {
    shadow(); g.fillStyle = '#fbfaf7'; g.fillRect(-W / 2, -Hh / 2, W, Hh); flat(); g.fillStyle = it.c; g.fillRect(-W / 2 + 1.6 * P, -Hh / 2 + 1.6 * P, W - 3.2 * P, Hh - 11 * P);
    g.fillStyle = '#222'; g.textAlign = 'left'; g.font = `${3.3 * P}px ${MONO}`; g.fillText(it.label, -W / 2 + 2.2 * P, Hh / 2 - 3.4 * P);
  } else if (it.k === 'card') {
    shadow(); g.fillStyle = it.c; g.fillRect(-W / 2, -Hh / 2, W, Hh);
  } else if (it.k === 'ticket') {
    shadow(); g.fillStyle = '#f7f3e8'; ragged(g, W, Hh, 3 * P, () => r() < .5 ? 0 : 1, [1, 0, 1, 0]); g.fill(); flat();
    g.fillStyle = '#1a1917'; g.textAlign = 'center'; const fit = (t, y, s, f) => { let q = s * P; g.font = f(q); while (g.measureText(t).width > W - 5 * P) g.font = f(q -= 1); g.fillText(t, 0, y) };
    fit(it.a, -Hh / 2 + 12 * P, 5.6, q => `700 ${q}px ${FONT}`); fit(it.b, -Hh / 2 + 19 * P, 3.4, q => `${q}px ${MONO}`);
    g.strokeStyle = 'rgba(30,28,24,.45)'; g.lineWidth = 2; g.setLineDash([2 * P, 1.5 * P]); g.beginPath(); g.moveTo(-W / 2 + 3 * P, -Hh / 2 + 25 * P); g.lineTo(W / 2 - 3 * P, -Hh / 2 + 25 * P); g.stroke(); g.setLineDash([]);
    g.font = `${3.1 * P}px ${MONO}`; g.textAlign = 'left'; ['ARCHIVE', 'REMI KARLIN', 'CREATIVE'].slice(0, Math.max(0, Math.floor((h - 56) / 6.5) + 1)).forEach((t, k) => g.fillText(t, -W / 2 + 4 * P, -Hh / 2 + (33 + k * 6.5) * P));
    for (let x = -W / 2 + 4 * P; x < W / 2 - 4 * P;) { const q = (.35 + r() * .9) * P; g.fillRect(x, Hh / 2 - 26 * P, q, 18 * P); x += q + (.35 + r() * .6) * P }
  } else if (it.k === 'denim') {
    shadow(.38, 1.8); const base = it.c || '#2f4d78'; g.fillStyle = base; ragged(g, W, Hh, 1.8 * P, r); g.fill(); flat(); g.save(); g.clip();
    g.lineWidth = .55 * P; for (let x = -W - Hh; x < W + Hh; x += 1.25 * P) { g.strokeStyle = 'rgba(255,255,255,.17)'; g.beginPath(); g.moveTo(x, -Hh / 2); g.lineTo(x + Hh, Hh / 2); g.stroke() }
    for (let k = 0; k < W * Hh / 60; k++) { g.fillStyle = r() < .5 ? 'rgba(255,255,255,.16)' : 'rgba(0,0,30,.2)'; g.fillRect((r() - .5) * W, (r() - .5) * Hh, 1 + r() * 2, 2 + r() * 7) }
    g.restore(); g.strokeStyle = it.c ? 'rgba(255,240,220,.85)' : '#c98d3c'; g.lineWidth = .7 * P; g.setLineDash([2.6 * P, 1.5 * P]); g.strokeRect(-W / 2 + 3.2 * P, -Hh / 2 + 3.2 * P, W - 6.4 * P, Hh - 6.4 * P); g.setLineDash([]);
  }
  return { canvas: c, w: c.width / P, h: c.height / P };
}

/** Index tab, 26 x 32 mm. The part past the page edge is the visible one. */
export function paintTab(k, mirror) {
  const P = 6, [c, g] = canvas(27 * P, 34 * P), p = PROJECTS[k];
  g.fillStyle = p.tab; g.beginPath(); if (mirror) g.roundRect(0, 0, c.width, c.height, [3.5 * P, 0, 0, 3.5 * P]); else g.roundRect(0, 0, c.width, c.height, [0, 3.5 * P, 3.5 * P, 0]); g.fill();
  grain(g, 0, 0, 0); g.save(); g.translate(mirror ? 9 * P : c.width - 9 * P, c.height / 2); g.rotate(mirror ? -Math.PI / 2 : Math.PI / 2); g.fillStyle = p.ink; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 ${6 * P}px ${FONT}`; g.fillText(String(k + 1).padStart(2, '0'), 0, -2 * P); let q = 4.4 * P; do g.font = `600 ${q--}px ${MONO}`; while (g.measureText(p.name).width > 31 * P); g.fillText(p.name, 0, 4.4 * P); g.restore();
  return c;
}
