// Pure search for the photography page: typed words and picked colours. No React, no DOM.
// Runs in plain node too (type stripping), see scripts/photo-search.test.mjs.

export type Pal = number[]; // [L, a, b, share] in OKLab
export type SearchPhoto = {
  alt: string;
  at: string;
  cam: string;
  film: string;
  section: string;
  group: string;
  words: string[];
  pal: Pal[];
};
export type Lab = [number, number, number];

/** A photo counts as a result (shown on phones, counted in the bar) from this score up. */
export const SHOWN = 0.3;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (lo: number, hi: number, v: number) => {
  const t = clamp01((v - lo) / (hi - lo));
  return t * t * (3 - 2 * t);
};

/* ---------- colour ---------- */

export function hexToOklab(hex: string): Lab {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.replace(/./g, "$&$&") : h;
  const [r, g, b] = [0, 2, 4].map((i) => {
    const c = parseInt(full.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/**
 * How much each photo "has" the picked colour, 0..1.
 * Saturated picks look for a patch of that hue (a few percent of the frame is enough); greys, black and
 * white look for a large area of that lightness with little colour. The two are blended by how saturated
 * the pick is, so dragging across the square never jumps.
 */
export function colourScores(photos: readonly SearchPhoto[], colour: string | Lab): Float32Array {
  const [L, a, b] = typeof colour === "string" ? hexToOklab(colour) : colour;
  const C = Math.hypot(a, b);
  const hue = Math.atan2(b, a);
  const chromatic = smooth(0.025, 0.085, C);
  const n = photos.length;
  const raw = new Float32Array(n);
  const near = new Float32Array(n);
  // The darkest and lightest the photos realistically get, so pure black and white still find something.
  // People call a pale sky and a deep navy both blue, so that hue gets a wider net.
  const reach = 0.34 + 0.22 * Math.exp(-Math.pow((hue + 1.7) / 0.5, 2));
  const nL = Math.min(0.95, Math.max(0.14, L));
  const wantC = Math.max(0.045, Math.min(C, 0.19));

  for (let i = 0; i < n; i++) {
    let hit = 0;
    let flat = 0;
    let close = 0;
    for (const p of photos[i].pal) {
      const [pl, pa, pb, share] = p;
      const pc = Math.hypot(pa, pb);
      const dist = Math.hypot(pl - L, (pa - a) * 1.8, (pb - b) * 1.8);
      close += share * Math.exp(-dist * 4);
      if (chromatic > 0) {
        let dh = Math.abs(Math.atan2(pb, pa) - hue);
        if (dh > Math.PI) dh = 2 * Math.PI - dh;
        const h = Math.exp(-Math.pow(dh / reach, 2));
        // Colourfulness: relative to the pick, so a muted patch counts for less than a vivid one.
        const c = smooth(0.028, wantC * 0.85, pc);
        const l = Math.exp(-Math.pow((pl - L) / 0.27, 2));
        hit += share * h * c * c * (0.25 + 0.75 * l);
      }
      if (chromatic < 1) {
        const l = Math.exp(-Math.pow((pl - nL) / 0.13, 2));
        const c = Math.exp(-Math.pow(Math.max(0, pc - C) / 0.03, 2));
        flat += share * l * c;
      }
    }
    // A patch of colour saturates early (about 6% of the frame is already clearly there).
    const patch = 1 - Math.exp(-hit / 0.075);
    raw[i] = chromatic * patch + (1 - chromatic) * flat;
    near[i] = close;
  }

  const sorted = Float32Array.from(raw).sort();
  const top = sorted[n - Math.min(n, 4)];
  const wide = sorted[n - Math.min(n, 34)];
  // What counts as truly there: a visible patch of the hue, or a real share of that grey.
  const enough = chromatic * 0.25 + (1 - chromatic) * 0.2;
  const ref = Math.max(top, enough);
  const lo = Math.min(ref * 0.75, Math.max(wide, ref * 0.3));
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = Math.pow(clamp01((raw[i] - lo) / (ref - lo)), 0.72);

  // Nothing truly close: lift the few nearest, fading in as the real matches fade out.
  const weak = 1 - smooth(enough * 0.35, enough, top);
  if (weak > 0) {
    const mix = new Float32Array(n);
    for (let i = 0; i < n; i++) mix[i] = near[i] + raw[i];
    const s = Float32Array.from(mix).sort();
    const hi = s[n - 1];
    const floor = s[n - Math.min(n, 10)];
    for (let i = 0; i < n; i++) {
      const v = hi > floor ? clamp01((mix[i] - floor) / (hi - floor)) : 0;
      if (v > 0) out[i] = Math.max(out[i], weak * (0.3 + 0.55 * v));
    }
  }
  return out;
}

/* ---------- text ---------- */

export const fold = (s: string) =>
  s
    .toLowerCase()
    .replace(/œ/g, "oe")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
const split = (s: string) => fold(s).split(/[^a-z0-9]+/).filter(Boolean);

const STOP = new Set(
  "a an and at by for from in of on or the to with au aux avec dans de des du en et l la le les d un une sur".split(" "),
);

// No prototype, so typing "constructor" is an ordinary word.
const NAMED: Record<string, string> = Object.assign(Object.create(null), {
  red: "#d42a20",
  rouge: "#d42a20",
  blue: "#2a62c4",
  bleu: "#2a62c4",
  green: "#3d8b40",
  vert: "#3d8b40",
  yellow: "#e8c51c",
  jaune: "#e8c51c",
  orange: "#e8791a",
  pink: "#e65c93",
  rose: "#e65c93",
  purple: "#7d4bb8",
  violet: "#7d4bb8",
  brown: "#7a4a26",
  marron: "#7a4a26",
  black: "#000000",
  noir: "#000000",
  white: "#ffffff",
  blanc: "#ffffff",
  grey: "#808080",
  gray: "#808080",
  gris: "#808080",
});

type Index = { words: string[][]; vocab: string[]; phrases: Set<string> };
const cache = new WeakMap<readonly SearchPhoto[], Index>();

function indexOf(photos: readonly SearchPhoto[]): Index {
  let ix = cache.get(photos);
  if (ix) return ix;
  const words = photos.map((p) =>
    Array.from(new Set(split([...p.words, p.alt, p.at, p.cam, p.film, p.section, p.group].join(" ")))),
  );
  const phrases = new Set(photos.flatMap((p) => p.words.map((w) => split(w).join(" "))));
  ix = { words, vocab: Array.from(new Set(words.flat())), phrases };
  cache.set(photos, ix);
  return ix;
}

const stem = (w: string) => (w.length > 3 ? w.replace(/(?:es|s|x)$/, "") : w);

/** One letter added, dropped, changed, or two neighbours swapped. */
function oneTypo(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length)
    return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}

/** How well a typed token matches each known word. */
function wordScores(token: string, vocab: string[]): Map<string, number> {
  const found = new Map<string, number>();
  const root = stem(token);
  for (const w of vocab) {
    if (w === token) found.set(w, 1);
    else if (stem(w) === root) found.set(w, 0.95);
    else if (w.startsWith(token) || (root.length > 3 && w.startsWith(root))) found.set(w, 0.85);
  }
  if (!found.size && !NAMED[token] && token.length >= 4)
    for (const w of vocab) if (oneTypo(token, w)) found.set(w, 0.6);
  return found;
}

/** Scores for a typed query, or null when there is nothing to search for. Every word must match. */
export function textScores(photos: readonly SearchPhoto[], query: string): Float32Array | null {
  const tokens = split(query).filter((t) => !STOP.has(t));
  if (!tokens.length) return null;
  const ix = indexOf(photos);
  const out = new Float32Array(photos.length).fill(1);
  // "black and white" is a description some photos carry, not two colours to go looking for.
  const described = tokens.length > 1 && ix.phrases.has(split(query).join(" "));
  for (const token of tokens) {
    const found = wordScores(token, ix.vocab);
    // "red" also finds a photo described as "rouge", and the other way round.
    for (const other of Object.keys(NAMED))
      if (other !== token && NAMED[token] === NAMED[other]) for (const [w, v] of wordScores(other, ix.vocab)) found.set(w, Math.max(v, found.get(w) ?? 0));
    const tint = NAMED[token] && !described ? colourScores(photos, NAMED[token]) : null;
    for (let i = 0; i < photos.length; i++) {
      if (!out[i]) continue;
      let best = 0;
      for (const w of ix.words[i]) best = Math.max(best, found.get(w) ?? 0);
      if (tint && tint[i] >= SHOWN) best = Math.max(best, tint[i] * 0.9);
      out[i] *= best;
    }
  }
  return out;
}

/** Text and colour together: a photo has to satisfy both. Null means no search. */
export function combine(text: Float32Array | null, colour: Float32Array | null): Float32Array | null {
  if (!text || !colour) return text ?? colour;
  return text.map((v, i) => v * colour[i]);
}
