// The landing page and the five objects: where they lie, how they land, and how each one opens its page.
// site.js decides which page comes next. This file only moves things and says how much of the new page may be seen.
import { Stage } from './stage.js';
import { clamp, mix, ease, seg } from './kit.js';

// Two cameras open the same page, so an object has its own id, and `page` when that is not the id.
// id: module, name, why it is here, width on the desk (share of S.obj), place on a computer, roll, share of the movement to skip when coming from another page
export const THINGS = {
  video: ['lumix', 'Lumix S5II, 18mm', 'My main film camera. I shot Colombia and my other travel films on it.', 1.02, [.2, .5], -3, .42],
  photo: ['olympus', 'Olympus OM-1', 'My grandma\u2019s camera. She passed it down to me, and all my film photos come from it.', .8, [.335, .8], 3, .42],
  sony: ['sony', 'Sony a5100, 16mm', 'My small camera, the one I take travelling.', .58, [.84, .2], 3, .4],
  art: ['binder', 'Scrapbook', 'I grew up with an ink artist for a mum. This is where my logos, palettes and prints live.', .68, [.635, .805], -5, 0],
  dev: ['macbook', 'MacBook Pro', 'I edit here, and I build apps with AI. The sticker is one of them.', 1.36, [.835, .545], 4, .3],
  // these are no page of their own, but each leads somewhere: see LINK
  card: ['octopus', 'Octopus card', 'I was born and raised in Hong Kong and went to international school there.', .52, [.28, .165], -7, 0],
  ticket: ['ticket', 'Paris metro ticket', 'I live in Paris now, and I am currently a student at ESSEC.', .62, [.1, .8], 5, 0],
  squeegee: ['squeegee', 'Squeegee', 'I printed the B1NBAGS shirts by hand, and this pulls the ink through the screen. It is the clothing label I started in Hong Kong in 2023.', .72, [.105, .2], 0, .3],
  film: ['kodak', 'Kodak Gold 200', 'The first roll of film I ever shot.', .42, [.665, .19], 2, 0],
  pin: ['pin', '', '', 0, [0, 0], 0, 0] // holds the polaroid
};
const NAME = { video: 'Video', photo: 'Photography', art: 'Art direction', dev: 'Development', squeegee: 'B1NBAGS' }, ORDER = ['video', 'photo', 'sony', 'art', 'dev', 'squeegee'], PLAIN = ['card', 'ticket', 'film'], ALL = [...ORDER, ...PLAIN, 'pin'], PAGE = { sony: 'photo' }, pageOf = id => PAGE[id] || id, FLAT = ['photo', 'sony', 'dev', 'squeegee', 'ticket'], LINK = { card: ['See Hong Kong', 'hong-kong'], ticket: ['See Modessec', 'modessec'], film: ['See the Kodak Gold photos', 'film:Kodak Gold'] }, MOVES = [...ORDER, 'ticket']; // LINK: where a click on the object leads, and the button under its text. FLAT: nothing of the object is left once the page is open. MOVES: these have a movement into their page

const PHONE = ['video', 'art', 'dev', 'photo', 'sony', 'squeegee']; // the order on a phone, two on a row, until it is shuffled

