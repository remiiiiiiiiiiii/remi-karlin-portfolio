// The Development page: one section per project, with films you can move around in, a bet you can place and a countdown.
// The same sections open as project pages in the sheet. Dev(...) returns the HTML, wires a box that holds it, and paints its first screen for the laptop.
window.Dev = function ({ root, S, esc, calm, auto, live, isPhone, act }) {
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, path = (...a) => a.map(d => `<path d="${d}"/>`).join('');
  const HORN = 'M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z';
  const I = { // Lucide
    play: svg(path('M6 3l14 9-14 9V3z')), pause: svg('<rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/>'),
    on: svg(path(HORN, 'M16 9a5 5 0 0 1 0 6', 'M19.364 18.364a9 9 0 0 0 0-12.728')), off: svg(path(HORN, 'm22 9-6 6', 'm16 9 6 6')),
    out: svg(path('M7 7h10v10', 'M7 17 17 7')), undo: svg(path('M9 14 4 9l5-5', 'M4 9h10.5a5.5 5.5 0 0 1 5.5 5.5a5.5 5.5 0 0 1-5.5 5.5H11'))
  };
  const link = (url, t) => `<a class="go" href="${url}" target="_blank" rel="noopener">${esc(t)}${I.out}</a>`;
  const facts = rows => `<dl class="fx">${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  // a film: it runs silently while it is on screen. sound: it has a sound track. ch: [second, name, what it shows]
  const film = ({ src, tall, poster, tallPoster, ar, tallAr, label, sound, ch, at = 0, cls = '', cap = '' }) => {
    const t = tall && isPhone(), a = t ? tallAr : ar;
    return `<figure class="st ${cls}" style="--ar:${a}"><div class="scr"><video data-at="${at}" muted loop playsinline preload="none" poster="m/${t ? tallPoster : poster}.jpg" src="v/${t ? tall : src}.mp4" aria-label="${esc(label)}"></video><div class="ctl">${sound ? `<button class="snd">${I.off}<span>Sound</span></button>` : ''}<button class="pl" aria-label="Play">${I.play}</button></div></div>${ch ? `<ol class="ch" style="--n:${ch.length}">${ch.map(([s, b, x]) => `<li><button data-t="${s}"><i><u></u></i><b>${b}</b><span>${x}</span></button></li>`).join('')}</ol>` : ''}${cap ? `<figcaption>${cap}</figcaption>` : ''}</figure>`;
  };
  const top = (name, lead, more = '') => `<div class="dh"><h2>${name}</h2><div><p class="lead">${lead}</p>${more}</div></div>`;

  // the race on the bib is counted in days from today; once it is over the bib goes
  const RACE = { name: 'Kyoto Marathon', day: new Date(2027, 1, 21), km: '42.2 km', where: 'Kyoto, Japan' };
  const bib = () => {
    const n = Math.round((RACE.day - new Date().setHours(0, 0, 0, 0)) / 864e5); if (n < 0) return '';
    const w = Math.floor(n / 7), d = n % 7, part = (v, t) => `<span><b>${v}</b>${t}${v === 1 ? '' : 's'}</span>`;
    return `<figure class="mine"><div class="bib"><p>Sun 21 Feb<span>${RACE.km}</span></p><div>${n < 14 ? `<span><b>${n}</b>${n === 1 ? 'day' : 'days'} to go</span>` : part(w, 'week') + (d ? part(d, 'day') : '')}</div><i></i></div><figcaption><b>My next race is the ${RACE.name}.</b> This countdown is live, like the ones in the app.</figcaption></figure>`;
  };

  // the bet panel of Poker Chips, with the rules of that moment: the pot is 12, there are 4 to call, a raise is to 8 or more
  const CHIPS = [[1, '#f4f1ea', '#2f6fd6'], [2, '#2f6fd6', '#fff'], [5, '#d33a2f', '#fff'], [10, '#1d1d1f', '#fff'], [25, '#2e9e57', '#fff']], chip = ([v, c, k], tag = 'button') => `<${tag} class="chip" data-v="${v}" style="--c:${c};--k:${k}"${tag === 'button' ? ` aria-label="Add a chip of ${v}"` : ''}><b>${v}</b></${tag}>`;
  const table = `<div class="bet" role="group" aria-label="Try a bet"><div class="pot"><small>Pot</small><output>12</output><div class="heap"></div><p class="say" aria-live="polite">Lena bet 4. It is your turn.</p></div>
    <div class="hand"><div class="line"><span>Your turn</span><span><b class="left">98</b> chips</span></div><div class="tray"><span>Your bet <b class="sum">0</b></span><span class="stack"></span><button class="clear">Clear</button></div>
    <div class="acts"><button class="fold">Fold</button><button class="call">Call 4</button><button class="raise">Raise</button></div><div class="chips">${CHIPS.map(c => chip(c)).join('')}</div><button class="undo">${I.undo}Undo</button></div></div>`;

  const D = {
    'keep-it-reel': () => `<section class="ds kir">${top('Keep It Reel', 'We save reels to use them later, then never open them again. Keep It Reel reads every reel you save and files what is in it, so you can find it when you need it.')}
      <div class="duo">${film({ at: 9, src: 'kir-launch', poster: 'kir-launch', ar: 1.778, sound: 1, label: 'Keep It Reel launch film', ch: [[3, 'The problem', 'Saves sink into folders'], [9, 'The idea', 'Every save in one place'], [16, 'Send it', 'From Instagram, TikTok or YouTube'], [27.4, 'It reads', 'Speech, text and picture'], [31, 'Search', 'In your own words'], [39, 'Plan', 'Everything on one board'], [46, 'Pitch', 'Export it as a PDF']] })}
      <div class="aside"><p>You share a reel with the app or send it to @keepitreelapp on Instagram. It pulls out the tools, places, recipes, workouts and prompts, puts them in folders and rates each save green, amber or red.</p><p>It also connects to Claude, which can then look through your own saves before it answers.</p>${facts([['My part', 'Idea, design, build and films'], ['Built with', 'Claude Code, Cloudflare'], ['Status', 'Still in development']])}${link('https://keepitreelapp.com', 'keepitreelapp.com')}</div></div>
      <div class="sub"><h3>I make the films for its Instagram too</h3></div>
      <div class="reels">${film({ at: 6, src: 'kir-find', poster: 'kir-find', ar: 1.5, label: 'Film: asking for a saved ramen place', cap: '<b>Ask for it.</b> A ramen place, saved months ago.' })}${film({ at: 5, src: 'kir-folders', poster: 'kir-folders', ar: 1.778, label: 'Film: every save, sorted into folders', cap: '<b>Every save, sorted.</b> From reels to folders in 18 seconds.' })}${film({ at: 25, src: 'kir-assistant', poster: 'kir-assistant', ar: 1.778, label: 'Film: an assistant that can open your saves', cap: '<b>Your AI knows nothing about you.</b> Until it can open your saves.' })}${film({ at: 20, src: 'kir-stamps', poster: 'kir-stamps', ar: 1.333, label: 'Film: what will you make?', cap: '<b>What will you make?</b> Every save is a stamp.' })}</div>
      <p class="fine">Music in the launch film: "Adding the Sun", Kevin MacLeod (incompetech.com), licensed under CC BY 4.0.</p></section>`,

    'hago-race': () => `<section class="ds hago">${top('Hago Race', 'Every runner gets asked the same question: what is your next race? Hago Race keeps your season in one place and shows which races your friends are running.')}
      <div class="duo">${film({ src: 'hago-wide', poster: 'hago-wide', ar: 1.6, cls: 'win', label: 'Hago Race on a computer: calendar, map and race page', ch: [[0, 'Race calendar', 'Trail or road, by distance and date'], [5.7, 'Race map', 'From the world down to one trail'], [13.2, 'Race page', 'Date, climb and start time']] })}
      <div class="aside"><p>Adding a race takes under a minute, and you can bring an old season in from Strava or a spreadsheet. One link shares the whole season with friends.</p><p>It opened with 39 events and 116 races on the calendar.</p>${facts([['My part', 'Design and build, with a co-founder'], ['Built with', 'Claude Code, Preact, Cloudflare, MapLibre'], ['Status', 'Still in development']])}${link('https://hagorace.com', 'hagorace.com')}</div></div>
      <div class="pocket">${film({ src: 'hago-phone', poster: 'hago-season', ar: .462, cls: 'tel', label: 'Hago Race on a phone: the season, adding a race, changing its status', ch: [[0, 'My season', 'Each race is a bib with the days to go'], [6, 'Add a race', 'Type a few letters and tap plus'], [11.6, 'Change its status', 'Thinking about it, entered, training, done']] })}${bib()}</div>
      <p class="fine">The runners on these screens are made up.</p></section>`,

    'poker-chips': () => `<section class="ds poker">${top('Poker Chips', 'For poker nights with real cards and no chips. Everyone joins with a four-digit code and bets from their own phone.')}
      ${film({ src: 'poker-hand', tall: 'poker-hand-tall', poster: 'poker-hand', tallPoster: 'poker-hand-tall', ar: 1.778, tallAr: .8, cls: 'full', label: 'One hand of poker on four phones', ch: [[.4, 'Join', 'A code and a name, no account'], [4.2, 'Deal', 'Real cards, chips on the phones'], [10.2, 'Raise', 'Tap chips to build a bet'], [14, 'Undo', 'A wrong tap is not a disaster'], [18.8, 'Settle up', 'Who pays whom, to the cent']] })}
      <div class="play"><div class="try"><h3>Your turn. Tap some chips</h3><p>This is the bet panel from the app. It only lights up when it is your turn, so the whole table can see who is up.</p>${table}</div>
      <div class="tels"><img class="telimg" src="m/poker-pot.jpg" alt="Showdown screen: the players tap who won the pot of 50" loading="lazy"><img class="telimg" src="m/poker-settle.jpg" alt="End of the game: a list of who pays whom" loading="lazy"></div></div>
      <div class="cols"><p>The app my friends and I used kept lagging, so I made my own. We first played with it in October 2026.</p><p>It never knows the cards. It keeps the blinds, side pots and buy-backs, and every phone always shows the same table.</p><p>A test plays thousands of random hands to check that no chip is ever lost or made.</p><div>${facts([['My part', 'Idea, design and build'], ['Built with', 'Claude Code, Cloudflare'], ['Status', 'Live, 2026']])}${link('https://poker-chips-5l5.pages.dev', 'Open the app')}</div></div></section>`,

    'megan-sterling': () => `<article class="web">${film({ src: 'site-meg', poster: 'site-meg', ar: 1.6, cls: 'win', label: 'The Megan Sterling website, scrolling' })}<h3>Megan Sterling</h3><p>Megan is principal flute of the Hong Kong Philharmonic. I designed and built her website around one portrait, her recordings and her concert dates. It has an admin page, so she changes the text and pictures herself.</p>${link('https://meg-website-three.vercel.app', 'Visit the site')}</article>`,
    'fanyan-site': () => `<article class="web">${film({ src: 'site-fanyan', poster: 'site-fanyan', ar: 1.6, cls: 'win', label: 'The Fan Yan website, scrolling' })}<h3>Fan Yan</h3><p>My mum is an ink artist in Hong Kong. Her website opens on moving ink, then shows the paintings on white, with a shop.</p>${link('https://fanyan-art.com', 'fanyan-art.com')}</article>`,
    'photo-map': () => `<section class="ds map"><button class="mapb" data-act="photo" aria-label="Open the photo map"><img src="m/map.jpg" alt="" loading="lazy"></button><div class="side2"><h3>Photo map</h3><p>I wanted to wander through my photos instead of scrolling past them. So my photography page is an endless map of 145 pictures, with a search bar and a colour picker.</p><button class="go" data-act="photo">Open the map${I.out}</button></div></section>`,
    'central-pattana': () => `<section class="ds cpn"><div class="side2"><h3>Central Pattana pitch</h3><p>A class project at USC, in a team of four. We pitched the owner of CentralWorld in Bangkok an AI pilot that counts where visitors stop. I worked on the deck and on these product mockups.</p>${facts([['My part', 'Deck design, research with AI'], ['Year', '2026']])}</div><div class="slides"><img src="m/cpn-map.webp" alt="Slide: a floor plan of the mall with the places where people stop glowing orange" loading="lazy"><img src="m/cpn-live.webp" alt="Slide: a dashboard with live counts and suggested actions" loading="lazy"><img src="m/cpn-fore.webp" alt="Slide: a forecast of visitors by zone and hour" loading="lazy"><img src="m/cpn-ad.webp" alt="Slide: a report on how many people stopped at an advertising screen" loading="lazy"></div><p class="fine">The numbers on the slides are made up for the pitch.</p></section>`
  };
  const APPS = ['keep-it-reel', 'hago-race', 'poker-chips'], SITES = ['megan-sterling', 'fanyan-site'], REST = ['photo-map', 'central-pattana'];
  const COVER = { 'keep-it-reel': ['kir-find', 'v/kir-find.mp4', 'Finds what you saved. In development'], 'hago-race': ['hago-season', 'v/hago-phone.mp4', 'Keeps your race season. In development'], 'poker-chips': ['poker-hand', 'v/poker-hand.mp4', 'Puts chips on your phone'] };

  function page(list) { // list: the projects that are switched on, in order
    const has = id => list.some(p => p.id === id), other = list.filter(p => !D[p.id]), at = (id, h) => `<div id="d-${id}">${h}</div>`, name = id => esc(list.find(p => p.id === id).title), sites = SITES.filter(has), apps = APPS.filter(has);
    const jumps = [...(sites.length ? [['websites', 'Websites']] : []), ...REST.filter(has).map(id => [id, { 'photo-map': 'Photo map', 'central-pattana': 'Pitch deck' }[id]])];
    return `<div class="open"><h1>I design apps and websites, and build them with AI</h1><div class="covers">${apps.map(id => `<button class="cv ${id}" data-jump="${id}"><span class="pic"><img src="m/${COVER[id][0]}.jpg" alt="" data-clip="${COVER[id][1]}"></span><b>${name(id)}</b><small>${COVER[id][2]}</small></button>`).join('')}</div>${jumps.length ? `<p class="jumps">${jumps.map(([id, t]) => `<button data-jump="${id}">${t}</button>`).join('')}</p>` : ''}</div>
      ${apps.map(id => at(id, D[id]())).join('')}${sites.length ? at('websites', `<section class="ds sites"><h2>Websites</h2><div class="webs">${sites.map(id => D[id]()).join('')}</div></section>`) : ''}${REST.filter(has).map(id => at(id, D[id]())).join('')}
      ${other.length ? `<section class="ds"><div class="cards">${other.map(p => `<button class="card" data-act="open" data-id="${p.id}"><span class="pic"><img src="${p.media[0].img}" alt="" loading="lazy"></span><b>${esc(p.title)}</b></button>`).join('')}</div></section>` : ''}`;
  }
  const one = id => SITES.includes(id) ? `<section class="ds sites single">${D[id]()}</section>` : D[id]();

  // ---- films ----
  const boxes = new Map(); // box -> the films in it
  function wire(box) {
    unwire(box); const films = [], eye = new IntersectionObserver(es => { for (const e of es) { const f = films.find(f => f.v === e.target); f.seen = e.intersectionRatio >= .4 || e.intersectionRect.height > (e.rootBounds?.height || 1e9) * .5; f.run() } }, { root: box, threshold: [0, .2, .4, .6] });
    for (const fig of box.querySelectorAll('.st')) {
      const v = fig.querySelector('video'), pl = fig.querySelector('.pl'), snd = fig.querySelector('.snd'), ch = [...fig.querySelectorAll('.ch button')], T = ch.map(b => +b.dataset.t); v.muted = true;
      const seek = t => { if (!t && v.readyState < 1) return; const s = () => { v.currentTime = t }; v.readyState ? s() : v.addEventListener('loadedmetadata', s, { once: true }) }; // the silent loop starts at a second that has a picture; with sound it starts at the beginning
      const f = { v, seen: false, held: !auto(), wanted: false, run() { const ok = live(box) && f.seen && (f.wanted || (auto() && S.play !== 'never' && !f.held)); if (ok) { if (v.paused) { if (!f.begun) { f.begun = true; seek(+v.dataset.at) } v.play().catch(() => { }) } } else if (!v.paused) v.pause() } };
      const face = () => { const p = v.paused; pl.innerHTML = p ? I.play : I.pause; pl.setAttribute('aria-label', p ? 'Play' : 'Pause'); fig.classList.toggle('going', !p) };
      const hush = on => { v.muted = on; if (!snd) return; snd.innerHTML = (on ? I.off : I.on) + `<span>${on ? 'Sound' : 'Mute'}</span>`; if (!on) for (const q of films) if (q !== f && !q.v.muted) q.hush(true) }; f.hush = hush;
      const start = t => { f.wanted = true; f.held = false; f.seen = true; f.begun = true; if (t != null) seek(t); v.play().catch(() => { }) };
      const toggle = () => { if (v.paused) { if (snd && isPhone() && v.currentTime === 0) hush(false); start() } else { f.wanted = false; f.held = true; v.pause() } };
      pl.onclick = toggle; v.onclick = toggle; if (snd) snd.onclick = () => { const on = v.muted; hush(!on); if (on) start(0) };
      ch.forEach((b, n) => b.onclick = () => start(T[n]));
      const mark = () => { const t = v.currentTime + .05, n = v.paused && !v.currentTime ? -1 : T.findLastIndex(q => q <= t); ch.forEach((b, k) => { const on = k === n; if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); b.style.setProperty('--p', on ? Math.min(1, Math.max(0, (t - T[k]) / ((T[k + 1] ?? v.duration ?? 1e3) - T[k]))).toFixed(3) : 0) }) };
      v.addEventListener('timeupdate', mark); v.addEventListener('seeked', mark); v.addEventListener('play', face); v.addEventListener('pause', face); face(); films.push(f); eye.observe(v);
    }
    for (const b of box.querySelectorAll('[data-jump]')) b.onclick = () => box.scrollTo({ top: box.querySelector('#d-' + b.dataset.jump).offsetTop, behavior: calm ? 'auto' : 'smooth' });
    for (const b of box.querySelectorAll('[data-act]')) b.onclick = () => act(b.dataset.act, b.dataset.id, b);
    box.querySelectorAll('.bet').forEach(deal); boxes.set(box, { films, eye });
  }
  function unwire(box) { const b = boxes.get(box); if (!b) return; b.eye.disconnect(); for (const f of b.films) { f.v.pause(); f.v.removeAttribute('src'); f.v.load() } boxes.delete(box) }
  const refresh = () => { for (const { films } of boxes.values()) films.forEach(f => f.run()) };

  // ---- the bet ----
  function deal(b) {
    const $ = q => b.querySelector(q), POT = 12, ME = 98, CALL = 4, MIN = 8; let bet = [], done = null; const sum = () => bet.reduce((a, c) => a + c, 0), mini = v => chip(CHIPS.find(c => c[0] === v), 'i');
    const split = n => { const a = []; for (const [v] of [...CHIPS].reverse()) while (n >= v) { a.push(v); n -= v } return a };
    const draw = () => {
      const n = sum(); b.classList.toggle('done', !!done); $('.sum').textContent = n; $('.left').textContent = ME - (done ? done.paid : n); $('.stack').innerHTML = done ? '' : bet.map(mini).join(''); $('.clear').disabled = !n || !!done; $('.fold').disabled = !!done;
      $('.call').disabled = !!done || (n > 0 && n !== CALL); const r = $('.raise'); r.disabled = !!done || n < MIN; r.textContent = n >= MIN ? 'Raise to ' + n : 'Raise'; b.querySelectorAll('.chips .chip').forEach(c => c.disabled = !!done || n + +c.dataset.v > ME);
      $('.undo').hidden = !done; $('.say').textContent = done ? done.say : n > CALL && n < MIN ? 'A raise is to 8 or more.' : 'Lena bet 4. It is your turn.'; $('.heap').innerHTML = (done ? split(POT + done.paid) : split(POT)).map(mini).join('');
    };
    const count = (a, z) => { const o = $('.pot output'), t0 = performance.now(); if (calm || a === z) { o.textContent = z; return } const step = t => { const k = Math.min(1, (t - t0) / 450), e = 1 - (1 - k) ** 3; o.textContent = Math.round(a + (z - a) * e); if (k < 1 && o.isConnected) requestAnimationFrame(step) }; requestAnimationFrame(step) };
    const fly = (from, to) => { if (calm) return; const q = to.getBoundingClientRect(), box = b.getBoundingClientRect(), z = box.width / b.offsetWidth || 1; from.forEach((e, k) => { const r = e.getBoundingClientRect(), c = e.cloneNode(true); c.className = 'chip fly'; c.removeAttribute('aria-label'); c.style.left = (r.left - box.left) / z + 'px'; c.style.top = (r.top - box.top) / z + 'px'; c.style.width = c.style.height = r.width / z + 'px'; b.append(c); c.animate([{ transform: 'none' }, { transform: `translate(${(q.left + q.width / 2 - r.left - r.width / 2) / z}px,${(q.top + q.height / 2 - r.top - r.height / 2) / z}px) scale(.7) rotate(200deg)`, opacity: .9 }], { duration: 380, delay: k * 35, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'both' }).onfinish = () => c.remove() }) };
    const pay = (n, say) => { if (n && !bet.length) bet = split(n); if (n) { $('.stack').innerHTML = bet.map(mini).join(''); fly([...$('.stack').children], $('.heap')) } done = { paid: n, say }; count(POT, POT + n); draw(); $('.undo').focus({ preventScroll: true }) };
    b.querySelectorAll('.chips .chip').forEach(c => c.onclick = () => { fly([c], $('.stack')); bet.push(+c.dataset.v); bet.sort((x, y) => y - x); draw() });
    $('.clear').onclick = () => { bet = []; draw() }; $('.fold').onclick = () => { bet = []; pay(0, 'You folded.') }; $('.call').onclick = () => pay(CALL, 'You called 4.'); $('.raise').onclick = () => { const n = sum(); pay(n, n === ME ? 'You are all in with 98.' : `You raised to ${n}.`) };
    $('.undo').onclick = () => { const n = done.paid; done = null; bet = []; count(POT + n, POT); draw(); b.querySelector('.chips .chip').focus({ preventScroll: true }) }; draw();
  }

  // ---- a picture of what is on screen, for the laptop: backgrounds, pictures and words where the browser put them ----
  async function paint(box, W, H, ready) {
    const o = root.getBoundingClientRect(), z = o.width / W || 1, at = r => [(r.left - o.left) / z, (r.top - o.top) / z, r.width / z, r.height / z], more = Math.max(0, (W * .66 - H) / 2), near = e => { const r = at(e.getBoundingClientRect()); return r[1] < H + more && r[1] + r[3] > -more };
    const pics = new Map(await Promise.all([...box.querySelectorAll('img,video')].filter(near).map(async e => [e, e.tagName === 'VIDEO' ? (e.readyState > 1 ? e : ready ? await ready(e.poster) : null) : e.complete && e.naturalWidth ? e : ready ? await ready(e.getAttribute('src')) : null])));
    const d = Math.min(devicePixelRatio || 1, 2), c = document.createElement('canvas'), g = c.getContext('2d'); c.width = W * d; c.height = Math.round((H + 2 * more) * d); g.scale(d, d); g.translate(0, more); g.fillStyle = getComputedStyle(root).backgroundColor; g.fillRect(0, -more, W, H + 2 * more);
    const walk = e => {
      const cs = getComputedStyle(e), [x, y, w, h] = at(e.getBoundingClientRect()); if (cs.display === 'none' || cs.opacity === '0' || y > H + more || y + h < -60 - more || !w || e.tagName === 'svg') return; g.save(); g.globalAlpha *= +cs.opacity; const r = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, w / 2, h / 2), round = () => { g.beginPath(); g.roundRect(x, y, w, h, r) };
      if (!/, 0\)|transparent/.test(cs.backgroundColor)) { g.fillStyle = cs.backgroundColor; round(); g.fill() } if (cs.overflow !== 'visible') { round(); g.clip() }
      const p = pics.get(e), pw = p?.videoWidth || p?.naturalWidth, ph = p?.videoHeight || p?.naturalHeight; if (pw) { const s = Math.max(w / pw, h / ph), sw = w / s, sh = h / s, [ox, oy] = cs.objectPosition.split(' ').map(v => parseFloat(v) / 100); round(); g.clip(); g.drawImage(p, (pw - sw) * ox, (ph - sh) * oy, sw, sh, x, y, w, h) }
      for (const n of e.childNodes) { if (n.nodeType === 1) walk(n); else if (n.nodeType === 3 && n.data.trim()) words(n, cs) } g.restore();
    };
    const words = (n, cs) => {
      g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; g.letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing; g.fillStyle = cs.color; g.textBaseline = 'alphabetic'; const q = document.createRange(), re = /\S+/g; let m; const lines = [];
      while (m = re.exec(n.data)) { q.setStart(n, m.index); q.setEnd(n, m.index + m[0].length); const [x, y, , h] = at(q.getBoundingClientRect()), l = lines.at(-1); if (l && Math.abs(l.y - y) < 2) l.t += ' ' + m[0]; else lines.push({ x, y, h, t: m[0] }) }
      for (const l of lines) { const f = g.measureText(l.t); g.fillText(l.t, l.x, l.y + (l.h - f.fontBoundingBoxAscent - f.fontBoundingBoxDescent) / 2 + f.fontBoundingBoxAscent) }
    };
    walk(box.firstElementChild); return c;
  }
  return { page, one, has: id => !!D[id], wire, unwire, refresh, paint };
};
