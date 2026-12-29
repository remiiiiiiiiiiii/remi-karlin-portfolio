# Adding and editing content

Everything the site lists lives in `data/projects.json`. You do not edit code to add, feature, hide, reorder or re-pick a clip: one script does it all (`scripts/add-project.mjs`, also `npm run add-project -- ...`). Add `--dry-run` to any command to see the plan without writing anything.

## Where work shows on the site

Every command below saves `data/projects.json` and then rebuilds the site's files (`scripts/from-lab.py`), so the work is there as soon as the command ends. With several commands in a row, add `--no-site` and finish with `python3 scripts/from-lab.py`.

| Work | Where it shows |
|---|---|
| `category: "film"` | Video page, under All films, Projects. Its own page `/work/<slug>` |
| `category: "travel"` | Video page, under All films, Travel |
| `featured` 1 to 8 | On the front of the Video page as well. 1 is the large one. A ninth stays under All films and the command says so |
| slug `havas-<client>` with `--agency` | On the Havas Play page only, never on the Video page |
| `category: "other"` | Art direction: a tab and one plain spread in the scrapbook, with its first four pictures. The book fits six tabs. Composed pages like Halatia's are made by hand in the lab (`scene/binder-pages.js`) |
| Development projects | Not in this file. Their list is `dev` in `site-src/work.json`, their pages are `dev.js` in the lab |
| Photographs on the map | Not in this file |

Order in `projects.json` is the order on the site (`move`). A project needs a clip or a picture to show. Without one the command says it is not on the site yet. `hide` takes a project off every page and its address gives a 404. `b1nbags`, `havas-play` and `travel` cannot be hidden, because the design opens them.

The clip starts at the beginning of the preview file, skips a black start, and runs 8 seconds. A new project gets a sticker with its title, in colours from its own picture. To use your own, replace `public/stickers/<slug>.svg` or `.webp` and run `python3 scripts/from-lab.py`.

The New page is gone, so `data/new.json` and the `new` / `unnew` commands change nothing on the site. `set-thumbnail`, `poster` and `pick-frames` belonged to the old index. Only a case study without a gallery still uses its thumbnail.

**Which clip plays for a project** is its `previewVideo`. A project with several videos has one preview clip per video (`videos[].previewVideo`); `previewVideo` is the one chosen to represent it. To switch to another clip:

```bash
node scripts/add-project.mjs list                                  # the preview column shows the current clip
node scripts/add-project.mjs set-preview hong-kong hong-kong-cliff-preview.mp4
```

The file must exist in `public/videos` and be one of that project's own video previews (the error lists them). `--force` allows any clip in `public/videos`. Posters belong to the clip file, so they follow automatically.

## Recipe: new video project (5 steps)

1. **Gather**: YouTube link(s) with a title each, project title, category (`film` / `travel`), tag, year, location, roles, a short paragraph, the preview source clip (any length or size), optional stills. Preview sources usually sit in `/Users/remikarlin/remi-portfolio/public/video previews/` (`mdfind -name clip.mp4` finds them).
2. **Dry run**:

   ```bash
   node scripts/add-project.mjs --slug solene --title "Solène" --category film --tag "Music Video" \
     --year 2025 --location "Philadelphia" --roles "Direction,Cinematography,Editing,Colour" \
     --description "..." --short "..." \
     --youtube "https://youtu.be/5-u9BV25JG8?si=x|Solène: 12:51 cover" \
     --preview "/path/to/clip.mp4" --featured 3 --dry-run
   ```

3. **Run it** (same command without `--dry-run`). It parses the YouTube id, runs the preview through `scripts/optimize-media.mjs` (8 s, no audio, max 1280 px, letterbox bars cropped, poster frame picked by brightness, tiny poster), converts stills to WebP, inserts the entry at the top of its category, renumbers `featured`, checks the JSON re-parses, and prints the git diff stat. Leave out `--featured` if it should not be on the homepage hero.
4. **Check locally**: `npx tsc --noEmit`, then the dev server (in the Claude desktop app: the "portfolio" entry in `/Users/remikarlin/OS/.claude/launch.json`; otherwise `npm run dev`). Open `/video` and scroll to All films, then `/work/<slug>`.
5. **Commit and push**: commit `data`, `public` and `site-src` (not `git add -A`), then `npm run deploy` (= `git push origin main`). **Pushing to `main` deploys** to remikarlin.com through Vercel, so push only when you mean to ship. The scripts never commit or push.

