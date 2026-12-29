// The search bar on the photography page: words, or a colour from the wheel. It gives every photo a score from 0 to 1.
// What it knows about the photos, and the search itself, come from photos.js, which loads with the first visit to the page.
// Search(...) puts the bar in `box`. on.scores(scores or null) hears every change, on.size() every change of the bar's shape.
window.Search = function (box, { on, isPhone, calm }) {
  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, LENS = svg('<path d="m21 21-4.34-4.34"/><circle cx="11" cy="11" r="8"/>'), X = svg('<path d="M18 6 6 18"/><path d="m6 6 12 12"/>'); // Lucide
  const EXAMPLES = ['Corfu', 'sunset', 'Ilford HP5', 'New York', 'boats', 'yellow', 'Venice', 'golden hour', 'CineStill 400', 'football', 'Peng Chau', 'black and white', 'snow', 'Colombia', 'portraits', 'Portra 400', 'neon', 'Versailles', 'swimming', 'skyline', 'Kodak Gold', 'Paris at night', 'palm trees', 'red', 'Guangzhou', 'dancing', 'rooftops', 'Les Arcs', 'silhouettes', 'UltraMax 400', 'seafood', 'Hong Kong', 'metro', 'motion blur', 'Myrtle Beach', 'smoke', 'ferry', 'turquoise', 'street party', 'hiking', 'Paris', 'ski lift', 'fishing', 'concert', 'vaporetto', 'summer', 'old town', 'lasers', 'drying fish', 'flags']; // each finds photos that fit, checked by eye. Two alike never follow each other
  box.innerHTML = `<div class="sb glass" role="search">${LENS}<button class="chip2" hidden aria-label="Clear the colour"><i></i>${X}</button><span class="fld"><input type="text" inputmode="search" enterkeyhint="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Search photos" aria-keyshortcuts="/"><span class="ask" aria-hidden="true"></span></span><output></output><button class="clr" hidden aria-label="Clear the search">${X}</button><button class="whl" aria-label="Search by colour" aria-expanded="false" aria-controls="hue"><i></i></button></div>
    <div id="hue" class="glass" role="group" aria-label="Colour" inert><div class="sq" role="slider" tabindex="0" aria-label="Saturation and brightness"><i></i></div><div class="hu" role="slider" tabindex="0" aria-label="Hue" aria-valuemin="0" aria-valuemax="360"><i></i></div></div>
    <p class="none glass" hidden></p><p class="sr" aria-live="polite"></p>`;
  const $ = q => box.querySelector(q), input = $('input'), hue = $('#hue'), whl = $('.whl'), chip = $('.chip2'), clr = $('.clr'), num = $('output'), none = $('.none'), sq = $('.sq'), hu = $('.hu');
  let hsv = [12, .72, .86], picked = false, asked = null, said = 0, ex = Math.floor(Math.random() * EXAMPLES.length), tick = 0; // every visit starts somewhere else in the list
  const load = () => asked ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'photos.js'; s.onload = () => ok(window.PHOTO_SEARCH); s.onerror = () => { asked = null; s.remove(); no() }; document.head.append(s) });
  const hex = ([h, s, v]) => '#' + [5, 3, 1].map(n => { const k = (n + h / 60) % 6; return Math.round((v - v * s * Math.max(0, Math.min(k, 4 - k, 1))) * 255).toString(16).padStart(2, '0') }).join('');

  async function find() {
    const q = input.value, c = picked ? hex(hsv) : null; clr.hidden = !q; $('.ask').hidden = !!q; chip.hidden = !c; if (c) chip.firstChild.style.background = c;
    let s = null; if (q.trim() || c) { let P; try { P = await load() } catch { return } if (q !== input.value || (picked ? hex(hsv) : null) !== c) return; s = P.combine(P.textScores(P.photos, q), c ? P.colourScores(P.photos, c) : null); if (s) for (const i of P.off) s[i] = 0; const roll = q.trim().toLowerCase(); if (s && P.photos.some(p => p.film?.toLowerCase() === roll)) P.photos.forEach((p, i) => { if (p.film.toLowerCase() !== roll) s[i] = 0 }) } // the full name of a film shows that film only
    const n = s ? s.reduce((a, v) => a + (v >= PHOTO_SEARCH.SHOWN ? 1 : 0), 0) : null; num.textContent = n ?? ''; none.hidden = n !== 0; if (n === 0) none.textContent = q.trim() ? `No photos for "${q.trim()}"${c ? ' in this colour' : ''}` : 'No photos in this colour';
    on.scores(n === 0 ? s.map(() => 0) : s, n); on.size(); clearTimeout(said); said = setTimeout(() => { $('.sr').textContent = n == null ? '' : n ? `${n} ${n === 1 ? 'photo' : 'photos'}` : none.textContent }, 500);
  }
  function paint() {
    const [h, s, v] = hsv; sq.style.backgroundColor = hex([h, 1, 1]); sq.firstChild.style.cssText = `left:${s * 100}%;top:${(1 - v) * 100}%;background:${hex(hsv)}`; hu.firstChild.style.cssText = `left:${h / 3.6}%;background:${hex([h, 1, 1])}`;
    sq.setAttribute('aria-valuenow', Math.round(s * 100)); sq.setAttribute('aria-valuetext', `Saturation ${Math.round(s * 100)}%, brightness ${Math.round(v * 100)}%`); hu.setAttribute('aria-valuenow', Math.round(h));
  }
  const pick = c => { hsv = c; picked = true; paint(); find() }, cl = (v, hi = 1) => Math.min(hi, Math.max(0, v));
  const drag = (e, f) => { const at = m => { const r = e.getBoundingClientRect(); f(cl((m.clientX - r.left) / r.width), cl((m.clientY - r.top) / r.height)) }; e.onpointerdown = m => { if (m.button) return; e.setPointerCapture(m.pointerId); at(m) }; e.onpointermove = m => e.hasPointerCapture(m.pointerId) && at(m) };
  drag(sq, (x, y) => pick([hsv[0], x, 1 - y])); drag(hu, x => pick([x * 360, hsv[1], hsv[2]]));
  const arrow = e => ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] })[e.key];
  sq.onkeydown = e => { const d = arrow(e), k = e.shiftKey ? .1 : .02; if (d) { e.preventDefault(); pick([hsv[0], cl(hsv[1] + d[0] * k), cl(hsv[2] + d[1] * k)]) } };
  hu.onkeydown = e => { const d = arrow(e), k = e.shiftKey ? 20 : 4; if (d) { e.preventDefault(); pick([cl(hsv[0] + (d[0] || d[1]) * k, 360), hsv[1], hsv[2]]) } };
  function wheel(v) { box.classList.toggle('hue', v); hue.inert = !v; whl.setAttribute('aria-expanded', v); on.size() }

  whl.onclick = () => { wheel(whl.getAttribute('aria-expanded') !== 'true'); load().catch(() => { }) };
  chip.onclick = () => { picked = false; find() }; clr.onclick = () => { input.value = ''; find(); input.focus() };
  input.oninput = find; input.onfocus = () => load().catch(() => { });
  box.addEventListener('keydown', e => { // Escape clears first, and only leaves the page when there is nothing left to clear
    if (e.key === 'Enter' && e.target === input) return input.blur(); if (e.key !== 'Escape') return;
    if (box.classList.contains('hue')) { wheel(false); whl.focus() } else if (input.value || picked) { input.value = ''; picked = false; find() } else if (e.target === input) input.blur(); else return; e.stopPropagation(); e.preventDefault();
  });
  document.addEventListener('pointerdown', e => box.classList.contains('hue') && !box.contains(e.target) && wheel(false), true);
  const hint = () => { $('.ask').innerHTML = `<span>Try "${EXAMPLES[ex]}"</span>` }; hint(); paint();
  return {
    open() { clearInterval(tick); if (!calm) tick = setInterval(() => { if (document.activeElement !== input && !input.value) { ex = (ex + 1) % EXAMPLES.length; hint() } }, 2800) },
    set(q) { input.value = q; picked = false; find() },
    close() { clearInterval(tick); wheel(false); if (input.value || picked) { input.value = ''; picked = false; find() } }, shut: () => wheel(false), focus: () => input.focus(), refresh: find
  };
};
