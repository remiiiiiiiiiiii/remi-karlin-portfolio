"""Turns data/projects.json into what the site reads. scripts/from-lab.py runs this first, so you rarely call it yourself.

Writes into the lab (~/OS/portfolio-lab): projects.js, content.js, g/<slug>.json (galleries), and for work that is new or
changed v/ (clips), m/ (stills), b/ (scrapbook pictures) and s/ (stickers). Two files next to the data steer it:
  site-src/work.json   what the project list does not say: page, short title, chosen pictures, extra galleries, Development projects
  site-src/made.json   which source each file was made from, so only new or changed work is encoded again
"""
import base64, hashlib, io, json, os, shutil, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageStat

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'
L = os.path.join(os.path.expanduser(os.environ.get('PORTFOLIO_LAB', '~/OS/portfolio-lab')), '')
J = lambda f: json.load(open(R + f, encoding='utf-8'))
has = os.path.exists
FRONT, TABS = 8, 6                        # films on the Video page, tabs that fit on the scrapbook
HUBS = ('photography', 'brand-identity', 'travel')   # entries that only carry text, no page of their own
SIZE = {'9:16': .5625, '4:5': .8, '1:1': 1, '3:2': 1.5, '16:9': 1.778}
notes = []
D = J('data/projects.json')['projects']; W = J('site-src/work.json'); OVER = W['projects']
MADE = J('site-src/made.json') if has(R + 'site-src/made.json') else {}
heads = J('data/project-pages.json'); hav = J('data/havas-copy.json')
P = {p['slug']: p for p in D}
live = [p for p in D if not p.get('hidden') and p['slug'] not in HUBS + ('havas-play',)]


def ar(f): w, h = Image.open(L + f).size; return round(w / h, 3)
def sha(*paths): return hashlib.sha1(b''.join(open(p, 'rb').read() for p in paths)).hexdigest()[:12]
def ff(*a): subprocess.run(['ffmpeg', '-v', 'error', '-y', *map(str, a)], check=True)
def pub(u): return R + 'public' + u
def dash(s): return s.replace(' — ', ', ')


# ---- clips: a preview of the repo -> a small one for the pages of films, a larger one for the project page, a still
def base(url): return os.path.basename(url or '').replace('-preview.mp4', '')
def name(n): return n + '-film' if has(f'{L}m/{n}.jpg') and not has(f'{L}v/{n}-s.mp4') else n   # m/ holds other pictures too


def bright(src, t):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(t), '-i', src, '-frames:v', '1', '-vf', 'scale=64:-2', '-f', 'image2pipe', '-c:v', 'png', '-'], capture_output=True).stdout
    return ImageStat.Stat(Image.open(io.BytesIO(raw)).convert('L')).mean[0] if raw else 0