For long values put them in a file and run `node scripts/add-project.mjs --json project.json` (same keys as the flags; flags override the file).

## Recipe: new case study (category `other`)

Two parts: the entry with its thumbnail, then the pictures.

1. **Entry and thumbnail** in one command (`--thumbnail` is any image; it is cropped to 2.39:1, 1280x536, and written to `public/images/thumbs/<slug>.webp` plus `<slug>-tiny.webp`):

   ```bash
   node scripts/add-project.mjs add-case --slug acme-identity --title "Acme" --tag "Brand Identity" \
     --year 2025 --location "Paris" --roles "Art Director,Brand Designer" \
     --description "..." --short "..." --thumbnail "/path/to/hero.jpg" --dry-run
   ```

   `--y 0..1` moves the crop up or down (0 top, 1 bottom, default centre).
2. **Pictures**: `add-gallery <slug> --title "..." --image a.jpg --image b.jpg`. They fill the project's page, and the first four fill its spread in the scrapbook.
3. Check `/art-direction` and `/work/<slug>` locally, then push as in step 5 above.

Change a thumbnail later: `node scripts/add-project.mjs set-thumbnail halatia /path/to/new.jpg` (replaces the file, same URL).

## The project pages

Every project page is made from its entry: sticker, films, text, facts, galleries. The first film is shown large with a silent preview, and "Watch film" plays the whole film with its sound in the same frame, from YouTube or from `public/videos/full/`. A project without films opens on its first picture. The first two or so sentences of `description` stand next to the headline and the rest goes under "The work". To try YouTube films on your own computer, open the site at `localhost`, not `127.0.0.1`: YouTube refuses films with licensed music there. The line next to the text is the `subtitle`. For a better one, add the slug to `data/project-pages.json` with a `headline`, then run `python3 scripts/from-lab.py`. Phones never play a film by themselves.

## Agency work and the Havas hub

Work made for an agency is a normal project entry with two extra fields, `agency: { name, slug }` and `client`, and a slug that starts with `havas-`. It shows on the Havas Play page (`/work/havas-play`), which opens from the sticker on the Video page. The order and the tier (main or also) come from `data/havas-copy.json`; a client that is not in it goes last in the smaller group.

**Add a new client page** (slug `havas-<client>`; never `havas-play`, which is the hub):

```bash
node scripts/add-project.mjs --slug havas-nissan --title "Nissan" --category film --tag "Agency" \
  --year 2026 --location "Paris" --roles "Editing,Art direction" \
  --agency "Havas Play|havas-play" --client "Nissan" \
  --description "..." --short "..." \
  --full "/path/nissan-30s.mp4|Nissan, 30 s" --pending "Nissan, long cut" \
  --preview "/path/nissan-clip.mp4" --dry-run
```

- A film of 40 s or less goes on the site: `--full` encodes it to `public/videos/full/<slug>-<n>.mp4` (H.264 CRF 26, long edge 1920, AAC 128k, faststart) and sets `localVideo`, `hosting: "self"`, `aspect` and `durationSec` from the file. Above 40 s the script warns: upload to YouTube instead.
- A longer film: add it as `--pending "Title"` (shows the poster with "Full film coming soon"), then send the file to YouTube.
- `--client` and `--agency` are only for `add` / `add-case`. Optional: add the slug to `clients` in `data/havas-copy.json` (with `order` and `tier`) to fix its position on the hub and give it hub copy.

**Fill the YouTube ids of pending films** once Rémi has uploaded them:

