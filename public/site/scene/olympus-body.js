// The OM-1N body, Shoe 4, the film door, the rewind knob and the cassette. No serial numbers, on purpose.
// Units are mm. +x is the viewer's right seen from the front (rewind side), +y up, +z out of the lens.
// Positions were measured by fitting cameras to three photos of Rémi's own camera.
import { THREE, roundShape, extrude, canvasTex, rng } from './kit.js';
import { Kit, slab, slabY, solidHull, turned, turnedY, disc, discY, checks, ribs, label, fleck, SANS } from './olympus-kit.js';
import { kodakLabel } from './kodak.js';
import { buildLens } from './olympus-lens.js';

const PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const GY = -17, BACK = -16, DECK = 15.5; // film gate and lens axis, inner face of the film door, top plate

/** Text centred in a label. */
const word = (s, size, colour = '#0c0c0d', weight = 700, sx = 1) => (g, w, h) => { g.fillStyle = colour; g.font = `${weight} ${size * h}px ${SANS}`; g.translate(w / 2, h / 2); g.scale(sx, 1); g.fillText(s, 0, h * .03, w * .98 / sx) };
const box = (hx, hz, c = .4) => [[-hx, -hz, c], [hx, -hz, c], [hx, hz, c], [-hx, hz, c]];
/** Plan of the top and bottom plates: ends cut at an angle. */
const plate = (g = 0) => [[-68 - g, -7, 1.6], [-63.2, -16 - g, 1.6], [63.2, -16 - g, 1.6], [68 + g, -7, 1.6], [68 + g, 4.5, 1.6], [62.5, 14.2 + g, 1.6], [-62.5, 14.2 + g, 1.6], [-68 - g, 4.5, 1.6]];