def encode(url):
    """Makes the clip if it is missing or its source changed. Returns its name, or None when there is no source."""
    n, src = base(url), pub(url)
    if not url or not has(src): return None
    n = name(n); h = sha(src); done = has(f'{L}v/{n}-s.mp4') and has(f'{L}v/{n}-l.mp4') and has(f'{L}m/{n}.jpg')
    if done and MADE.setdefault('v/' + n, h) == h: return n
    start = next((t for t in (0, .5, 1, 1.5, 2, 3) if bright(src, t) > 30), 0)    # never open on a black frame
    x = ('-c:v', 'libx264', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart')
    ff('-ss', start, '-t', 8, '-i', src, '-an', '-vf', 'scale=w=640:h=640:force_original_aspect_ratio=decrease:force_divisible_by=2,fps=25', '-crf', 27, *x, f'{L}v/{n}-s.mp4')
    ff('-ss', start, '-t', 8, '-i', src, '-an', '-vf', 'scale=w=960:h=960:force_original_aspect_ratio=decrease:force_divisible_by=2,fps=24', '-crf', 29, *x, f'{L}v/{n}-l.mp4')
    ff('-i', f'{L}v/{n}-l.mp4', '-frames:v', 1, '-q:v', 4, f'{L}m/{n}.jpg')
    MADE['v/' + n] = h; print('  clip', n, f'from {start} s' if start else ''); return n


def still(url, to, size):
    """A picture of the repo, resized into the lab."""
    h = sha(pub(url))
    if not (has(L + to) and MADE.get(to) == h):
        im = Image.open(pub(url)); im = im.convert('RGBA' if to.endswith('.webp') and im.mode in ('RGBA', 'LA', 'P') else 'RGB'); im.thumbnail((size, size)); im.save(L + to, quality=84); MADE[to] = h; print('  picture', to)
    return to


def media(n): d = dict(img=f'm/{n}.jpg'); d.update(dict(s=f'v/{n}-s.mp4', l=f'v/{n}-l.mp4') if has(f'{L}v/{n}-l.mp4') else {}); d['ar'] = ar(f'm/{n}.jpg'); return d


# ---- galleries
def galleries(p):
    g = [(x['title'], [i['path'] if isinstance(i, dict) else i for i in x['images']]) for x in p.get('galleries', []) if x['images']]
    grid = (p.get('photoGrid') or {})
    if grid.get('images'): g.append((grid.get('title') or 'Stills', grid['images']))
    g += [(x['title'], x['images']) for x in OVER.get(p['slug'], {}).get('galleries', [])]
    hide = set(OVER.get(p['slug'], {}).get('hide', [])); g = [(t, [i for i in im if i not in hide and has(pub(i))]) for t, im in g]
    return [(t, im) for t, im in g if im]


def pack(a):
    slug, paths = a; out = []
    for p in paths:
        im = Image.open(pub(p)); im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') and 'no-bg' in p or 'mascot' in p else 'RGB'); m = 1500 if 'process' in p or 'grid' in p or 'mood' in p else 1000
        im.thumbnail((m, m if 'mood' not in p else 2000)); b = io.BytesIO(); im.save(b, 'WEBP', quality=74, method=4); out.append(base64.b64encode(b.getvalue()).decode())
    json.dump(out, open(f'{L}g/{slug}.json', 'w')); print('  gallery', slug, len(out), 'pictures')


# ---- every film first, side by side: this is the slow part
with ThreadPoolExecutor(3) as x: CLIP = dict(zip(*(lambda u: (u, x.map(encode, u)))(list(dict.fromkeys(u for p in live for u in [p.get('previewVideo')] + [v.get('previewVideo') for v in p['videos']] if u)))))
clip = lambda url: CLIP.get(url)
missing = [p['slug'] for p in live if not any(has(f'{R}public/stickers/{p["slug"]}.{e}') for e in ('svg', 'webp'))]
if missing: subprocess.run([sys.executable, R + 'scripts/make-stickers.py', *missing], check=True)

SK = {k: [v['width'], v['height'], v['corner']] for k, v in json.load(open(R + 'data/stickers.json')).items()}    # size of each sticker and where its corner peels
FILMS = json.load(open(R + 'site-src/films.json'))    # his films as files of their own, by YouTube id. Without a host they still play from YouTube
HOST = 'https://remikarlin.com'    # the site takes this off again: the lab has no copy of the large files
out, content, packs, book, front = [], {}, [], [], []
for p in live:
    s, o = p['slug'], OVER.get(p['slug'], {}); gal = galleries(p); pics = [i for _, im in gal for i in im]
    page = o.get('page') or ('agency' if s.startswith('havas-') else 'art' if p['category'] == 'other' else 'video')
    own = list(dict.fromkeys(c for c in [clip(p.get('previewVideo'))] + [clip(v.get('previewVideo')) for v in p['videos']] if c))
    feat = p.get('featured') if own and not s.startswith('havas-') else None
    if p.get('featured') and not feat: notes.append(f'{p["title"]} is featured but ' + ('Havas work stays on its own page' if own else 'has no preview clip') + ', so it is not on the Video page.')
    names = o.get('media') or own
    if not names:
        src = pics[:3] or [u for u in (p.get('thumbnail'), p.get('coverImage')) if u and has(pub(u))][:1]
        names = [os.path.basename(still(u, f'm/{s}-pic{k + 1}.jpg', 960))[:-4] for k, u in enumerate(src)]
    elif page != 'art' and not feat and clip(p.get('previewVideo')) and names[0] != clip(p['previewVideo']): names = [clip(p['previewVideo'])] + [n for n in names if n != clip(p['previewVideo'])]
    if not names: notes.append(f'"{p["title"]}" is NOT on the site yet: it has no picture. Give it one with add-video --preview, add-gallery or set-thumbnail.'); continue
    st = next((f's/{s}.{e}' for e in ('svg', 'webp') if has(f'{R}public/stickers/{s}.{e}')), None)
    if st:    # a sticker replaced in public/stickers is copied again
        h = sha(f'{R}public/{st.replace("s/", "stickers/", 1)}')
        if not has(L + st) or MADE.setdefault(st, h) != h: shutil.copy(f'{R}public/stickers/{os.path.basename(st)}', L + st); MADE[st] = h
    d = dict(id=s, page=page, title=o.get('title') or p['title'], year=p.get('year', ''), about=p.get('shortDescription', ''), roles=p.get('roles', []), media=[media(n) for n in names], sticker=st)
    if s in SK: d['sk'] = SK[s]
    if o.get('full'): d['full'] = o['full']
    if feat: front.append((feat, d, clip(p.get('previewVideo')) or own[0]))
    for k, v in (('headline', heads.get(s, {}).get('headline')), ('loc', p.get('location')), ('client', p.get('client')), ('agency', (p.get('agency') or {}).get('name'))):
        if v: d[k] = v
    fx, films = [], []
    for v in p['videos']:
        n = clip(v.get('previewVideo')); f = {}
        if v.get('description'): f['d'] = dash(v['description'])
        f['ar'] = ar(f'm/{n}.jpg') if n else SIZE.get(v.get('aspect'), 1.778)
        if n:    # the project page shows the film large: the full-size preview and its still
            b = v['previewVideo']; po = f'{os.path.dirname(b)}/posters/{os.path.splitext(os.path.basename(b))[0]}.webp'
            f['big'] = HOST + b; f['poster'] = HOST + po if has(pub(po)) else f'm/{n}.jpg'
        if not v.get('youtubeId'):
            if v.get('hosting') == 'self' and v.get('localVideo'): f['full'] = HOST + v['localVideo']
            else: f['soon'] = 1
        fx.append(f); films.append(dict(title=dash(v['title']), yt=v.get('youtubeId') or None, clip=n, sec=round(v['durationSec']) if v.get('durationSec') else None))
        own_ = FILMS['films'].get(v.get('youtubeId') or '')
        if FILMS['host'] and own_: films[-1].update(src=FILMS['host'].rstrip('/') + '/' + own_['name'], q=own_['q'])
    d['fx'] = fx
    if o.get('board'): d['board'] = o['board']
    out.append(d)
    paths, gl = [], []
    for t, im in gal: gl.append(dict(title=t, from_=len(paths), ar=[round(w / h, 3) for w, h in (Image.open(pub(i)).size for i in im)])); paths += im
    content[s] = dict(sub=p['subtitle'], text=p['description'], credits=p.get('credits', {}), films=films, gal=gl, process=o.get('process'), links=p.get('links', []), insta=p.get('instagramUrl') or None)
    if paths: packs.append((s, paths))
    if paths and not films and gl[0]['ar'][0] >= 1.2: d['cover'] = HOST + paths[0]    # no film: the first picture takes its place
    # a new case study gets one plain spread in the scrapbook, until its pages are composed by hand in the lab (scene/binder-pages.js)
    if page == 'art' and not s.startswith('havas-') and s not in ('halatia', 'the-outfiters', 'b1nbags', 'ruinarktefact'):
        src = pics[:4] or [u for u in (p.get('thumbnail'), p.get('coverImage')) if u and has(pub(u))][:1]
        art = [still(u, f'b/{s}-{k + 1}.webp', 1000) for k, u in enumerate(src)] or [f'm/{names[0]}.jpg']
        im = Image.open(L + art[0]).convert('RGB'); c = max(im.quantize(6).convert('RGB').getcolors(1 << 20), key=lambda q: (max(q[1]) - min(q[1])) * q[0] ** .5)[1]
        words = p['title'].upper().split(); tab = words[0]
        for w in words[1:]:
            if len(tab) + len(w) < 13: tab += ' ' + w
            else: break
        book.append(dict(id=s, name=tab[:13], tab='#%02x%02x%02x' % c, ink='#161616' if sum(a * b for a, b in zip(c, (.3, .59, .11))) > 140 else '#fff', title=p['title'], about=p.get('shortDescription', ''), foot=' · '.join(x for x in (p.get('location'), str(p.get('year', ''))) if x), roles=', '.join(p.get('roles', [])), pics=[dict(src=a, ar=ar(a)) for a in art]))

for n, (_, d, c) in enumerate(sorted(front, key=lambda f: f[0])):
    if n < FRONT: d['feat'] = n + 1; d['fm'] = media(c)
    else: notes.append(f'{d["title"]} is number {n + 1} on the Video page, which holds {FRONT}. It shows under All films. Use "feature {d["id"]} <1-{FRONT}>" to move it up.')
composed = sum(1 for d in out if d['id'] in ('halatia', 'the-outfiters', 'b1nbags', 'ruinarktefact'))
for b in book[TABS - composed:]: notes.append(f'{b["title"]} has its own page, but the scrapbook only fits {TABS} tabs, so it is not in the book.')
book = book[:TABS - composed]

for d in packs:
    h = hashlib.sha1(json.dumps([(q, os.path.getsize(pub(q))) for q in d[1]]).encode()).hexdigest()[:12]
    if not has(f'{L}g/{d[0]}.json') or MADE.setdefault('g/' + d[0], h) != h: pack(d); MADE['g/' + d[0]] = h
    content[d[0]]['v'] = h[:6]    # in the address of the gallery file, so a changed gallery is not read from a browser's cache

ids = {d['id'] for d in out}; hub = P['havas-play']; C = sorted(hav['clients'].items(), key=lambda c: c[1]['order'])
late = [d['id'] for d in out if d['id'].startswith('havas-') and d['id'] not in hav['clients']]    # added with the tool, not in havas-copy.json
extra = dict(
    AGENCY=dict(title=hub['title'], headline=heads.get('havas-play', {}).get('headline') or hub['subtitle'], year=hub['year'], loc=hub['location'], sticker='s/havas-play.webp', sk=SK['havas-play'],
                main=[s for s, c in C if c['tier'] == 'main' and s in ids], also=[s for s, c in C if c['tier'] == 'also' and s in ids] + late, mainLabel=hav['hub']['mainLabel'], alsoLabel=hav['hub']['alsoLabel'],
                subs={**{s: c['subtitle'] for s, c in C if s in ids}, **{s: content[s]['sub'] for s in late}}),
    TRAVEL=dict(headline=heads['travel']['headline'], text=P['travel']['description'], year=P['travel']['year'], roles=P['travel']['roles'], sticker='s/travel.svg', sk=SK['travel'], ids=[p['slug'] for p in live if p['category'] == 'travel' and p['slug'] in ids]), BOOK=book)
content['havas-play'] = dict(sub=hub['subtitle'], text=hub['description'], credits=hub.get('credits', {}), films=[], gal=[], process=None, links=hub.get('links', []), insta=hub.get('instagramUrl') or None)
out += [d for d in W['dev'] if d['id'] not in W.get('off', [])]
photos = [dict(img=f'p/{f}', ar=ar('p/' + f)) for f in sorted((f for f in os.listdir(L + 'p') if f[0] != '.'), key=lambda f: int(f.split('.')[0]))]
dump = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
open(L + 'projects.js', 'w', encoding='utf-8').write('window.PROJECTS=' + dump(out).replace('},{"id"', '},\n{"id"') + ';\n' + ''.join(f'window.{k}={dump(v)};\n' for k, v in extra.items()) + 'window.PHOTOS=' + json.dumps(photos) + ';\n')
open(L + 'content.js', 'w', encoding='utf-8').write('window.CONTENT=' + dump(content).replace('},"', '},\n"') + ';\n')
# what the search on the photography page needs: the search itself (lib/photo-search.ts, without its types) and what is known about each photo
js = subprocess.run(['node', '-e', 'const ts=require("typescript"),fs=require("fs");process.stdout.write(ts.transpileModule(fs.readFileSync("lib/photo-search.ts","utf8"),{compilerOptions:{target:"ES2022",module:"ESNext"}}).outputText)'], cwd=R, capture_output=True, text=True, check=True).stdout.replace('export ', '')
hidden = W.get('photosOff', [])
known = [{'f': p['src'].split('/')[-1], 'ar': round(p['ar'], 3), **{k: p[k] for k in ('alt', 'at', 'cam', 'film', 'section', 'group', 'words', 'pal')}} for p in J('data/photo-map.json')['photos']]
open(L + 'photos.js', 'w', encoding='utf-8').write('// Made by scripts/site-work.py from lib/photo-search.ts and data/photo-map.json.\nwindow.PHOTO_SEARCH = (() => {\n' + js + f'\nreturn {{ photos: {dump(known)}, off: {dump(hidden)}, SHOWN, textScores, colourScores, combine }};\n}})();\n')
open(L + 'map/off.js', 'w').write('// Photos that are not shown. Made by scripts/site-work.py from site-src/work.json.\nwindow.OFF=' + dump(hidden) + ';\n')
json.dump(dict(sorted(MADE.items())), open(R + 'site-src/made.json', 'w'), indent=1)
print(len(out), 'projects on the site')
for n in notes: print('NOTE:', n)
