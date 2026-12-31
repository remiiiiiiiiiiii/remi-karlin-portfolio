// The simulated portfolio: intro, four work pages, About, project pages.
// Nothing here knows about the control panel. Site(root, S, on) returns the calls the panel uses,
// so the same file can guide the real build in the Next.js site.
window.Site = function (root, S, on) {
  const $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)];
  const ORDER = ['video', 'photo', 'art', 'dev'], NAME = { video: 'Video', photo: 'Photography', art: 'Art direction', dev: 'Development' };
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let W = 0, H = 0, phone = false, page = 'home', token = 0, rest = false, items = [], hovered = null, open = null, opener = null, live = true;
  const touch = matchMedia('(hover:none) and (pointer:coarse)');
  // previews play by themselves on computers only: never on a phone, with reduced motion, or while nobody can see them
  const auto = () => live && !phone && !calm && !touch.matches && !document.hidden;
  const icon = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const clean = t => String(t).replace(/\s*\u2014\s*/g, ', ');
  const cover = p => p.fm || p.media[0];
  // The travel films are one box, on the Video page and in the list of films. It plays one clip of every trip, Colombia first, and opens a page with all of them.
  const TRIP = (() => { const a = TRAVEL.ids.map(id => PROJECTS.find(p => p.id === id)).filter(Boolean), lead = a.find(p => p.id === 'colombia') || a[0]; if (!lead) return null; return { id: 'travel', title: 'Travel', page: 'video', year: TRAVEL.year, sticker: TRAVEL.sticker, sk: TRAVEL.sk, media: [{ ...cover(lead), list: [lead, ...a.filter(p => p !== lead)].map(p => (p.fm || p.media.find(m => m.s))?.s).filter(Boolean) }] } })();
  const byId = id => id === 'travel' ? TRIP : PROJECTS.find(p => p.id === id), viewOf = id => id === 'travel' ? { type: 'travel' } : { type: 'project', id };

  // ---- small helpers ----
  const bez = (a, b, c, d) => { // cubic-bezier as a function
    const f = (t, p, q) => 3 * p * t * (1 - t) ** 2 + 3 * q * t * t * (1 - t) + t ** 3;
    return x => {
      if (x <= 0) return 0; if (x >= 1) return 1;
      let l = 0, h = 1, t = x;
      for (let i = 0; i < 22; i++) { f(t, a, c) < x ? l = t : h = t; t = (l + h) / 2 }
      return f(t, b, d);
    };
  };
  const natural = bez(.8, 0, .2, 1), brisk = bez(.55, 0, .15, 1), smooth = bez(.5, 0, 0, 1), slowdown = bez(0, 0, 0, 1), lin = x => x;
  const mix = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const shuffle = (a, r) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e };
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');

  // ---- one clock for every move ----
  // A tween belongs to the token it started under. Starting a new move raises the token, which drops the old ones.
  const tweens = new Set(); let raf = 0, last = 0;
  const tween = (ms, ease, fn, delay = 0) => { const k = token; return new Promise(done => { tweens.add({ t: -delay, ms: Math.max(1, ms), ease, fn, k, done }); wake() }) };
  const pause = ms => tween(ms, lin, () => { });
  // The first half of the opening runs in the browser itself instead of on that clock, so it stays smooth while the 3D objects are being built.
  const glides = new Set(), halt = () => { glides.forEach(a => a.cancel()); glides.clear() };
  const glide = (e, from, to, ms, easing, delay = 0) => { const a = e.animate([from, to], { duration: ms, easing, delay, fill: 'backwards' }); Object.assign(e.style, to); glides.add(a); return a.finished.catch(() => { }) };
  // The objects are built in small steps. No step starts while the portrait is on its way: hush(ms, wait) keeps them quiet for ms, from `wait` ms on. near: all are built, only the last bit is left.
  let quietFrom = 0, quietTo = 0, near3d = false; const nap = ms => new Promise(r => setTimeout(r, ms)), hush = (ms, wait = 0) => { quietFrom = performance.now() + wait; quietTo = quietFrom + ms };
  const buildTurn = async () => { do await nap(quietTo && performance.now() >= quietFrom ? 30 : 0); while (performance.now() >= quietFrom && performance.now() < quietTo) };
  const wake = () => { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick) } };
  function tick(now) {
    const dt = clamp(now - last, 0, 48); last = now; raf = 0;
    for (const t of tweens) {
      if (t.k !== token) { tweens.delete(t); continue }
      t.t += dt; if (t.t < 0) continue;
      const p = Math.min(1, t.t / t.ms); t.fn(t.ease(p)); if (p >= 1) { tweens.delete(t); t.done() }
    }
    if ((move(dt / 1000) || tweens.size) && !raf) raf = requestAnimationFrame(tick);
  }

  // ---- previews ----
  const works = $('#works'), field = $('#field');
  // The Video page holds the eight picked films, in order, plus anything the panel sends there. Havas films never join it.
  const list = p => p !== 'video' ? PROJECTS.filter(x => !S.off[x.id] && (S.at[x.id] || x.page) === p)
    : (a => { if (TRIP) a.splice(1, 0, TRIP); return a })(PROJECTS.filter(x => !S.off[x.id] && !x.id.startsWith('havas-') && !TRAVEL.ids.includes(x.id) && (x.feat ? (S.at[x.id] || 'video') === 'video' : S.at[x.id] === 'video')).sort((a, b) => (a.feat || 99) - (b.feat || 99)));
  function build(p) {
    items.forEach(drop); field.textContent = ''; hovered = null; title(null); works.classList.remove('hov'); works.scrollTop = 0;
    const per = p === 'video' ? 1 : S.pics, media = [];
    for (let k = 0; k < per; k++) for (const pr of list(p)) if (pr.media[k]) media.push([pr, p === 'video' ? cover(pr) : pr.media[k], k]);
    items = media.map(([pr, m, k]) => {
      const e = el('button', 'it', `<div class="pic"><img alt="" src="${m.img}" draggable="false"></div><span>${esc(pr.title)}</span>`);
      e.setAttribute('aria-label', 'Open ' + pr.title); field.append(e);
      const i = { e, pr, m, key: pr.id + ':' + k, x: 0, y: 0, hx: 0, hy: 0, w: 0, h: 0, o: 1, s: 1, sx: 0, sy: 0, vx: 0, vy: 0, tx: 0, ty: 0, g: 1, gt: 1, gx: 0, gy: 0 };
      e.addEventListener('pointerenter', ev => ev.pointerType !== 'touch' && hover(i)); e.addEventListener('pointerleave', () => hovered === i && hover(null));
      e.addEventListener('focus', () => e.matches(':focus-visible') && hover(i)); e.addEventListener('blur', () => hovered === i && hover(null));
      e.addEventListener('click', () => { if (!i.dragged) { opener = e; project(pr) } }); drag(i); return i;
    });
    $('#reel').textContent = ''; works.classList.toggle('long', p === 'video'); if (p === 'video') { extras(); reel() }
    layout();
  }
  // among the eight films: the way down to the full list, and the way to the agency work
  let vAll = null, vHav = null;
  function extras() {
    vAll = el('button', 'vx vall glass', `All films${icon('M12 5v14M19 12l-7 7-7-7')}`); vHav = el('button', 'vx hav', `<img src="${AGENCY.sticker}" alt="" draggable="false">`);
    vHav.setAttribute('aria-label', 'Agency work at Havas Play'); vAll.onclick = toReel; vHav.onclick = () => { opener = vHav; enter({ type: 'agency' }) }; field.append(vAll, vHav);
  }
  // Scrolling the Video page brings up every film. The clips of the ones on screen run (computers), and the eight at the top rest meanwhile.
  let runs = null; const shown = new Set(), clip = new Map();
  function reel() {
    const r = $('#reel'); runs?.disconnect(); shown.clear(); clip.clear(); r.innerHTML = allHTML();
    for (const b of r.querySelectorAll('.card')) b.onclick = () => { opener = b; enter({ ...viewOf(b.dataset.id), from: 'all' }) };
    runs = new IntersectionObserver(es => { for (const e of es) e.isIntersecting ? shown.add(e.target) : shown.delete(e.target); reelPlay() }, { root: works, threshold: .35 });
    r.querySelectorAll('.card').forEach(b => runs.observe(b));
  }
  function reelPlay() {
    const on = auto() && rest && !open && page === 'video' && S.play !== 'never';
    for (const b of works.querySelectorAll('#reel .card')) {
      const img = b.querySelector('img'); let v = clip.get(b);
      if (on && shown.has(b) && img.dataset.clip) { if (!v) clip.set(b, v = roll(img, img.dataset.clip.split(' '))); v.play() }
      else if (v) { v.pause(); if (on) { v.end(); clip.delete(b) } }
    }
  }
  // the clips of one project, one after the other, round and round. The next one is loaded behind the one that plays, so the change is a clean cut
  function roll(img, list) {
    const make = src => { const v = el('video'); v.muted = v.playsInline = true; v.loop = list.length === 1; v.preload = 'auto'; v.src = src; v.onplaying = () => { v.classList.add('on'); if (old && old !== v) { const o = old; old = null; setTimeout(() => free(o), 60) } if (list.length > 1 && !next) next = make(list[(n + 1) % list.length]) }; v.onended = turn; img.parentNode.append(v); return v };
    const free = v => { if (!v) return; v.onplaying = v.onended = null; v.pause(); v.removeAttribute('src'); v.load(); v.remove() };
    let n = 0, old = null, next = null, on = false, now = make(list[0]);
    function turn() { n = (n + 1) % list.length; old = now; now = next || make(list[n]); next = null; img.parentNode.append(now); if (on) now.play().catch(() => { }) }
    return { play() { on = true; now.play().catch(() => { }) }, pause() { on = false; now.pause() }, end() { free(now); free(next); free(old) } };
  }
  const toReel = () => { works.scrollTo({ top: $('#reel').offsetTop - (phone ? 52 : 44), behavior: calm ? 'auto' : 'smooth' }) };
  let low = false; works.addEventListener('scroll', () => { if (hovered) hover(null); const l = page === 'video' && works.scrollTop > field.offsetHeight * .8; if (l !== low) { low = l; works.classList.toggle('low', l); films() } }, { passive: true });
  // The Video page is composed by hand on a 1360 x 712 sheet: [left, top, width] for each film, largest first.
  const EDGE = () => phone ? 0 : 44;
  const SLOTS = [[370, 150, 540], [975, 24, 385], [0, 24, 340], [40, 290, 255], [985, 318, 300], [575, 0, 215], [230, 520, 290]], STICK = [1160, 556, 170, 96];
  function compose() {
    const top = 76, bot = 76, px = 40, Aw = W - px * 2 - EDGE(), Ah = H - top - bot, sx = Aw / 1360, sy = Ah / 712, u = Math.min(sx, sy, 1.35), r = rng(S.seed * 131);
    const slots = S.seed === 4 ? SLOTS : [SLOTS[0], ...shuffle(SLOTS.slice(1), r)], jit = (S.mess - 70) / 100 * 70;
    const boxes = items.map((i, k) => { const [x, y, w] = slots[k]; return { cx: x + w / 2 + (r() - .5) * jit, cy: y + w / i.m.ar / 2 + (r() - .5) * jit, w: Math.max(90, 300 + (w - 300) * S.variety / 50) * S.size / 92 * (1 - (S.air - 40) / 250), ar: i.m.ar } });
    const stick = { x: px + STICK[0] * sx, y: top + STICK[1] * sy, w: STICK[2] * u, h: STICK[3] * u };
    let f = 1, rects;
    for (let n = 0; n < 40; n++, f *= .96) {
      rects = boxes.map(b => { const w = b.w * u * f, h = w / b.ar; return { x: clamp(px + b.cx * sx - w / 2, 16, W - w - 16 - EDGE()), y: clamp(top + b.cy * sy - h / 2, 66, H - h - 70), w, h } });
      const all = [...rects, stick];
      if (!all.some((a, i) => all.some((b, j) => j > i && a.x < b.x + b.w + 10 && b.x < a.x + a.w + 10 && a.y < b.y + b.h + 10 && b.y < a.y + a.h + 10))) break;
    }
    return rects;
  }
  // phone: one large film, then pairs of unequal sizes, in the order given
  function column() {
    const R = W - 24, A = R - 32, rows = [[1], [.57, .39], [.88], [.42, .54], [.56, .4]]; let k = 0, y = 76, n = 0; const out = [];
    while (k < items.length) {
      const row = rows[n % rows.length].slice(0, items.length - k); let h = 0;
      row.forEach((q, c) => { const i = items[k + c], w = A * q, hh = w / i.m.ar, dy = c ? 18 : 0; out.push({ x: row.length === 1 ? 16 + (n ? A - w : 0) : c ? R - 16 - w : 16, y: y + dy, w, h: hh }); h = Math.max(h, hh + dy) });
      k += row.length; y += h + 46; n++;
    }
    return [out, y];
  }
  // Each preview gets its own cell of a loose grid, then drifts inside it, so previews never overlap.
  function layout() {
    const n = items.length; if (!W) return;
    const video = page === 'video' && (phone || n <= SLOTS.length), put = (i, q) => { const by = S.moved[page + '/' + i.key]; i.w = q.w; i.h = q.h; i.hx = by && !phone ? by[0] * W - q.w / 2 : q.x; i.hy = by && !phone ? by[1] * H - q.h / 2 : q.y; i.e.style.width = q.w + 'px'; i.e.style.height = q.h + 'px' };
    if (video) {
      let end = H; if (phone) { const [rects, y] = column(); rects.forEach((q, k) => put(items[k], q)); end = y + 220; field.style.height = end + 'px' } else { compose().forEach((q, k) => put(items[k], q)); field.style.height = '100%' }
      if (vHav) {
        const u = Math.min((W - 80 - EDGE()) / 1360, (H - 152) / 712, 1.35);
        Object.assign(vHav.style, phone ? { left: W - 200 + 'px', top: end - 200 + 'px', width: '150px' } : { left: 40 + STICK[0] * (W - 80 - EDGE()) / 1360 + 'px', top: 76 + STICK[1] * (H - 152) / 712 + 'px', width: Math.max(100, STICK[2] * u) + 'px' });
        Object.assign(vAll.style, phone ? { top: end - 172 + 'px', bottom: 'auto', left: '16px' } : { top: 'auto', bottom: '18px', left: '' });
      }
      if (hovered) grow(hovered); wake(); return;
    }
    if (!n) return;
    const r = rng(S.seed * 97 + page.length * 13 + page.charCodeAt(0));
    const u = phone ? 1 : clamp(W / 1280, .7, 1.35), px = phone ? 16 : Math.max(28, W * .045), top = 78, bot = phone ? 100 : 72;
    const Aw = W - px * 2, air = 1 + S.air / 100 * 1.7, varied = S.variety / 100, m = S.mess / 100, g = 14, cap = phone || S.cap ? 24 : 0;
    let cols, rows, Ah = H - top - bot;
    if (phone) { cols = 2; rows = Math.ceil(n * (1 + S.air / 260) / 2); Ah = rows * (Aw / 2 * .98) }
    else { const K = Math.ceil(n * air); cols = clamp(Math.round(Math.sqrt(K * Aw / Ah / 1.2)), 1, K); rows = Math.ceil(K / cols) }
    field.style.height = phone ? top + Ah + bot + 'px' : '100%';
    const cw = Aw / cols, ch = Ah / rows, total = cols * rows, taken = new Set();
    for (let k = 0; k < n; k++) { let c = Math.floor((k + r()) * total / n); while (taken.has(c)) c = (c + 1) % total; taken.add(c) } // one per stretch of the grid, so no side stays empty
    const cells = shuffle([...taken], r);
    items.forEach((i, k) => {
      const c = cells[k], z = (phone ? 132 : S.size * u * (page === 'dev' ? 1.7 : 1)) * (1 + (r() - .5) * 1.5 * varied); let w = i.m.ar >= 1 ? z * Math.sqrt(i.m.ar) * 1.12 : z, h = w / i.m.ar;
      const f = Math.min(1, (cw - g) / w, (ch - g - cap) / h); w *= f; h *= f;
      i.w = w; i.h = h; i.hx = px + (c % cols) * cw + (cw - w) * (.5 + (r() - .5) * m); i.hy = top + Math.floor(c / cols) * ch + (ch - cap - h) * (.5 + (r() - .5) * m);
      const by = S.moved[page + '/' + i.key]; if (by && !phone) { i.hx = by[0] * W - w / 2; i.hy = by[1] * H - h / 2 }
      i.e.style.width = w + 'px'; i.e.style.height = h + 'px';
    });
    if (hovered) grow(hovered);
    wake();
  }
  // where a preview waits in the row before it falls into place
  const spread = () => W * Math.min(S.spread, phone ? 76 : 100) / 200;
  function rowSpots() {
    works.classList.add('lined');
    const by = [...items].sort((a, b) => a.hx + a.w / 2 - b.hx - b.w / 2), n = Math.min(phone ? 4 : S.row, by.length), wide = spread() * 2 - 40, mid = H / 2 + works.scrollTop;
    const pick = new Set(n >= by.length ? by : Array.from({ length: n }, (_, k) => by[Math.round(k * (by.length - 1) / Math.max(1, n - 1))]));
    const row = by.filter(i => pick.has(i)), sum = row.reduce((s, i) => s + i.w, 0), fit = Math.min(1, (wide - 8 * (row.length - 1)) / sum), gap = row.length > 1 ? Math.min((wide - sum * fit) / (row.length - 1), 40) : 0;
    let x = W / 2 - (sum * fit + gap * (row.length - 1)) / 2;
    for (const i of by) { i.out = !pick.has(i); i.rs = 1; i.rx = i.hx; i.ry = i.hy }
    row.forEach((i, k) => {
      if (S.drop === 'strip') { i.rs = fit; i.rx = x - i.w * (1 - fit) / 2; x += i.w * fit + gap }
      else if (S.drop === 'pile') { i.rx = W / 2 - i.w / 2 + ((k * 7) % 5 - 2) * 5; i.rs = 1.25 }
      else i.rx = W / 2 + (i.hx + i.w / 2 - W / 2) * wide / W - i.w / 2;
      i.ry = mid - i.h / 2;
    });
  }
  const waitInRow = () => { for (const i of items) { i.x = i.rx; i.y = i.ry; i.s = i.rs; i.o = i.out ? 0 : 1 } };
  const settle = () => { works.classList.remove('lined'); for (const i of items) { i.x = i.hx; i.y = i.hy; i.o = i.s = 1 } rest = true; films(); wake() };
  function grow(i) { // the previewed item swells and stays inside the page
    const g = phone ? 1 : Math.max(1, Math.min(S.grow, (W - 40) / i.w, (H - (S.titleAt === 'bottom' ? 150 + S.tsize * 1.15 : 130)) / i.h)), hw = i.w * g / 2, hh = i.h * g / 2, cx = i.hx + i.w / 2, cy = i.hy + i.h / 2;
    i.gt = g; i.gx = phone ? 0 : clamp(cx, hw + 20, W - hw - 20) - cx; i.gy = phone ? 0 : clamp(cy, works.scrollTop + hh + 66, works.scrollTop + H - hh - (S.titleAt === 'bottom' ? 76 + S.tsize * 1.15 : 64)) - cy;
  }
  function move(dt) {
    let busy = false; const st = 300, da = 15, mass = 2, steps = Math.max(1, Math.round(dt / .008)), d = dt / steps;
    for (const i of items) {
      if (rest) { const f = 1 - Math.exp(-dt * 11), dx = i.hx - i.x, dy = i.hy - i.y; if (Math.abs(dx) + Math.abs(dy) > .05) { i.x += dx * f; i.y += dy * f; busy = true } else { i.x = i.hx; i.y = i.hy } }
      for (let k = 0; k < steps; k++) { i.vx += (-st * (i.sx - i.tx) - da * i.vx) / mass * d; i.vy += (-st * (i.sy - i.ty) - da * i.vy) / mass * d; i.sx += i.vx * d; i.sy += i.vy * d }
      if (Math.abs(i.vx) + Math.abs(i.vy) + Math.abs(i.sx - i.tx) + Math.abs(i.sy - i.ty) > .05) busy = true;
      const want = hovered === i ? i.gt : 1;
      if (Math.abs(want - i.g) > .001) { i.g += (want - i.g) * (1 - Math.exp(-dt * 13)); busy = true } else i.g = want;
      const q = i.gt > 1 ? clamp((i.g - 1) / (i.gt - 1), 0, 1) : 0;
      i.e.style.transform = `translate3d(${(i.x + i.sx + i.gx * q).toFixed(2)}px,${(i.y + i.sy + i.gy * q).toFixed(2)}px,0) scale(${(i.s * i.g).toFixed(4)})`; i.e.style.opacity = i.o;
      if (i.g !== i.gd) { i.gd = i.g; i.e.style.setProperty('--g', i.g.toFixed(3)) }
    }
    return busy;
  }
  function hover(i) {
    if (i && (!rest || phone || open || S.arrange)) return; if (hovered === i) return;
    const old = hovered; hovered = i; if (old) old.e.classList.remove('on');
    works.classList.toggle('hov', !!i); if (i) { i.e.classList.add('on'); grow(i) } title(i); wake();
  }
  // every clip on the page runs, muted and looped, for as long as the page is in view. They wait for the objects to land: eight clips starting at once halve the frame rate
  function film(i) {
    if (!i.v && i.m.list?.length > 1) { const r = roll(i.e.querySelector('img'), i.m.list); i.v = { play: async () => r.play(), pause: r.pause, remove: r.end, load() { }, removeAttribute() { } } }
    if (!i.v) { i.v = el('video'); i.v.muted = i.v.loop = i.v.playsInline = true; i.v.preload = 'auto'; i.v.src = i.m.s; i.v.onplaying = () => i.v.classList.add('on'); i.e.querySelector('.pic').append(i.v) }
    i.v.play().catch(() => { });
  }
  const drop = i => { if (!i.v) return; i.v.pause(); i.v.removeAttribute('src'); i.v.load(); i.v.remove(); i.v = null };
  function films() {
    const on = auto() && rest && !open && S.play !== 'never' && isWork(page) && !(page === 'video' && works.scrollTop > field.offsetHeight * .8);
    for (const i of items) { if (!i.m.s) continue; if (on) film(i); else if (phone || calm || touch.matches || S.play === 'never') drop(i); else i.v?.pause() }
    dev.refresh(); reelPlay(); sheetPlay();
  }
  document.addEventListener('visibilitychange', () => films());
  let tOut = 0;
  function title(i) {
    const t = $('#title'); clearTimeout(tOut); if (!i) { t.className = 'out'; tOut = setTimeout(() => t.textContent = '', 480); return }
    let k = 0; const sp = s => [...String(s)].map(c => `<i style="--i:${k++}">${esc(c)}</i>`).join(''); t.className = '';
    t.innerHTML = `<div aria-hidden="true"><p>${sp(i.pr.title)}</p><time>${sp(i.pr.year)}</time></div>`;
    if (S.titleAt === 'beside') { const g = i.gt, cx = i.hx + i.w / 2 + i.gx, cy = i.hy + i.h / 2 + i.gy, right = cx + i.w * g / 2 + 12, w = t.firstChild.offsetWidth; t.style.setProperty('--tx', (right + w < W - 12 ? right : cx - i.w * g / 2 - 12 - w) + 'px'); t.style.setProperty('--ty', cy - i.h * g / 2 + 'px') }
  }
  root.addEventListener('pointermove', e => { // previews lean with the cursor, the near ones most
    if (e.pointerType === 'touch' || phone || !rest) return; const b = root.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top + works.scrollTop, reach = Math.min(W, H);
    for (const i of items) { const q = calm ? 0 : Math.max(0, 1 - Math.hypot(x - i.hx - i.w / 2, y - i.hy - i.h / 2) / reach) ** 2; i.tx = (x / W - .5) * S.follow * q; i.ty = ((y - works.scrollTop) / H - .5) * S.follow * q }
    wake();
  });
  function drag(i) { // only while "Move by hand" is on
    let s = null;
    i.e.addEventListener('pointerdown', e => { i.dragged = false; if (!S.arrange || phone || e.button) return; e.preventDefault(); s = [e.clientX - i.hx, e.clientY - i.hy]; i.e.setPointerCapture(e.pointerId); on.mark() });
    i.e.addEventListener('pointermove', e => { if (!s) return; i.dragged = true; i.hx = i.x = clamp(e.clientX - s[0], 0, W - i.w); i.hy = i.y = clamp(e.clientY - s[1], 60, H - i.h); wake() });
    const end = () => { if (!s) return; s = null; i.dragged = true; S.moved[page + '/' + i.key] = [+((i.hx + i.w / 2) / W).toFixed(4), +((i.hy + i.h / 2) / H).toFixed(4)]; on.save() };
    i.e.addEventListener('pointerup', end); i.e.addEventListener('pointercancel', end);
  }

  // ---- the brackets and the row between them ----
  const L = $('#in1'), R = $('#in2'), bl = $('#br1'), br = $('#br2'), flick = $('#flick'), pile = $('#pile'), intro = $('#intro');
  const place = (e, x, y, s = 1) => e.style.transform = `translate(${x}px,${y}px) scale(${s})`;
  const isize = () => S.isize * (phone ? .8 : 1);
  const stand = (x, y) => ({ transform: `translate(${x}px,${y}px) scale(1)` });
  function brackets(h) { // where they stand when the row between them is 2h wide
    const c = H / 2, bh = bl.offsetHeight / 2, wh = L.offsetHeight / 2, gap = isize() * .28;
    return [[L, stand(W / 2 - h - bl.offsetWidth - gap - L.offsetWidth, c - wh)], [bl, stand(W / 2 - h - bl.offsetWidth, c - bh)], [br, stand(W / 2 + h, c - bh)], [R, stand(W / 2 + h + br.offsetWidth + gap, c - wh)]];
  }
  let wiping = false; const slit = h => { if (!wiping) works.style.clipPath = h == null ? '' : `inset(0 ${Math.max(0, W / 2 - h)}px)` };
  const see = (es, o) => es.forEach(e => e.style.opacity = o);
  const ready = src => { const i = new Image(); i.src = src; return Promise.race([i.decode().catch(() => { }), new Promise(r => setTimeout(r, 2500))]).then(() => i) };
  const chrome = off => ['#nav', '#mail', '#dock'].forEach(q => $(q).classList.toggle('off', off));

  async function scatter(sp, k) {
    slit(null); const st = Math.min(S.stagger, 900 / Math.max(1, items.length));
    items.forEach(i => i.a = [i.x, i.y, i.s]);
    await Promise.all(shuffle(items, rng(5)).map((i, a) => tween((i.out ? 700 : 1150) / sp, i.out ? lin : smooth, t => {
      if (i.out) { i.x = i.hx; i.y = i.hy; i.o = t } else { i.x = mix(i.a[0], i.hx, t); i.y = mix(i.a[1], i.hy, t); i.s = mix(i.a[2], 1, t) }
    }, (i.out ? 300 : 0) / sp + a * st / sp)));
    if (k === token) settle();
  }

  // ---- the opening ----
  // It began as the opening of remygodet.fr, and starts faster. The name and its brackets rise 20px and open to both sides before they have quite stopped.
  // Nothing in it waits for the 3D objects: they are built behind it, and if they are late (a slow phone) they fall onto the page after the portrait has landed.
  // While they open, the pictures come on one by one between them, always the same time apart, each with a short fade, further to the right and on top of the last, as if somebody put them down by hand.
  // One fade takes away the name, the brackets and all pictures but the last: the portrait, which moves to its place and becomes the polaroid.
  const unframe = () => { const s = $('.pola').style; s.opacity = s.translate = s.rotate = s.scale = '' }; // what the intro did to the polaroid is taken off again
  // the pictures of the row, asked for as soon as this file runs. No Havas work here, whatever page it is on, and no screenshots of apps: they do not sit well next to photographs
  const names = () => {
    const own = p => list(p).filter(x => !x.id.startsWith('havas-')), at = (p, n) => own(p)[n] && cover(own(p)[n]).img, eight = [0, 1, 2, 3, 4, 5, 6, 7];
    const pool = (S.flash === 'video' ? own('video').map(p => cover(p).img) : eight.flatMap(n => [at('video', n), PHOTOS[n * 3 % PHOTOS.length].img, at('art', n)])).filter(Boolean); return [...pool.slice(0, S.icount), 'm/portrait.jpg'];
  };
  let asked = S.intro && !calm && (!S.paths || location.pathname === '/') ? (src => ({ key: src.join(), loads: src.map(ready) }))(names()) : null;
  const stack = () => { const src = names(), was = asked; asked = null; return was?.key === src.join() ? was.loads : src.map(ready) }; // used once: a picture can only lie in one row
  async function play() {
    const k = ++token; tweens.clear(); halt(); hush(0); closeProject(true); rest = false; S.arrange = false; flick.textContent = pile.textContent = ''; intro.classList.remove('live', 'under'); unframe(); see([L, R, bl, br, flick, pile], 0);
    leavePage(page); page = 'home'; tabs(); on.page(page); const home = $('#home'), po = $('.pola'); home.scrollTop = 0; words(); host?.gone(); home.classList.add('wait');
    if (!S.intro || calm) { begin(); chrome(false); await hostReady; if (k !== token) return; home.classList.remove('wait'); host.enter(calm); return }
    chrome(true); intro.classList.add('live'); const sp = S.ispeed, z = isize(), sec = n => n * 1000 / sp;[L.textContent, R.textContent] = S.words === 'initials' || phone ? ['R.', 'K'] : ['Remi', 'Karlin'];
    const loads = stack(), all = [L, bl, br, R], near = z * .3, edge = bl.offsetWidth + z * .28 + Math.max(L.offsetWidth, R.offsetWidth); // edge: what stands on each side of the pictures
    const t0 = performance.now(), rise = brackets(near); rise.forEach(([e, p]) => { e.style.transform = p.transform; glide(e, { opacity: 0, translate: '0 20px' }, { opacity: 1, translate: '0 0' }, sec(.45), 'cubic-bezier(0,0,0,1)') });
    // the pictures are light and were asked for before anything else. On a slow line the row is made of those that have come after a second, the portrait always among them
    const im = []; loads.forEach((p, n) => p.then(i => im[n] = i)); await Promise.race([Promise.all(loads), Promise.all([pause(1000), loads.at(-1)])]); if (k !== token) return;
    // the row: sizes differ a little, proportions stay as they are
    const seen = Object.values(im).filter((i, n, a) => i.naturalWidth || n === a.length - 1), N = seen.length, rnd = rng(S.seed * 17 + 3), room = W - 2 * (edge + z * .3 + (phone ? 12 : 40)), big = clamp(Math.min(W / 1440, H / 860), 1, 1.7), side = Math.min(S.fsize * big, room * .42, H * .36);
    const row = seen.map((i, n) => { const a = (i.naturalWidth || 4) / (i.naturalHeight || 5), q = side * (n === N - 1 ? 1.1 : [.82, 1.12, .94, 1.2, .76, 1.04][n % 6] + (rnd() - .5) * .1), c = Math.min(1, H * .6 / (q / Math.sqrt(a))); return { i, w: q * Math.sqrt(a) * c, h: q / Math.sqrt(a) * c, a } });
    const step = N > 1 ? Math.max(4, Math.min(S.istep * big, (room - row[0].w / 2 - row[N - 1].w / 2) / (N - 1))) : 0; 
    // put down by hand: the steps are uneven, and no two neighbours lie at the same height
    const mess = S.imess / 100, high = Math.min(side * .62, H * .17) * mess; let last = 0; row.forEach((r, n) => { r.x = n * step + (n && n < N - 1 ? (rnd() - .5) * step * 1.5 * mess : 0); let y; do y = rnd() * 2 - 1; while (Math.abs(y - last) < .4); last = y; r.y = y * high * (n === N - 1 ? .3 : 1) });
    const l = Math.min(...row.map(r => r.x - r.w / 2)), r_ = Math.max(...row.map(r => r.x + r.w / 2)); row.forEach(r => r.x += W / 2 - (l + r_) / 2); const far = Math.min((r_ - l) / 2 + z * .3, W / 2 - edge - 12);
    const me = row[N - 1]; pile.style.opacity = 1;
    row.forEach(r => { r.i.alt = ''; r.e = r === me ? flick : r.i; (r === me ? flick : pile).append(r.i); r.e.style.cssText = `width:${r.w}px;height:${r.h}px;opacity:0`; r.at = (y, o = 1) => { r.e.style.opacity = o; place(r.e, r.x - r.w / 2, H / 2 - r.h / 2 + r.y + y) } });
    // the brackets start to open, and the first picture follows as soon as there is room for it
    // All of it is handed to the browser at once, before the objects take the processor
    const gap = sec(S.igap / 1000), wait = Math.max(0, sec(.3) - performance.now() + t0), wide = brackets(far);
    const down = [...wide.map(([e, p], n) => glide(e, rise[n][1], p, sec(.62), 'cubic-bezier(.3,0,.1,1)', wait)), ...row.map((r, n) => { r.at(0, 0); return glide(r.e, { opacity: 0 }, { opacity: 1 }, sec(.2), 'linear', wait + sec(.14) + n * gap) })];
    const runs = wait + sec(.34) + (N - 1) * gap; if (!near3d) hush(4000, runs); requestAnimationFrame(() => requestAnimationFrame(begin));
    await Promise.all(down); if (k !== token) return;
    // the row lies still for a moment. If the objects are almost done it lies a little longer, so that the pin can come down with the photo
    await nap(sec(phone ? .05 : .2)); if (near3d) await Promise.race([hostReady, nap(sec(.35))]); if (k !== token) return;
    const h3 = host, leave = phone ? brisk : natural; if (h3) { h3.layout(); h3.prepare() } else home.classList.add('on'); hush(sec(1) + 200); // h3: the objects, if they are ready
    // everything but the portrait fades while it sets off
    tween(sec(.26), lin, t => { see(all, 1 - t); row.forEach(r => r !== me && r.at(0, 1 - t)) });
    // the portrait lands as the polaroid and the pin comes down with it, while the menu comes in and the objects fall onto the page.
    // On the way it takes on all that the polaroid has: the reflection, the lean, the paper. So nothing changes once it is there
    const pw = po.offsetWidth, ph = po.offsetHeight, q = { x: po.offsetLeft + pw * .07, y: po.offsetTop + ph * .06, w: pw * .86, h: ph * .76 };
    const ox = po.offsetLeft + pw / 2 - q.x, oy = po.offsetTop + ph * .042 - q.y, lean = h3 ? h3.lean : { x: 0, y: 0, z: 0 }; // the pin, seen from the corner of the picture (PIN in scene/host.js): the photo turns around it
    po.style.opacity = 0; intro.classList.add('under'); h3?.pin(sec(1), leave); const soon = (ms, f) => pause(ms).then(() => k === token && f());
    soon(sec(.55), () => { intro.classList.remove('live'); chrome(false); home.classList.remove('wait'); h3?.enter(false, phone ? sec(.4) : 0) }); tween(sec(.3), lin, t => po.style.opacity = t, sec(phone ? .24 : .36)); // the paper. On a phone the objects wait for the photo: drawing them would make it stutter
    await tween(sec(1), leave, t => {
      const w = mix(me.w, q.w, t), h = mix(me.h, q.h, t), f = flick.style; f.width = w + 'px'; f.height = h + 'px'; f.transformOrigin = `${ox * w / q.w}px ${oy * h / q.h}px`; f.setProperty('--k', clamp(t / .8, 0, 1).toFixed(3)); f.setProperty('--gl', lean.y.toFixed(2));
      f.transform = `translate(${mix(me.x - me.w / 2, q.x, t)}px,${mix(H / 2 + me.y - me.h / 2, q.y, t)}px) perspective(900px) rotateZ(${S.tilt * t + lean.z}deg) rotateX(${lean.x}deg) rotateY(${lean.y}deg)`;
      // the paper is under the photo all the way, at the same angle and size
      const u = w / q.w, v = h / q.h, p = po.style; p.scale = `${u} ${v}`; p.rotate = `${S.tilt * (t - 1)}deg`; p.translate = `${mix(me.x - me.w / 2, q.x, t) + ox * u - q.x - ox}px ${mix(H / 2 + me.y - me.h / 2, q.y, t) + oy * v - q.y - oy}px`;
    }); if (k !== token) return;
    flick.style.opacity = 0; unframe(); pile.textContent = ''; hush(0); if (!h3) hostReady.then(() => { if (k === token) host.enter() });
  }
  function skip() {
    if (!intro.classList.contains('live')) return false;
    const k = ++token; tweens.clear(); halt(); hush(0); begin(); intro.classList.remove('live'); see([L, R, bl, br, flick, pile], 0); chrome(false); unframe(); $('#home').classList.remove('wait'); if (!host) $('#home').classList.add('on'); hostReady.then(() => { if (k === token) host.enter() }); return true;
  }

  // ---- addresses ----
  // On the real site (S.paths) every page, About and every project has its own address, so a link opens the right place and the browser's Back button works everywhere. In the lab only the pages leave a #name.
  const PATHS = { home: '/', video: '/video', photo: '/photography', art: '/art-direction', dev: '/development' };
  const same = (a, b) => !!a && !!b && a.type === b.type && a.id === b.id, addr = s => s.v ? '/work/' + (s.v.type === 'agency' ? 'havas-play' : s.v.type === 'travel' ? 'travel' : s.v.id) : s.a ? '/about' : PATHS[s.p];
  const named = () => { const t = S.titles?.[location.pathname.replace(/(.)\/$/, '$1')]; if (t) document.title = t };
  function note(s, swap) { // s: {p: page, v: project or agency, a: About}. swap keeps the same step in the history
    if (!S.paths) { if (!s.v && !s.a && !swap) try { history.pushState(s, '', s.p === 'home' ? '#' : '#' + s.p) } catch { } return }
    const u = addr(s); if (!swap && u === location.pathname) swap = true; history[swap ? 'replaceState' : 'pushState']({ ...s, k: swap ? history.state?.k : 1 }, '', u); named();
  }
  function read() { // what an address stands for
    const u = location.pathname.replace(/(.)\/$/, '$1'), id = u.startsWith('/work/') && u.slice(6); if (u === '/about') return { p: 'home', a: 1 };
    if (id === 'havas-play') return { p: 'home', v: { type: 'agency' } }; if (id && byId(id)) return { p: 'home', v: viewOf(id) };
    return { p: Object.keys(PATHS).find(k => PATHS[k] === u) || 'home' };
  }
  function moved(s) { // the browser's Back and Forward
    named();
    if (s.v) {
      if (open) { if (same(view, s.v)) return; if (same(trail.at(-1), s.v)) return stepBack(); trail.push({ ...view, y: sheet.scrollTop, key: '.back' }); render({ ...s.v }); sheetPlay(); return focusBack() }
      const f = () => enter({ ...s.v }, false, true); return s.p === page ? f() : Promise.resolve(go(s.p, true)).then(f);
    }
    if (open && s.p === page) return closeProject(); if (s.a) return toAbout(true); go(s.p, true);
  }
  async function start() { // the first page: the opening plays on the front page only, any other address opens straight away
    const s = read(), was = S.intro; history.replaceState({ ...s }, '', location.pathname + location.search); if (s.p !== 'home' || s.v || s.a) S.intro = false;
    const done = play(); S.intro = was; if (s.v) enter({ ...s.v }, true, true); await done; if (s.a) toAbout(true, true); else if (s.p !== 'home' && page === 'home' && !open) go(s.p, true);
  }

  // ---- moving between pages ----
  // Every page but the landing one is opened by an object (scene/host.js). The object says how much of the page may be seen.
  // where the cursor is, known from the first moment: the 3D scene loads later, and the photo should lean before it lands, not after
  const cursor = {}; addEventListener('pointermove', e => { if (e.pointerType !== 'touch' && !host) { cursor.x = e.clientX; cursor.y = e.clientY } }, { passive: true });
  /** The polaroid and the text under it. z: how far the photo has swung. Until the objects are there, the room they will take is kept free. */
  function place3d(z = 0) {
    const D = Math.max(H, 660), u = clamp(Math.min(W / 1440, D / 860), .6, 1.3), pw = S.pola * (phone ? .92 : u), po = $('.pola'), who = $('.who');
    po.style.width = pw + 'px'; po.style.height = pw * 1.22 + 'px'; po.style.left = W / 2 - pw / 2 + 'px'; po.style.top = (phone ? 84 : 88 * Math.max(.92, u)) + 'px'; po.style.transform = `perspective(900px) rotateZ(${S.tilt + z}deg)`;
    const top = po.offsetTop + pw * 1.22 + (phone ? 34 : 34 * u), tw = phone ? W - 40 : Math.min(470, W * .36); who.style.width = tw + 'px'; who.style.left = W / 2 - tw / 2 + 'px'; who.style.top = top + 'px'; const below = top + who.offsetHeight;
    if (!host) $('#desk').style.height = (phone ? below + 44 + 3 * ((W / 2 - 16) * .82 + 90) : D) + 'px'; return { D, u, pw, below };
  }
  $('#home').classList.add('bare'); // no names of objects on the page before the objects
  // begin: the objects are built from here on. In the opening that is once the row of pictures is in the browser's hands
  let begin; const begun = new Promise(r => begin = r);
  let host = null; const hostReady = new Promise(ok => { const start = () => begun.then(() => window.Host(root, S, { turn: buildTurn, place: place3d, near: () => { near3d = true; if (performance.now() < quietFrom) quietTo = 0 }, cursor, mark: on.mark, save: on.save, open: (p, by) => p === 'squeegee' ? pull() : go(p, false, by), about: () => toAbout(), link: (id, b) => { opener = b; if (id.startsWith('film:')) go('photo', false, 'photo', id.slice(5)); else if (id === WEAR.ticket) pull('ticket'); else project(byId(id)) } }).then(h => { host = h; host.size(W, H); $('#home').classList.remove('bare'); wireBook(); ok() })); window.Host ? start() : addEventListener('host', start, { once: true }) });
  let homeY = 0, via = 'photo'; const thing = p => p === 'photo' ? via : p; // Photography opens with the Olympus or with the Sony. Back plays the one that opened it
  // the search (search.js): on the map the photos that match grow and the rest shrink, on a phone only the ones that match are shown
  let scores = null; const cell = (src, ar, alt = '') => `<img src="${src}" alt="${esc(alt)}" loading="lazy" style="aspect-ratio:${ar}">`;
  const tellMap = () => $('#photo iframe')?.contentWindow.postMessage({ scores }, '*');
  function cols() {
    const b = $('#photo .cols div'); if (!b) return; if (!scores) return void (b.innerHTML = PHOTOS.map(p => cell(p.img, p.ar)).join(''));
    const { photos, SHOWN } = PHOTO_SEARCH, own = i => S.paths ? '/images/photography/small/' + photos[i].f : PHOTOS.find(p => p.img === `p/${i}.webp`)?.img;
    b.innerHTML = photos.map((p, i) => i).filter(i => scores[i] >= SHOWN && own(i)).sort((a, z) => scores[z] - scores[a] || a - z).map(i => cell(own(i), photos[i].ar, photos[i].alt)).join(''); b.parentNode.scrollTop = 0;
  }
  const find = window.Search($('#find'), { isPhone: () => phone, calm, on: { size: () => bend(), scores(s) { scores = s && Array.from(s); phone ? cols() : tellMap() } } });
  const photoOff = () => { const f = $('#photo'); f.classList.remove('on'); f.style.display = 'none'; find.close() }; // display none also stops the map drawing
  function photoOn(words) {
    const f = $('#photo'); f.style.display = 'block';
    if (phone) { if (!f.querySelector('.cols')) { f.querySelector('iframe')?.remove(); f.prepend(el('div', 'cols', '<div></div>')); cols() } }
    else if (!f.querySelector('iframe')) { f.querySelector('.cols')?.remove(); const i = el('iframe'); i.title = 'Photo map'; i.src = 'map/index.html'; i.onload = () => scores && tellMap(); f.prepend(i) }
    void f.offsetWidth; f.classList.add('on'); find.open(); if (words) find.set(words); bend();
  }
  // the Development page (dev.js)
  const devBox = $('#dev'); let devOn = false;
  const dev = window.Dev({ root, S, esc, calm, auto, isPhone: () => phone, live: box => live && !document.hidden && (box === sheet ? !!open : page === 'dev' && devOn && !open), act: (a, id, b) => { opener = b; if (a === 'photo') go('photo'); else project(byId(id)) } });
  function devBuild() { const y = devBox.scrollTop; devBox.innerHTML = `<div class="dvp">${dev.page(list('dev'))}</div>`; dev.wire(devBox); devBox.querySelectorAll('.cv').forEach(preview); devBox.scrollTop = y }
  function devLeave() { devOn = false; dev.unwire(devBox); devBox.textContent = ''; devBox.scrollTop = 0 }
  const flatBook = () => !host?.T.art.o, isWork = p => p === 'video' || (p === 'art' && flatBook());
  const sheetOf = p => p === 'photo' ? $('#photo') : p === 'dev' ? devBox : isWork(p) ? works : $('#book');
  // rv: null = still covered, {l, r} = pixels cut off on each side, clip = the page shows inside this outline only
  function uncover(p, rv) { const e = sheetOf(p); wiping = !!rv && (rv.l > .5 || rv.r > .5 || !!rv.clip); e.style.visibility = rv ? 'visible' : 'hidden'; e.style.clipPath = rv?.clip ? `polygon(${rv.clip.map(([x, y]) => x.toFixed(1) + 'px ' + y.toFixed(1) + 'px').join()})` : wiping ? `inset(0 ${Math.max(0, rv.r)}px 0 ${Math.max(0, rv.l)}px)` : '' }
  const parting = new Set(); // pages on their way out. If something else is pressed before they are gone, tidy() takes them away
  const tidy = () => { for (const p of [...parting]) { parting.delete(p); const now = page; page = p; leavePage(p); page = now } };
  function leavePage(p) {
    if (p === 'home') return; const e = sheetOf(p); wiping = false; e.style.clipPath = ''; e.style.opacity = ''; e.style.visibility = 'hidden'; $('#eject').hidden = true; $('#book').classList.remove('on');
    if (p === 'photo') photoOff(); if (p === 'dev') devLeave(); if (isWork(p)) { slit(null); see([bl, br], 0); build('none') }
  }
  // the squeegee opens the B1NBAGS project: it prints the page while it is pulled down the screen, and wipes it off again on the way back
  // the metro ticket opens Modessec, whose first film starts in the metro: it flies up to where that film plays and turns into it
  const WEAR = { squeegee: 'b1nbags', ticket: 'modessec' }, three = $('#three'); let worn = false, held = false, folding = false;
  const print = rv => { if (worn === 'ticket') { sheet.style.opacity = rv ? rv.o ?? 1 : 0; three.style.opacity = rv?.c ?? 1 } else sheet.style.clipPath = !rv ? 'inset(0 0 100% 0)' : rv.y != null ? `inset(0 0 ${(H - rv.y).toFixed(1)}px 0)` : '' };
  const spot = () => { const f = sheet.querySelector('.fr'); if (!f) return null; const b = root.getBoundingClientRect(), r = f.getBoundingClientRect(), z = b.width / W || 1; return { x: (r.left + r.width / 2 - b.left) / z, y: (r.top + r.height / 2 - b.top) / z, w: r.width / z, h: r.height / z } };
  const bare = () => { sheet.style.clipPath = sheet.style.opacity = three.style.opacity = ''; root.classList.remove('pull', 'ride'); held = false };
  async function pull(by = 'squeegee') {
    await hostReady; if (open || worn || page !== 'home') return; skip(); ++token; tidy(); $('#home').classList.remove('wait'); worn = by; opener = host.T[by].b; print(null); root.classList.add(by === 'ticket' ? 'ride' : 'pull'); held = by === 'ticket'; enter({ type: 'project', id: WEAR[by] }, true);
    if (by === 'ticket') host.goal(spot()); const done = await host.open(by, print, { from: 'home' });
    if (by === 'ticket' && done && worn === by) { held = false; three.style.opacity = ''; sheetPlay() }
  }
  async function wipe() { // the sheet stays up until the last of it is gone
    const by = worn; let done = true, s = by === 'ticket' && spot(); held = false; folding = true;
    if (s && s.y < s.h * .2) { host.back(by); if (!calm) await sheet.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' }).finished; sheet.getAnimations().forEach(a => a.id || a.cancel()); worn = false } // scrolled past the film: there is nothing left for the ticket to come out of
    else { if (s) host.goal(s); done = await host.close(by, print); worn = false }
    folding = false; if (open) return done; sheet.style.transition = 'none'; sheet.classList.remove('on', 'now'); void sheet.offsetWidth; sheet.style.transition = ''; bare(); free(); sheet.textContent = ''; if (opener?.isConnected) opener.focus({ preventScroll: true }); return done;
  }
  async function go(to, past, by, words) {
    if (to === 'about') to = 'home'; if (S.paths && !past && (to === page || (open && worn && to === 'home'))) note({ p: to }); if (to === 'squeegee') return page === 'home' ? pull() : undefined; if (worn && to === 'home') { token++; return open ? closeProject() : wipe() } if (open) closeProject(false, true); if (to === page) { if (to === 'home') $('#home').scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); return }
    const k = ++token, from = page; tweens.clear(); halt(); hush(0); begin(); see([L, R, bl, br, flick, pile], 0); intro.classList.remove('live'); chrome(false); unframe(); $('#home').classList.remove('wait'); hover(null); S.arrange = false; rest = false; films();
    await hostReady; if (k !== token) return; tidy(); page = to; tabs(); on.page(to); $('#eject').hidden = true; $('#book').classList.remove('on'); if (!past) note({ p: to });
    if (from === 'home') homeY = $('#home').scrollTop;
    if (to === 'home') { parting.add(from); $('#home').scrollTop = phone && past === true ? homeY : 0; if (from === 'dev' && !calm) { devOn = false; dev.refresh(); const c = await dev.paint(devBox, W, H, ready); if (k !== token) return; host.paint(c) } for (const p of ORDER) if (p !== from) leaveQuiet(p, from); await host.close(thing(from), rv => k === token && uncover(from, rv)); if (k === token) { parting.delete(from); leavePage(from); items = []; tabs() } return }
    if (from !== 'home') { // from one page to another: this one fades, the next object comes in halfway through its movement
      const e = sheetOf(from); parting.add(from); host.leave(thing(from)); if (!calm) await tween(180, lin, t => e.style.opacity = 1 - t); if (k !== token) return; tidy();
    }
    if (to === 'photo') via = by || 'photo';
    if (to === 'dev') { devBox.scrollTop = 0; devBuild(); dev.paint(devBox, W, H, ready).then(c => k === token && host.paint(c)) } else if (isWork(to)) { build(to); works.style.opacity = 1; rowSpots(); waitInRow(); wake() } else if (to === 'photo') photoOn(words);
    uncover(to, null); let falling = null;
    const done = await host.open(thing(to), rv => { if (k !== token) return; uncover(to, rv); if (rv && to === 'video' && !falling) falling = calm ? 1 : scatter(S.cspeed, k) }, { from }); if (!done || k !== token) return;
    uncover(to, { l: 0, r: 0 }); if (to === 'dev') { devOn = true; dev.refresh(); bend() } if (to === 'photo') $('#photo').classList.add('on'); if (isWork(to) && (to !== 'video' || calm)) settle();
    if (to === 'video') ejectAt(); if (to === 'art' && !flatBook()) { $('#book').classList.add('on'); bookBar(); bend() }
  }
  const leaveQuiet = (p, from) => { if ((p === 'photo') !== (from === 'photo')) { if (p === 'photo') photoOff() } };
  addEventListener('popstate', e => S.paths ? moved(e.state || read()) : go(e.state?.p || 'home', true));

  // the SD card in the right edge: a click ejects it
  function ejectAt() { const o = host.T.video.o, b = $('#eject'); if (!o?.edge) return; const q = o.edge({ W, H, strip: host.strip() }); b.hidden = false; Object.assign(b.style, { left: q.x + 'px', top: q.y + 'px', width: q.w + 'px', height: q.h + 'px' }) }
  $('#eject').onclick = () => go('home');

  // the scrapbook: pointer, keys and the small bar under it
  function wireBook() {
    const o = host.T.art.o, pad = $('#pad'); if (!o?.turn) return; const xy = e => { const b = root.getBoundingClientRect(), z = b.width / W || 1; return [(e.clientX - b.left) / z, (e.clientY - b.top) / z] }; let down = false;
    pad.addEventListener('pointerdown', e => { if (e.button) return; down = true; pad.setPointerCapture(e.pointerId); o.down(...xy(e)); host.wake() });
    pad.addEventListener('pointermove', e => { o.move(...xy(e)); pad.style.cursor = o.cursor?.(...xy(e)) || ''; host.wake() });
    const up = e => { if (!down) return; down = false; o.up(...xy(e)); host.wake() }; pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    pad.addEventListener('pointerleave', () => { o.out?.(); host.wake() }); const wave = () => { if (page === 'art' && !open && !document.hidden && o.wave?.()) host.wake() }; setInterval(wave, 4600);
    o.onPick(id => { opener = $('#pad'); project(byId(id)) }); o.onChange(bookBar);
    $('#book .pv').onclick = () => { o.turn(-1); host.wake() }; $('#book .nt').onclick = () => { o.turn(1); host.wake() };
    // the names under the scrapbook follow what is in it: hidden work leaves, new case studies join
    $$('#book .names button').forEach(b => byId(b.dataset.b) || b.remove()); for (const n of window.BOOK || []) if (!$(`#book .names [data-b="${n.id}"]`)) { const b = el('button', '', esc(n.title)); b.dataset.b = n.id; $('#book .names').append(b) }
    $('#book .names').onclick = e => { const b = e.target.closest('button'); if (b) { b.getAttribute('aria-current') ? (opener = b, project(byId(b.dataset.b))) : o.goTo(b.dataset.b); host.wake() } };
  }
  function bookBar() { const s = host.T.art.o.state(); $$('#book .names button').forEach(b => { b.dataset.b === s.id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current') }); const c = $('#book .names [aria-current]'), n = c?.parentNode; if (c && phone) n.scrollTo({ left: c.offsetLeft - (n.clientWidth - c.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' }); $('#book .pv').disabled = s.spread <= 0 && !(phone && s.side); $('#book .nt').disabled = s.spread >= s.spreads - 1 && (!phone || !!s.side); host.wake() }

  function tabs() {
    const t = $('#tabs'), a = t.querySelector(`[data-p=${page}]`), th = $('#thumb'), n = isWork(page) || page === 'dev' ? list(page).length : 0;
    [...t.querySelectorAll('button')].forEach(b => b.removeAttribute('aria-current')); a?.setAttribute('aria-current', 'page');
    if (a) { th.style.width = a.offsetWidth + 'px'; th.style.transform = `translateX(${a.offsetLeft}px)` } th.style.opacity = a ? 1 : 0;
    $('#hint').textContent = '';
  }
  let turn = 0, quiet = 0;
  works.addEventListener('wheel', e => { // one scroll moves one page
    if (phone || !S.wheel || !rest || open || (page === 'video' && (e.deltaY < 0 ? works.scrollTop > 0 : works.scrollTop < works.scrollHeight - H - 2))) return; const n = performance.now(); if (n - quiet > 260) turn = 0; quiet = n; turn += e.deltaY;
    if (Math.abs(turn) > 160) { const a = ORDER[ORDER.indexOf(page) + Math.sign(turn)]; turn = 0; if (a) go(a) }
  }, { passive: true });

  // ---- the sheet that rises over the previews: a project or the agency work ----
  const sheet = $('#sheet'), BACK = 'm12 19-7-7 7-7M19 12H5', ORDERED = ['Client', 'Year', 'Roles']; // the only details a project page gives
  let view = null, trail = [], gen = 0, pics = null, blobs = [], seen = null, clips = null;
  const havas = () => [...AGENCY.main, ...AGENCY.also].filter(id => !S.off[id]).map(byId);
  const TRAVELS = TRAVEL.ids;
  const films_ = () => PROJECTS.filter(p => !p.id.startsWith('havas-') && !S.off[p.id] && CONTENT[p.id]?.films.length);
  const travels = () => TRAVELS.map(id => films_().find(p => p.id === id)).filter(Boolean), others = () => films_().filter(p => !TRAVELS.includes(p.id));
  const time = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const out = (url, label, cls = '') => `<a class="${cls}" href="${esc(url)}" target="_blank" rel="noopener">${esc(label)}</a>`;

  // The covers of the Havas Play work are the clients' logos, [file, size]. Louis Burton has no logo file, so its name sticker stands in.
  const LOGO = { 'havas-kfc': ['b-kfc.svg', 1], 'havas-renault': ['b-renault.svg', 1.62], 'havas-nissan': ['b-nissan.svg', 1.62], 'havas-sanofi': ['b-sanofi.svg', .95], 'havas-allianz': ['b-allianz.svg', .88], 'havas-kellogs': ['b-kelloggs.svg', 1.3], 'havas-paris-fc': ['b-parisfc.svg', 2], 'havas-ffj': ['b-judo.webp', .62], 'havas-internal': ['b-havas-play.webp', 1.5], 'havas-louis-burton': ['havas-louis-burton.svg', 1.75] };
  function card(p, sub, clips) {
    const g = LOGO[p.id]; if (g) return `<button class="card" data-id="${p.id}"><span class="pic lg"><img src="s/${g[0]}" alt="" style="--k:${g[1]}" loading="lazy"></span><b>${esc(clean(p.full || p.title))}</b>${sub ? `<small>${esc(clean(sub))}</small>` : ''}</button>`;
    const m = p.fm || p.media.find(m => m.s) || p.media[0];
    return `<button class="card" data-id="${p.id}"><span class="pic" style="aspect-ratio:${Math.max(.8, Math.min(1.78, m.ar))}"><img src="${m.img}" alt="" loading="lazy"${clips || m.s ? ` data-clip="${clips || m.s}"` : ''}></span><b>${esc(clean(p.full || p.title))}</b>${sub ? `<small>${esc(clean(sub))}</small>` : ''}</button>`;
  }
  function facts(rows, links = '') {
    return `<div class="side"><dl>${rows.filter(r => r[1]).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>${links}</div>`;
  }
  // a die-cut sticker whose corner lifts when it is pointed at: the front is cut along a diagonal, and a copy mirrored across that line is its paper back (site.css)
  function sticker(o, size = 1, cls = '') {
    const [w, h, corner] = o.sk, r = w / h, src = new URL(o.sticker, document.baseURI).href;
    return `<span class="sticker ${cls}" style="--k:${(Math.sqrt(r) * size).toFixed(3)};--ratio:${r.toFixed(4)};--corner:${corner};--art:url('${src}')" aria-hidden="true"><img class="front" src="${src}" alt="" width="${w}" height="${h}" draggable="false"><span class="fold"><span class="paper"></span></span></span>`;
  }
  const own = u => S.paths ? u.replace('https://remikarlin.com', '') : u; // the lab has no copy of the large files, so there they come from the site
  const heading = (o, name) => `<h1 class="ttl">${S.name === 'sticker' && o.sk ? `<span class="sr">${esc(name)}</span>${sticker(o, 1, 'top')}` : esc(name)}</h1>`;
  // the first sentence or two stands next to the headline, the rest further down
  function split(text, lead = 230) {
    const a = clean(text).split(/(?<=[.!?])\s+(?=[A-Z])/), rest = []; let n = 1;
    while (n < a.length && a.slice(0, n + 1).join(' ').length <= lead) n++;
    for (let i = n; i < a.length; i += 2) rest.push(a.slice(i, i + 2).join(' '));
    if (rest.length > 1 && rest.at(-1).length < 90) rest.push(rest.splice(-2).join(' '));
    return { lead: a.slice(0, n).join(' '), rest };
  }
  const lede = (head, text) => `<div class="lede rv"><h2>${esc(clean(head))}</h2><p>${esc(split(text).lead)}</p></div>`;
  function notes(text, rows, links = '') {
    const { rest } = split(text), work = rest.length ? `<div class="work"><h2 class="lab">The work</h2>${rest.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : '';
    return `<section class="notes rv${work ? '' : ' bare'}" aria-label="Notes and credits">${work}${facts(rows, links && `<div class="links">${links}</div>`)}</section>`;
  }
  // one film: a silent preview, and the whole film with its sound in the same frame when it is asked for
  const PLAY = 'M6 3l14 9-14 9V3z';
  function filmFig(f, x, words) {
    const d = x || { ar: 1.778 }, name = esc(clean(f.title)), full = f.src || f.yt ? `${f.src ? ` data-src="${esc(f.src)}" data-q="${f.q}"` : ''}${f.yt ? ` data-yt="${esc(f.yt)}"` : ''}` : d.full ? ` data-full="${esc(own(d.full))}"` : '';
    const pre = d.big ? `<video muted loop playsinline preload="none" poster="${own(d.poster)}" src="${own(d.big)}" aria-hidden="true" tabindex="-1"></video>` : '';
    const btn = full ? `<button class="watch" aria-label="Watch ${name}"><span class="wf glass">${icon(PLAY)}Watch film</span></button>` : d.soon ? '<span class="wf glass soon">Full film coming soon</span>' : '';
    return `<figure class="film" style="--ar:${d.ar}"><div class="fr" data-name="${name}"${full}>${pre}${btn}</div>${words || d.d ? `<figcaption><h3>${name}</h3>${f.sec ? `<span>${time(f.sec)}</span>` : ''}${d.d ? `<p>${esc(clean(d.d))}</p>` : ''}</figcaption>` : ''}</figure>`;
  }
  // wide films in pairs (an odd one first, alone), tall ones up to three in a row
  function filmRows(a) {
    const wide = a.filter(f => f.ar >= .95), tall = a.filter(f => f.ar < .95), rows = [];
    if (wide.length % 2) rows.push(wide.slice(0, 1)); for (let i = wide.length % 2; i < wide.length; i += 2) rows.push(wide.slice(i, i + 2));
    for (let i = 0; i < tall.length; i += 3) rows.push(tall.slice(i, i + 3));
    return rows.map(r => `<div class="films rv${r[0].ar < 1.2 ? ' small' : ''}">${r.map(f => f.html).join('')}</div>`).join('');
  }
  // pictures in rows of equal height. `fill` is how wide a row gets, in heights: 3 is two 3:2 pictures side by side
  function shotRows(a, fill) {
    const want = [].concat(fill), rows = []; let row = [], sum = 0;
    for (const s of a) { row.push(s); sum += s.ar; if (sum >= want[rows.length % want.length] - .05) { rows.push(row); row = []; sum = 0 } }
    if (row.length) { if (rows.length && sum < 1.4) rows.at(-1).push(...row); else rows.push(row) } // what is left joins the last row rather than standing alone at a giant size
    return rows;
  }
  function gallery(c, p, cover) {
    return c.gal.map((g, i) => {
      const name = esc(clean(g.title)), n = g.ar.length, a = g.ar.map((ar, k) => ({ ar, k })).slice(cover && !i ? 1 : 0); if (!a.length) return '';
      const head = g.title === 'Creative process' && c.process ? `<div class="lede small rv"><h2>Creative process</h2><p>${esc(clean(c.process))}</p></div>` : `<h2 class="lab">${name}</h2>`;
      const rows = shotRows(a, a.length > 12 ? [3, 4.5] : a.length === 10 ? [3, 4.5] : a.length === 9 ? [3.4, 3.4, 3.4, 5.2] : 2.4).map(r => {
        const wide = r.reduce((t, s) => t + s.ar, 0), whole = Math.max(wide, wide < 1.4 ? 1.9 : 0);
        return `<div class="row rv">${r.map(s => `<button class="shot${s.ar > 1.2 ? ' wd' : ''}" data-i="${g.from_ + s.k}" style="--ar:${s.ar};--part:${(s.ar / whole).toFixed(4)}" aria-label="${esc(clean(p.full || p.title))}, ${name}, picture ${s.k + 1} of ${n}. Open large"><img alt=""></button>`).join('')}</div>`;
      }).join('');
      return `<section class="shots${a.length > 9 ? ' long' : ''}">${head}${rows}${g.title === 'Mood board' && p.board ? `<p>${out(p.board, 'Open the mood board in Milanote', 'pill glass')}</p>` : ''}</section>`;
    }).join('');
  }
  function projectHTML(p) {
    if (dev.has(p.id)) return dev.one(p.id);
    const c = CONTENT[p.id], name = clean(p.full || p.title), h1 = heading(p, name);
    if (!c) { // a project without a page of its own words
      const media = p.media.map((m, n) => `<figure class="plain">${m.l ? `<video muted loop playsinline controls preload="none" poster="${m.img}" src="${m.l}" aria-label="${esc(name)}, clip ${n + 1}"></video>` : `<img src="${m.img}" alt="${esc(name)}, picture ${n + 1}">`}</figure>`);
      return `${h1}${media[0]}${lede(p.headline || name, p.about)}${media.length > 1 ? `<div class="pair">${media.slice(1).join('')}</div>` : ''}${notes(p.about, [['Year', esc(p.year)], ['Role', p.roles.map(esc).join('<br>')]], p.url ? out(p.url, p.link, 'pill glass') : '')}`;
    }
    const credits = { ...(p.client && { Client: p.client }), ...(p.year && { Year: p.year }), ...(p.loc && { Location: p.loc }), ...c.credits };
    const rows = Object.entries(credits).filter(([k]) => ORDERED.includes(k)).sort(([a], [b]) => ORDERED.indexOf(a) - ORDERED.indexOf(b)).map(([k, v]) => [k, esc(clean(v)).replace(/ · /g, '&nbsp;· ')]);
    const links = (c.links || []).map(l => out(l.url, l.label, 'pill glass')).join('') + (c.insta ? out(c.insta, 'Instagram', 'pill glass') : '');
    const intro = lede(p.headline || c.sub, c.text), end = notes(c.text, rows, links);
    const a = c.films.map((f, n) => ({ ar: p.fx?.[n]?.ar || 1.778, html: filmFig(f, p.fx?.[n], c.films.length > 1) })), [first, ...rest] = a;
    if (first) {
      const top = a.length > 1 && a.every(f => f.ar < .95) ? filmRows(a) + intro : first.ar < .95 ? `<div class="split">${first.html}${intro}</div>${filmRows(rest)}` : first.html + intro + filmRows(rest);
      return h1 + top + gallery(c, p) + end;
    }
    if (p.cover) return `${h1}<button class="shot cover" data-i="0" style="--ar:${c.gal[0].ar[0]}" aria-label="${esc(name)}, ${esc(clean(c.gal[0].title))}, picture 1 of ${c.gal[0].ar.length}. Open large"><img src="${own(p.cover)}" alt=""></button>${intro}${gallery(c, p, true)}${end}`;
    return h1 + gallery(c, p) + intro + end; // pictures only: they take the film's place
  }
  function agencyHTML() {
    const c = CONTENT['havas-play'], A = AGENCY, group = (ids, label, cls) => { const a = ids.filter(id => !S.off[id]).map(byId); return a.length ? `<section class="group"><h2>${esc(label)}</h2><div class="cards ${cls}">${a.map(p => card(p, (A.subs[p.id] || '').replace(/ · Havas Play$/, ''))).join('')}</div></section>` : '' };
    const rows = Object.entries({ Year: A.year, ...c.credits }).filter(([k]) => ORDERED.includes(k)).map(([k, v]) => [k, esc(clean(v)).replace(/ · /g, '&nbsp;· ')]);
    return `${heading(A, A.title + ', agency work')}${lede(A.headline, c.text)}${group(A.main, A.mainLabel, 'big')}${group(A.also, A.alsoLabel, 'small')}${notes(c.text, rows)}`;
  }
  function allHTML() {
    const group = (a, label, cls = '', sub = () => '', clips = () => '') => a.length ? `<section class="group"><h2>${label}</h2><div class="cards ${cls}">${a.map(p => card(p, [p.year, p.loc, sub(p)].filter(Boolean).join(', '), clips(p))).join('')}</div></section>` : '';
    const trip = TRIP && `<section class="group trip"><h2>Travel</h2><div class="cards">${card({ ...TRIP, full: TRAVEL.headline }, TRAVEL.year, TRIP.media[0].list.join(' '))}</div></section>`;
    const count = p => { const n = CONTENT[p.id].films.length; return n > 1 ? n + ' films' : '' }; // a project previews all its films in turn, starting with the one on its picture
    const every = p => { const first = (p.fm || p.media.find(m => m.s))?.s; return [...new Set([first, ...CONTENT[p.id].films.map(f => f.clip && `v/${f.clip}-s.mp4`)].filter(Boolean))].join(' ') };
    return `<h2 class="hd">All films</h2>${group(others(), 'Projects', 'two', count, every)}${trip || ''}`;
  }
  function travelHTML() {
    const lead = TRIP.media[0].list[0], a = travels().sort((x, y) => (cover(y).s === lead) - (cover(x).s === lead));
    return `${heading(TRIP, 'Travel')}${lede(TRAVEL.headline, TRAVEL.text)}<section class="group"><h2 class="sr">Trips</h2><div class="cards seven">${a.map(p => card(p, [p.loc, p.year].filter(Boolean).join(', '))).join('')}</div></section>${notes(TRAVEL.text, [['Year', esc(TRAVEL.year)], ['Roles', TRAVEL.roles.map(esc).join('&nbsp;· ')]])}`;
  }
  // where "Next" leads: along the list the page was opened from
  function after(p) {
    const from = trail.at(-1)?.type || view.from, films = TRAVELS.includes(p.id) ? travels() : others(), here = list(isWork(page) || page === 'dev' ? page : p.page), its = list(p.page);
    const a = p.id.startsWith('havas-') && from !== 'all' && (from === 'agency' || p.page === 'agency') || p.page === 'agency' && from !== 'all' ? havas() : from === 'all' || TRAVELS.includes(p.id) ? films : here.includes(p) ? here : its.includes(p) ? its : films;
    const n = a[(a.indexOf(p) + 1) % a.length]; return n && n !== p ? n : null;
  }

  function render(v) {
    free(); view = v;
    const p = v.type === 'project' ? byId(v.id) : null, nx = p ? after(p) : others()[0];
    const body = p ? projectHTML(p) : v.type === 'travel' ? travelHTML() : agencyHTML(), wide = p && dev.has(p.id), name = nx && clean(nx.full || nx.title);
    const foot = nx ? `<section class="nxt" aria-label="Next project"><h2 class="lab">Next project</h2><button class="nx">${S.name === 'sticker' && nx.sk ? `<span class="sr">${esc(name)}</span>${sticker(nx, 1.32)}` : `<b>${esc(name)}</b>`}</button></section>` : '';
    sheet.innerHTML = `<article class="pp ${v.type}${wide ? ' wide' : ' show'}"><button class="back glass">${icon(BACK)}Back</button>${body}${foot}</article>`;
    sheet.setAttribute('aria-label', p ? clean(p.full || p.title) : v.type === 'travel' ? 'Travel films' : 'Agency work'); sheet.scrollTop = 0; open = { id: p ? p.id : v.type === 'travel' ? 'travel' : 'havas-play' };
    sheet.querySelector('.back').onclick = back;
    const n = sheet.querySelector('.nx'); if (n) n.onclick = () => fly(n, () => { const to = viewOf(nx.id); render({ ...to, from: v.from }); note({ p: page, v: to }, true); focusBack() });
    for (const b of sheet.querySelectorAll('.card')) { b.onclick = () => step({ type: 'project', id: b.dataset.id }, `.card[data-id="${b.dataset.id}"]`); preview(b) }
    for (const b of sheet.querySelectorAll('.shot')) b.onclick = () => large(b);
    for (const b of sheet.querySelectorAll('.watch')) b.onclick = () => whole(b.parentNode);
    if (p && dev.has(p.id)) dev.wire(sheet); hang(p); watch(); bend();
  }
  // the next project's sticker moves up to become the title of the page it opens
  function fly(b, go) {
    const from = b.querySelector('.sticker'); if (!from || !document.startViewTransition || calm) return go();
    from.style.viewTransitionName = 'project-sticker'; let to = null;
    const t = document.startViewTransition(() => { go(); to = sheet.querySelector('.sticker.top'); if (to) { to.classList.add('still'); to.style.viewTransitionName = 'project-sticker' } });
    t.ready.catch(() => { }); t.finished.catch(() => { }).then(() => { if (to) to.style.viewTransitionName = '' });
  }
  const focusBack = () => setTimeout(() => sheet.querySelector('.back')?.focus({ preventScroll: true }), 60);
  function enter(v, now, past) { // from outside the sheet
    if (folding) { folding = false; const by = worn; worn = false; bare(); host.back(by) } // a project opened again while the last one was still closing
    if (!past) note({ p: page, v: { type: v.type, id: v.id } });
    sheet.classList.toggle('now', !!now); trail = []; hover(null); render(v); sheet.querySelector('.sticker.top')?.classList.add(now ? 'still' : 'late'); sheet.classList.add('on'); sheet.inert = false; works.inert = true; films(); bend(); if (!(now && past)) focusBack();
  }
  function step(v, key) { trail.push({ ...view, y: sheet.scrollTop, key }); render(v); note({ p: page, v: { type: v.type, id: v.id } }); sheetPlay(); focusBack() } // one level further in
  function back() { // with an address, a step back is the browser's own
    if (S.paths && history.state?.v && history.state.k) return history.back();
    if (S.paths) note(trail.length ? { p: page, v: { type: trail.at(-1).type, id: trail.at(-1).id } } : { p: page }, true);
    stepBack();
  }
  function stepBack() {
    const v = trail.pop(); if (!v) return closeProject();
    render(v); sheet.querySelector('.sticker.top')?.classList.add('still'); sheet.scrollTop = v.y; sheetPlay(); setTimeout(() => sheet.querySelector(v.key)?.focus({ preventScroll: true }), 60);
  }
  const project = p => { if (!p) return; if (p.id === 'havas-play') return enter({ type: 'agency' }); enter(viewOf(p.id)) };
  function closeProject(now, stay) {
    if (!open) return; shut(true); cutFilm(); open = view = null; trail = []; sheet.inert = true; works.inert = false; if (worn && !now && !stay) { for (const v of sheet.querySelectorAll('video')) v.pause(); films(); return wipe() }
    worn = false; sheet.classList.remove('on'); bare();
    for (const v of sheet.querySelectorAll('video')) v.pause();
    setTimeout(() => { if (!open) { free(); sheet.textContent = '' } }, now ? 0 : 820); films();
    if (!now && !stay && opener?.isConnected) opener.focus({ preventScroll: true });
    sheet.classList.remove('now');
  }

  // a card runs its clip while it is pointed at or focused
  function preview(b) {
    const img = b.querySelector('img'); if (!img.dataset.clip) return; let v = null;
    const go_ = () => { if (v || !auto() || S.play === 'never') return; v = el('video'); v.muted = v.loop = v.playsInline = true; v.src = img.dataset.clip; img.after(v); v.play().catch(() => { }) };
    const end = () => { v?.remove(); v = null };
    b.addEventListener('pointerenter', e => e.pointerType !== 'touch' && go_()); b.addEventListener('pointerleave', end); b.addEventListener('focus', () => b.matches(':focus-visible') && go_()); b.addEventListener('blur', end);
  }
  // The previews on a page run silently, one at a time: with two, Chrome drops the whole page from 60 frames a second to 30.
  // It is the film under the cursor, else the one nearest the middle of the screen. On a phone nothing plays until it is tapped.
  const inView = new Set(); let pointed = null;
  function sheetPlay() {
    const on = !!open && !held && auto() && S.play !== 'never', box = sheet.getBoundingClientRect(), mid = box.top + box.height / 2;
    const away = f => { const r = f.getBoundingClientRect(); return Math.abs((r.top + r.bottom) / 2 - mid) };
    const pick = !on ? null : inView.has(pointed) ? pointed : [...inView].sort((a, b) => away(a) - away(b))[0];
    for (const f of sheet.querySelectorAll('.fr')) { const v = f.querySelector(':scope>video:not(.whole)'); if (!v) continue; if (f === pick && !f.classList.contains('on')) v.play().catch(() => { }); else v.pause() }
    if (!on) for (const v of sheet.querySelectorAll('.plain video')) if (!open || v.muted) v.pause();
  }
  // the whole film, in the frame its preview was in. One at a time
  function cutFilm() { for (const f of sheet.querySelectorAll('.fr.on')) { f.querySelector('.whole').remove(); f.classList.remove('on') } }
  function whole(f) {
    cutFilm(); const yt = f.dataset.yt, name = f.dataset.name, base = f.dataset.src, v = el('video'); let w = v;
    const tube = () => { w = el('iframe', 'whole'); w.title = name; w.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen'; w.allowFullscreen = true; w.referrerPolicy = 'strict-origin-when-cross-origin'; w.src = `https://www.youtube-nocookie.com/embed/${yt}?rel=0&autoplay=1&playsinline=1`; return w };
    if (!base && yt) tube();
    else {
      v.playsInline = v.autoplay = true; v.preload = 'auto'; v.setAttribute('aria-label', name); v.poster = f.querySelector(':scope>video')?.poster || '';
      if (base) sizes(v, base, f.dataset.q.split(',').map(Number), () => { if (!yt || !w.isConnected) return; const old = w; old.replaceWith(tube()) }); else v.src = f.dataset.full;
      if (phone) { v.controls = true; v.setAttribute('controlslist', 'nodownload') } else w = controls(v, name);
      v.addEventListener('ended', () => { if (!w.isConnected) return; if (document.fullscreenElement) document.exitFullscreen(); v.webkitExitFullscreen?.(); cutFilm(); sheetPlay(); f.querySelector('.watch')?.focus({ preventScroll: true }) });
    }
    w.classList.add('whole'); f.append(w); f.classList.add('on'); sheetPlay(); (w.querySelector?.('button') || w).focus({ preventScroll: true }); if (w.tagName !== 'IFRAME') v.play().catch(() => { });
  }
  /** Every film is there in several heights. The sharpest one the screen can show comes first; when the connection cannot keep up it goes on in the next one down, from the same moment. */
  function sizes(v, base, q, fail) {
    const long = Math.max(screen.width, screen.height) * devicePixelRatio, net = navigator.connection, want = net?.saveData ? 1080 : phone || long < 2400 ? 1440 : 2160;
    let n = Math.max(0, q.findIndex(h => h <= want)), stalls = 0, late = 0;
    const load = at => { v.src = `${base}-${q[n]}.mp4`; if (at) v.addEventListener('loadedmetadata', () => { v.currentTime = at }, { once: true }); v.play().catch(() => { }) };
    const lower = () => { clearTimeout(late); if (n + 1 >= q.length || !v.isConnected) return false; n++; stalls = 0; load(v.currentTime); return true };
    v.addEventListener('error', () => { if (v.isConnected && !lower()) fail() });
    v.addEventListener('waiting', () => { if (v.seeking) return; clearTimeout(late); late = setTimeout(lower, ++stalls > 2 ? 0 : 2600) });
    for (const e of ['playing', 'pause', 'seeking']) v.addEventListener(e, () => clearTimeout(late));
    load();
  }
  // the player on a computer. The icons are Lucide's: play, pause, volume-2, volume-x, maximize, minimize
  const ICON = { play: 'M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z', pause: 'M15 3h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1h-3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM6 3h3a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z', loud: 'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298zM16 9a5 5 0 0 1 0 6M19.364 18.364a9 9 0 0 0 0-12.728', mute: 'M11 4.702a.7.7 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.7.7 0 0 0 11 19.298zM16.5 14.5l5-5M16.5 9.5l5 5', big: 'M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3', small: 'M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3' };
  function controls(v, name) {
    const w = el('div', 'play', `<div class="bar glass"><button class="pp_"></button><span class="now">0:00</span><input type="range" min="0" max="1000" step="1" value="0" aria-label="Place in the film"><span class="all"></span><button class="mu"></button><button class="fu"></button></div>`), $w = s => w.querySelector(s), line = $w('input'), clock = s => time(Math.floor(s || 0)); w.prepend(v); w.setAttribute('role', 'group'); w.setAttribute('aria-label', name);
    const set = (b, i, t) => { b.innerHTML = icon(ICON[i]); b.setAttribute('aria-label', t) }, state = () => { set($w('.pp_'), v.paused ? 'play' : 'pause', v.paused ? 'Play' : 'Pause'); set($w('.mu'), v.muted ? 'mute' : 'loud', v.muted ? 'Sound on' : 'Sound off'); const b = document.fullscreenElement === w; set($w('.fu'), b ? 'small' : 'big', b ? 'Leave full screen' : 'Full screen') };
    let idle = 0, drag = false; const stir = () => { w.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => { if (!v.paused && !drag && !$w('.bar').matches(':has(:focus-visible)')) w.classList.add('idle') }, 2200) };
    const toggle = () => { v.paused ? v.play().catch(() => { }) : v.pause() }, full = () => document.fullscreenElement ? document.exitFullscreen() : w.requestFullscreen?.().catch(() => { });
    const show = () => { const d = v.duration || 0; if (!drag) line.value = d ? v.currentTime / d * 1000 : 0; line.style.setProperty('--at', line.value / 10 + '%'); $w('.now').textContent = clock(drag ? line.value / 1000 * d : v.currentTime); line.setAttribute('aria-valuetext', `${$w('.now').textContent} of ${clock(d)}`); if (d) $w('.all').textContent = clock(d) };
    for (const e of ['play', 'pause', 'volumechange']) v.addEventListener(e, () => { state(); stir() }); for (const e of ['timeupdate', 'durationchange', 'seeked']) v.addEventListener(e, show);
    for (const [e, on] of [['waiting', 1], ['loadstart', 1], ['playing', 0], ['canplay', 0]]) v.addEventListener(e, () => w.classList.toggle('load', !!on));
    line.addEventListener('input', () => { drag = true; show(); if (v.duration) v.currentTime = line.value / 1000 * v.duration }); for (const e of ['change', 'pointerup']) line.addEventListener(e, () => { drag = false; stir() });
    v.onclick = toggle; v.ondblclick = full; $w('.pp_').onclick = toggle; $w('.mu').onclick = () => { v.muted = !v.muted }; $w('.fu').onclick = full; w.onpointermove = stir; w.addEventListener('focusin', stir); w.addEventListener('fullscreenchange', () => { state(); stir() });
    w.addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase(), jump = { arrowleft: -5, arrowright: 5 }[k]; if (k === ' ' && e.target.tagName === 'BUTTON') return; if (k === ' ' || k === 'k') toggle(); else if (k === 'f') full(); else if (k === 'm') v.muted = !v.muted; else if (jump) v.currentTime = clamp(v.currentTime + jump, 0, v.duration || 0); else return; e.preventDefault(); e.stopPropagation(); stir() });
    state(); stir(); return w;
  }
  function watch() {
    inView.clear(); pointed = null; clips = new IntersectionObserver(es => {
      for (const e of es) { const t = e.target; if (t.classList.contains('rv')) { if (e.isIntersecting) { t.classList.add('in'); clips.unobserve(t) } } else if (e.intersectionRatio >= .29) inView.add(t); else inView.delete(t) }
      sheetPlay();
    }, { root: sheet, threshold: [0, .3, .5, .7, .85, 1] });
    for (const f of sheet.querySelectorAll('.fr')) { clips.observe(f); f.onpointerenter = e => { if (e.pointerType !== 'touch') { pointed = f; sheetPlay() } }; f.onpointerleave = () => { pointed = null } }
    for (const r of sheet.querySelectorAll('.rv')) clips.observe(r);
  }
  // gallery pictures come packed in one file; each is unpacked as it nears the view and freed when the page goes
  const url = i => blobs[i] ||= URL.createObjectURL(new Blob([Uint8Array.from(atob(pics[i]), c => c.charCodeAt(0))], { type: 'image/webp' }));
  function hang(p) {
    const shots = [...sheet.querySelectorAll('.shot')]; if (!p || !shots.length) return; const k = gen;
    fetch(`g/${p.id}.json?v=${CONTENT[p.id].v}`).then(r => r.json()).then(a => {
      if (k !== gen) return; pics = a;
      seen = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { e.target.firstChild.src = url(+e.target.dataset.i); seen.unobserve(e.target) } }, { root: sheet, rootMargin: '600px' });
      for (const s of shots) if (!s.firstChild.getAttribute('src')) seen.observe(s);
    }).catch(() => { });
  }
  function free() { gen++; dev.unwire(sheet); shut(true); seen?.disconnect(); clips?.disconnect(); blobs.forEach(u => u && URL.revokeObjectURL(u)); blobs = []; pics = null }

  // ---- one picture, large ----
  const big = el('div'); big.id = 'big'; big.hidden = true; big.setAttribute('role', 'dialog'); big.setAttribute('aria-modal', 'true'); big.setAttribute('aria-label', 'Picture');
  big.innerHTML = `<img alt=""><button class="x glass" aria-label="Close">${icon('M18 6 6 18M6 6l12 12')}</button><button class="pv glass" aria-label="Previous picture">${icon('m15 18-6-6 6-6')}</button><button class="nt glass" aria-label="Next picture">${icon('m9 18 6-6-6-6')}</button><p aria-live="polite"></p>`; root.append(big);
  let bi = 0, bs = [];
  const fill = () => { const b = bs[bi], img = big.querySelector('img'); img.src = url(+b.dataset.i); img.alt = b.getAttribute('aria-label').replace('. Open large', ''); big.querySelector('p').textContent = `${bi + 1} of ${bs.length}` };
  const turnBig = d => { bi = (bi + d + bs.length) % bs.length; fill() };
  const behind = v => { sheet.inert = v; $('#nav').inert = v; $('#dock').inert = v };
  function large(b) { if (!pics) return; bs = [...sheet.querySelectorAll('.shot')]; bi = bs.indexOf(b); fill(); big.hidden = false; behind(true); bend(); big.querySelector('.x').focus() }
  function shut(quiet) { if (big.hidden) return; big.hidden = true; behind(false); if (!quiet) { const b = bs[bi]; b.scrollIntoView({ block: 'nearest' }); b.focus({ preventScroll: true }) } }
  big.querySelector('.x').onclick = () => shut(); big.querySelector('.pv').onclick = () => turnBig(-1); big.querySelector('.nt').onclick = () => turnBig(1);
  big.addEventListener('click', e => e.target === big && shut());

  // ---- the words on the landing page ----
  const MARKS = [['creative', 'ring'], ['Hong Kong', 'line']]; let inks = [], said_ = null;
  function words() {
    if (said_ === S.line) return inks.forEach(i => i.fit()); said_ = S.line; let h = esc(S.line); for (const [t, k] of MARKS) h = h.replace(new RegExp(t + '([,.]?)'), `<span class="nb"><span class="ink" data-ink="${k}">${t}</span>$1</span>`);
    const was = inks.some(i => i.drawn()); $('#line').innerHTML = h; inks = $$('#line .ink').map(e => pen(e, e.dataset.ink)); if (was) inks.forEach(i => i.go(true));
  }
  { // the marks on the first page come once everything has landed
    const h = $('#home'); let t = 0; new MutationObserver(() => { clearTimeout(t); if (!h.classList.contains('wait')) t = setTimeout(() => inks.forEach((i, n) => setTimeout(() => i.go(), n * 620)), calm ? 0 : 1300); else inks.forEach(i => i.wipe()) }).observe(h, { attributes: true, attributeFilter: ['class'] });
  }
  function desk() { words(); host?.layout() }

  // ---- the bent rim of the glass, as on the photography page (after archisvaze/liquid-glass, MIT) ----
  const NS = 'http://www.w3.org/2000/svg', chromium = 'userAgentData' in navigator, defs = document.getElementById('filters');
  function bend() {
    if (defs.childElementCount > 40) defs.textContent = '';
    for (const e of $$('.glass')) {
      const w = e.offsetWidth, h = e.offsetHeight; if (!chromium || !S.bend || !w || !h) { e.style.removeProperty('--bend'); continue }
      const r = Math.round(Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, h / 2, w / 2)), id = `g-${w}-${h}-${r}`;
      if (!document.getElementById(id)) {
        const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), m = g.createImageData(w, h);
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const px = x + .5 - w / 2, py = y + .5 - h / 2, qx = Math.abs(px) - (w / 2 - r), qy = Math.abs(py) - (h / 2 - r), ox = Math.max(qx, 0), oy = Math.max(qy, 0), l = Math.hypot(ox, oy);
          const t = clamp(1 - (r - l - Math.min(Math.max(qx, qy), 0)) / 13, 0, 1), b = 1 - Math.sqrt(1 - t * t), i = (y * w + x) * 4;
          m.data[i] = 128 - Math.sign(px) * (l ? ox / l : qx > qy ? 1 : 0) * b * 127; m.data[i + 1] = 128 - Math.sign(py) * (l ? oy / l : qx > qy ? 0 : 1) * b * 127; m.data[i + 2] = 128; m.data[i + 3] = 255;
        }
        g.putImageData(m, 0, 0); const f = document.createElementNS(NS, 'filter');
        for (const [a, v] of Object.entries({ id, x: 0, y: 0, width: w, height: h, filterUnits: 'userSpaceOnUse', primitiveUnits: 'userSpaceOnUse', 'color-interpolation-filters': 'sRGB' })) f.setAttribute(a, v);
        f.innerHTML = `<feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" preserveAspectRatio="none" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="52" xChannelSelector="R" yChannelSelector="G"/>`; defs.append(f);
      }
      e.style.setProperty('--bend', `url(#${id})`);
    }
  }

  // ---- settings that are only style ----
  function look() {
    root.style.setProperty('--hh', H + 'px'); const s = root.style, d = root.dataset, v = { page: { white: '#fff', grey: '#f7f7f7', paper: '#faf8f4' }[S.bg], tint: S.tint / 100, blur: S.blur + 'px', navh: S.navh + 'px', round: S.round + 'px', fade: 1 - S.fade / 100, ts: S.tsize + 'px', is: isize() + 'px', osh: S.oshadow / 100 };
    for (const k in v) s.setProperty('--' + k, v[k]);
    d.font = S.font; d.case = S.case; d.title = S.titleAt; d.tags = S.tags; $('#mailBtn').hidden = !S.mail; root.classList.toggle('cap', S.cap); works.classList.toggle('grab', !!S.arrange);
    requestAnimationFrame(() => { tabs(); bend() }); host?.wake();
  }

  root.addEventListener('click', e => { const b = e.target.closest('[data-p]'); if (b) go(b.dataset.p) });
  $('#logo').onclick = () => go('home');
  for (const b of $$('.more [data-open]')) b.onclick = () => { opener = b; const id = b.dataset.open; if (id === 'havas-play') enter({ type: 'agency' }); else if (byId(id)) enter({ type: 'project', id }) };
  // ---- pen: marks around words, drawn with a ballpoint in the blue behind him in the portrait. pen(e, kind) gives { go, fit, wipe, drawn } ----
  function pen(e, kind) {
    const BLUE = '#1b5565', c = el('canvas'), g = c.getContext('2d'); c.setAttribute('aria-hidden', 'true'); e.append(c); let pts = null, at = 0, raf = 0, w = 0, h = 0, f = 16, px = 0, py = 0;
    let seed = [...e.textContent].reduce((a, q) => a * 31 + q.charCodeAt(0) >>> 0, 7); const rnd = () => (seed = seed * 1664525 + 1013904223 >>> 0) / 4294967296, from = seed;
    const curve = (P, n) => { const o = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], d = P[i + 1], z = P[i + 2] || d; for (let k = 0; k < n; k++) { const t = k / n, m = v => .5 * (2 * b[v] + (d[v] - a[v]) * t + (2 * a[v] - 5 * b[v] + 4 * d[v] - z[v]) * t * t + (3 * b[v] - a[v] - 3 * d[v] + z[v]) * t ** 3); o.push([m(0), m(1)]) } } o.push(P.at(-1)); return o };
    function shape() { // a hand never closes a circle exactly and never draws a line straight: every phrase has its own small errors, always the same ones
      seed = from; const j = a => (rnd() - .5) * 2 * a * f, y = h * .5 + f * .43;
      if (kind === 'ring') { const P = [], N = 15, s = -2.5, rx = w / 2 + f * .24, ry = f * .64, tilt = -.045; for (let i = 0; i <= N; i++) { const q = i / N, a = s + q * 6.98, k = 1 - .05 + .11 * q, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .86 * rx * k + j(.03), v = Math.sin(a) * ry * k + j(.025); P.push([w / 2 + x, h / 2 + f * .05 + v + x * tilt]) } return curve(P, 9) }
      if (kind === 'twice') return curve([[-.1 * f, y + j(.03)], [w * .3, y - .03 * f + j(.02)], [w * .68, y - .06 * f + j(.02)], [w + .1 * f, y - .1 * f], [w + .12 * f, y - .07 * f], [w * .72, y + j(.01)], [w * .4, y + .045 * f + j(.01)], [w * .2, y + .085 * f], [w * .22, y + .1 * f], [w * .5, y + .07 * f + j(.01)], [w * .8, y + .035 * f]], 14);
      if (kind === 'wave') { const P = [], N = Math.max(8, Math.round(w / f * 2.6)); for (let i = 0; i <= N; i++) P.push([-.04 * f + (w + .08 * f) * i / N + j(.02), y + .03 * f + (i % 2 ? -1 : 1) * f * (.045 + rnd() * .02) - i / N * .04 * f]); return curve(P, 9) }
      return curve([[-.08 * f, y + .02 * f + j(.02)], [w * .22, y + .05 * f + j(.02)], [w * .55, y + .01 * f + j(.02)], [w * .85, y - .03 * f + j(.02)], [w + .16 * f, y - .1 * f]], 22);
    }
    function ink(a, b) { // each short piece has its own width: a pen presses more where it goes slowly, and lifts at the end
      const n = pts.length - 1, base = Math.min(5.5, Math.max(1.7, f * .05)); g.strokeStyle = BLUE; g.lineCap = 'round'; for (let i = a; i < b; i++) { const p = pts[i], q = pts[i + 1], u = i / n, slow = 1 - Math.min(1, Math.hypot(q[0] - p[0], q[1] - p[1]) / (f * .16)); g.lineWidth = base * (.8 + .22 * slow + .09 * Math.sin(i * .37 + from % 7)) * Math.min(1, .55 + u * 9) * Math.min(1, .3 + (1 - u) * 6); g.beginPath(); g.moveTo(p[0] + px, p[1] + py); g.lineTo(q[0] + px, q[1] + py); g.stroke() }
    }
    function fit() {
      const W1 = e.offsetWidth, H1 = e.offsetHeight, F = parseFloat(getComputedStyle(e).fontSize); if (!W1 || (pts && W1 === w && H1 === h && F === f)) return !!W1; w = W1; h = H1; f = F; px = Math.ceil(f * .75); py = Math.ceil(f * .5); const d = Math.min(devicePixelRatio || 1, 2);
      c.width = Math.ceil((w + px * 2) * d); c.height = Math.ceil((h + py * 2) * d); Object.assign(c.style, { left: -px + 'px', top: -py + 'px', width: w + px * 2 + 'px', height: h + py * 2 + 'px' }); g.scale(d, d); pts = shape(); if (at) { cancelAnimationFrame(raf); at = 1; ink(0, pts.length - 1) } return true;
    }
    return {
      go(now) {
        if (at || !fit()) return; at = 1e-6; if (now || calm) { at = 1; return ink(0, pts.length - 1) } let t0 = 0, done = 0; const ms = { ring: 720, twice: 760, wave: 700, line: 430 }[kind];
        const step = t => { t0 ||= t; at = Math.max(1e-6, Math.min(1, (t - t0) / ms)); const k = at < .5 ? 2 * at * at * .55 + at * .45 : 1 - ((1 - at) ** 2 * 2 * .55 + (1 - at) * .45), to = Math.round(k * (pts.length - 1)); ink(done, to); done = to; if (at < 1) raf = requestAnimationFrame(step) }; raf = requestAnimationFrame(step);
      },
      wipe() { cancelAnimationFrame(raf); if (at) g.clearRect(0, 0, c.width, c.height); at = 0 }, fit, drawn: () => at > 0
    };
  }
  // ---- about: each word goes from pale to dark as its line comes up the page, and the photos turn past as if they sat on a big wheel off to the right ----
  const about = (() => {
    const home = $('#home'), pics = $$('.ab img'), words = []; let raf = 0;
    for (const e of $$('.more [data-lit]')) { 
      const parts = [...e.childNodes], put = (t, into) => t.split(/( )/).forEach(w => { if (w === ' ') into.append(' '); else if (w) { const q = el('span', 'w'); q.setAttribute('aria-hidden', 'true'); q.textContent = w; into.append(q); words.push({ e: q, o: -1, ink: null }) } }); e.setAttribute('aria-label', e.textContent); if (e.tagName === 'P') e.setAttribute('role', 'text'); e.textContent = '';
      let tail = null; for (const c of parts) { if (c.nodeType === 3) { const m = tail && /^[^ ]+/.exec(c.data)?.[0]; if (m) put(m, tail); put(m ? c.data.slice(m.length) : c.data, e); tail = null } else { const q = el('span', 'ink'); q.dataset.ink = c.dataset.ink; tail = el('span', 'nb'); tail.append(q); e.append(tail); put(c.textContent, q); words.at(-1).ink = pen(q, c.dataset.ink) } } // <em data-ink> is a marked phrase, and a comma after it stays on its line
    }
    const measure = () => { if (!W) return; const y = home.scrollTop, b = home.getBoundingClientRect(); for (const w of words) { const r = w.e.getBoundingClientRect(); w.y = r.top - b.top + y; w.x = (r.left - b.left) / W; w.h = r.height; w.ink?.fit() } for (const p of pics) { p.mid = p.offsetTop + p.offsetHeight / 2; for (let q = p.offsetParent; q && q !== home; q = q.offsetParent) p.mid += q.offsetTop } draw() };
    const draw = () => {
      raf = 0; if (calm) return words.forEach(w => w.ink?.go()); if (page !== 'home') return; const y = home.scrollTop, end = home.scrollHeight - H - y;
      if (y + H * 1.6 < $('.more').offsetTop) return;
      for (const w of words) { const v = w.y - y, t = Math.max(clamp((H * .93 - v - w.x * w.h * 1.2) / (H * .2), 0, 1), clamp(1 - end / 120, 0, 1)), o = +(.14 + .86 * t).toFixed(3); if (o !== w.o) w.e.style.opacity = w.o = o; if (w.ink && o > .9) w.ink.go() }
      for (const p of pics) { const d = clamp((p.mid - y - H / 2) / H, -1.3, 1.3), a = phone ? 5 : 15, r = d * a * Math.min(1, Math.abs(d) * 2.4); p.style.transform = phone ? `rotate(${r.toFixed(2)}deg)` : `translate(${(d * d * 9).toFixed(2)}%,${(-d * H * .2).toFixed(1)}px) rotate(${r.toFixed(2)}deg)` }
    };
    home.addEventListener('scroll', () => { raf ||= requestAnimationFrame(draw) }, { passive: true }); pics.forEach(p => p.addEventListener('load', measure)); document.fonts.ready.then(measure);
    return { measure };
  })();
  async function toAbout(past, now) { if (S.paths && past !== true) note({ p: 'home', a: 1 }); if (open || page !== 'home') await go('home', S.paths); if (page === 'home') $('#home').scrollTo({ top: $('.more').offsetTop - 40, behavior: calm || now ? 'auto' : 'smooth' }) }
  $('#aboutBtn').onclick = () => toAbout();
  $('#mailBtn').onclick = async () => {
    const b = $('#mailBtn'), a = $('.hello a[href^="mailto:"]'), to = a?.href.slice(7); let t = 'Copies your address on the real site';
    if (a) try { await navigator.clipboard.writeText(to); t = 'Copied ' + to } catch { return a.click() }
    b.textContent = t; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = 'Email'; bend() }, a ? 3000 : 1800); bend();
  };
  $('#groups').onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('#groups button').forEach(q => q.setAttribute('aria-pressed', q === b)); $('#photo iframe')?.contentWindow.postMessage({ group: b.dataset.g }, '*') };
  intro.addEventListener('click', skip);
  addEventListener('keydown', e => {
    if (!big.hidden) { if (e.key === 'Escape') { e.preventDefault(); shut() } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); turnBig(e.key === 'ArrowLeft' ? -1 : 1) }
      else if (e.key === 'Tab') { e.preventDefault(); const k = [...big.querySelectorAll('button')]; k[(k.indexOf(document.activeElement) + (e.shiftKey ? k.length - 1 : 1)) % k.length].focus() }
      return }
    if (e.key === 'Escape' && !skip()) { if (open) { e.preventDefault(); back() } else if (page !== 'home') { e.preventDefault(); go('home') } }
    if (e.key === '/' && page === 'photo' && !open && !e.metaKey && !e.ctrlKey && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) { e.preventDefault(); find.focus() }
    if (page === 'art' && !open && !flatBook() && /^Arrow(Left|Right)$/.test(e.key) && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) { e.preventDefault(); host.T.art.o.turn(e.key === 'ArrowLeft' ? -1 : 1); host.wake() }
  });

  function resize(w, h) {
    const was = phone; W = w; H = h; phone = w < 700; root.classList.toggle('phone', phone); root.classList.toggle('mid', w < 900); phone ? $('#dock').append($('#tabs')) : $('#nav').insertBefore($('#tabs'), $('#aboutBtn')); look();
    if (was !== phone) { items.forEach(drop); $('#photo iframe')?.remove(); $('#photo .cols')?.remove(); if (page === 'photo') { photoOn(); $('#photo').classList.add('on') } if (page === 'dev') devBuild(); hover(null) }
    words(); host ? host.size(W, H) : place3d(); about.measure(); layout(); if (rest) settle(); else films(); if (page === 'video' && !$('#eject').hidden) ejectAt();
  }
  let q = 0;
  return {
    resize, play, start, go, look, layout, desk, bend, films, skip,
    closeProject: now => closeProject(now),
    project: id => project(byId(id)),
    agency: () => enter({ type: 'agency' }), allFilms: toReel,
    playing(on) { live = !!on; films() },
    get host() { return host }, fall() { const k = ++token; tweens.clear(); if (page !== 'video') return; rest = false; hover(null); build('video'); rowSpots(); waitInRow(); films(); wake(); setTimeout(() => k === token && scatter(S.cspeed, k), 350) }, rebuild() { if (page === 'dev') { devBuild(); return tabs() } if (!isWork(page)) return tabs(); if (!rest) return; build(page); tabs(); settle() },
    demo() { const i = hovered || items[Math.floor(items.length / 3)]; if (!i || !rest) return; if (hovered === i) { grow(i); title(i); wake() } else hover(i); clearTimeout(q); q = setTimeout(() => hovered === i && !i.e.matches(':hover') && hover(null), 1600) },
    get page() { return page }, get rest() { return rest },
    get state() { return { W, H, phone, page, rest, open: open && open.id, items: items.map(i => ({ id: i.key, x: i.x, y: i.y, w: i.w, h: i.h })) } }
  };
};
