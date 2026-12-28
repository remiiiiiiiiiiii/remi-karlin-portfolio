# Photo map (/work/photography)

On a computer the photography page is an endless map of all the photos. Phones and tablets get the plain gallery from `data/photography-images.json`, with the same search bar.

| File | What it does |
|---|---|
| `components/photo-map/engine.js` | Draws the map with WebGL 2, no libraries. The scatter, opening a photo, search sizes, shuffle and the glass under the controls. |
| `components/photo-map/loader.js` | Web Worker that fetches and decodes photos off the main thread. |
| `components/photo-map/*.tsx`, `photo-map.css` | Search bar, colour picker, grouping buttons, phone gallery. |
| `lib/photo-search.ts` | Turns typed words or a picked colour into a score from 0 to 1 per photo. |
| `data/photo-map.json` | One entry per photo: files, place, camera, film, search words, colours, position in the colour layout, plus the subject and place groups. |
| `public/images/photography/small/` | 520 px copies used on the map. The 1600 px file loads when a photo is about to open. |

## Adding or changing photos

`data/photo-map.json` and the small copies are generated, so do not edit them by hand. The sources and the script are in `~/OS/portfolio-photo-map/tools/`:

- `photos.json` photo list and ids, `cameras.py` cameras, film and places, `tags.json` search words in English and French and the alt text.
- `python3 ~/OS/portfolio-photo-map/tools/site.py "<repo folder>"` writes the JSON and any missing small copies.

A photo added only to `data/photography-images.json` shows on phones but not on the map until it is in those files too.

## Engine controls

`createPhotoMap(canvas, data, settings, on)` returns `resize(w, h)`, `group("colour" | "subject" | "place")`, `match(scores | null)`, `shuffle()`, `glass(elements)`, `close()` and `destroy()`. It returns `null` when the browser has no WebGL 2, and the page then shows the gallery.

The arrow keys work as soon as the page loads (`PhotoMap.tsx` passes them to the canvas), and a small hint bottom right disappears once they are used. The site menu's two glass pieces are drawn by the engine too, on this page only; everywhere else `components/GlassLayer.tsx` and `.glass` in `app/globals.css` do it.

The refraction in the glass follows [archisvaze/liquid-glass](https://github.com/archisvaze/liquid-glass) (MIT, Copyright (c) 2026 Archis Vaze).
