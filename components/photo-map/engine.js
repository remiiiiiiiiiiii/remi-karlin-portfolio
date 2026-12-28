// Photo map engine: an endless page of photos drawn with WebGL 2, no libraries.
// The scatter is one tile whose edges meet. Every photo is drawn at the copy nearest the camera, so the page never ends.
// createPhotoMap(canvas, data, settings, on) returns the controls at the bottom of this file. See docs/PHOTO-MAP.md.
export function createPhotoMap(canvas, DATA, S, on = {}) {
  let A = { pos: { subject: {}, colour: {}, place: {} }, size: {}, still: {}, hide: {} };
  // S = settings, A = hand arrangement {pos:{subject:{},colour:{},place:{}}, size:{}, still:{}, hide:{}}
  const P = DATA.photos, N = P.length, reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, wrap = (d, p) => d - p * Math.round(d / p), ease = (T, dt) => 1 - Math.exp(-dt / T);
  const rng = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const F = n => new Float32Array(n);
  let W = 0, H = 0, dpr = 1, arrange = false, sel = -1;

  /* ---------- one tile, relaxed on a torus so its edges fit together ---------- */
  const bw = F(N), bh = F(N), gapOf = F(N), group = new Int16Array(N);
  let TW = 1, TH = 1, PW = 1, PH = 1, M = 0, unit = 118, near = [];
  // per copy of a photo: rest place, spring offset from it, growth, dimming, and their speeds
  let bx = F(0), by = F(0), ox = F(0), oy = F(0), gs = F(0), dm = F(0), vx = F(0), vy = F(0), vs = F(0), vd = F(0), tx = F(0), ty = F(0), ts = F(0), td = F(0), X = F(0), Y = F(0), Z = F(0), QX = F(0), QY = F(0), QZ = F(0), PM = F(0), RX = F(0), RY = F(0), lift = F(0), vl = F(0), born = F(0), pop = F(0);
  const seen = F(N).fill(1e9), off = new AbortController(), sig = { signal: off.signal };
  function relaxTile(x, y, hw, hh, pin, rounds, mass) {
    const HX = TW / 2, HY = TH / 2; let left = 0; relaxTile.done = false;
    for (let r = 0; r < rounds; r++) {
      left = 0; let moved = false;
      for (let i = 0; i < N; i++) { x[i] -= TW * Math.floor(x[i] / TW); y[i] -= TH * Math.floor(y[i] / TH) }
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        const g = (gapOf[i] + gapOf[j]) / 2; let dx = x[j] - x[i]; if (dx > HX) dx -= TW; else if (dx < -HX) dx += TW; const u = hw[i] + hw[j] + g - Math.abs(dx); if (u <= 0) continue;
        let dy = y[j] - y[i]; if (dy > HY) dy -= TH; else if (dy < -HY) dy += TH; const v = hh[i] + hh[j] + g - Math.abs(dy); if (v <= 0) continue;
        if (pin[i] && pin[j]) continue; moved = true; if (Math.min(u, v) > g * .4) left++;
        const mi = pin[i] ? 0 : pin[j] ? 1 : mass ? hw[j] * hh[j] / (hw[i] * hh[i] + hw[j] * hh[j]) : .5, mj = 1 - mi;
        if (u < v) { const p = dx < 0 ? -u : u; x[i] -= p * mi; x[j] += p * mj } else { const p = dy < 0 ? -v : v; y[i] -= p * mi; y[j] += p * mj }
      }
      if (!moved) { relaxTile.done = true; break }
    }
    return left;
  }
  // sizes change hands: every photo takes the size of another one, so the mix of large and small stays the same.
  // Photos not opened yet get the larger sizes first, and the ones already opened or shown large step back.
  const base = F(N), rank = Int16Array.from({ length: N }, (_, i) => i), opened = new Set(), large = new Uint8Array(N), hx = F(N), hy = F(N); let job = null, fresh = true;
  const scaleOf = i => (1 + S.variety / 100 * (base[rank[i]] * 1.75 - .55)) * (A.size[i] || 1);
  function deal(out) {
    const pos = A.pos[S.group] || {}, free = [...Array(N).keys()].filter(i => !(i in pos)), key = free.map(i => Math.random() - (opened.has(i) ? .7 : 0) - .3 * Math.min(2, large[i]));
    const sizes = [...free].sort((a, b) => base[b] - base[a]), who = free.map((_, n) => n).sort((a, b) => key[b] - key[a]).map(n => free[n]);
    for (let i = 0; i < N; i++) out[i] = i; who.forEach((i, n) => { out[i] = sizes[n] }); return out;
  }
  // the next set of sizes and places is worked out a little every frame, so opening a photo never waits for it
  function plan() {
    job = null; if (!S.mix || score || arrange || reduce.matches || !M) return; const pos = A.pos[S.group] || {}, was = Int16Array.from(rank), j = { rank: new Int16Array(N), w: F(N), hw: F(N), hh: F(N), x: F(N), y: F(N), pin: new Uint8Array(N), rounds: 0, ready: false };
    deal(j.rank); rank.set(j.rank); for (let i = 0; i < N; i++) j.w[i] = unit * scaleOf(i) * Math.sqrt(P[i].ar / 1.5); rank.set(was);
    for (let i = 0; i < N; i++) { j.hw[i] = A.hide[i] ? -1e5 : j.w[i] / 2; j.hh[i] = A.hide[i] ? -1e5 : j.w[i] / P[i].ar / 2; j.pin[i] = i in pos ? 1 : 0; const k = j.pin[i] ? 0 : .35; j.x[i] = bx[i] + wrap(hx[i] - bx[i], TW) * k; j.y[i] = by[i] + wrap(hy[i] - by[i], TH) * k }
    job = j;
  }
  function work() { if (!job || job.ready) return; relaxTile(job.x, job.y, job.hw, job.hh, job.pin, 8); job.rounds += 8; if (relaxTile.done || job.rounds >= 240) job.ready = true; wake() }
  // hand the new sizes over without moving anything on screen; the springs then carry each photo there
  function swap() {
    if (!job || !job.ready) return false; const x0 = bx.slice(0, N), y0 = by.slice(0, N);
    for (let m = 0; m < M; m++) { const i = m % N, k = bw[i] / job.w[i], sx = wrap(job.x[i] - x0[i], TW), sy = wrap(job.y[i] - y0[i], TH); bx[m] += sx; by[m] += sy; ox[m] -= sx; oy[m] -= sy; gs[m] *= k; vs[m] *= k; Z[m] *= k; QZ[m] *= k }
    rank.set(job.rank); for (let i = 0; i < N; i++) { bw[i] = job.w[i]; bh[i] = bw[i] / P[i].ar; if (base[rank[i]] > .6 && large[i] < 2) large[i]++ } job = null; return true;
  }

  /* ---------- search: matches grow, the rest shrink, and the tile draws in so the matches share one screen ---------- */
  let score = null; const home = { x: F(N), y: F(N), w: F(N), g: F(N), tw: 1, th: 1 }, sim = { on: false, age: 9, rounds: 0, tries: 0 }, goal = { x: 0, y: 0, vx: 0, vy: 0, on: false }, none = new Uint8Array(N), vary = Float32Array.from({ length: N }, () => Math.random());
  const tightest = () => Math.min(1, Math.max(W / home.tw, H / home.th));
  function save() { for (let i = 0; i < N; i++) { home.x[i] = bx[i]; home.y[i] = by[i]; home.w[i] = bw[i]; home.g[i] = gapOf[i] } home.tw = TW; home.th = TH }
  // move a photo's rest place, or change its size, without moving anything on screen: the springs carry it there
  function shift(i, sx, sy) { if (sx || sy) for (let m = i; m < M; m += N) { bx[m] += sx; by[m] += sy; ox[m] -= sx; oy[m] -= sy } }
  function resizeTo(i, w) { const k = bw[i] / w; if (k !== 1) for (let m = i; m < M; m += N) { gs[m] *= k; vs[m] *= k; Z[m] *= k; QZ[m] *= k } bw[i] = w; bh[i] = w / P[i].ar }
  function rescale(tw) { const k = tw / TW; if (Math.abs(k - 1) < 1e-6) return; for (let m = 0; m < M; m++) { const rx = wrap(bx[m] - cam.x, PW), ry = wrap(by[m] - cam.y, PH); bx[m] *= k; by[m] *= k; ox[m] += rx * (1 - k); oy[m] += ry * (1 - k) } TW *= k; TH *= k; PW *= k; PH *= k; cam.x *= k; cam.y *= k; goal.x *= k; goal.y *= k }
  function match(next) {
    if (!next && !score) return; const first = !score; if (!M) { score = next && Float32Array.from(next); return }
    if (focus >= 0) close(); if (first) { job = null; save() } score = next && Float32Array.from(next); retarget(); if (!score) plan();
  }
  function retarget() {
    sim.on = true; sim.age = sim.rounds = sim.tries = 0; cam.thrown = false;
    if (!score) { goal.on = false; rescale(home.tw); for (let i = 0; i < N; i++) { resizeTo(i, home.w[i]); gapOf[i] = home.g[i]; shift(i, wrap(home.x[i] - bx[i], TW), wrap(home.y[i] - by[i], TH)) } sim.on = false; sim.age = 0; return wake() }
    let n = 0; for (let i = 0; i < N; i++) n += score[i]; const top = clamp(3.1 * Math.max(n, 1) ** -.25, 1, 2.1), w = F(N), k = F(N), room = () => { let a = 0; for (let i = 0; i < N; i++) a += (w[i] + gapOf[i]) * (w[i] / P[i].ar + gapOf[i]); return a * 1.6 };
    for (let i = 0; i < N; i++) {
      const t = clamp((score[i] - .06) / .5, 0, 1), r = Math.sqrt(P[i].ar / 1.5); k[i] = t * t * (3 - 2 * t);
      w[i] = unit * r * lerp(.34 * (.78 + .44 * vary[i]), top * (.6 + .4 * score[i]) * (.86 + .28 * vary[i]), k[i]); gapOf[i] = lerp(11, clamp(home.g[i], 18, 34), k[i]);
    }
    const all = home.tw * home.th, z0 = tightest(); let z = Math.sqrt(room() / all);
    if (z < z0) { const f = Math.min(1.3, z0 / z); for (let i = 0; i < N; i++) w[i] *= 1 + (f - 1) * k[i]; z = Math.max(z0, Math.sqrt(room() / all)) }
    if (z > 1) { for (let i = 0; i < N; i++) w[i] /= z; z = 1 }
    rescale(home.tw * z); for (let i = 0; i < N; i++) resizeTo(i, w[i]); look(); wake();
  }
  // the camera goes where most of the matches are, and stays put unless somewhere else is clearly better
  function look() {
    const cover = panes.reduce((a, p) => p.on && p.y < H / 2 && p.h > 120 ? Math.max(a, p.y + p.h) : a, 0) * .4, vw = W * .4, vh = H * .36; let bestS = 0, gx = 0, gy = 0;
    const sum = (x, y) => { let s = 0, ax = 0, ay = 0; for (let j = 0; j < N; j++) if (score[j] > .1) { const dx = wrap(bx[j] - x, TW), dy = wrap(by[j] - y, TH); if (Math.abs(dx) < vw && Math.abs(dy) < vh) { const q = score[j] * score[j]; s += q; ax += dx * q; ay += dy * q } } return [s, ax, ay] };
    const at = goal.on ? [goal.x, goal.y + cover] : [cam.x, cam.y + cover], [s0, ax0, ay0] = sum(at[0], at[1]); if (s0 > 0) { bestS = s0 * 1.18; gx = at[0] + ax0 / s0; gy = at[1] + ay0 / s0 }
    for (let i = 0; i < N; i++) if (score[i] > .1) { const [s, ax, ay] = sum(bx[i], by[i]); if (s > bestS) { bestS = s; gx = bx[i] + ax / s; gy = by[i] + ay / s } }
    if (bestS > 0) { goal.x = cam.x + wrap(gx - cam.x, TW); goal.y = cam.y + wrap(gy - cover - cam.y, TH); goal.on = true }
  }
  const simX = F(N), simY = F(N), simW = F(N), simH = F(N);
  function settle(dt) {
    if (sim.age < 9) sim.age += dt; if (!sim.on || focus >= 0) return; const z = TW / home.tw, pull = sim.age < .3 ? .05 : 0;
    for (let i = 0; i < N; i++) { simX[i] = bx[i]; simY[i] = by[i]; simW[i] = bw[i] / 2; simH[i] = bh[i] / 2; if (pull) { simX[i] += wrap(home.x[i] * z - bx[i], TW) * pull; simY[i] += wrap(home.y[i] * z - by[i], TH) * pull } }
    if (sim.rounds < 70) for (let i = 0; i < N; i++) if (score[i] < .2) simW[i] = simH[i] = -1e5; // the matches find room first
    relaxTile(simX, simY, simW, simH, none, 14, true); if (sim.rounds < 70) relaxTile.done = false; sim.rounds += 14; for (let i = 0; i < N; i++) shift(i, wrap(simX[i] - bx[i], TW), wrap(simY[i] - by[i], TH));
    // a small photo caught between larger ones moves to the nearest free gap
    if (!relaxTile.done && sim.rounds > 110 && sim.rounds < 140) {
      const hit = (i, x, y) => { for (let j = 0; j < N; j++) if (j !== i) { const g = (gapOf[i] + gapOf[j]) / 2; if (Math.abs(wrap(simX[j] - x, TW)) < simW[i] + simW[j] + g - .5 && Math.abs(wrap(simY[j] - y, TH)) < simH[i] + simH[j] + g - .5) return true } return false };
      for (let i = 0; i < N; i++) if (score[i] < .2 && hit(i, simX[i], simY[i])) for (let n = 1; n < 700; n++) { const r = 7 * Math.sqrt(n), a = n * 2.39996, x = simX[i] + Math.cos(a) * r, y = simY[i] + Math.sin(a) * r; if (!hit(i, x, y)) { simX[i] = x; simY[i] = y; break } }
      for (let i = 0; i < N; i++) shift(i, wrap(simX[i] - bx[i], TW), wrap(simY[i] - by[i], TH));
    }
    // too tight to come apart: give the photos a little more room, or make them a little smaller
    if (!pull && !relaxTile.done && sim.rounds > 160 && sim.tries < 14) { sim.rounds = 80; sim.tries++; if (TW < home.tw * .97) rescale(Math.min(home.tw, TW * 1.04)); else for (let i = 0; i < N; i++) resizeTo(i, bw[i] * .96) }
    if (!pull && (relaxTile.done || sim.rounds > 160)) { sim.on = false; if (goal.on) look() } wake();
  }

  const nearOf = i => { const d = j => Math.hypot(wrap(bx[j] - bx[i], TW), wrap(by[j] - by[i], TH)); if (score && score[i] > .1) return [...Array(N).keys()].filter(j => j !== i && score[j] > .1).sort((a, b) => d(a) - d(b)).slice(0, 14); return (S.group === 'colour' ? P[i].nn : [...Array(N).keys()].filter(j => j !== i && group[j] === group[i]).sort((a, b) => d(a) - d(b))).filter(j => !A.hide[j]).slice(0, 14) };
  function layout() {
    sim.on = goal.on = false;
    const R = rng(S.seed * 7919 + 13), u = [], ang = [], jit = [], hw = F(N), hh = F(N), pin = new Uint8Array(N), x = F(N), y = F(N);
    for (let i = 0; i < N; i++) { u[i] = Math.pow(R(), 1.7); ang[i] = R() * 6.283; jit[i] = R() }
    const spin = R() * 6.283, mess = S.mess / 100; unit = S.size;
    for (let i = 0; i < N; i++) base[i] = DATA.fav.includes(i) ? .8 + u[i] * .2 : u[i];
    if (!S.mix) rank.forEach((_, i) => { rank[i] = i }); else if (fresh) deal(rank); fresh = !S.mix; let area = 0;
    for (let i = 0; i < N; i++) {
      const s = scaleOf(i), r = P[i].ar;
      bw[i] = unit * s * Math.sqrt(r / 1.5); bh[i] = bw[i] / r; gapOf[i] = Math.max(Math.min(S.gap, 14), S.gap * lerp(1, .35 + jit[i] * 1.5, mess)); hw[i] = bw[i] / 2; hh[i] = bh[i] / 2;
      if (A.hide[i] && !arrange) hw[i] = hh[i] = -1e5; area += (bw[i] + S.gap) * (bh[i] + S.gap);
    }
    const wide = 1.5, byColour = S.group === 'colour', groups = byColour ? [] : DATA[S.group].map(([gx, gy, m]) => ({ gx, gy, m, r: Math.sqrt(m.reduce((a, i) => a + (bw[i] + S.gap) * (bh[i] + S.gap), 0) * 1.12 / Math.PI) }));
    let size = Math.max(area * 1.55, groups.reduce((a, g) => a + Math.PI * (g.r + S.groupGap / 2) ** 2, 0) * .86);
    for (let go = 0; go < 9; go++) {
      TW = Math.sqrt(size * wide); TH = TW / wide;
      if (byColour) for (let i = 0; i < N; i++) { group[i] = -1; x[i] = P[i].xy[0] * TW * .5 + Math.cos(ang[i]) * jit[i] * S.mess * 1.2; y[i] = P[i].xy[1] * TH * .5 + Math.sin(ang[i]) * jit[i] * S.mess * 1.2 }
      else {
        for (const g of groups) { g.x = g.gx * TW / 2; g.y = g.gy * TH / 2 }
        const f = 1.35;
        for (let r = 0; r < 200; r++) for (let a = 0; a < groups.length; a++) for (let b = a + 1; b < groups.length; b++) {
          const p = groups[a], q = groups[b], dx = wrap(q.x - p.x, TW) || .1, dy = wrap(q.y - p.y, TH) || .1, d = Math.hypot(dx, dy * f), o = p.r + q.r + S.groupGap - S.gap * .5 - d;
          if (o > 0) { const k = o / d * .3; p.x -= dx * k; p.y -= dy * k; q.x += dx * k; q.y += dy * k }
        }
        groups.forEach((g, k) => g.m.forEach((i, n) => { const th = spin + k * 1.9 + n * 2.39996 + (jit[i] - .5) * S.mess / 45, rr = g.r * .86 * Math.sqrt(n / g.m.length) * lerp(1, .7 + jit[i] * .75, mess); group[i] = k; x[i] = g.x + Math.cos(th) * rr * 1.22; y[i] = g.y + Math.sin(th) * rr * .86 }));
      }
      const pos = A.pos[S.group] || {}; for (const i in pos) { x[i] = pos[i][0] * unit; y[i] = pos[i][1] * unit; pin[i] = 1 }
      // drift gently into empty patches; uneven on purpose, so it still reads as scattered
      const cell = Math.sqrt(TW * TH / N), far = cell * 1.75;
      for (let r = 0; r < 60; r++) for (let i = 0; i < N; i++) if (!pin[i] && hw[i] > 0) { let fx = 0, fy = 0; for (let j = 0; j < N; j++) if (j !== i && hw[j] > 0) { const dx = wrap(x[i] - x[j], TW), dy = wrap(y[i] - y[j], TH), d = Math.hypot(dx, dy) || 1; if (d < far) { const k = (1 - d / far) ** 2 / d; fx += dx * k; fy += dy * k } } x[i] += fx * cell * .1 * (.5 + jit[i]); y[i] += fy * cell * .1 * (.5 + jit[i]) }
      layout.tries = go + 1; if (!relaxTile(x, y, hw, hh, pin, 220) || go === 8) break; size *= 1.07;
    }
    // enough copies of the tile that nobody can see the same place twice at the edges
    const zm = Math.min(1, Math.max(W / TW, H / TH)), kx = Math.max(1, Math.ceil((W * 1.25 + 520) / TW / zm)), ky = Math.max(1, Math.ceil((H * 1.25 + 520) / TH / zm)), M0 = clean ? 0 : M, was = { X, Y, Z, dm, born, RX, RY, gs, lift };
    PW = kx * TW; PH = ky * TH; M = N * kx * ky; hx.set(x); hy.set(y);
    if (!M0) { cam.x = Math.random() * TW; cam.y = Math.random() * TH } // every visit starts somewhere else
    bx = F(M); by = F(M); ox = F(M); oy = F(M); gs = F(M).fill(1); dm = F(M); vx = F(M); vy = F(M); vs = F(M); vd = F(M); tx = F(M); ty = F(M); ts = F(M).fill(1); td = F(M); X = F(M); Y = F(M); Z = F(M).fill(1); QX = F(M).fill(1e6); QY = F(M).fill(1e6); QZ = F(M).fill(1); PM = F(M).fill(1); RX = F(M); RY = F(M); lift = F(M); vl = F(M); born = F(M).fill(-1); pop = Float32Array.from({ length: M }, () => reduce.matches ? 0 : Math.random()); order = [];
    for (let m = 0; m < M; m++) {
      const i = m % N, c = m / N | 0; bx[m] = x[i] + c % kx * TW; by[m] = y[i] + (c / kx | 0) * TH; order.push(m);
      const o = m < M0 ? m : M0 ? i : -1; if (o >= 0) { X[m] = was.X[o]; Y[m] = was.Y[o]; Z[m] = was.Z[o]; ox[m] = was.RX[o] - wrap(bx[m] - cam.x, PW); oy[m] = was.RY[o] - wrap(by[m] - cam.y, PH); gs[m] = was.gs[o]; lift[m] = was.lift[o]; dm[m] = was.dm[o]; born[m] = was.born[o] } else { X[m] = wrap(bx[m] - cam.x, PW); Y[m] = wrap(by[m] - cam.y, PH) }
    }
    near = P.map((_, i) => nearOf(i)); clean = false;
    if (!asking) { asking = true; start() } if (score) { save(); retarget() }
    if (focus >= M) focus = -1; if (last >= M) last = -1; if (focus >= 0) open(focus, true); plan(); wake();
  }
  let clean = false, asking = false, outT = -1;
  // every visit and every shuffle: new sizes, a new place on the map, and photos that pop in one by one
  function shuffle() { if (outT >= 0) return; close(); goal.on = false; cam.thrown = false; if (reduce.matches) return redeal(); outT = 0; wake() }
  function redeal() { outT = -1; S.seed = 1 + Math.floor(Math.random() * 1e6); fresh = clean = true; for (let i = 0; i < N; i++) vary[i] = Math.random(); focus = last = -1; lift.fill(0); layout(); intro = 0; for (let i = 0; i < N; i++) if (seen[i] < 1e8) seen[i] = 0 }

  /* ---------- an open photo, and the room its neighbours make ---------- */
  const cam = { x: 0, y: 0, vx: 0, vy: 0, px: 0, py: 0, thrown: false }, ptr = { x: 0, y: 0, in: false, moved: false, lx: 0, ly: 0, vx: 0, vy: 0, v: 0, at: 0 };
  let focus = -1, last = -1, order = [], fc = { x: 0, y: 0 }, from = { x: 0, y: 0 }, dmin = 0, travel = 0, dwell = 0, aim = -1, closing = 0, closest = 1e6, links = [], dep = .6;
  // the white card: a thin border, deeper at the bottom for the caption
  const side = () => S.card ? 10 : 0, foot = () => S.card ? 38 : 0, rimOf = () => S.card ? 5 : FRAME;
  function bigSize(i) { const r = P[i].ar, w = Math.min(W * S.open / 100, H * Math.min(.84, S.open / 100 * 1.25) * r); return [w, w / r] }
  function open(f, keep) {
    const fi = f % N;
    if (!keep) {
      for (let m = 0; m < M; m++) if (QX[m] < 1e5) {
        // solve for the place and size that draw exactly where the lens had put this photo
        const sy = Y[m] + (foot() - side()) / 2 * lift[m]; let x0 = RX[m], y0 = RY[m], k = 0; for (let n = 0; n < 6; n++) { k = shrink(x0, y0, lift[m]); x0 = X[m] / (1 - k * .2); y0 = sy / (1 - k * .2) }
        ox[m] += x0 - RX[m]; oy[m] += y0 - RY[m]; gs[m] = Z[m] / (1 - shrink(x0, y0, lift[m]));
      } // start from what is on screen, lens included
      lens.a = 0; focus = last = f; full(fi); travel = dwell = 0; aim = -1; from.x = cam.x; from.y = cam.y; cam.thrown = false; cam.px = cam.py = 0; on.focus && on.focus(fi);
      if (score) near[fi] = nearOf(fi); goal.on = false; opened.add(fi); if (opened.size > N * .85) { opened.clear(); large.fill(0) } if (swap()) near[fi] = nearOf(fi); if (!job) plan();
    }
    const [pw, ph] = bigSize(fi), w = pw + 2 * side(), h = ph + side() + foot(), R = S.reach, now = [], hw = [], hh = [], px = [], py = [];
    for (let m = 0; m < M; m++) {
      const i = m % N, dx = wrap(bx[m] - bx[f], PW), dy = wrap(by[m] - by[f], PH), d = Math.hypot(dx, dy) || 1;
      if (m === f) { tx[m] = ty[m] = td[m] = 0; ts[m] = pw / bw[i]; now.push(m); px.push(0); py.push(0); hw.push(w / 2); hh.push(h / 2); continue }
      // the effect fades to nothing at the tile's own edge, so the far side always lines up
      const calm = (1 - Math.min(1, Math.abs(dx) / PW * 2) ** 4) * (1 - Math.min(1, Math.abs(dy) / PH * 2) ** 4), s = 1 + (S.lens - 1) * Math.exp(-((d / R) ** 2)) * calm, ux = dx / d, uy = dy / d;
      const edge = (a, b) => Math.min(a / (Math.abs(ux) || 1e-6), b / (Math.abs(uy) || 1e-6)), rest = edge(bw[fi] / 2, bh[fi] / 2), then = edge(w / 2 + bw[i] * (s - 1) / 2, h / 2 + bh[i] * (s - 1) / 2), push = Math.max(0, then - rest);
      const e = push * Math.exp(-Math.max(0, d - rest) / Math.max(R, push * 1.1)) * calm;
      tx[m] = ux * e; ty[m] = uy * e; ts[m] = s; td[m] = 1 - .55 * Math.exp(-((d / R) ** 2));
      if (!(A.hide[i]) && Math.abs(dx) < W * .85 && Math.abs(dy) < H * .95) { now.push(m); px.push(dx + tx[m]); py.push(dy + ty[m]); hw.push(bw[i] * s / 2); hh.push(bh[i] * s / 2) }
    }
    // the photos a line leads to stay clear and sharp
    links = !S.lines ? [] : near[fi].slice(0, S.lineCount).map(j => { let b = j, bd = 1e9; for (let m = j; m < M; m += N) { const d = Math.hypot(wrap(bx[m] - bx[f], PW), wrap(by[m] - by[f], PH)); if (d < bd) { bd = d; b = m } } return b });
    for (const m of links) td[m] = 0;
    // where the camera goes, never leaving part of the photo off screen
    const fx = from.x + wrap(bx[f] - from.x, PW), fy = from.y + wrap(by[f] - from.y, PH), mx = Math.max(0, W / 2 - w / 2 - 16), my = Math.max(0, H / 2 - h / 2 - 16);
    fc.x = clamp(lerp(from.x, fx, S.pull / 100), fx - mx, fx + mx); fc.y = clamp(lerp(from.y, fy, S.pull / 100), fy - my, fy + my);
    const n = now.length, k0 = now.indexOf(f), g = S.gap * .5;
    const cx = wrap(bx[f] - fc.x, PW), cy = wrap(by[f] - fc.y, PH), full1 = arrange ? 0 : 1;
    for (let r = 0; r < 50; r++) {
      let hit = false;
      for (let a = 0; a < n; a++) for (let b = a + 1; b < n; b++) {
        if (a === k0 || b === k0) {
          // against the card, judge the neighbour where it is really drawn: pulled in and shrunk toward the screen edges
          const q = a === k0 ? b : a, k = shrink(px[q] + cx, py[q] + cy, 0, full1), dx = (px[q] + cx) * (1 - k * .2) - cx, dy = (py[q] + cy) * (1 - k * .2) - cy;
          const u = w / 2 + hw[q] * (1 - k) + rimOf() + 16 - Math.abs(dx), v = h / 2 + hh[q] * (1 - k) + rimOf() + 16 - Math.abs(dy); if (u <= .5 || v <= .5) continue; hit = true;
          if (u < v) px[q] += (dx < 0 ? -u : u) * 1.1; else py[q] += (dy < 0 ? -v : v) * 1.1; continue;
        }
        const pad = g, dx = px[b] - px[a], u = hw[a] + hw[b] + pad - Math.abs(dx); if (u <= 0) continue; const dy = py[b] - py[a], v = hh[a] + hh[b] + pad - Math.abs(dy); if (v <= 0) continue; hit = true;
        const ma = .5, mb = .5;
        if (u < v) { const p = dx < 0 ? -u : u; px[a] -= p * ma; px[b] += p * mb } else { const p = dy < 0 ? -v : v; py[a] -= p * ma; py[b] += p * mb }
      }
      if (!hit) break;
    }
    for (let a = 0; a < n; a++) if (a !== k0) { const m = now[a]; tx[m] = px[a] - wrap(bx[m] - bx[f], PW); ty[m] = py[a] - wrap(by[m] - by[f], PH) }
    if (!keep) dmin = openDist(); wake();
  }
  // how much a photo shrinks for its distance from the middle of the screen: nothing near the centre, most at the edges
  const shrink = (x, y, l, d = dep) => { const t = clamp((Math.hypot(x / W, y / H) * 2 - .5) / .75, 0, 1); return t * t * (3 - 2 * t) * S.depth / 100 * d * (1 - l) };
  function openDist() { const [pw, ph] = bigSize(focus % N), w = pw + 2 * side(), h = ph + side() + foot(), x = wrap(bx[focus] - fc.x, PW), y = wrap(by[focus] - fc.y, PH); return Math.hypot(Math.max(0, Math.abs(ptr.x - W / 2 - x) - w / 2), Math.max(0, Math.abs(ptr.y - H / 2 - y) - h / 2)) }
  function close() { if (focus < 0) return; focus = -1; dwell = 0; aim = -1; closing = .4; tx.fill(0); ty.fill(0); ts.fill(1); td.fill(0); on.focus && on.focus(-1); wake() }
  // the photo whose edge is closest to the cursor, inside its catch zone; the current one wins ties so nothing flickers
  function catchAt(x, y, zone, keep = -1) {
    const px = x - W / 2, py = y - H / 2; let best = -1, bd = zone + .01; closest = 1e6;
    const gap = (ax, ay) => ax <= 0 && ay <= 0 ? Math.max(ax, ay) * .02 : Math.hypot(Math.max(0, ax), Math.max(0, ay));
    for (let m = 0; m < M; m++) {
      const i = m % N; if (A.hide[i] && !arrange) continue; const w = bw[i] / 2, h = bh[i] / 2;
      let d = gap(Math.abs(px - X[m]) - w * Z[m], Math.abs(py - Y[m]) - h * Z[m]); if (!arrange && m !== focus) d = Math.min(d, gap(Math.abs(px - QX[m]) - w * QZ[m], Math.abs(py - QY[m]) - h * QZ[m]));
      if (d < closest) closest = d; if (m === keep) d -= 10; if (d < bd) { bd = d; best = m }
    }
    return best;
  }

  /* ---------- graphics ---------- */
  const FRAME = 14, gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', desynchronized: false });
  if (!gl) { on.fail && on.fail(); return null }
  const VS = `#version 300 es
in vec2 q;uniform vec2 res,c,h;uniform float pad;out vec2 v;void main(){v=q*(h+pad);vec2 p=(c+v)/res*2.-1.;gl_Position=vec4(p.x,-p.y,0,1);}`;
  const BOX = `float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return min(max(d.x,d.y),0.)+length(max(d,0.))-r;}`;
  const FS = {
    // a photo: soft corners, optional blur from the small mip levels, and a gradient to nothing at the edges of the page
    photo: `uniform sampler2D a,b;uniform vec2 h;uniform float mixB,alpha,blur,rad,dpr,fade,bar,wash;uniform vec3 paper;uniform vec2 res;in vec2 v;out vec4 o;${BOX}
void main(){vec2 u=v/h*.5+.5;vec3 c=texture(a,u,blur-.6).rgb;if(mixB>0.)c=mix(c,texture(b,u,blur-.4).rgb,mixB);c=mix(c,paper,wash);
float k=clamp(.5-box(v,h,rad)*dpr,0.,1.)*alpha;if(fade>0.){vec2 p=gl_FragCoord.xy/dpr;vec2 e=min(p,vec2(res.x-p.x,res.y-p.y-bar));k*=smoothstep(-fade*.25,fade,min(e.x,e.y));}o=vec4(c*k,k);}`,
    // the white card under an open photo, with a soft shadow
    card: `uniform vec2 h;uniform float rad,dpr,alpha;in vec2 v;out vec4 o;${BOX}
void main(){float d=box(v,h,rad),e=max(0.,box(v-vec2(0,7),h-3.,rad));float s=.11*exp(-e*e/520.)+.05*exp(-max(0.,d)*max(0.,d)/6.);float k=clamp(.5-d*dpr,0.,1.);o=mix(vec4(0,0,0,s),vec4(1),k)*alpha;}`,
    ink: `uniform sampler2D a;uniform vec2 h;uniform float alpha;in vec2 v;out vec4 o;void main(){float k=texture(a,v/h*.5+.5).a*alpha;o=vec4(vec3(.07)*k,k);}`,
    line: `uniform vec4 col;uniform vec2 h;in vec2 v;out vec4 o;void main(){float k=col.a;o=vec4(col.rgb*k,k);}`,
    // one smooth hairline, strongest at the open photo and gone at the page edge
    thread: `uniform vec4 col;uniform vec2 dv,res;uniform float dpr,fade,bar;in vec2 v;out vec4 o;
void main(){float l2=max(dot(dv,dv),1.),t=clamp(dot(v,dv)/l2+.5,0.,1.);float d=length(v-dv*(t-.5));float k=col.a*clamp(.5+(.55-d)*dpr,0.,1.)*(1.-t*.6);
if(fade>0.){vec2 p=gl_FragCoord.xy/dpr;vec2 e=min(p,vec2(res.x-p.x,res.y-p.y-bar));k*=smoothstep(-fade*.25,fade,min(e.x,e.y));}o=vec4(col.rgb*k,k);}`,
    // light in the photo's own colour, spreading from its edges
    glow: `uniform vec3 col;uniform vec2 box0;uniform float amt,spread;in vec2 v;out vec4 o;${BOX}
void main(){float d=max(0.,box(v,box0,20.));float k=amt*exp(-d*d/(spread*spread));k+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.;k=clamp(k,0.,1.);o=vec4(col*k,k);}`,
    // the glass: only the rim bends light, the middle stays perfectly sharp
    glass: `uniform sampler2D a;uniform vec2 res,gc,gh,dir;uniform float rad,amt,st,dpr,bev;in vec2 v;out vec4 o;${BOX}
float sd(vec2 p){p=vec2(dot(p,dir),dot(p,vec2(-dir.y,dir.x)));p*=vec2(1./(1.+st),1.+st*.45);return box(vec2(dot(p,vec2(dir.x,-dir.y)),dot(p,vec2(dir.y,dir.x))),gh,rad);}
vec3 at(vec2 p){return texture(a,vec2(p.x,res.y-p.y)/res).rgb;}
void main(){vec2 f=vec2(gl_FragCoord.x/dpr,res.y-gl_FragCoord.y/dpr),p=f-gc;float d=sd(p);
if(d>34.||amt<.004){o=vec4(at(f),1);return;}
if(d>0.){float s=exp(-d*d/90.)*.04*amt;vec2 q=p-vec2(0,7);s+=exp(-pow(max(0.,sd(q)),2.)/420.)*.045*amt;o=vec4(at(f)*(1.-s),1);if(d<1./dpr)o.rgb=mix(at(f),o.rgb,1.);return;}
vec2 n=normalize(vec2(sd(p+vec2(1,0))-sd(p-vec2(1,0)),sd(p+vec2(0,1))-sd(p-vec2(0,1)))+1e-5);
float t=clamp(1.+d/bev,0.,1.),k=t*t*t*amt;vec3 c;
if(k<.002)c=at(f);else{vec2 s=n*k*bev*1.55;c=vec3(at(f-s*.93).r,at(f-s).g,at(f-s*1.07).b);}
float up=dot(n,normalize(vec2(-.55,-.83)));
c=mix(c,vec3(1),k*.16+amt*.35*pow(t,5.)*smoothstep(.2,1.,up)+amt*.18*pow(t,6.)*smoothstep(.4,1.,-up));
c*=1.-amt*.13*pow(t,7.)*(1.-.6*abs(up));c*=1.-amt*.10*smoothstep(-1.4,-.2,d);o=vec4(c,1);}`,
    // the page behind the controls, softened: once down to a quarter, then across and down
    soft: `uniform sampler2D a;uniform vec2 h,st;in vec2 v;out vec4 o;void main(){vec2 u=vec2(v.x,-v.y)/h*.5+.5;vec3 c=texture(a,u).rgb*.2;
c+=(texture(a,u+st*1.4).rgb+texture(a,u-st*1.4).rgb)*.23;c+=(texture(a,u+st*3.3).rgb+texture(a,u-st*3.3).rgb)*.125;c+=(texture(a,u+st*5.2).rgb+texture(a,u-st*5.2).rgb)*.045;o=vec4(c,1);}`,
    // liquid glass for the search bar and buttons. The refraction follows archisvaze/liquid-glass (MIT, github.com/archisvaze/liquid-glass):
    // a curved bezel of real thickness bends the page by Snell's law, and the light sits on the rim.
    pane: `uniform sampler2D a,b;uniform vec2 res,h,c;uniform float rad,dpr,alpha,thick,ior;in vec2 v;out vec4 o;${BOX}
float dome(float t){float s=1.-t;return pow(1.-s*s*s*s,.25);}
vec2 uv(vec2 p){return vec2(p.x,res.y-p.y)/res;}
void main(){float d=box(v,h,rad);
if(d>0.){float near=exp(-d*d/60.)*.05,far=exp(-pow(max(0.,box(v-vec2(0,9),h-2.,rad)),2.)/700.)*.10;float s=(near+far)*alpha,k=clamp(.5-d*dpr,0.,1.);o=vec4(vec3(k*alpha),max(s,k*alpha));return;}
float bez=min(22.,min(rad,min(h.x,h.y))-1.),t=clamp(-d/bez,0.,1.),y=dome(t),dy=(dome(min(t+.002,1.))-y)/.002,sl=atan(dy*thick/bez),move=y*thick*(tan(sl)-tan(asin(clamp(sin(sl)/ior,-1.,1.))));
vec2 n=normalize(vec2(box(v+vec2(.5,0),h,rad)-d,box(v+vec2(0,.5),h,rad)-d)+1e-5),q=c+v,s=-n*min(move,46.);
float edge=1.-smoothstep(0.,1.,t);
vec3 soft=vec3(texture(b,uv(q+s*.94)).r,texture(b,uv(q+s)).g,texture(b,uv(q+s*1.07)).b),sharp=vec3(texture(a,uv(q+s*.92)).r,texture(a,uv(q+s)).g,texture(a,uv(q+s*1.09)).b);
vec3 g=mix(soft,sharp,edge*.72);float l=dot(g,vec3(.3,.59,.11));g=clamp(mix(vec3(l),g,1.45),0.,1.);
g=mix(g,vec3(1),mix(.6,.34,edge));
float up=dot(n,normalize(vec2(-.5,-.86))),rim=1.-smoothstep(0.,1.6,-d-.3),halo=1.-smoothstep(0.,bez*.55,-d);
g*=1.-.07*halo;g+=halo*halo*.16*max(up,0.)+halo*halo*.10*max(-up,0.);
g=mix(g,vec3(1),rim*(.35+.65*pow(abs(up),1.5)));g*=1.-.16*(1.-smoothstep(0.,.9,abs(-d-.2)))*(1.-abs(up));
float k=clamp(.5-d*dpr,0.,1.)*alpha;o=vec4(clamp(g,0.,1.)*k,k);}`
  };
  let prog = {}, vao, fbo, scene, thumb, big, bigAt, grab = null, soft1 = null, soft2 = null, fboS = null;
  function build() {
    words.clear();
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(x)); return x };
    prog = {}; const vs = sh(gl.VERTEX_SHADER, VS);
    for (const k in FS) { const p = gl.createProgram(); gl.attachShader(p, vs); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;' + FS[k])); gl.bindAttribLocation(p, 0, 'q'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error('photo map: ' + k + ' did not link'); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const a = gl.getActiveUniform(p, i).name; u[a] = gl.getUniformLocation(p, a) } prog[k] = { p, u } }
    vao = gl.createVertexArray(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); fbo = gl.createFramebuffer(); fboS = gl.createFramebuffer(); scene = grab = soft1 = soft2 = null; thumb = Array(N); big = new Map(); bigAt = F(N);
  }
  function blank(old, w, h, f) {
    if (old) gl.deleteTexture(old); const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, f === gl.RGB ? gl.RGB8 : gl.RGBA8, w, h, 0, f, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t;
  }
  const small = v => Math.max(1, Math.ceil(v / 4));
  function target() {
    scene = blank(scene, canvas.width, canvas.height, gl.RGBA); grab = blank(grab, canvas.width, canvas.height, gl.RGB); soft1 = blank(soft1, small(canvas.width), small(canvas.height), gl.RGBA); soft2 = blank(soft2, small(canvas.width), small(canvas.height), gl.RGBA);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function texture(im) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, im); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); im.close && im.close(); return t;
  }

  /* ---------- pictures arrive decoded; at most one large one is uploaded per frame ---------- */
  const queue = [], asked = new Set(); let send, loaded = 0;
  const got = m => { if (dead) { m.im && m.im.close(); return } if (m.fail) { if (m.kind === 'f') asked.delete(m.fail.id); if ((m.fail.n = (m.fail.n || 0) + 1) < 4 && m.kind === 't') setTimeout(() => send(m.fail), 1200); return } queue.push(m); wake() };
  const plain = m => fetch(m.url).then(r => { if (!r.ok) throw r.status; return r.blob() }).then(b => createImageBitmap(b)).then(im => got({ kind: m.kind, id: m.id, im })).catch(() => got({ kind: m.kind, fail: m }));
  const url = p => new URL(p, location.href).href, start = () => { const d = i => { let b = 1e9; for (let m = i; m < M; m += N) b = Math.min(b, Math.hypot(X[m], Y[m])); return b }; for (const i of [...Array(N).keys()].map(i => [d(i), i]).sort((a, b) => a[0] - b[0])) send({ kind: 't', id: i[1], url: url(P[i[1]].small) }) };
  function full(i) { if (big.has(i) || asked.has(i)) return; asked.add(i); send && send({ kind: 'f', id: i, url: url(P[i].src) }) }
  function upload() {
    let large = 0;
    for (let n = 0; n < 6 && queue.length && !large; n++) {
      const m = queue.shift(), t = texture(m.im);
      if (m.kind === 't') { if (thumb[m.id]) gl.deleteTexture(thumb[m.id]); thumb[m.id] = t; seen[m.id] = intro; loaded++; awake = Math.max(awake, 1.2) }
      else { large = 1; big.set(m.id, t); bigAt[m.id] = 0; if (big.size > 14) for (const k of big.keys()) if (k !== focus % N && k !== last % N) { gl.deleteTexture(big.get(k)); big.delete(k); asked.delete(k); break } }
    }
  }

  /* ---------- every frame ---------- */
  const lens = { x: 0, y: 0, a: 0, n: 0, st: 0, dx: 1, dy: 0 }, glass = { q: 0, v: 0, x: 0, y: 0, w: 0, h: 0 }; let line = 0, bg = [255, 255, 255], awake = 0, prev = performance.now(), intro = 0, busy = true, slow = 0, drop = 1;
  const wake = () => { awake = Math.max(awake, .6) };
  function damp(a, v, i, to, T, dt) { const w = 2 / T, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), c = a[i] - to, t = (v[i] + w * c) * dt; v[i] = (v[i] - w * t) * e; a[i] = to + (c + t) * e }
  function dampO(o, k, v, to, T, dt) { const w = 2 / T, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), c = o[k] - to, t = (o[v] + w * c) * dt; o[v] = (o[v] - w * t) * e; o[k] = to + (c + t) * e }
  let dead = false, raf = 0;
  function frame(now) {
    if (dead) return; raf = requestAnimationFrame(frame);
    const raw = (now - prev) / 1000, dt = Math.min(.034, raw); prev = now; if (!W || dt <= 0 || gl.isContextLost()) return;
    if (awake <= 0 && !queue.length) return; awake -= dt; intro += dt; if (outT >= 0 && (outT += dt) > .46) redeal(); upload(); work(); settle(dt);
    // if a machine cannot keep up, draw fewer pixels rather than fewer frames
    slow = lerp(slow, raw > .024 && raw < .2 ? 1 : 0, .04); if (slow > .6 && drop > .5 && intro > 3) { drop = Math.max(.5, drop - .25); slow = 0; size() }
    const live = !arrange, still = reduce.matches, T = still ? .001 : S.glide / 2.6;
    // cursor speed, from real distance covered
    const k0 = ease(.035, dt); ptr.vx += ((ptr.x - ptr.lx) / dt - ptr.vx) * k0; ptr.vy += ((ptr.y - ptr.ly) / dt - ptr.vy) * k0; const mvx = ptr.x - ptr.lx, mvy = ptr.y - ptr.ly; ptr.lx = ptr.x; ptr.ly = ptr.y; ptr.v = Math.hypot(ptr.vx, ptr.vy);
    const mouse = live && ptr.in && ptr.moved && !drag.on, recent = now - ptr.at < 420;
    const z = S.edge / 100, nx = ptr.x / W * 2 - 1, ny = ptr.y / H * 2 - 1, ax = mouse ? clamp((Math.abs(nx) - 1 + z) / z, 0, 1) : 0, ay = mouse ? clamp((Math.abs(ny) - 1 + z) / z, 0, 1) : 0, rim = Math.max(ax, ay);
    // which photo the cursor is caught by; the outermost rim belongs to travelling
    const zone = S.zone * clamp(1.25 - rim, .35, 1), c = mouse && rim < .95 ? catchAt(ptr.x, ptr.y, zone, aim) : -1, ok = c >= 0 && c !== focus && !A.still[c % N] && outT < 0 && sim.age > .45;
    const calm = ptr.v < 420; if (ok && ptr.v < 700) full(c % N); if (goal.on && mouse && recent) goal.on = false;
    // camera
    let flow = 0;
    if (focus >= 0) { dampO(cam, 'x', 'vx', fc.x, T, dt); dampO(cam, 'y', 'vy', fc.y, T, dt) }
    else if (goal.on && !drag.on) { const x = cam.x, y = cam.y; goal.vx = cam.vx; goal.vy = cam.vy; dampO(cam, 'x', 'vx', goal.x, still ? .001 : .55, dt); dampO(cam, 'y', 'vy', goal.y, still ? .001 : .55, dt); cam.px = cam.py = 0; if (Math.hypot(goal.x - cam.x, goal.y - cam.y) < .3) { cam.vx = cam.vy = 0 } }
    else if (!drag.on) {
      let gx = Math.sign(nx) * ax * ax * S.drift, gy = Math.sign(ny) * ay * ay * S.drift; if (still || (ok && calm && recent)) gx = gy = 0;
      if (cam.thrown && Math.hypot(cam.vx, cam.vy) < 90) cam.thrown = false;
      const k = ease(cam.thrown ? .55 : gx || gy ? .11 : .09, dt); if (cam.thrown) gx = gy = 0; cam.vx += (gx - cam.vx) * k; cam.vy += (gy - cam.vy) * k;
      if (mouse && !still) { cam.px += mvx * S.follow / 100; cam.py += mvy * S.follow / 100 }
      const e = ease(.05, dt), sx = cam.px * e, sy = cam.py * e; cam.px -= sx; cam.py -= sy; cam.x += cam.vx * dt + sx; cam.y += cam.vy * dt + sy; flow = Math.hypot(cam.vx * dt + sx, cam.vy * dt + sy) / dt;
    }
    // opening: as soon as the cursor slows down inside a catch zone
    if (mouse) {
      if (ok && calm && recent && (focus < 0 ? flow < 420 : travel > 26 && openDist() > 0)) { if (c === aim) dwell += dt; else { aim = c; dwell = 0 } if (dwell >= S.delay) open(c) }
      else { dwell = 0; if (!ok) aim = -1; else if (aim < 0) aim = c }
      if (focus >= 0) { const d = openDist(); if (d < dmin) dmin = d; if (d > dmin + S.hold || (d > 0 && ptr.v > 1300 && d > dmin + 8)) close() }
    }
    // the lens sits on the cursor itself; only its strength is eased
    const le = ease(.022, dt); lens.x += (ptr.x - W / 2 - lens.x) * le; lens.y += (ptr.y - H / 2 - lens.y) * le; const lensOn = mouse && focus < 0; lens.a += ((lensOn ? 1 : 0) - lens.a) * ease(lensOn ? .1 : .07, dt);
    const K = (S.lens - 1) * .6 * lens.a, R = S.reach * .62, R2 = R * R, push = still || !mouse || focus >= 0 ? 0 : S.wake / 100 * 7 * clamp((ptr.v - 500) / 900, 0, 1) * dt;
    const nt = mouse ? lerp(.25, 1, clamp(1 - (closest - S.zone * .5) / 130, 0, 1)) : lens.n; lens.n += (nt - lens.n) * ease(.08, dt);
    if (closing > 0) closing -= dt; const Tb = still ? .001 : S.shuffling > 0 ? .3 : sim.age < 1.2 && focus < 0 ? .27 : focus >= 0 ? T : closing > 0 ? Math.min(T, .17) : .2; let move = 0;
    const dt0 = arrange ? 0 : focus >= 0 ? 1 : .6; dep += (dt0 - dep) * ease(still ? .001 : .16, dt);
    for (let m = 0; m < M; m++) {
      const i = m % N, rx = wrap(bx[m] - cam.x, PW), ry = wrap(by[m] - cam.y, PH);
      if (drag.photo === m) { ox[m] = oy[m] = vx[m] = vy[m] = 0 }
      damp(ox, vx, m, tx[m], Tb, dt); damp(oy, vy, m, ty[m], Tb, dt); damp(gs, vs, m, ts[m], Tb, dt); damp(dm, vd, m, td[m], Math.min(Tb, .16), dt); if (m === focus || lift[m] > .0005) damp(lift, vl, m, m === focus ? 1 : 0, Tb, dt);
      const x0 = rx + ox[m], y0 = ry + oy[m], far = shrink(x0, y0, lift[m]);
      const pm = 1 - far * .2, x = x0 * pm, y = y0 * pm - (foot() - side()) / 2 * lift[m]; RX[m] = x0; RY[m] = y0; PM[m] = pm; QX[m] = x; QY[m] = y; QZ[m] = gs[m] * (1 - far); let ex = x, ey = y, s = QZ[m];
      if (K > .002) {
        const dx = x - lens.x, dy = y - lens.y, d2 = dx * dx + dy * dy;
        if (d2 < R2 * 14) { const qx = Math.max(0, Math.abs(dx) - bw[i] / 2 - S.zone * .7), qy = Math.max(0, Math.abs(dy) - bh[i] / 2 - S.zone * .7), g = K * Math.exp(-(qx * qx + qy * qy) / R2), v = K * 1.15 * Math.exp(-d2 / (R2 * 3.4)) * (.25 + .75 * Math.min(1, (qx + qy) / 90)); s += g; ex += dx * v; ey += dy * v; if (push && d2 < R2 * 4) { const f = push * Math.exp(-d2 / R2); vx[m] += ptr.vx * f; vy[m] += ptr.vy * f } }
      }
      X[m] = ex; Y[m] = ey; Z[m] = s;
      move = Math.max(move, Math.abs(vx[m]), Math.abs(vy[m]), Math.abs(vs[m]) * 60);
    }
    if (S.shuffling > 0) S.shuffling -= dt;
    for (const i of big.keys()) if (bigAt[i] < 1) { bigAt[i] = Math.min(1, bigAt[i] + dt * 7); wake() }
    // glass: a disc under the cursor that becomes the frame of the photo it opens
    dampO(glass, 'q', 'v', focus >= 0 ? 1 : 0, focus >= 0 ? T : Math.min(T, .15), dt); const st = still || focus >= 0 ? 0 : clamp((ptr.v - 300) / 9000, 0, .2); lens.st += (st - lens.st) * ease(.05, dt); if (ptr.v > 120) { const e = ease(.03, dt), a = ptr.vx / ptr.v, b = ptr.vy / ptr.v, f = a * lens.dx + b * lens.dy < 0 ? -1 : 1; lens.dx += (a * f - lens.dx) * e; lens.dy += (b * f - lens.dy) * e; const l = Math.hypot(lens.dx, lens.dy) || 1; lens.dx /= l; lens.dy /= l }
    if (last >= 0) { const i = last % N; glass.x = X[last]; glass.y = Y[last]; glass.y += (foot() - side()) / 2 * lift[last]; glass.w = bw[i] * Z[last] / 2 + side() * lift[last]; glass.h = bh[i] * Z[last] / 2 + (side() + foot()) / 2 * lift[last] }
    line += ((focus >= 0 && S.lines ? 1 : 0) - line) * ease(focus >= 0 ? .16 : .05, dt);
    const tint = focus >= 0 ? S.tint / 100 : 0, col = P[last < 0 ? 0 : last % N].c, kb = ease(.14, dt); for (let q = 0; q < 3; q++) bg[q] += (lerp(255, col[q], tint) - bg[q]) * kb;
    if (move > 1.5 || flow > 1 || ptr.v > 3 || Math.hypot(cam.vx, cam.vy) > 1 || intro < 2.5 || sim.age < 1.2 || panesMoving || drag.down || S.shuffling > 0 || Math.abs(glass.v) > .01 || rim > 0 || Math.abs(dep - dt0) > .003 || Math.abs(lens.a - (lensOn ? 1 : 0)) > .01) wake();
    measure(dt); draw();
  }
  /* ---------- glass under the page's own controls: the elements stay HTML, the glass below them is drawn here ---------- */
  const panes = []; let panesMoving = false, stir = 0;
  const poke = () => { stir = .5; wake() };
  function setGlass(els) {
    for (const p of panes) if (!els.includes(p.el)) p.on = false;
    for (const el of els) { let p = panes.find(p => p.el === el); if (!p) { panes.push(p = { el, on: true, a: 0, x: 0, y: 0, w: 0, h: 0, r: 0, stop: new AbortController() }); for (const e of ['pointerenter', 'pointerleave', 'pointerdown', 'pointerup', 'transitionrun', 'transitionend', 'focusin', 'focusout']) el.addEventListener(e, poke, { signal: p.stop.signal, passive: true }) } p.on = true }
    if (score) look(); poke();
  }
  function measure(dt) {
    panesMoving = stir > 0; stir -= dt;
    for (let n = panes.length; n--;) {
      const p = panes[n], to = p.on ? 1 : 0; p.a += (to - p.a) * ease(p.on ? .05 : .04, dt); if (Math.abs(to - p.a) < .01) p.a = to; else panesMoving = true;
      if (!p.on && !p.a) { p.stop.abort(); panes.splice(n, 1); continue }
      if (p.on && p.el.isConnected) { const r = p.el.getBoundingClientRect(); if (r.width) { const x = r.left - rect.x, y = r.top - rect.y; if (Math.abs(x - p.x) + Math.abs(y - p.y) + Math.abs(r.width - p.w) + Math.abs(r.height - p.h) > .2) { panesMoving = true; p.r = parseFloat(getComputedStyle(p.el).borderTopLeftRadius) || 0 } p.x = x; p.y = y; p.w = r.width; p.h = r.height } }
    }
  }
  function drawPanes() {
    if (!panes.length) return; const cw = canvas.width, ch = canvas.height, sw = small(cw), sh = small(ch), M0 = 64, box = p => { const x0 = clamp(Math.floor((p.x - M0) * dpr / 4) * 4, 0, cw), x1 = clamp(Math.ceil((p.x + p.w + M0) * dpr / 4) * 4, 0, cw), y0 = clamp(Math.floor((H - p.y - p.h - M0) * dpr / 4) * 4, 0, ch), y1 = clamp(Math.ceil((H - p.y + M0) * dpr / 4) * 4, 0, ch); return [x0, y0, x1 - x0, y1 - y0] }, list = panes.filter(p => p.a > .01 && p.w).map(p => [p, box(p)]).filter(([, b]) => b[2] > 0 && b[3] > 0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grab); for (const [, [x, y, w, h]] of list) gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, x, y, x, y, w, h);
    gl.disable(gl.BLEND); gl.enable(gl.SCISSOR_TEST); gl.viewport(0, 0, sw, sh); gl.bindFramebuffer(gl.FRAMEBUFFER, fboS); let u = use('soft'); gl.uniform1i(u.a, 0); gl.uniform2f(u.c, W / 2, H / 2); gl.uniform2f(u.h, W / 2, H / 2); gl.uniform1f(u.pad, 0);
    const k = dpr / 2 / 1; for (const [from, to, x, y] of [[grab, soft1, 2 / cw, 0], [soft1, soft2, 0, k * 1.1 / sh], [soft2, soft1, k * 1.1 / sw, 0]]) { gl.bindTexture(gl.TEXTURE_2D, from); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0); gl.uniform2f(u.st, x, y); for (const [, b] of list) { gl.scissor(b[0] / 4, b[1] / 4, Math.ceil(b[2] / 4), Math.ceil(b[3] / 4)); quad() } }
    gl.disable(gl.SCISSOR_TEST); gl.enable(gl.BLEND); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, cw, ch); u = use('pane'); gl.uniform1i(u.a, 0); gl.uniform1i(u.b, 1); gl.uniform1f(u.pad, 48); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.ior, 1.5); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, soft1); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, grab);
    for (const [p] of list) { gl.uniform2f(u.c, p.x + p.w / 2, p.y + p.h / 2); gl.uniform2f(u.h, p.w / 2, p.h / 2); gl.uniform1f(u.rad, Math.min(p.r, p.w / 2, p.h / 2)); gl.uniform1f(u.alpha, p.a); gl.uniform1f(u.thick, Math.min(34, p.h * .6)); quad() }
  }
  const use = k => { const p = prog[k]; gl.useProgram(p.p); gl.uniform2f(p.u.res, W, H); return p.u }, quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  function photo(u, m, top) {
    const i = m % N, t = thumb[i]; if (!t) return;
    if (born[m] < 0) { if (intro < Math.max(pop[m] * .95, seen[i] + pop[m] * .4)) return; born[m] = intro }
    // each photo pops in on its own, a touch past its size and back
    const q0 = reduce.matches ? 1 : clamp((intro - born[m]) / .55, 0, 1), b1 = q0 - 1, back = 1 + 2.1 * b1 * b1 * b1 + 1.1 * b1 * b1, gone = outT < 0 ? 0 : clamp((outT - pop[m] * .24) / .2, 0, 1), q = Math.min(1, q0 * 2.4) * (1 - gone), s = Z[m] * lerp(.7, 1, back) * (1 - .3 * gone * gone), w = bw[i] * s / 2, h = bh[i] * s / 2, x = X[m] + W / 2, y = Y[m] + H / 2; if (x - w > W || y - h > H || x + w < 0 || y + h < 0) return;
    let a = q; if (A.hide[i]) a *= arrange ? .16 : 0; if (a < .01) return;
    gl.uniform2f(u.c, x, y); gl.uniform2f(u.h, w, h); gl.uniform1f(u.alpha, a); gl.uniform1f(u.wash, top ? 0 : S.fade / 100 * dm[m]); gl.uniform1f(u.blur, top ? 0 : S.soft / 100 * 3 * dm[m]);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); const b = big.get(i), show = b && w * 2 * dpr > 420; gl.uniform1f(u.mixB, show ? bigAt[i] : 0); if (show) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, b) } quad();
  }
  // caption textures, drawn once per text
  const words = new Map(); let fontReady = false;
  document.fonts.load('300 12px Nohemi').catch(() => { }).then(() => { fontReady = true; wake() });
  function caption(text) {
    if (!text || !fontReady) return null;
    const key = text + dpr; if (words.has(key)) return words.get(key);
    const c = document.createElement('canvas'), g = c.getContext('2d'), font = `300 ${12 * dpr}px Nohemi, "Helvetica Neue", sans-serif`; g.font = font; c.width = Math.ceil(g.measureText(text).width) + 4; c.height = Math.ceil(20 * dpr);
    g.font = font; g.textBaseline = 'middle'; g.fillText(text, 2, c.height / 2);
    const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const o = { t, w: c.width / dpr, h: c.height / dpr }; words.set(key, o); return o;
  }
  function card(m) {
    const i = m % N, l = clamp(lift[m], 0, 1), w = bw[i] * Z[m] / 2, h = bh[i] * Z[m] / 2, a = side() * l, b = foot() * l, x = X[m] + W / 2, y = Y[m] + H / 2;
    let u = use('card'); gl.uniform2f(u.c, x, y + (b - a) / 2); gl.uniform2f(u.h, w + a, h + (a + b) / 2); gl.uniform1f(u.pad, 60); gl.uniform1f(u.rad, S.round + 1); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.alpha, Math.min(1, l * 3)); quad();
    const t = clamp((l - .55) / .42, 0, 1), k = t * t * (3 - 2 * t); if (k < .01) return; const p = P[i], R = caption([p.cam, p.film].filter(Boolean).join(', ')), L = caption(p.at), z = Math.min(1, w * 2 / ((R ? R.w : 0) + (L ? L.w : 0) + (R && L ? 20 : 0))), snap = v => Math.round(v * dpr) / dpr;
    // place or client on the left, camera and film on the right
    for (const c of [L, R]) if (c) { const x0 = snap(c === L ? x - w : x + w - c.w * z), y0 = snap(y + h + b / 2 - c.h * z / 2); u = use('ink'); gl.uniform1i(u.a, 0); gl.uniform1f(u.pad, 0); gl.uniform1f(u.alpha, k); gl.uniform2f(u.c, x0 + c.w * z / 2, y0 + c.h * z / 2); gl.uniform2f(u.h, c.w * z / 2, c.h * z / 2); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, c.t); quad() }
  }
  function photoState() { const u = use('photo'); gl.uniform1i(u.a, 0); gl.uniform1i(u.b, 1); gl.uniform1f(u.pad, 1); gl.uniform1f(u.rad, S.round); gl.uniform3f(u.paper, bg[0] / 255, bg[1] / 255, bg[2] / 255); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.fade, S.edgeFade / 100 * Math.min(W, H) * .5); gl.uniform1f(u.bar, S.menu && S.edgeFade ? 52 : 0); return u }
  function draw() {
    const q = clamp(glass.q, 0, 1), amt = S.glass / 100 * Math.max(lens.a * lens.n * (1 - q), q * (S.card ? .28 * (1 - (last < 0 ? 0 : clamp(lift[last], 0, 1))) : 1)) * (arrange ? 0 : 1), viaGlass = amt > .01;
    gl.bindVertexArray(vao); gl.bindFramebuffer(gl.FRAMEBUFFER, viaGlass ? fbo : null); gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(bg[0] / 255, bg[1] / 255, bg[2] / 255, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    const dark = bg[0] * .3 + bg[1] * .59 + bg[2] * .11 < 130;
    if (q > .01 && last >= 0 && S.glow > 0) { const u = use('glow'), c = P[last % N].c, m = Math.max(...c, 1), v = Math.max(m, 150) / m; gl.uniform2f(u.c, glass.x + W / 2, glass.y + H / 2); gl.uniform2f(u.h, W, H); gl.uniform1f(u.pad, 0); gl.uniform2f(u.box0, glass.w, glass.h); gl.uniform3f(u.col, c[0] / 255 * v, c[1] / 255 * v, c[2] / 255 * v); gl.uniform1f(u.amt, S.glow / 100 * .62 * q); gl.uniform1f(u.spread, Math.min(W, H) * (.1 + S.glow / 100 * .2)); quad() }
    if (line > .01 && last >= 0) {
      const u = use('thread'), ink = dark ? 1 : .09; gl.uniform1f(u.pad, 2); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.fade, S.edgeFade / 100 * Math.min(W, H) * .5); gl.uniform1f(u.bar, S.menu && S.edgeFade ? 52 : 0);
      links.forEach((b, n) => {
        const g = clamp(line * 1.25 - n * .03, 0, 1), dx = (X[b] - X[last]) * g, dy = (Y[b] - Y[last]) * g; if (g < .01) return;
        gl.uniform4f(u.col, ink, ink, ink, .5 * line); gl.uniform2f(u.dv, dx, dy); gl.uniform2f(u.c, X[last] + dx / 2 + W / 2, Y[last] + dy / 2 + H / 2); gl.uniform2f(u.h, Math.abs(dx) / 2, Math.abs(dy) / 2); quad();
      });
    }
    let u = photoState(); order.sort((a, b) => bw[a % N] * Z[a] - bw[b % N] * Z[b]); for (const m of order) if (m !== focus) { if (lift[m] > .01 && S.card) { card(m); u = photoState() } photo(u, m) }
    if (viaGlass) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.disable(gl.BLEND); u = use('glass'); const r = S.glassSize;
      const bx0 = lerp(lens.x, glass.x, q) + W / 2, by0 = lerp(lens.y, glass.y, q) + H / 2, hw = lerp(r, glass.w + rimOf(), q), hh = lerp(r, glass.h + rimOf(), q);
      gl.uniform2f(u.c, W / 2, H / 2); gl.uniform2f(u.h, W / 2, H / 2); gl.uniform1f(u.pad, 0); gl.uniform1i(u.a, 0); gl.uniform2f(u.gc, bx0, by0); gl.uniform2f(u.gh, hw, hh); gl.uniform1f(u.rad, Math.min(lerp(r, rimOf() + S.round, q), hw, hh)); gl.uniform1f(u.amt, amt); gl.uniform1f(u.st, lens.st * (1 - q)); gl.uniform2f(u.dir, lens.dx, lens.dy); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.bev, lerp(Math.min(30, r * .42), rimOf() + 6, q));
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, scene); quad(); gl.enable(gl.BLEND);
    }
    if (focus >= 0) { if (S.card) card(focus); u = photoState(); gl.uniform1f(u.fade, 0); photo(u, focus, true) }
    drawPanes();
    if (arrange && sel >= 0) { u = use('line'); gl.uniform1f(u.pad, 0); gl.uniform4f(u.col, .384, .047, .039, 1); for (let m = sel; m < M; m += N) { const w = bw[sel] / 2 + 5, h = bh[sel] / 2 + 5, x = X[m] + W / 2, y = Y[m] + H / 2; for (const [a, b, c, d] of [[0, -h, w + 1, 1], [0, h, w + 1, 1], [-w, 0, 1, h], [w, 0, 1, h]]) { gl.uniform2f(u.c, x + a, y + b); gl.uniform2f(u.h, c, d); quad() } } }
  }

  /* ---------- pointer ---------- */
  const drag = { on: false, down: false, photo: -1, id: -1 }, rect = { x: 0, y: 0 }, at = e => [e.clientX - rect.x, e.clientY - rect.y];
  const place = () => { const r = canvas.getBoundingClientRect(); rect.x = r.left; rect.y = r.top };
  canvas.addEventListener('pointerdown', e => {
    if (e.button || drag.down) return; place(); const [x, y] = at(e); ptr.x = x; ptr.y = y; canvas.setPointerCapture(e.pointerId); drag.id = e.pointerId; drag.down = true; goal.on = false; drag.sx = drag.lx = x; drag.sy = drag.ly = y; drag.t = performance.now(); drag.vx = drag.vy = 0; if (cam.thrown) { cam.vx = cam.vy = 0; cam.thrown = false } canvas.focus({ preventScroll: true }); wake();
    if (arrange) { const m = catchAt(x, y, 0); sel = m < 0 ? -1 : m % N; on.select && on.select(sel); if (m >= 0) { drag.photo = m; drag.ox = X[m] - x; drag.oy = Y[m] - y } }
  }, sig);
  canvas.addEventListener('pointermove', e => {
    if (drag.down && e.pointerId !== drag.id) return; const [x, y] = at(e); travel += Math.hypot(x - ptr.x, y - ptr.y); if (!ptr.in) { ptr.lx = x; ptr.ly = y; lens.x = x - W / 2; lens.y = y - H / 2 } ptr.x = x; ptr.y = y; ptr.in = ptr.moved = true; ptr.at = performance.now(); wake(); if (!drag.down) return;
    if (!drag.on && Math.hypot(x - drag.sx, y - drag.sy) > 5) { drag.on = true; if (drag.photo >= 0) on.change && on.change(); else close() }
    if (drag.on) {
      const n = performance.now(), dt = Math.max(4, n - drag.t) / 1000, dx = drag.lx - x, dy = drag.ly - y;
      if (drag.photo >= 0) { const i = drag.photo % N, nx = x + drag.ox + cam.x, ny = y + drag.oy + cam.y, sx = nx - bx[drag.photo], sy = ny - by[drag.photo]; for (let m = i; m < M; m += N) { bx[m] += sx; by[m] += sy } }
      else { cam.x += dx; cam.y += dy; const k = ease(.03, dt); drag.vx += (dx / dt - drag.vx) * k; drag.vy += (dy / dt - drag.vy) * k }
      drag.lx = x; drag.ly = y; drag.t = n;
    }
  }, sig);
  const up = e => {
    if (!drag.down || e.pointerId !== drag.id) return; drag.down = false; wake();
    if (drag.on && drag.photo >= 0) { const i = drag.photo % N, m = drag.photo; (A.pos[S.group] ||= {})[i] = [+(bx[m] / unit).toFixed(3), +(by[m] / unit).toFixed(3)]; drag.photo = -1; layout(); on.arranged && on.arranged() }
    else if (!drag.on && !arrange) { const m = catchAt(drag.sx, drag.sy, S.zone); if (m >= 0 && m !== focus && !A.still[m % N]) open(m) }
    else if (drag.on && performance.now() - drag.t < 70) { cam.vx = clamp(drag.vx, -6000, 6000); cam.vy = clamp(drag.vy, -6000, 6000); cam.thrown = true } else cam.vx = cam.vy = 0;
    drag.on = false; drag.photo = -1;
  };
  canvas.addEventListener('pointerup', up, sig); canvas.addEventListener('pointercancel', up, sig); canvas.addEventListener('pointerenter', place, sig);
  canvas.addEventListener('pointerleave', e => { if (!drag.down && e.pointerType !== 'touch') { ptr.in = false; close(); wake() } }, sig);
  canvas.addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); goal.on = false; if (focus >= 0) close(); const u = e.deltaMode ? 32 : 1, k = e.shiftKey && !e.deltaX; cam.thrown = false; cam.px += (k ? e.deltaY : e.deltaX) * u; cam.py += (k ? 0 : e.deltaY) * u; ptr.at = 0; wake() }, { passive: false, signal: off.signal });
  canvas.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return; // the browser's own shortcuts
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (e.key === 'Escape') return close(); if (!d || arrange) return; e.preventDefault();
    const fx = focus < 0 ? cam.x : bx[focus], fy = focus < 0 ? cam.y : by[focus]; let best = -1, bs = 1e9;
    for (let m = 0; m < M; m++) { const i = m % N; if (m === focus || A.hide[i] || A.still[i]) continue; const dx = wrap(bx[m] - fx, PW), dy = wrap(by[m] - fy, PH), along = dx * d[0] + dy * d[1], off = Math.abs(dx * d[1]) + Math.abs(dy * d[0]); if (along <= 4 && focus >= 0) continue; const s = Math.abs(along) + off * 2; if (s < bs) { bs = s; best = m } } if (best >= 0) open(best);
  }, sig);
  let lost = 0;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = setTimeout(() => !dead && on.fail && on.fail(), 4000) }, sig); canvas.addEventListener('webglcontextrestored', () => { clearTimeout(lost); build(); target(); loaded = 0; asked.clear(); queue.length = 0; start(); wake() }, sig);
  document.addEventListener('visibilitychange', () => { ptr.in = false; wake() }, sig);

  /* ---------- controls call these ---------- */
  function size() { dpr = Math.min(2, devicePixelRatio || 1) * drop; const w = Math.max(1, Math.round(W * dpr)), h = Math.max(1, Math.round(H * dpr)); if (canvas.width !== w || canvas.height !== h || !scene) { canvas.width = w; canvas.height = h; target() } wake() }
  const api = {
    group(g) { if (g === S.group) return; if (outT >= 0) redeal(); S.group = g; close(); S.shuffling = reduce.matches ? 0 : 1; layout() }, match, shuffle, glass: setGlass,
    destroy() { dead = true; cancelAnimationFrame(raf); off.abort(); setGlass([]); worker && worker.terminate(); for (const t of [...thumb, ...big.values(), scene, grab, soft1, soft2]) t && gl.deleteTexture(t); for (const c of words.values()) gl.deleteTexture(c.t); const x = gl.getExtension('WEBGL_lose_context'); x && x.loseContext() },
    resize(w, h) { const need = !M || w * 1.25 + 520 > PW || h * 1.25 + 520 > PH; W = w; H = h; canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; size(); place(); if (need) layout(); else if (focus >= 0) open(focus, true); draw() },
    layout, close, open, wake, setData(s, a) { S = s; A = a; layout() }, arrange(v) { arrange = v; sel = -1; close(); cam.vx = cam.vy = 0; layout() }, select(i) { sel = i; wake() },
    demo() { if (focus >= 0) return; let b = -1, q = 1e9; for (let m = 0; m < M; m++) { const d = Math.hypot(X[m], Y[m]); if (d < q && !A.hide[m % N] && !A.still[m % N]) { q = d; b = m } } if (b >= 0) open(b) },
    state: () => ({ focus, last, links, dep, ready: !!(job && job.ready), opened: opened.size, N, M, W, H, TW, TH, PW, PH, dpr, loaded, tries: layout.tries, lens, glass, cam: { x: cam.x, y: cam.y }, list: order.map(m => ({ m, id: m % N, x: X[m], y: Y[m], w: bw[m % N] * Z[m], h: bh[m % N] * Z[m], rw: bw[m % N], rh: bh[m % N], bx: bx[m], by: by[m], dim: dm[m], lift: lift[m], hidden: !!A.hide[m % N] })) })
  };
  build();
  let worker = null; send = plain;
  try { worker = new Worker(new URL('./loader.js', import.meta.url)); worker.onmessage = e => got(e.data); worker.onerror = () => { worker = null; send = plain; asked.clear(); if (asking) start() }; send = m => worker.postMessage(m) } catch { }
  raf = requestAnimationFrame(frame);
  return api;
}