```bash
node scripts/add-project.mjs list                      # "pending" column = films still waiting, per project
node scripts/add-project.mjs set-youtube havas-renault 1 "https://youtu.be/XXXXXXXXXXX"
node scripts/add-project.mjs set-youtube havas-sanofi "Mikkel" "https://youtu.be/YYYYYYYYYYY"   # or by title
```

The video is `n` (1-based, order on the page) or a title / fragment of one. It sets `youtubeId`, removes `pending`, and keeps `localVideo` if there is one. An id that is already set needs `--force`. After a pending film gets its id the facade appears, no other change. The importer `scripts/import-havas.mjs` builds entries from its manifest; do not re-run it to fill ids, use `set-youtube`.

Add a film to an existing client: `add-video <slug> --full "file.mp4|title"` (or `--youtube "URL|title"`, or `--pending "Title"`); previews go through `--preview`.

**Add galleries** (stills, boards, behind the scenes) to any project:

```bash
node scripts/add-project.mjs add-gallery havas-kfc --title "Stills" --image a.jpg --image b.png
```

Each image becomes a WebP with a long edge of at most 1600 px in `public/images/<slug>/`, and `{ path, width, height }` is appended to the gallery with that title (a new `galleries[]` entry if the title is new). Use another `--title` for a second gallery. Conversion uses `optimize-media image` when that command exists, otherwise the embedded ffmpeg.

## Vertical and square films

`aspect` on a video entry (`9:16`, `16:9`, `1:1`, `4:5`, `3:2`, `other`) tells the page how big to draw the player. `--full` reads it from the file with ffprobe (within 4 % of a named ratio, else `other`); override with `--aspect` on `add` / `add-video`. On the project page:

| `aspect` | Player |
|---|---|
| `16:9`, `other`, unset | Full-width 16:9 player, as before |
| `9:16`, `4:5` | Portrait box at that ratio, at most 80 vh tall |
| `1:1` | Square box, at most 720 px wide, centred |
| `3:2` | 3:2 box at full width |

Mixed formats on one project are fine: each video has its own `aspect`. `durationSec` and `variants` (other cuts such as `["6s", "10s"]`, shown as "Also cut as ...") appear in the video caption when present; `durationSec` is set by `--full`, `variants` by hand in `projects.json`.

## Reorder, feature, hide

| Command | What it does |
|---|---|
| `list` | Table of slug, category, featured, hidden, videos, pending (films waiting for YouTube), preview clip, thumbnail |
| `feature <slug> <n>` | Put it on the front of the Video page, place 1 to 8. Others shift, numbering stays 1..N |
| `unfeature <slug>` | Take it off the front of the Video page; the rest renumber |
| `hide <slug>` / `unhide <slug>` | Off every page, and `/work/<slug>` gives a 404. Hiding also unfeatures |
| `move <slug> <position>` | Reorder in `projects.json` (1 = very first). Sets the order under All films and what Next opens |
| `set-preview <slug> <file>` | Pick which existing clip represents the project (see above) |
| `set-thumbnail <slug> <image>` | New index still, 2.39:1 WebP (for both banners from a film frame, see `pick-frames`) |
| `add-video <slug> --youtube "URL\|title" [--preview file]` | Append a video (and its clip, named `<slug>-N-preview.mp4`) to an existing project. Also takes `--full "file\|title"` and `--pending "Title"`, `--aspect` |
| `set-youtube <slug> <n\|title> <url>` | Fill the YouTube id of a (pending) video; keeps `localVideo` |
| `add-gallery <slug> --title T --image f...` | WebP images into `public/images/<slug>/`, appended to `galleries[]` |
| `add-case ...` | New case study entry (see recipe) |
| `remove <slug> [--delete-media]` | Delete the entry (and its slug from the New list); with the flag also the clip, posters, thumbnail and images no other project uses |

A project only shows on the front of the Video page if it has a `previewVideo`. Reversible way to pull something: `hide`. Permanent: `remove --delete-media` (dry run first).

## Choosing banners from real frames (old site)

The new site shows clips, so these stills no longer appear on it. The tool still works.