export function buildCamera(M) {
  const cam = new THREE.Group(), door = new THREE.Group(), rewind = new THREE.Group(), crank = new THREE.Group(), K = Kit(M), put = K.put;
  const onDeck = (w, h, draw, x, z, o = {}) => label(cam, w, h, draw, { at: [x, DECK + .04, z], rot: [-PI / 2, PI, 0], ...o }); // reads from behind
  const onFront = (w, h, draw, x, y, z, o = {}) => label(cam, w, h, draw, { at: [x, y, z], ...o });

  // ---------------- body: front wall in leatherette, chambers, end walls
  put(cam, 'leather', slab([[-67, -39, 1.2], [67, -39, 1.2], [67, 2.6, 1.2], [-67, 2.6, 1.2]], 8.5, 14, 1, 3));
  const wall = new THREE.Shape(); wall.moveTo(-61, -38.6).lineTo(61, -38.6).lineTo(61, 2.6).lineTo(-61, 2.6).closePath();
  const hole = (x0, x1, y0, y1) => { const p = new THREE.Path(); p.moveTo(x0, y0).lineTo(x0, y1).lineTo(x1, y1).lineTo(x1, y0).closePath(); wall.holes.push(p) };
  hole(30.5, 59.8, GY - 17.8, GY + 17.8); hole(-18, 18, GY - 12, GY + 12); hole(-57, -36.5, GY - 17.8, GY + 17.8); hole(-31.5, -23, GY - 16.5, GY + 16.5);
  put(cam, 'inner', new THREE.ExtrudeGeometry(wall, { depth: 20.6, bevelEnabled: false }), 0, 0, -12);
  put(cam, 'black', new THREE.PlaneGeometry(122, 41), 0, GY - 1.5, 8.45, 0, PI, 0);
  for (const s of [-1, 1]) {
    put(cam, 'leather', slabY([[s * 60.8, -14.5, .5], [s * 65.6, -14.5, 1.2], [s * 67.4, -8, 2], [s * 67.4, 8, 2], [s * 64, 12.6, 2], [s * 60.8, 12.6, .5]], -39, 2.6, .7, 2, 4));
    put(cam, 'black', slabY(box(1, 1.6, .4), -38.6, 2.4, .5, 2, 3), s * 62.6, 0, -14.8);
  }
  // inner frame of the back: two glossy ledges, the gate, four polished film rails
  for (const y of [GY + 18.9, GY - 18.9]) put(cam, 'black', slabY(box(61, 1.9, .4), -.9, .9, .35, 2, 3), 0, y, -13.6);
  for (const [dy, h] of [[17.9, .75], [15.2, 1.15], [-15.2, 1.15], [-17.9, .75]]) put(cam, 'chrome', slab(box(27, h / 2, h / 2 - .05), -13.1, -12, .25, 2, 3), 1.5, GY + dy, 0);
  for (const s of [-1, 1]) put(cam, 'black', slab(box(2.6, 16.3, .5), -12.8, -11.6, .4, 2, 3), s * 20.8, GY, 0);
  const cloth = canvasTex(512, 342, (g, w, h) => { g.fillStyle = '#111113'; g.fillRect(0, 0, w, h); const r = rng(5); for (let x = 0; x < w; x += 3) { g.fillStyle = `rgba(150,150,160,${.02 + r() * .035})`; g.fillRect(x, 0, 1, h) } for (let i = 0; i < 9000; i++) { const v = 12 + r() * 24 | 0; g.fillStyle = `rgba(${v},${v},${v + 2},.7)`; g.fillRect(r() * w, r() * h, 2, 1) } g.fillStyle = '#242529'; g.fillRect(w * .29, 0, 4, h) });
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(36, 24), new THREE.MeshStandardMaterial({ map: cloth, roughness: .72, envMapIntensity: .5 })); m.position.set(0, GY, -8); m.rotation.y = PI; cam.add(m) }
  // sprocket shaft with its teeth, take-up spool, rewind fork, the one gold contact
  put(cam, 'satinBlack', discY(3.4, 34, .5, 28), -27.3, GY, -8);
  for (const y of [GY + 15, GY - 15]) { put(cam, 'black', discY(4.4, 2.4, .5, 28), -27.3, y, -8); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; put(cam, 'plate', slabY(box(.5, .7, .3), -1.1, 1.1, .3, 1, 2), -27.3 + Math.sin(a) * 4.7, y, -8 - Math.cos(a) * 4.7, 0, -a, 0) } }
  put(cam, 'black', discY(7.6, 33, .8, 36), -46.7, GY, -4.6);
  for (const y of [GY + 16.4, GY - 16.4]) put(cam, 'satinBlack', discY(8.9, 2.2, .7, 36), -46.7, y, -4.6);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; put(cam, 'inner', slabY(box(.55, .5, .2), -13, 13, .2, 1, 2), -46.7 + Math.sin(a) * 7.6, GY, -4.6 - Math.cos(a) * 7.6, 0, -a, 0) }
  put(cam, 'gold', slab(box(1.7, 1.1, .8), -.6, .4, .3, 2, 3), -25.5, GY - 19.2, -15.6);
  put(cam, 'plate', discY(3, 2.6, .5, 24), 46, GY + 17.2, -2); put(cam, 'plate', slabY(box(4, .9, .5), -.8, .8, .3, 1, 2), 46, GY + 15.8, -2);
  onFront(5, 2.4, word('TRD8', .62, '#8d8d86', 600), 52, GY + 13, -12.05, { rot: [0, PI, 0] });
  put(cam, 'chrome', discY(1, 2, .3, 14), -20, GY + 20.4, -15.2); put(cam, 'chrome', discY(1, 2, .3, 14), -20, GY - 20.4, -15.2);

  // ---------------- satin plates on thin black seams
  put(cam, 'silver', slabY(plate(), 3.2, DECK, 1.05, 4));
  put(cam, 'black', slabY(plate(-.55), 2.3, 3.5, .2, 1));
  put(cam, 'black', slabY(plate(-.55), -39.4, -38.3, .2, 1));
  put(cam, 'silver', slabY(plate(), -44.5, -39.1, 1.5, 4));
  // the small window at the advance end
  put(cam, 'black', slabY(box(1.3, 2.3, .5), -.3, .3, .2, 1, 3), -65.2, DECK, -3.5);
  onDeck(2.4, 2.6, word('S', .7, '#d89b2a'), -65.2, -3.2, { at: [-65.2, DECK + .34, -3.2] });

  // ---------------- bottom plate
  const under = (w, h, draw, x, z) => label(cam, w, h, draw, { at: [x, -41.54, z], rot: [PI / 2, 0, 0] });
  put(cam, 'brass', turnedY([[2.2, 0], [3.5, 0], [3.6, .5], [3.2, .9], [2.4, .7], [2.2, 0]].reverse(), 32), 2, -42.1, 1);
  put(cam, 'inner', discY(2.3, .4, .1, 24), 2, -41.45, 1);
  const screw = (x, z, a) => { put(cam, 'chrome', discY(1.35, .7, .3, 16), x, -41.55, z); for (const b of [a, a + PI / 2]) put(cam, 'inner', slabY(box(.9, .17, .1), -.2, .2, .08, 1, 2), x, -41.9, z, 0, b, 0) };
  screw(-3.6, 3.2, .4); screw(7.6, -1.2, 1.1); screw(64, -6, .2); screw(-64, -6, 1.3);
  for (const [x, z, r, a] of [[53, -1, 8, .9], [33.5, 2, 7, .55]]) {
    put(cam, 'chrome', turnedY([[r + .7, 0], [r + .55, .35], [r, .25], [r - .1, 0]].reverse(), 48), x, -41.85, z);
    put(cam, 'silver', discY(r, .6, .25, 48), x, -41.5, z); put(cam, 'inner', slabY(box(r * .55, .8, .5), -.15, .15, .1, 1, 3), x, -41.8, z, 0, a, 0);
    put(cam, 'inner', discY(.6, .2, .08, 10), x + r * .55, -41.82, z - r * .45);
  }
  put(cam, 'black', slabY(box(5.6, 2.9, 2.8), -.5, .5, .2, 1, 6), -36, -41.4, -3);
  for (const s of [-1, 1]) put(cam, 'gold', discY(1.7, .5, .2, 16), -36 + s * 2.6, -41.85, -3);
  under(28, 3.4, word('MADE IN JAPAN', .62, '#55544f', 600), -18, -3);

  // ---------------- prism housing and the name plate
  const prism = solidHull([
    [-21.6, 13.4, 25.3], [21.6, 13.4, 25.3], [-20.6, 22.8, 25.1], [20.6, 22.8, 25.1],
    [-3.4, 32.6, 12], [3.4, 32.6, 12], [-4.8, 32.4, -13], [4.8, 32.4, -13],
    [-21.8, 14.2, 12], [21.8, 14.2, 12], [-13.6, 14.2, -15.6], [13.6, 14.2, -15.6]], .65, 3); put(cam, 'silver', prism);
  put(cam, 'black', slab([[-21, 12.2, .3], [21, 12.2, .3], [21, 13.6, .3], [-21, 13.6, .3]], 17, 24.6, .25, 1, 2));
  label(cam, 37, 8.4, (g, w, h) => { g.fillStyle = '#08080a'; g.font = `700 ${h * .74}px ${SANS}`; const s = 'OLYMPUS', k = w * .93 / (g.measureText(s).width * 1.1); g.translate(w / 2, h / 2); g.scale(1.1 * k, 1); g.fillText(s, 0, h * .03); g.lineWidth = h * .022; g.strokeStyle = '#08080a'; g.strokeText(s, 0, h * .03) }, { at: [0, 18, 25.34], rough: .3, worn: .5, px: 30 });
  // the PASSED sticker on the rewind-side slope, a little yellowed
  { const hit = new THREE.Raycaster(V(40, 20.4, .5), V(-1, 0, 0)).intersectObject(new THREE.Mesh(prism, M.silver))[0], n = hit.face.normal.clone(), x = V(0, 0, -1).projectOnPlane(n).normalize(), y = V().crossVectors(n, x);
    const m = label(cam, 15.5, 8.6, (g, w, h) => {
      const e = (rx, ry, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(w / 2, h / 2, rx, ry, 0, 0, TAU); g.fill() };
      e(w / 2 - 1, h / 2 - 1, '#b99c4a'); e(w * .47, h * .455, '#e7dc92');
      g.strokeStyle = '#8d7a3a'; g.lineWidth = 3; g.beginPath(); for (let i = 0; i <= 160; i++) { const a = i / 160 * TAU, k = 1 + .045 * Math.sin(a * 30); g.lineTo(w / 2 + Math.cos(a) * w * .43 * k, h / 2 + Math.sin(a) * h * .4 * k) } g.stroke();
      g.fillStyle = '#17150e'; g.font = `800 ${h * .34}px ${SANS}`; g.fillText('PASSED', w / 2, h * .52, w * .72);
      g.font = `600 ${h * .15}px ${SANS}`; g.fillText('J C I I  21', w / 2, h * .25); g.fillText('J M D C', w / 2, h * .8);
    }, { rough: .25, metal: .35, worn: .6 });
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, n)); m.position.copy(hit.point).addScaledVector(n, .12) }

  // ---------------- Shoe 4: black block over the ridge, lock wheel, silver shoe
  put(cam, 'black', solidHull([
    [-10.8, 35.6, -17.6], [10.8, 35.6, -17.6], [-10.8, 35.6, 4.6], [10.8, 35.6, 4.6],
    [-11.6, 25.4, -18], [11.6, 25.4, -18], [-12.4, 23.6, -4], [12.4, 23.6, -4], [-7, 28, 5.6], [7, 28, 5.6]], .7, 2));
  { const z = -18.3; put(cam, 'chrome', turnedY([[0, 0], [5, 0], [5, 2.6], [0, 2.6]], 40), 0, 24.4, -15.6); put(cam, 'chrome', ribs(5, 0, 2.6, 16, .9).rotateX(-PI / 2), 0, 24.4, -15.6) }
  label(cam, 15, 5.6, (g, w, h) => { g.fillStyle = '#e9e7df'; g.font = `700 ${h * .4}px ${SANS}`; g.fillText('SHOE 4', w / 2, h * .28); g.fillText('LOCK ←', w / 2, h * .76) }, { at: [0, 30.8, -18.45], rot: [-.03, PI, 0] });
  put(cam, 'satinBlack', slabY(box(9.6, 10.4, .6), 35.4, 36.4, .25, 1, 3), 0, 0, -6.6);
  for (const s of [-1, 1]) {
    put(cam, 'silver', slabY(box(3.35, 10.7, .4), 36, 36.9, .25, 2, 3), s * 6.25, 0, -6.6);
    put(cam, 'silver', slabY(box(1.15, 11, .5), 36, 39.4, .35, 2, 3), s * 10.1, 0, -6.6);
    put(cam, 'silver', slabY(box(2.1, 11, .5), 38.4, 39.5, .35, 2, 3), s * 9.15, 0, -6.6);
  }
  put(cam, 'black', discY(5.2, .7, .25, 32), 0, 36.6, -5); put(cam, 'chrome', discY(2.1, .8, .3, 20), 0, 36.9, -5);
  for (const s of [-1, 1]) put(cam, 'silver', discY(.95, .7, .25, 14), s * 3.1, 36.9, -8);
  put(cam, 'black', slabY(box(2.6, 4, .4), 36.2, 36.8, .2, 1, 2), 0, 0, -12.6);
  put(cam, 'black', slabY(box(9, 1.3, .5), 34.6, 36.6, .4, 2, 3), 0, 0, -17.2);
  onFront(10, 2.4, word('SHOE 4', .8, '#161616', 600), 0, 21.3, -16.9, { rot: [.15, PI, 0] });

  // ---------------- top deck, advance side
  { const x = -54.6, z = -6.2; // film advance pivot, black cap in a polished ring
    put(cam, 'black', turnedY([[0, 0], [9.3, 0], [9.3, 1.3], [8.6, 1.7], [0, 1.7]], 48), x, DECK, z);
    put(cam, 'chrome', turnedY([[8.7, 1.5], [8.9, 2.3], [8.9, 3.3], [8.3, 3.9], [7.4, 3.9], [7.15, 3.4]], 64), x, DECK, z);
    put(cam, 'satinBlack', discY(7.25, .6, .2, 48), x, DECK + 3.3, z);
    for (const [a, b] of [[-4.2, -1], [3.6, 3.4]]) put(cam, 'inner', discY(.45, .2, .08, 10), x + a, DECK + 3.62, z + b) }
  // the silver arm and its black tip, overhanging the back
  put(cam, 'silver', slabY([[-55.5, -12, 2], [-40.5, -17, 1], [-35.5, -11.5, 1.5], [-46, -3.5, 3]], DECK + .9, DECK + 2.9, .55, 2));
  put(cam, 'black', solidHull([
    [-40.4, 17.4, -17.6], [-40.4, 19.4, -17], [-36.6, 17.4, -9.4], [-36.4, 20.4, -10.6],
    [-30, 17.6, -19.6], [-18, 17.6, -19], [-14, 17.6, -17.2], [-17, 17.6, -14.8], [-26, 17.6, -13.4],
    [-30, 22.6, -18.6], [-18.4, 22.8, -18], [-15.2, 22, -16.8], [-18, 21.8, -15.6], [-27, 21.6, -14.6]], 1.5, 3));
  put(cam, 'silver', discY(2.1, 2.4, .5, 24), -35.6, DECK + 1, -6.4); put(cam, 'chrome', discY(1.4, .8, .3, 20), -35.6, DECK + 2.2, -6.4);
  { const x = -42.2, z = 2.4; // shutter release with its cable thread
    put(cam, 'black', turnedY([[0, 0], [6.5, 0], [6.8, .4], [6.6, 3.4], [6.1, 3.9]], 56), x, DECK, z);
    put(cam, 'chrome', turnedY([[6.15, 3.8], [6.2, 4.4], [5.5, 4.55], [5.3, 4.1]], 56), x, DECK, z);
    put(cam, 'black', turnedY([[5.35, 4.1], [4.3, 4.1], [4.2, 4.9], [3.7, 4.9]], 48), x, DECK, z);
    put(cam, 'chrome', turnedY([[3.75, 4.6], [3.7, 5.9], [3.2, 6.3], [1.6, 6.3], [1.35, 5.8], [1.1, 4.6]], 48), x, DECK, z);
    for (const y of [5.2, 5.6]) put(cam, 'plate', new THREE.TorusGeometry(1.25, .1, 4, 24), x, DECK + y, z, PI / 2);
    put(cam, 'inner', discY(1.2, .2, .08, 16), x, DECK + 4.8, z) }
  // film speed dial
  { const x = -23.4, z = -2.6;
    put(cam, 'black', turnedY([[0, 0], [10.9, 0], [10.9, .9], [10, 1.3], [0, 1.3]], 56), x, DECK, z);
    put(cam, 'silver', turnedY([[9.6, .9], [10.55, 1.1], [10.55, 6.4]], 64), x, DECK, z);
    put(cam, 'silver', checks(10.5, 1.2, 6.2, 46, 3, .55).rotateX(-PI / 2), x, DECK, z);
    put(cam, 'chrome', turnedY([[10.6, 6.2], [11, 6.6], [10.9, 7.1], [10.2, 7.45], [9.95, 7]], 72), x, DECK, z);
    put(cam, 'satinBlack', discY(10, .5, .15, 64), x, DECK + 6.9, z);
    label(cam, 20, 20, (g, w) => {
      const mm = w / 20, c = w / 2;
      const at = (s, deg, r, colour, size = 1.95) => { g.save(); g.translate(c, c); g.rotate((deg - 90) * PI / 180); g.translate((r - .1) * mm, 0); g.fillStyle = colour; g.font = `700 ${size * mm}px ${SANS}`; g.scale(.82, 1); g.fillText(s, 0, mm * .08); g.restore() };
      [['25', 40], ['32', 57], ['40', 73], ['50', 90], ['64', 107], ['80', 124], ['100', 143], ['125', 164], ['160', 186], ['200', 207], ['250', 227], ['320', 247], ['400', 265], ['500', 283], ['640', 299], ['800', 315], ['1000', 330], ['1250', 346], ['1600', 3]]
        .forEach(([s, a]) => at(s, a, 7.45, ['25', '50', '100', '200', '400', '800', '1600'].includes(s) ? '#e6bd2c' : '#eeebe2'));
      at('A', 57, 5, '#eeebe2', 1.7); at('S', 74, 5, '#eeebe2', 1.7); at('A', 92, 5, '#eeebe2', 1.7);
    }, { at: [x, DECK + 7.19, z], rot: [-PI / 2, 0, 0], worn: .7, px: 34 });
    put(cam, 'satinBlack', turnedY([[0, 0], [4, 0], [4, .5], [3.6, .85], [0, .86]], 40), x, DECK + 7.1, z) }
  put(cam, 'black', slabY(box(1.2, 3.4, .5), -1, 1, .4, 2, 3), -66.6, DECK - 3.4, -2);

  // ---------------- top deck, rewind side: meter switch and the name
  { const x = 33.6, z = -5;
    put(cam, 'chrome', turnedY([[4.6, 0], [5.7, 0], [5.7, .6], [5.1, 1.1], [4.6, .8]], 48), x, DECK, z);
    put(cam, 'satinBlack', discY(4.6, 2.4, .5, 40), x, DECK + 1, z);
    put(cam, 'black', slabY([[-1.6, -7.6, 1.2], [1.6, -7.6, 1.2], [2, 5.6, .8], [-2, 5.6, .8]], 1.6, 4.4, .7, 3), x, DECK, z);
    put(cam, 'chrome', slabY(box(.55, 6.3, .5), 4.2, 4.6, .15, 1, 3), x, DECK, z - .9) }
  onDeck(8, 3.6, word('OFF', .78, '#121212', 700), 40.4, -11);
  onDeck(7, 3.6, word('ON', .78, '#121212', 700), 24.8, .2);
  onDeck(8, 9, (g, w, h) => { g.strokeStyle = '#121212'; g.lineWidth = w * .085; g.lineJoin = 'round'; g.beginPath(); g.moveTo(w * .15, h * .14); g.quadraticCurveTo(w * .62, h * .16, w * .66, h * .56); g.lineTo(w * .66, h * .8); g.lineTo(w * .92, h * .8); g.stroke() }, 27, -5.4);
  onDeck(17, 5.6, (g, w, h) => { g.fillStyle = '#08080a'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = `700 ${h * .86}px ${SANS}`; const k = Math.min(1, w * .8 / g.measureText('OM-1').width); g.save(); g.scale(k, 1); g.fillText('OM-1', 0, h * .82); g.lineWidth = h * .025; g.strokeStyle = '#08080a'; g.strokeText('OM-1', 0, h * .82); g.restore(); g.font = `700 ${h * .46}px ${SANS}`; g.fillText('N', w * .83, h * .82) }, 31.6, 7.4, { px: 34, worn: .6 });
  // rewind shaft seat
  put(cam, 'chrome', turnedY([[11.6, 0], [13, 0], [13, .5], [12.3, 1], [11.6, .7]], 64), 52.4, DECK, -1);
  put(cam, 'black', discY(11.7, 1.6, .4, 48), 52.4, DECK + .4, -1);
  put(cam, 'satinBlack', turnedY([[4.6, 0], [5.4, 0], [5.4, .9], [4.6, 1.2]], 32), 52.4, DECK + 1.2, -1);

  // ---------------- front of the top plate: rewind release R, the socket side
  { const x = -36.6, y = 7.4;
    put(cam, 'chrome', turned([[0, 13.6], [4.5, 13.6], [4.6, 14.6], [4.1, 15.2], [3.8, 15], [3.8, 16], [3.3, 16.5], [0, 16.5]], 48), x, y, 0);
    for (const s of [-1.5, 0, 1.5]) put(cam, 'silver', slab(box(3.1 - Math.abs(s) * .55, .42, .35), 16.2, 17.2, .3, 2, 3), x + s * .42, y - s * .9, 0, 0, 0, .45) }
  onFront(4.4, 4.6, word('R', .86, '#0c0c0d', 600), -47.4, 7.2, 14.24);
  put(cam, 'red', slab(box(1.3, .5, .25), 14, 14.4, .15, 1, 2), -43.4, 7, 0);
  // slotted knob beside the mount
  put(cam, 'black', disc(4.9, 2.6, .6, 40), -35, -.5, 14.6);
  put(cam, 'chrome', turned([[0, 15], [3.9, 15], [4, 17.3], [3.4, 18], [0, 18.1]], 40), -35, -.5, 0);
  for (const s of [-1, 1]) put(cam, 'inner', slab(box(3.2, .32, .25), 17.9, 18.25, .1, 1, 2), -35 + s * .55, -.5 + s * .9, 0, 0, 0, -.6);

  // ---------------- front: glossy mount box, satin mount plate, flash socket
  put(cam, 'black', slab([[-31.6, -43.6, 1.5], [31.6, -43.6, 1.5], [32.4, 10.6, 3], [24, 13.6, 2], [-24, 13.6, 2], [-32.4, 10.6, 3]], 13, 19.6, 1, 3));
  put(cam, 'silver', slab([[-20.5, -43.6, 2], [20.5, -43.6, 2], [28.4, -33, 2], [28.4, 3, 2], [20, 12.4, 3], [-20, 12.4, 3], [-28.4, 3, 2], [-28.4, -33, 2]], 19.2, 23.3, .8, 3));
  { const x = 33, y = -7;
    put(cam, 'chrome', turned([[0, 14], [4.6, 14], [4.6, 20.2], [4.1, 20.8], [3.2, 20.8], [3, 19.8], [1.6, 19.8], [1.5, 21], [.8, 21], [.6, 20], [0, 20]], 40), x, y, 0);
    put(cam, 'chrome', ribs(4.6, 15.2, 18.2, 40, .4), x, y, 0); put(cam, 'inner', turned([[1.6, 19.85], [3, 19.85]], 32), x, y, 0);
    onFront(5, 2.4, word('FP X', .7, '#d8d6ce', 600), x - .4, y + 6.4, 19.7) }
  // self-timer: a black seat, polished ring and the lever that stands up from it
  { const x = -34.6, y = -26.8;
    put(cam, 'black', turned([[0, 13.8], [8, 13.8], [8, 15.2], [7.2, 15.6], [0, 15.6]], 48), x, y, 0);
    put(cam, 'chrome', turned([[5.4, 15.4], [6.7, 15.4], [6.8, 18.2], [6.1, 19.2], [4.9, 19.3], [4.6, 18.6]], 56), x, y, 0);
    put(cam, 'satinBlack', disc(4.7, 1.4, .35, 40), x, y, 18.1);
    put(cam, 'black', slab([[-2.1, 4, 1.8], [2.1, 4, 1.8], [1.7, 19, 1.6], [-1.7, 19, 1.6]], 15.8, 18.8, .9, 3), x, y, 0);
    put(cam, 'chrome', slab(box(.75, 6.6, .7), 18.55, 19.05, .2, 2, 3), x, y + 11.6, 0) }
  // the MD badge
  put(cam, 'plate', slab(box(4.6, 3, .7), 13.6, 14.6, .3, 2, 3), 45, -33, 0);
  label(cam, 8.6, 5.4, (g, w, h) => { g.fillStyle = '#101011'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c9c8c2'; g.lineWidth = h * .07; g.strokeRect(w * .18, h * .13, w * .64, h * .74); g.fillStyle = '#9d9c97'; for (let i = 0; i < 7; i++) for (const x of [.02, .9]) g.fillRect(w * x, h * (.1 + i * .125), w * .09, h * .055); g.fillStyle = '#dddcd6'; g.font = `700 ${h * .45}px ${SANS}`; g.fillText('MD', w / 2, h * .53) }, { at: [45, -33, 14.66], metal: .6, rough: .3 });

  // ---------------- strap lugs with their split rings
  for (const s of [-1, 1]) {
    const y = -1.6, z = 9;
    put(cam, 'chrome', turned([[0, 0], [3.5, 0], [3.6, .8], [2.6, 1.3], [1.7, 2], [1.7, 2.8]], 28).rotateY(s * PI / 2), s * 66.9, y, z);
    put(cam, 'chrome', new THREE.SphereGeometry(2.5, 24, 16), s * 70.6, y, z);
    for (const [dx, tilt] of [[0, 0], [.75, .06]]) put(cam, 'chrome', new THREE.TorusGeometry(6.1, .72, 10, 44), s * (70.8 + dx), y - 5.4, z + .6 + dx, 0, s * (1.02 + tilt), tilt);
  }

  // ---------------- eyepiece
  put(cam, 'black', slab([[-12.6, 3.2, 3], [12.6, 3.2, 3], [12.6, 19.6, 3], [-12.6, 19.6, 3]], -21, -13, 1.1, 3));
  { const f = roundShape(21.4, 13.4, 2.6); f.holes.push(roundShape(15.6, 9, 1.4)); put(cam, 'satinBlack', extrude(f, 2.4, .7, 3, 8), 0, 11.4, -21.4) }
  put(cam, 'inner', new THREE.PlaneGeometry(15.8, 9.4), 0, 11.4, -21.2, 0, PI, 0);
  { const m = new THREE.Mesh(new THREE.SphereGeometry(30, 24, 8, 0, TAU, 0, .29), new THREE.MeshPhysicalMaterial({ color: 0, roughness: .03, ior: 1.6, specularColor: new THREE.Color(0x7f9cff), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.rotation.x = -PI / 2; m.scale.z = .62; m.position.set(0, 11.4, -21.3 + 30 * Math.cos(.29)); m.position.z = 7.6; cam.add(m) }

  // ---------------- the lens
  const lens = new THREE.Group(); lens.position.set(0, GY, 0); cam.add(lens); lens.scale.set(1.045, 1.045, 1); buildLens(M, put, lens);

  // ---------------- film door, hinged at the advance end: plain leatherette in a black pressed frame
  door.position.set(-61.8, GY, BACK); cam.add(door);
  const W = 123.6, mid = W / 2;
  put(door, 'black', slab([[0, -22.4, 1], [W, -22.4, 1.6], [W, 19.6, 1.6], [0, 19.6, 1]], -2.6, 0, .9, 3), 0, 0, 0);
  put(door, 'leather', slab([[1.4, -19.6, .6], [W - 3, -19.6, .8], [W - 3, 14.6, .8], [W * .79, 14.6, .5], [W * .77, 17, .5], [1.4, 17, .6]], -3.35, -2.2, .4, 2));
  put(door, 'black', slab([[0, 18.1, .3], [W * .762, 18.1, .3], [W * .786, 15.7, .3], [W, 15.7, .3], [W, 19.4, 1], [0, 19.4, .5]], -3.5, -2.4, .4, 2));
  put(door, 'black', slab(box(mid, 1.3, .6), -3.5, -2.4, .4, 2), mid, -21.1, 0);
  put(door, 'black', slab(box(1.4, 20.7, .7), -3.5, -2.4, .4, 2), W - 1.4, -1.4, 0);
  for (const [y, h] of [[18.6, .8], [-21.4, .8]]) put(door, 'black', slab(box(W / 2 - 1.5, h, .5), -.4, 2.3, .6, 3, 3), W / 2, y, 0); // the raised walls of the tray
  // inside: the pressure plate with its grid of dimples, on two rivets, and the grey cassette spring
  const dots = canvasTex(768, 512, (g, w, h) => { g.fillStyle = '#34363a'; g.fillRect(0, 0, w, h); const r = rng(9); for (let y = 5; y < h; y += 11) for (let x = 5 + (y % 2) * 5; x < w; x += 11) { g.fillStyle = '#8a8e95'; g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill(); g.fillStyle = '#0c0c0e'; g.beginPath(); g.arc(x + 1, y + 1.3, 1.7, 0, TAU); g.fill() } for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(150,150,156,${.05 + r() * .12})`; g.lineWidth = 1; g.beginPath(); const y = r() * h, x = r() * w; g.moveTo(x, y); g.lineTo(x + 40 + r() * 200, y + (r() - .5) * 8); g.stroke() } });
  put(door, 'black', slab(box(27, 17, .6), -.4, 1, .4, 2), 61, 0, 0);
  { const m = new THREE.Mesh(new THREE.PlaneGeometry(50, 31), new THREE.MeshStandardMaterial({ map: dots, roughness: .42, metalness: .55 })); m.position.set(61, 0, 1.06); door.add(m) }
  for (const y of [-11, 11]) put(door, 'chrome', disc(1.3, .9, .35, 18), 53, y, 1.3);
  put(door, 'black', slab(box(15, 17.6, .6), -.4, .5, .3, 1), 19, 0, 0);
  for (const y of [-12, 12]) put(door, 'plate', disc(.9, .5, .2, 12), 9, y, .6);
  put(door, 'grey', slab(box(7.6, 9.4, 1.5), .2, 2.2, .7, 2), 106, 0, 0);
  for (const s of [-1, 1]) { put(door, 'grey', solidHull([[-9.5, -2.6, 0], [9.5, -2.6, 0], [-9.5, 2.6, 0], [9.5, 2.6, 0], [-7, -2.4, 2.6], [8, -2.4, 3.4], [-7, 2.4, 2.6], [8, 2.4, 3.4]], .6, 2), 105, s * 12, .2, 0, 0, s * .1); put(door, 'grey', disc(1, .6, .2, 12), 99, s * 6, 2.3) }
  put(cam, 'chrome', discY(1.4, 43, .5, 18), -62.3, GY - 1, BACK - 1.2);
  put(cam, 'chrome', discY(1, 2.4, .4, 14), -62.3, GY + 21.4, BACK - 1.2);

  // ---------------- rewind knob: ridged column, cap, and the crank folded into it
  rewind.position.set(52.4, DECK + 1, -1); cam.add(rewind);
  put(rewind, 'satinBlack', discY(3.4, 15, .4, 24), 0, -5.5, 0); put(rewind, 'chrome', discY(4.4, 1.6, .5, 28), 0, .4, 0);
  put(rewind, 'silver', turnedY([[0, .6], [9.4, .6], [10.2, 1.2], [10.6, 1.9], [9.9, 2.3], [9.9, 2.8], [10.7, 3.2], [10.7, 3.9], [9.9, 4.3], [9.9, 4.8], [10.7, 5.2], [10.7, 5.9], [9.9, 6.3], [9.9, 6.7]], 72));
  put(rewind, 'chrome', turnedY([[9.9, 6.6], [11.3, 6.9], [11.5, 7.6], [11.3, 8.8], [10.6, 9.6], [9.6, 9.75]], 72));
  put(rewind, 'chrome', discY(9.7, .5, .12, 64), 0, 9.5, 0);
  rewind.add(crank); crank.position.y = 9.5;
  put(crank, 'silver', slabY(box(10.9, 3.7, 1.2), -.35, .55, .3, 2, 4), 0, 0, 0); for (const s of [-1, 1]) put(crank, 'inner', slabY(box(10.2, .16, .12), -.05, .05, .02, 1, 2), 0, .58, s * 3.7);
  const handle = new THREE.Group(); handle.position.set(9.4, .7, 0); crank.add(handle);
  put(handle, 'silver', slabY(box(2.6, 2.9, .8), -.5, .6, .3, 2, 4), -1.4, 0, 0);
  const knob = handle.userData.knob = new THREE.Group(); knob.position.x = -5.4; handle.add(knob);
  put(knob, 'satinBlack', turnedY([[0, -2.3], [2.2, -2.3], [2.6, -1.6], [2.3, 0], [2.6, 1.6], [2.2, 2.3], [0, 2.3]], 28)); put(knob, 'chrome', discY(1.2, .8, .3, 16), 0, 2.4, 0);

  K.build();
  return { cam, door, rewind, crank, handle };
}

export function buildCassette(M) {
  const g = new THREE.Group(), K = Kit(M), put = K.put;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(11.9, 11.9, 32.6, 56, 1, true), new THREE.MeshStandardMaterial({ map: kodakLabel(), roughness: .36, metalness: .15 }));
  body.rotation.y = .05; body.castShadow = body.receiveShadow = true; g.add(body);
  for (const s of [-1, 1]) {
    put(g, 'plate', turnedY([[0, -1.6], [11.6, -1.6], [12.4, -1.1], [12.4, .9], [12, 1.5], [11.2, 1.6], [10.6, .7], [5.4, .7], [5, 1.4], [3, 1.4]].map(([r, y]) => [r, y]), 56).scale(1, s, 1), 0, s * 17.4, 0);
    put(g, 'black', discY(5, .6, .2, 32), 0, s * 18, 0);
  }
  put(g, 'black', discY(3.2, 5, .6, 24), 0, -21, 0); put(g, 'inner', discY(1.6, .3, .1, 16), 0, 20, 0);
  put(g, 'black', slab([[-6, -16.4, 1], [6, -16.4, 1], [6, 16.4, 1], [-6, 16.4, 1]], -2, 2, .9, 3), -8, 0, -9.4, 0, -.12, 0); // the felt mouth the film leaves from
  K.build(); g.traverse(o => { if (o.isMesh && o.material === M.plate) o.material = M.plate }); return g;
}