export const PIN = .042; // where the pin goes in, as a share of the height of the polaroid
export async function Host(root, S, cb) {
  const $ = q => root.querySelector(q), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, canvas = $('#three'), desk = $('#home'), hits = $('#hits'), glare = $('#glare'), note = $('#note'), pola = $('.pola');
  const turn = cb.turn || (() => new Promise(r => setTimeout(r))); // the work below is cut into steps, and each one asks for its turn: the opening is playing in front of it
  const stage = Stage(canvas); stage.turn = turn; await document.fonts.load('700 20px Nohemi').catch(() => { });
  let W = 1, H = 1, phone = false, D = 1, px = 0, py = 0, tx = 0, ty = 0, raf = 0, last = 0, ticking = false, dirty = true, busy = null, screen = null, seen = -1;
  const T = {}, anims = new Set();
  // the card, the ticket and the film roll are for larger screens. A phone never builds them, and a narrow window puts them away
  if (matchMedia('(pointer:coarse)').matches && Math.min(window.screen.width, window.screen.height) < 600) for (const p of PLAIN) ALL.splice(ALL.indexOf(p), 1);
  const crew = () => PLAIN.forEach(p => {
    const o = T[p], has = ALL.includes(p), want = !phone || busy === p; if (!o?.o || has === want) return;
    if (want) ALL.splice(ALL.indexOf('pin'), 0, p); else { ALL.splice(ALL.indexOf(p), 1); o.g.visible = false }
    melt(o); o.t = 0; o.drop = want && !busy && canvas.dataset.on && T.video.drop < 1 ? 0 : 1; o.b.style.display = want ? '' : 'none';
  });

  await Promise.all([...ALL].map(async p => {
    const [mod, name, line, k, at, roll, mid] = THINGS[p], plain = !ORDER.includes(p), b = document.createElement(plain ? 'div' : 'button'); b.className = plain ? 'hit plain' : 'hit'; b.dataset.o = p;
    if (p !== 'pin') { if (plain) b.setAttribute('role', LINK[p] ? 'group' : 'img'); b.setAttribute('aria-label', `${name}. ${line}${plain ? '' : ` Opens ${NAME[pageOf(p)]}`}`); b.innerHTML = plain ? `<span class="tag"><b class="own">${name}</b><i>${line}</i>${LINK[p] ? `<button class="to">${LINK[p][0]}</button>` : ''}</span>` : `<span class="tag"><b>${NAME[pageOf(p)]}</b><i>${name}. ${line}</i></span>`; hits.append(b); const to = b.querySelector('.to'); if (to) { to.onpointerdown = e => e.stopPropagation(); to.onclick = e => { e.stopPropagation(); cb.link(LINK[p][1], b) } } if (plain) { b.tabIndex = 0; b.addEventListener('keydown', e => { if (e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); cb.link(LINK[p][1], b) } }) } }
    const o = T[p] = { p, b, k, at, roll: roll * Math.PI / 180, mid, cast: true, x: 0, y: 0, w: 0, h: 0, hov: 0, hovT: 0, drop: 1, t: 0, o: null, snap: null, far: false, in: 0 };
    try { const m = await import(`./${mod}.js`); await turn(); o.o = await m.create({ stage, reduced: calm }); o.g = new stage.THREE.Group(); o.g.visible = false; o.g.add(o.o.root); stage.add(o.g) } catch (e) { console.error(mod, e); if (PAGE[p] || plain) { b.remove(); ALL.splice(ALL.indexOf(p), 1); return } b.classList.add('flat') } // without its model the second camera is left out: its page has another way in
    hand(o);
  }));

  cb.near?.();
  // the shaders are built in the background while the intro plays; without this the first frame freezes for a second or two
  await Promise.race([stage.R.compileAsync(stage.scene, stage.cam), new Promise(r => setTimeout(r, 6000))]).catch(() => { });
  { // and the pictures go to the graphics card one by one
    const seen = new Set(); for (const p of ALL) T[p].g?.traverse(m => { for (const x of [m.material].flat()) if (x) for (const v of [...Object.values(x), ...Object.values(x.uniforms || {}).map(u => u.value)]) if (v?.isTexture && v.image && !v.isRenderTargetTexture) seen.add(v) });
    let n = performance.now(); for (const v of seen) { try { stage.R.initTexture(v) } catch { } if (performance.now() - n > 12) { await turn(); n = performance.now() } }
  }

  // ---- the polaroid hangs from its pin: it turns a little with the cursor, and swings when it is pulled. It never leaves its place ----
  const swing = { x: 0, y: 0, z: 0, vz: 0, on: 0, hold: null, hov: 0 };
  function hang(dt) {
    const a = swing.on * (1 + swing.hov * .7) * S.float / 16, h = swing.hold, to = h != null ? h : -px * 1.2 * a, f = 1 - Math.exp(-dt / 80), x = (h != null ? 0 : -py * 6 * a) * -1, y = px * 9 * a + (h != null ? h * .5 : 0);
    for (let n = 0; n < 4; n++) { const q = dt / 4000; swing.vz += ((to - swing.z) * (h != null ? 260 : 95) - swing.vz * (h != null ? 26 : 5.2)) * q; swing.z += swing.vz * q }
    swing.x += (x - swing.x) * f; swing.y += (y - swing.y) * f; const go = Math.abs(swing.vz) + Math.abs(to - swing.z) + Math.abs(x - swing.x) + Math.abs(y - swing.y) > .02; if (!go) { swing.z = to; swing.vz = 0; swing.x = x; swing.y = y }
    pola.style.transform = `perspective(900px) rotateZ(${(S.tilt + swing.z).toFixed(3)}deg) rotateX(${swing.x.toFixed(3)}deg) rotateY(${swing.y.toFixed(3)}deg)`;
    pola.style.setProperty('--rx', swing.x.toFixed(2)); pola.style.setProperty('--ry', (swing.y + swing.z).toFixed(2)); pola.style.setProperty('--gl', swing.y.toFixed(2)); return go; // gl: the reflection moves when the photo leans, not when it swings
  }
  pola.addEventListener('dragstart', e => e.preventDefault());
  pola.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { swing.hov = 1; wake() } }); pola.addEventListener('pointerleave', () => { swing.hov = 0; wake() });
  { // pulled from any point: the angle between where it was taken and where the pointer is, seen from the pin, with less and less give
    const angle = e => { const b = root.getBoundingClientRect(); return Math.atan2(e.clientX - b.left - W / 2, Math.max(30, e.clientY - b.top + desk.scrollTop - pola.offsetTop)) }; let a0 = 0, far = 0, at = [0, 0];
    pola.addEventListener('pointerdown', e => { far = 0; if (e.button || calm) return; e.preventDefault(); melt(T.pin); a0 = angle(e); at = [e.clientX, e.clientY]; swing.hold = swing.z; pola.setPointerCapture(e.pointerId); wake() });
    pola.addEventListener('pointermove', e => { if (swing.hold == null) return; far = Math.max(far, Math.hypot(e.clientX - at[0], e.clientY - at[1])); swing.hold = -16 * Math.tanh((angle(e) - a0) * 180 / Math.PI / 24); wake() });
    const end = () => { swing.hold = null; wake() }; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) pola.addEventListener(n, end);
    pola.addEventListener('click', () => { if (far > 6) { far = 0; return } cb.about() }); pola.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cb.about() } }); // pulled, it swings; clicked, it goes down to About
  }

  // ---- drawing, only while something moves ----
  const strip = () => phone ? 30 : 56;
  // far: its place on the desk is not on the screen (a phone shows two or three objects at a time), so it starts from the middle of the screen instead of flying in from below it
  let goal = null; const slot = o => o.far ? { x: 0, y: H * .03, s: Math.min(W * .62 / o.o.size.w, H * .36 / o.o.size.h), r: 0 } : { x: o.x - W / 2, y: H / 2 - (o.y - desk.scrollTop), s: o.w / o.o.size.w, r: o.roll * S.otilt / 50 + (o.spin || 0) };
  const ctx = o => ({ W, H, slot: slot(o), goal, px: px * S.float / 16, py: py * S.float / 16, hover: o.hov, screen, strip: strip(), base: '', lean: swing });
  // the light of a flash. The room goes dark, a warm dot charges, then the burst: rays first, then white over everything, which thins out over the page
  const star = document.createElement('canvas'); star.width = star.height = 900; glare.append(star);
  { const g = star.getContext('2d'); g.translate(450, 450); g.globalCompositeOperation = 'lighter'; for (let n = 0; n < 14; n++) { const l = n % 2 ? 250 : 445, w = n % 2 ? 5 : 8; g.save(); g.rotate(n * Math.PI / 7 + .2); const q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,253,246,.6)'); q.addColorStop(1, 'rgba(255,250,238,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(0, -w); g.lineTo(l, 0); g.lineTo(0, w); g.fill(); g.restore() }
    const q = g.createRadialGradient(0, 0, 0, 0, 0, 330); q.addColorStop(0, '#fff'); q.addColorStop(.2, 'rgba(255,255,255,.95)'); q.addColorStop(.45, 'rgba(255,251,240,.4)'); q.addColorStop(1, 'rgba(255,248,232,0)'); g.fillStyle = q; g.fillRect(-450, -450, 900, 900) }
  const shine = f => {
    if (!f || (f.r <= 0 && f.dim <= .002) || (f.r >= 1 && f.a <= .002)) { glare.style.opacity = 0; return }
    const X = (W / 2 + f.x).toFixed(1), Y = (H / 2 - f.y).toFixed(1), M = Math.hypot(W, H), at = `circle at ${X}px ${Y}px`, st = star.style; glare.style.opacity = 1;
    if (f.r >= 1) { glare.style.background = `radial-gradient(${at},rgba(116,128,214,${(.3 * f.ghost).toFixed(3)}) 0,rgba(116,128,214,${(.16 * f.ghost).toFixed(3)}) ${(H * .035).toFixed(1)}px,rgba(116,128,214,0) ${(H * .085).toFixed(1)}px),rgba(255,255,255,${f.a.toFixed(4)})`; st.opacity = 0; return }
    const R = M * f.r, c = f.charge; // the lamp lights what is near it, the rest of the room is dark
    glare.style.background = `radial-gradient(${at},rgba(255,255,255,${f.star}) ${(R * .5).toFixed(1)}px,rgba(255,255,255,${(f.star * .8).toFixed(3)}) ${(R * .8).toFixed(1)}px,rgba(255,250,236,0) ${(R * 1.2 + H * (.05 + .35 * f.star)).toFixed(1)}px),radial-gradient(${at},rgba(255,226,170,${(.5 * c * (1 - f.star)).toFixed(3)}) 0,rgba(255,214,150,0) ${(H * (.03 + .07 * c)).toFixed(1)}px),radial-gradient(${at},rgba(15,16,21,${(f.dim * (1 - .75 * c)).toFixed(3)}) 0,rgba(15,16,21,${f.dim.toFixed(3)}) ${(H * .42).toFixed(1)}px)`;
    const z = Math.max(W, H) * (.35 + 1.5 * f.star) / 900; st.opacity = f.star > 0 ? 1 : 0; st.transform = `translate(${X}px,${Y}px) translate(-50%,-50%) scale(${z.toFixed(3)}) rotate(${(f.star * 6).toFixed(1)}deg)`;
  };
  const show_ = (o, t, reveal) => { shine(o.o.flash?.(t, ctx(o))); reveal(o.o.reveal(t, ctx(o))) };
  // ---- phones: an object that lies still is a picture ----
  // A phone scrolls the page by itself, ahead of any script, so objects that are drawn again for every step of the scroll trail behind it. Once an object lies still it is drawn a last time,
  // into a picture that is part of the page. Then nothing has to be drawn while the page scrolls. It comes alive again when it moves.
  const laid = document.createElement('div'); laid.id = 'laid'; hits.before(laid);
  const melt = o => { if (o?.snap) { o.snap.remove(); o.snap = null } }, alive = () => ALL.some(p => T[p].o && !T[p].snap && (T[p].drop < 1 || T[p].t > 0));
  let fine = 2; const sharp = q => { if (phone && fine !== q) { fine = q; stage.size(W, H, Math.min(devicePixelRatio || 1, q)) } }; // half the points while a page opens, all of them at rest
  function lay(o, shadow = S.oshadow / 40) {
    sharp(2); const live = o.y - desk.scrollTop, y = live > H * .05 && live < H * .95 ? live : H / 2, c = ctx(o), air = o.p === 'pin' ? 90 : 30; c.slot.y = H / 2 - y; c.px = c.py = 0; // seen from where it is on the screen now, or from straight ahead
    for (const p of ALL) if (T[p].g) T[p].g.visible = T[p] === o; o.o.pose(0, c); o.g.position.z = 0; stage.page.amount.value = shadow;
    stage.cam.setViewOffset(W, H, 0, y - H / 2, W, H); stage.render(); stage.cam.clearViewOffset(); // the picture is taken with the object in the middle, without turning the camera
    const m = Math.ceil(o.w * .3 + air), l = Math.max(0, Math.floor(o.x - o.w / 2 - m)), r = Math.min(W, Math.ceil(o.x + o.w / 2 + m)), h = Math.min(H, Math.ceil(o.h + m * 2)), q = canvas.width / W, e = o.snap || document.createElement('canvas');
    e.width = Math.round((r - l) * q); e.height = Math.round(h * q); e.getContext('2d').drawImage(canvas, l * q, (H - h) / 2 * q, (r - l) * q, h * q, 0, 0, e.width, e.height);
    if (!o.snap) { Object.assign(e.style, { left: l + 'px', top: o.y - h / 2 + 'px', width: r - l + 'px', height: h + 'px' }); laid.append(e); o.snap = e }
  }
  function draw() {
    if (canvas.dataset.on) { const v = !phone || alive() ? 'visible' : 'hidden'; canvas.style.visibility = v; if (v === 'hidden') return }
    for (const p of ALL) {
      const o = T[p]; if (!o.o) continue; if (o.snap) { o.g.visible = false; continue } const v = o.drop < 1 || o.t > 0; o.g.visible = v && !(o.t >= 1 && FLAT.includes(p)); if (!v) continue;
      o.o.pose(o.t, ctx(o)); o.g.position.z = o.t > 0 ? 0 : o.drop * stage.cam.position.z * (o.high || 1.05) + (o.lift || 0); // away = past the camera, so it falls onto the page from above
      // an object still up in the air would throw its shadow on the ones that have landed (this shadow type also draws objects that only receive, so both go off)
      const cast = o.t > 0 || o.drop < (busy ? .04 : .07); if (cast !== o.cast) { o.cast = cast; o.g.traverse(m => { if (m.isMesh) { m.userData.cast ??= [m.castShadow, m.receiveShadow]; [m.castShadow, m.receiveShadow] = cast ? m.userData.cast : [false, false] } }) }
    }
    stage.page.amount.value = S.oshadow / 40; stage.render();
  }
  const anim = (o, k, to, ms, e = ease.lin, wait = 0, fn) => new Promise(done => { for (const a of anims) if (a.o === o && a.k === k) { anims.delete(a); a.done(false) } anims.add({ o, k, a: o[k], to, ms: Math.max(1, ms), e, t: -wait, fn, done }); wake() });
  // between two frames of one movement the clock keeps running: only a start from standstill resets it
  const wake = () => { dirty = true; if (!raf) { if (!ticking) last = performance.now(); raf = requestAnimationFrame(tick) } };
  function tick(now) {
    raf = 0; ticking = true; const dt = clamp(now - last, 0, 50); last = now; let go = false;
    for (const a of anims) { a.t += dt; go = true; if (a.t < 0) continue; const q = Math.min(1, a.t / a.ms); a.o[a.k] = mix(a.a, a.to, a.e(q)); a.fn?.(a.o[a.k]); if (q >= 1) { anims.delete(a); a.done(true) } }
    const f = 1 - Math.exp(-dt / 90); if (Math.abs(tx - px) + Math.abs(ty - py) > .002) { px += (tx - px) * f; py += (ty - py) * f; go = true }
    for (const p of ALL) { const o = T[p]; if (Math.abs(o.hovT - o.hov) > .003) { o.hov += (o.hovT - o.hov) * (1 - Math.exp(-dt / 110)); go = true } else o.hov = o.hovT }
    const swings = !calm && hang(dt), quiet = !anims.size; if (swings) go = true;
    const l = busy && T[busy]; if (l && l.t >= 1 && l.o?.frame && l.o.frame(dt / 1000, ctx(l))) go = true;
    if (go || dirty) { dirty = false; draw() }
    if (phone && quiet && !busy && canvas.dataset.on && desk.classList.contains('on')) { const o = ALL.map(p => T[p]).find(o => o.o && !o.snap && !o.t && !o.drop && !(o.p === 'pin' && (swings || !swing.on))); if (o) { lay(o); draw(); go = true } }
    if (go) wake(); ticking = false;
  }

  // ---- the landing page ----
  /** The name, the text and the Shuffle button are never under an object: whatever lies on one of them is moved the shortest way off it. */
  const aside = o => {
    const box = $('#desk'), w = $('.who'), rg = document.createRange(), z = box.getBoundingClientRect().width / (box.offsetWidth || 1) || 1, sure = w.getBoundingClientRect(); // the words themselves, not the wide boxes they sit in
    for (const [e, kw, kh, air] of [[$('.who h1'), .84, .8, 8], [$('#line'), .84, .8, 8], [$('#near'), .88, .8, 4], [$('#shuffle'), .9, .86, 8]]) {
      rg.selectNodeContents(e); const r = e.id === 'shuffle' ? e.getBoundingClientRect() : rg.getBoundingClientRect(); if (!r.width) continue;
      const bw = r.width / z, bh = r.height / z, x = w.offsetLeft + w.offsetWidth / 2, y = w.offsetTop + (r.top - sure.top) / z + bh / 2, dx = (o.w * kw + bw) / 2 + air;
      const dy = (o.h * kh + bh) / 2 + 4; if (Math.abs(o.x - x) >= dx || Math.abs(o.y - y) >= dy) continue;
      const side = dx - Math.abs(o.x - x), down = y + dy - o.y; // the shorter way out: to the side, or down when there is room for it and its name
      if (down < side && y + dy + o.h / 2 + 54 < D) o.y = y + dy; else o.x = x + (o.x < x ? -1 : 1) * (dx + 4);
    }
  };
  let held = false, order = null; // the order on a phone, once shuffled
  const lineup = () => { if (!phone) return ALL; const a = (order || PHONE).filter(p => ALL.includes(p)); return [...a, ...ALL.filter(p => !a.includes(p))] };
  function layout() {
    ALL.forEach(p => { if (T[p]?.snap) { melt(T[p]); if (busy && p !== busy) T[p].drop = 1 } }); phone = W < 700; crew(); // while a page is open its neighbours stay away, they land again on the way back
    const { D: d, u, pw, below } = cb.place(swing.z), po = pola, box = $('#desk'); D = d; // the polaroid and the text under it: site.js places them, they are there before the objects are
    if (T.pin) { const o = T.pin; o.w = pw * .108; o.x = W / 2; o.y = po.offsetTop + pw * 1.22 * PIN } tell(null);
    for (const p of ALL) { const o = T[p]; o.lift = o.spin = 0; for (const a of [...anims]) if (a.o === o && a.k === 'mx') { anims.delete(a); a.done(false) } }
    const lie = lineup().filter(p => p !== 'pin' && T[p]), pad = 8, put = o => Object.assign(o.b.style, { width: o.w + pad * 2 + 'px', height: Math.max(o.h, 44) + pad * 2 + 'px', transform: `translate(${o.x - o.w / 2 - pad}px,${o.y - o.h / 2 - pad}px)` });
    if (phone) { // two and two, each with its text under it
      const c = W / 2 - 16; let y = below + 44;
      for (let n = 0; n < lie.length; n += 2) {
        const row = lie.slice(n, n + 2).map(p => T[p]); row.forEach((o, m) => { const r = o.o ? o.o.size.h / o.o.size.w : .8; o.w = Math.min(c * (o.k < .7 ? .74 : .92), c * .82 / r); o.h = o.w * r; o.x = row.length > 1 ? 16 + c * m + c / 2 : W / 2; o.b.firstChild.style.width = c - 14 + 'px' });
        const h = Math.max(...row.map(o => o.h)); row.forEach(o => { o.y = y + h / 2; put(o); o.b.firstChild.style.top = (h + Math.max(o.h, 44)) / 2 + pad * 2 + 8 + 'px' }); y += h + 20 + Math.max(...row.map(o => o.b.firstChild.offsetHeight)) + 40;
      }
      box.style.height = y + 'px';
    } else {
      box.style.height = D + 'px';
      for (const p of lie) { const o = T[p], q = S.put[p], r = o.o ? o.o.size.h / o.o.size.w : .8; o.w = Math.min(S.obj * u * o.k, D * .36 / r * S.obj / 270); o.x = (q ? q[0] : .5 + (o.at[0] - .5) * S.ospread / 100) * W; o.y = (q ? q[1] : o.at[1]) * D; const m = o.w / 2 + 14; o.x = clamp(o.x, m, W - m); o.h = o.w * r; if (!held) aside(o); put(o); o.b.firstChild.style.width = o.b.firstChild.style.top = '' }
    }
    wake();
  }
  /** Shuffle: every object is lifted and set down somewhere else. The places are drawn at random, then the draw with the most room between the objects wins. */
  function places() {
    const lie = ALL.filter(p => p !== 'pin').map(p => T[p]).sort((a, b) => b.w * b.h - a.w * a.h), who = $('.who'), low = o => ORDER.includes(o.p) ? 34 : 4, B = (x, y, w, h) => [x, y, x + w, y + h];
    const taken = [B(pola.offsetLeft - 6, 0, pola.offsetWidth + 12, pola.offsetTop + pola.offsetHeight + 10), B(who.offsetLeft - 4, who.offsetTop - 8, who.offsetWidth + 8, who.offsetHeight + 20), B(0, D - 74, 110, 74), B(W - 150, D - 74, 150, 74)], box = (o, x, y) => { const k = .46; return [x - o.w * k, y - o.h * k, x + o.w * k, y + o.h * .5 + low(o)] };
    const gap = (a, b) => Math.max(a[0] - b[2], b[0] - a[2], a[1] - b[3], b[1] - a[3]); let best = null, top = -1e9;
    for (let n = 0; n < 40; n++) {
      const set = [...taken], at = new Map(); let sum = 0;
      for (const o of lie) {
        let q = null, v = -1e9; const x0 = o.w / 2 + 16, y0 = 60 + o.h / 2, y1 = D - o.h / 2 - low(o) - 10;
        for (let k = 0; k < 90; k++) { const x = mix(x0, W - x0, Math.random()), y = mix(y0, y1, Math.random()), b = box(o, x, y), near = Math.min(...set.map(s => gap(b, s))), g = Math.min(near, 26) - (Math.hypot(x - o.x, y - o.y) < W * .16 ? 30 : 0) + Math.random() * 5; if (g > v) { v = g; q = [x, y, b, near] } }
        at.set(o, q); set.push(q[2]); sum += Math.min(0, q[3]) * 4 + v;
      }
      if (sum > top) { top = sum; best = at }
    }
    return best;
  }
  function shuffle() {
    if (busy) return; still(); ALL.forEach(p => melt(T[p])); const lie = ALL.filter(p => p !== 'pin').map(p => T[p]), from = new Map(lie.map(o => [o, [o.x, o.y, o.lift || 0]])); lie.forEach(o => { o.drop = 0 }); tell(null);
    if (phone) { const a = lie.map(o => o.p), was = lineup().filter(p => a.includes(p)).join(); do { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } } while (a.join() === was); order = a }
    else { cb.mark(); for (const [o, [x, y]] of places()) S.put[o.p] = [+(x / W).toFixed(4), +(y / D).toFixed(4)]; cb.save() }
    layout(); if (calm) return; hits.classList.add('mixing'); let left = lie.length;
    lie.sort((a, b) => from.get(a)[0] - from.get(b)[0]).forEach((o, n) => { // from left to right, each at its own height so that they pass over each other
      const [x0, y0, l0] = from.get(o), x1 = o.x, y1 = o.y, far = Math.hypot(x1 - x0, y1 - y0), up = 70 + n * 26, side = n % 2 ? 1 : -1, nx = far ? -(y1 - y0) / far : 0, ny = far ? (x1 - x0) / far : 0; o.x = x0; o.y = y0; o.lift = l0; o.mx = 0;
      anim(o, 'mx', 1, 820 + Math.min(260, far * .25), ease.inOut, n * 38, t => { const a = Math.sin(Math.PI * t), c = a * Math.min(70, far * .12) * side; o.x = mix(x0, x1, t) + nx * c; o.y = mix(y0, y1, t) + ny * c; o.lift = l0 * (1 - t) + up * a; o.spin = a * .22 * side }).then(ok => { if (ok) { o.lift = o.spin = 0; wake() } if (--left <= 0) hits.classList.remove('mixing') });
    });
  }
  $('#shuffle').onclick = shuffle;
  /** The text next to the object under the cursor, plain on the page: what it is, why it is here, and for some a button. It goes where it covers the least: under the object if it can, else beside or above it. It waits a moment before it goes, so the cursor can reach the button. */
  let leave = 0, over = false;
  function tell(o, soon) {
    clearTimeout(leave); if (!o && soon) { leave = setTimeout(() => over || tell(null), 240); return }
    if (!o || phone || S.tags !== 'hover' || busy) { note.classList.remove('on'); note.inert = true; over = false; return }
    const [, name, line] = THINGS[o.p], to = LINK[o.p]; note.innerHTML = `<b></b><span></span>${to ? '<br><button class="to"></button>' : ''}`; note.children[0].textContent = name; note.children[1].textContent = line; if (to) { const b = note.lastChild; b.textContent = to[0]; b.onclick = () => cb.link(to[1], o.b) } note.classList.toggle('has', !!to); note.inert = !to;
    const up = desk.scrollTop, y0 = o.y - up, tag = q => ORDER.includes(q.p) ? 32 : 0, who = $('.who'), full = [[pola.offsetLeft - 8, pola.offsetTop - up, pola.offsetLeft + pola.offsetWidth + 8, pola.offsetTop + pola.offsetHeight - up + 8, 1], [who.offsetLeft + 20, who.offsetTop - up, who.offsetLeft + who.offsetWidth - 20, who.offsetTop + who.offsetHeight - up, 1]];
    for (const p of ALL) { const q = T[p]; if (p !== 'pin') { const x = q.x, y = q.y - up; if (q !== o) full.push([x - q.w * .48, y - q.h * .48, x + q.w * .48, y + q.h * .48, 1]); if (tag(q)) full.push([x - 48, y + q.h / 2 + 8, x + 48, y + q.h / 2 + 34, q === o ? 2 : 1]) } }
    let best = null, least = 1e9;
    for (const [n, w] of [230, 190, 300].entries()) {
      note.style.maxWidth = w + 'px'; const a = note.offsetWidth, h = note.offsetHeight, side = o.w / 2 + 14, out = o.p === 'art' ? o.w * .42 : 0; // the papers slide out of the scrapbook on this side
      for (const [m, [x, y, al, fx, fy]] of [[o.x - a / 2, y0 + o.h / 2 + 10 + tag(o), 'center', 0, -4], [o.x + side + out, y0 - h / 2, 'left', -4, 0], [o.x - side - a, y0 - h / 2, 'right', 4, 0], [o.x - a / 2, y0 - o.h / 2 - h - 12, 'center', 0, 4], [o.x + side + out, y0 + o.h / 2 - h, 'left', -4, 0], [o.x - side - a, y0 + o.h / 2 - h, 'right', 4, 0], [o.x + side + out, y0 - o.h / 2, 'left', -4, 0], [o.x - side - a, y0 - o.h / 2, 'right', 4, 0], ...[36, -36, 70, -70].map(d => [o.x - a / 2 + d, y0 + o.h / 2 + 10 + tag(o), 'center', 0, -4])].entries()) {
        const l = clamp(x, 16, W - a - 16), t = clamp(y, 64, H - h - 14); let c = (m > 7 ? 20 + m * 6 : m * 60) + n * 90 + (Math.abs(l - x) + Math.abs(t - y)) * (al === 'center' && t === y ? 2 : 40);
        for (const [x1, y1, x2, y2, k] of full) c += Math.max(0, Math.min(l + a, x2) - Math.max(l, x1)) * Math.max(0, Math.min(t + h, y2) - Math.max(t, y1)) * k;
        if (c < least) { least = c; best = [l, t, al, fx, fy, w] }
      }
    }
    const [l, t, al, fx, fy, w] = best; Object.assign(note.style, { maxWidth: w + 'px', left: l + 'px', top: t + 'px', textAlign: al }); note.style.setProperty('--fx', fx + 'px'); note.style.setProperty('--fy', fy + 'px'); note.classList.add('on');
  }
  note.addEventListener('pointerenter', () => { over = true; clearTimeout(leave) }); note.addEventListener('pointerleave', () => { over = false; tell(null) });
  function hand(o) { // hover, click, and drag to place it somewhere else
    let s = null, far = 0; const b = o.b;
    b.addEventListener('pointerenter', e => { if (e.pointerType !== 'touch') { o.hovT = 1; tell(o); wake() } }); b.addEventListener('pointerleave', () => { o.hovT = 0; tell(null, true); wake() });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { o.hovT = 1; tell(o); wake() } }); b.addEventListener('blur', () => { o.hovT = 0; tell(null); wake() });
    b.addEventListener('pointerdown', e => { far = 0; if (phone || e.button) return; s = [e.clientX - o.x, e.clientY - o.y, e.clientX, e.clientY]; b.setPointerCapture(e.pointerId) });
    b.addEventListener('pointermove', e => { if (!s) return; const d = Math.hypot(e.clientX - s[2], e.clientY - s[3]); if (far <= 6 && d > 6) cb.mark(); far = Math.max(far, d); if (far > 6) { S.put[o.p] = [+((e.clientX - s[0]) / W).toFixed(4), +((e.clientY - s[1]) / D).toFixed(4)]; held = true; layout() } });
    const end = () => { if (s && far > 6) { held = false; layout(); cb.save(); if (b.matches(':hover')) tell(o) } s = null }; b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
    b.addEventListener('click', () => { if (far > 6) { far = 0; return } PLAIN.includes(o.p) ? cb.link(LINK[o.p][1], b) : cb.open(pageOf(o.p), o.p) });
  }
  // a browser also reports a cursor that lies still, whenever the page changes under it. That is no reason to lean: only a real move counts
  const at = cb.cursor, aim = () => { const b = root.getBoundingClientRect(); tx = clamp((at.x - b.left) / W * 2 - 1, -1, 1); ty = clamp(-((at.y - b.top) / H * 2 - 1), -1, 1) };
  root.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || calm || phone) return; const { x, y } = at; at.x = e.clientX; at.y = e.clientY; if (x == null || (x === at.x && y === at.y)) return; aim(); if (canvas.dataset.on) wake() });
  let rolled = 0; desk.addEventListener('scroll', () => { rolled = performance.now(); if (phone) { if (alive()) wake(); return } tell(null); wake() }, { passive: true });

  // how much of the landing text shows, 0 to 1
  const text = v => { if (v === seen) return; seen = v; $('#desk').style.opacity = v; $('.more').style.opacity = v; pola.style.translate = `0 ${(1 - v) * -40}px`; if (T.pin?.snap) T.pin.snap.style.translate = pola.style.translate; const on = v > .5; desk.inert = !on; desk.classList.toggle('on', v > 0) };
  const show = on => { canvas.dataset.on = on ? '1' : ''; canvas.style.visibility = on ? 'visible' : 'hidden' };
  const still = () => { for (const a of [...anims]) if (a.k === 'drop') { anims.delete(a); a.done(false) } }; // objects still on their way down stop where they are
  const away = (skip, ms) => ALL.filter(p => p !== skip && !T[p].snap).forEach((p, n) => T[p].drop < 1 && anim(T[p], 'drop', 1, ms, ease.in, n * 40));
  // the ticket shows the time in Paris: a new print every second while the landing page is up
  const beat = () => { const o = T.ticket; if (o?.snap) { const y = o.y - desk.scrollTop; if (canvas.dataset.on && !busy && !document.hidden && !anims.size && y > -o.h && y < H + o.h && performance.now() - rolled > 400 && o.o.tick()) { lay(o); draw() } } else if (canvas.dataset.on && !busy && !document.hidden && o?.drop < 1 && o.o?.tick()) wake(); setTimeout(beat, 1010 - Date.now() % 1000) }; beat();
  const land = (skip, ms, wait = 0) => lineup().filter(p => p !== skip && !T[p].snap).forEach((p, n) => { T[p].t = 0; if (p !== 'pin') anim(T[p], 'drop', 0, ms, ease.out, wait + n * 90) });
  // the pin comes last: it goes in with a tap, and the photo swings from it
  /** In the intro the pin sets off with the portrait, from just above the screen, and both arrive together. The photo already leans with the cursor on the way, so nothing about it changes once it is there. */
  /** On a phone the pin of the intro is a picture, made before anything moves: no 3D is drawn while the portrait is on its way. */
  const prepare = () => { const o = T.pin; if (phone && o?.o && !o.snap) { lay(o, 0); const a = o.snap; o.snap = null; a.remove(); lay(o); o.snap.air = a; canvas.style.visibility = 'hidden' } }; // air: the same picture without its shadow, for while it is up in the air
  const pin = (ms, e) => {
    prepare(); clear(); show(true); text(1); for (const p of ALL) { if (p !== 'pin') melt(T[p]); T[p].t = 0; T[p].drop = 1 } swing.on = 0; anim(swing, 'on', 1, ms * .6, ease.out); const o = T.pin; if (!o?.o) return;
    const up = Math.max(1, H / 2 - o.y), s = Math.max(1.05, (H / 2 + o.w * .7) / up); o.high = 1 - 1 / s; const pic = o.snap, air = pic?.air, fly = d => { const z = 1 / (1 - d * o.high), m = `translateY(${((1 - z) * up).toFixed(2)}px) scale(${z.toFixed(4)})`; air.style.transform = pic.style.transform = m; pic.style.opacity = clamp(1 - d / .3, 0, 1) };
    if (air) { air.style.cssText = pic.style.cssText; air.style.opacity = 1; air.style.willChange = pic.style.willChange = 'transform'; $('#intro').append(pic, air); fly(1) } // in front of the portrait for as long as it moves
    anim(o, 'drop', 0, ms, e, 0, air && fly).then(ok => { air?.remove(); if (air && o.snap === pic) { laid.append(pic); pic.style.transform = pic.style.opacity = pic.style.willChange = '' } o.high = 0; if (ok) { swing.vz = 40; wake() } });
  };
  const stick = wait => T.pin?.snap ? void (swing.on = 1) : T.pin?.o && anim(T.pin, 'drop', 0, 340 / S.tspeed, ease.in, wait).then(ok => { if (ok) { swing.vz = 62; anim(swing, 'on', 1, 700, ease.out); wake() } });
  const clear = p => ALL.forEach(q => { if (q !== p) { const o = T[q]; for (const a of [...anims]) if (a.o === o && a.k === 't') { anims.delete(a); a.done(false) } o.far = false; if (o.t > 0) { o.t = 0; o.drop = 1 } } });
  const up = () => ALL.forEach(q => { if (!T[q].snap) T[q].drop = 1 }), seenNow = o => { const y = o.y - desk.scrollTop; return !phone || (y > 60 && y < H - 40) };

  const size = (w, h) => { W = w; H = h; fine = 2; stage.size(w, h, Math.min(devicePixelRatio || 1, w < 700 ? 2 : S.sharp || 2)); layout() };
  // the parts of every movement are drawn once behind the intro, so neither the landing nor the first click waits for the graphics card
  if (!calm) {
    size(root.clientWidth || innerWidth, root.clientHeight || innerHeight);
    for (const [p, times] of [['video', [0, .3, .5, 1]], ['photo', [0, .3, .5, .7]], ['sony', [0, .3, .5, .7]], ['art', [0, .5, 1]], ['dev', [0, .4, 1]], ['squeegee', [0, .2, .5, .7]], ['card', [0]], ['ticket', [0]], ['film', [0]], ['pin', [0]]]) for (const t of times) {
      if (!T[p]?.o) continue; await turn(); T[p].t = t; T[p].drop = 0; try { draw() } catch { } T[p].t = 0; T[p].drop = 1;
    }
  }

  if (at.x != null && !calm && !phone) aim();
  return {
    goal(g) { goal = g && { x: g.x - W / 2, y: H / 2 - g.y, w: g.w, h: g.h } },
    /** Puts an object back on the desk at once. */
    back(p) { const o = T[p]; for (const a of [...anims]) if (a.o === o && a.k === 't') { anims.delete(a); a.done(false) } canvas.style.opacity = ''; shine(null); clear(p); still(); o.t = 0; o.drop = 0; busy = null; show(true); text(1); land(p, 800 / S.tspeed); stick(300 / S.tspeed); wake() },
    PIN, T, stage, shuffle, layout, wake, text, strip, size,
    paint(c) { screen?.dispose(); screen = new stage.THREE.CanvasTexture(c); screen.colorSpace = stage.THREE.SRGBColorSpace; screen.generateMipmaps = true; screen.minFilter = stage.THREE.LinearMipmapLinearFilter; screen.anisotropy = 8; wake() }, get busy() { return busy },
    /** Objects fall onto the page. now = no movement. */
    enter(now, wait = 0) { busy = null; clear(); show(true); text(1); for (const p of ALL) T[p].t = 0; if (now || calm) { ALL.forEach(p => T[p].drop = 0); swing.on = 1; return wake() } const down = [...anims].some(a => a.o === T.pin && a.k === 'drop'); for (const p of ALL) if (p !== 'pin' || !down) { melt(T[p]); T[p].drop = 1 } land(null, 950 / S.tspeed, wait); if (!down) stick(0) }, pin, prepare, lean: swing,
    gone() { busy = null; shine(null); anims.clear(); ALL.forEach(p => { melt(T[p]); T[p].t = 0; T[p].drop = 1 }); text(0); show(false); swing.on = 0 },
    /** Plays an object's movement into its page. reveal gets {l, r} in px, or null. Resolves true when it ran to the end. */
    async open(p, reveal, { from = 'home' } = {}) {
      if (!MOVES.includes(p) || !T[p]) p = pageOf(p); const o = T[p], was = busy; still(); clear(p); shine(null); busy = p; tell(null); show(true); o.b.blur(); o.hovT = 0; if (!o.o) { text(0); away(null, 200); reveal({ l: 0, r: 0 }); return true }
      if (calm) { up(); melt(o); o.t = 1; text(0); reveal({ l: 0, r: 0 }); wake(); return true }
      const home = from === 'home' && !was, near = home && seenNow(o); o.far = phone && !near; sharp(1.5);
      if (home) away(p, 420 / S.tspeed); else { up(); text(0) } if (o.t === 0 && !near) o.t = o.mid || (phone ? .12 : 0); melt(o); if (!near) canvas.animate([{ opacity: 0 }, { opacity: 1 }], 160);
      const t0 = o.t; o.drop = 0; draw(); const done = await anim(o, 't', 1, o.o.ms / S.tspeed * (1 - o.t), ease.lin, 0, t => { if (home) text(1 - seg(t, t0, t0 + .16)); show_(o, t, reveal) });
      if (done && phone && busy === p && !FLAT.includes(p)) { sharp(2); draw() }
      if (done && FLAT.includes(p) && busy === p) show(false); return done;
    },
    /** The same movement backwards, to the landing page. */
    async close(p, reveal) {
      const o = T[p]; still(); clear(p); show(true); if (!o.o || calm) { o.t = 0; reveal(null); this.enter(true); return true }
      if (o.t === 0) o.t = 1; o.drop = 0; o.o.rewind?.(); busy = p; let back = false; melt(o); o.far = !seenNow(o); sharp(1.5); draw();
      if (o.far) { // its place is further down the page: it closes in the middle of the screen, then the page comes back
        const end = o.mid || .12, ok = await anim(o, 't', end, o.o.ms / S.tspeed * Math.max(0, o.t - end) * .85, ease.lin, 0, t => { show_(o, t, reveal); canvas.style.opacity = seg(t, end, end + .1) }); if (!ok) { canvas.style.opacity = ''; return ok }
        reveal(null); shine(null); o.far = false; o.t = 0; busy = null; land(p, 800 / S.tspeed); stick(300 / S.tspeed); draw(); canvas.style.opacity = ''; await anim(o, 'in', 1, 240, ease.lin, 0, t => text(t)); o.in = 0; return true;
      }
      const done = await anim(o, 't', 0, o.o.ms / S.tspeed * o.t * .85, ease.lin, 0, t => { show_(o, t, reveal); if (t < .5 && !back) { back = true; land(p, 800 / S.tspeed); swing.on = 0; stick(420 / S.tspeed) } text(1 - seg(t, .05, .4)) });
      if (done) { busy = null; text(1) } return done;
    },
    /** Leaves an open object behind without going home (page to page). */
    leave(p) { const o = T[p]; shine(null); if (!o?.o) return; canvas.animate([{ opacity: 1 }, { opacity: 0 }], 180); setTimeout(() => { if (busy !== p) { o.t = 0; o.far = false; o.drop = 1; wake() } }, 170); if (busy === p) busy = null },
    label(p) { return THINGS[p] }
  };
}
window.Host = Host; window.dispatchEvent(new Event('host'));
