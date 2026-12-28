#!/usr/bin/env node
// Plain-node tests for lib/photo-search.ts (node 22.18+ strips the types).
// Run: node scripts/photo-search.test.mjs
import assert from "node:assert/strict";
import fs from "node:fs";
import { colourScores, combine, hexToOklab, SHOWN, textScores } from "../lib/photo-search.ts";

const { photos } = JSON.parse(fs.readFileSync(new URL("../data/photo-map.json", import.meta.url), "utf8"));
const shown = (s) => [...s.keys()].filter((i) => s[i] >= SHOWN);
const found = (q, list = photos) => shown(textScores(list, q));

const tests = {
  "no query, no search"() {
    for (const q of ["", "   ", "the", "de la"]) assert.equal(textScores(photos, q), null, q);
  },
  "every word must match, stop words ignored"() {
    const corfu = found("corfu");
    assert.ok(corfu.length >= 10 && corfu.every((i) => photos[i].at.startsWith("Corfu") || photos[i].words.join(" ").match(/corfu/i)));
    assert.deepEqual(found("in the Corfu"), corfu);
    assert.equal(found("corfu zebra").length, 0);
  },
  "case, accents, prefixes, plurals"() {
    assert.ok(found("MUSEE D'ORSAY").length >= 1);
    assert.deepEqual(found("guangz"), found("Guangzhou"));
    assert.deepEqual(found("portraits"), found("portrait"));
  },
  "one typo only when nothing matched"() {
    assert.deepEqual(found("venise"), found("venice"));
    const two = [
      { ...photos[0], words: ["boat"], alt: "", at: "", cam: "", film: "", section: "", group: "" },
      { ...photos[1], words: ["boot"], alt: "", at: "", cam: "", film: "", section: "", group: "" },
    ];
    assert.deepEqual(found("boat", two), [0]);
  },
  "colour names in English and French"() {
    assert.deepEqual(found("red"), found("rouge"));
    assert.ok(found("red").length >= 4);
  },
  "every rotating example finds something"() {
    const src = fs.readFileSync(new URL("../components/photo-map/SearchBar.tsx", import.meta.url), "utf8");
    const list = JSON.parse(src.match(/EXAMPLES = (\[.*?\]);/)[1]);
    for (const q of list) assert.ok(found(q).length > 0, q);
  },
  "hex to OKLab"() {
    const [L, a, b] = hexToOklab("#ff0000");
    assert.ok(Math.abs(L - 0.628) < 0.005 && Math.abs(a - 0.225) < 0.005 && Math.abs(b - 0.126) < 0.005);
  },
  "a small clearly red patch counts, a grey photo does not"() {
    const red = hexToOklab("#e01b1b"), grey = [0.6, 0, 0, 1];
    const of = (pal) => ({ ...photos[0], pal });
    const list = [of([[...red, 0.07], [0.6, 0, 0, 0.93]]), ...Array.from({ length: 40 }, () => of([grey]))];
    const s = colourScores(list, "#e01b1b");
    assert.ok(s[0] > 0.8 && s[1] === 0);
  },
  "any colour returns a handful, never the whole set"() {
    for (let h = 0; h < 360; h += 15)
      for (const L of [0.25, 0.55, 0.85])
        for (const C of [0, 0.05, 0.12, 0.25]) {
          const s = colourScores(photos, [L, C * Math.cos((h * Math.PI) / 180), C * Math.sin((h * Math.PI) / 180)]);
          const n = shown(s).length;
          assert.ok(n >= 1 && n <= 45, `L${L} C${C} h${h}: ${n}`);
          assert.ok(s.every((v) => v >= 0 && v <= 1));
        }
  },
  "words every object knows are ordinary words"() {
    for (const q of ["constructor", "toString", "hasOwnProperty"]) assert.ok(textScores(photos, q) === null || textScores(photos, q).every((v) => v === 0), q);
  },
  "text and colour multiply"() {
    const t = Float32Array.from([1, 0, 0.5]), c = Float32Array.from([0.5, 1, 0.5]);
    assert.deepEqual([...combine(t, c)], [0.5, 0, 0.25]);
    assert.equal(combine(null, null), null);
  },
};

let failed = 0;
for (const [name, run] of Object.entries(tests)) {
  try {
    run();
    process.stdout.write(`ok   ${name}\n`);
  } catch (e) {
    failed++;
    process.stdout.write(`FAIL ${name}\n     ${e.message}\n`);
  }
}
process.exit(failed ? 1 : 0);