The banner of a project is two stills made from one chosen frame: `thumbnail` (2.39:1, the work index) and `poster` (16:9, the phone grid). The desktop hero is not a still, it plays the clips. `scripts/pick-frames.mjs` proposes frames so nobody has to scrub each film:

```bash
npm run pick-frames -- sheet                 # every featured project; or: sheet fan-yan hong-kong
npm run pick-frames -- apply fan-yan 4 havas-kfc 6 --dry-run
npm run pick-frames -- apply fan-yan 4 havas-kfc 6
```

`sheet` finds the shots of each film (ffmpeg scene detection; the full local files behind the hero clips when they are on disk, else the preview clips; `--previews` forces the clips), takes one candidate frame per shot away from the cuts, scores them for exposure, contrast, sharpness and colour, drops near-duplicates (perceptual hash) and keeps the best `--count` (default 20, Rémi's choice) spread over the films. It writes `.frames/<slug>/sheet.jpg`: the candidates numbered, each at the 2.39:1 crop with the film name and timestamp. `--scene 0.2` finds more cuts in films with soft transitions. Send the sheets to Rémi, he answers with numbers.

`apply <slug> <n>` re-reads that frame at full quality and writes `public/images/thumbs/<slug>.webp`, `<slug>-16x9.webp` and their `-tiny.webp`, then sets `thumbnail` and `poster`. `--y 0..1` moves the crop up or down (0.5 centre). For a frame that is not on the sheet: `apply <slug> --source /path/film.mp4 --at 12.5` (an image works too, without `--at`). `.frames/` is git-ignored; the thumbs and `data/projects.json` are what gets committed.

## Swapping a clip: regenerate its poster

Posters are made when a clip is added and are kept afterwards. If you replace the mp4 itself (same file name), refresh the encode and the poster:

```bash
npm run media -- --force-posters public/videos/<name>-preview.mp4
# or, to re-encode from the full-quality original(s) in a folder:
npm run media -- --from "/path/to/originals" --force-posters
```

Choosing a different existing clip with `set-preview` needs none of this. `npm run media` alone (or with `--all`) only fills in what is missing and is safe to repeat; `--dry` reports without writing.

## `add` options

`--slug` (lowercase, hyphens), `--title`, `--category`, `--tag`, `--year` (`2025` or `2024–25`), `--description` are required. Optional: `--subtitle` (default "tag · location"), `--short` (default: first sentence of the description), `--location`, `--roles` (comma list; `Direction`/`Director`, `Cinematography`, `Editing`, `Colour`/`Color` are mapped to both forms), `--credit "Camera=Sony A7"` (repeatable; overrides default credits), `--youtube "URL|title"` (repeatable; any URL form, `?si=` dropped), `--preview file` (repeatable, matched to `--youtube` in order), `--image file` (repeatable), `--thumbnail image` (index still override), `--full "film.mp4|title"` (repeatable; self-hosted full film, see the Havas section), `--pending "Title"` (repeatable; film awaiting YouTube), `--aspect 9:16|16:9|1:1|4:5|3:2|other`, `--agency "Name|slug"`, `--client "Name"`, `--featured N`, `--position N` (default: top of its category group), `--force` (overwrite existing media), `--root dir`.

Preview naming: one preview becomes `public/videos/<slug>-preview.mp4`, several become `<slug>-1-preview.mp4`, `<slug>-2-preview.mp4`... Posters go to `public/videos/posters/<preview-basename>.webp` and `...-tiny.webp`. Stills go to `public/images/<slug>/<name>.webp`; the first becomes `coverImage` and all go in `photoGrid`. Videos are listed in this order: `--youtube`, `--full`, `--pending`; `--preview` clips pair with them in that order. Full films are numbered by their place in `videos[]`: `public/videos/full/<slug>-<n>.mp4`.

## Schema reference (`data/projects.json` → `{ "projects": [ ... ] }`)

| Field | Type | Notes |
|---|---|---|
| `slug` | string | URL id: `/work/<slug>`. Unique; lowercase and hyphens |
| `title` | string | Display name |
| `subtitle` | string | Line under the title, e.g. `Music video · 12:51 cover · The Strokes` |
| `shortDescription` | string | One sentence for index rows and cards |
| `tag` | string | Short type label, e.g. `Music Video`, `Documentary`, `Brand Identity` |
| `category` | `film` \| `travel` \| `other` | Index filter: Films (travel = hub only) / Case studies |
| `year` | string | `"2025"` or `"2024–25"` |
| `location` | string | |
| `roles` | string[] | Person nouns: `Director`, `Cinematographer`, `Editor`, `Colorist` |
| `description` | string | The paragraph on the project page |
| `previewVideo` | string | `/videos/<name>-preview.mp4`: the clip that stands for the project. `""` for case studies |
| `coverImage` | string | `/images/...` or `""` |
| `thumbnail` | string, optional | `/images/thumbs/<slug>.webp` (2.39:1, 1280x536, with a `-tiny.webp` sibling). Required for `category: "other"`; on a video project it overrides the poster in the index. Sits right after `coverImage` |
| `featured` | number, optional | Place on the front of the Video page, 1 to 8. Absent = under All films only. Always dense 1..N (the script maintains it) |
| `hidden` | boolean, optional | `true` = off every page, its address gives a 404. Absent or `false` = visible |
| `videos` | array | Each `{ title, youtubeId, localVideo, previewVideo, description?, hosting?, aspect?, pending?, variants?, durationSec? }`. `localVideo` is `""` when only on YouTube; `previewVideo` is `""` if none. Case studies: `[]`. New fields: `hosting` `"self"` (native player on `localVideo`, `/videos/full/<slug>-<n>.mp4`) or `"youtube"`; `aspect` (see above); `pending: true` while `hosting` is `"youtube"` and `youtubeId` is `""`; `variants` string[]; `durationSec` number |
| `credits` | object | Free key/value shown on the page: `Year`, `Location`, `Roles` (activity nouns joined with ` · `), `Camera`, `Lens`, `Post`. Video defaults: Camera `Lumix S5II`, Lens `Lumix 20–60mm f/3.5–5.6`, Post `DaVinci Resolve`. `add-case` adds no camera defaults |
| `photoGrid` | `{ title, images[] }`, optional | Stills gallery |
| `galleries` | `[{ title, images: [{ path, width?, height? }] }]`, optional | Titled galleries, made by `add-gallery`; sits just before `credits` |
| `agency` | `{ name, slug }`, optional | Agency the work was made for, e.g. `{ "name": "Havas Play", "slug": "havas-play" }`. `slug` is the hub page `/work/<slug>`; the hub lists every project with this slug. Sits after `location` |
| `links` | `[{ label, url }]`, optional | External links shown under the description on the project page (new tab, `noopener noreferrer`), e.g. `fanyan-art.com` on Fan Yan. Edit by hand; the script does not set it |
| `client` | string, optional | Brand the work was made for, e.g. `KFC`. Sits after `agency` |
| `instagram`, `instagramUrl`, `bannerImage`, `instagramGridImage`, `campaignBody`, `mascotImage`, `campaignDesignImage` | strings, optional | Used by the campaign-style pages. Not set by the script; edit by hand |

Array order matters: it sets the order under All films and what Next opens.

## Tests

`node scripts/add-project.test.mjs` runs everything on a temp copy and touches nothing real. Run it after any change in `scripts/`.

## Mood board snapshot (The Outfiters)

The Outfiters page shows a picture of the whole Milanote board first (the read-only Milanote view opens at 100% on an empty corner of a board that size) and the live board on request. After editing the board, refresh the picture:

```bash
npm run moodboard -- "https://app.milanote.com/<board id>?p=<read-only token>" public/images/the-outfiters/moodboard.webp
```

It photographs the board in tiles with headless Chrome (one browser per tile, a shared cache), stitches them and writes a 2400 px WebP plus a `-tiny.webp`. About 10 minutes. Then update `MOODBOARD_SNAPSHOT.height` in `app/work/the-outfiters/page.tsx` if the printed height changed, and commit `public/images/the-outfiters/`.
