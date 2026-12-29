"""Copies the site from the lab (~/OS/portfolio-lab) into this repo. Run: python3 scripts/from-lab.py
The lab is where the design is tuned. This writes public/site (what the browser loads) and data/site (what the server puts in each page).
The projects come from data/projects.json: scripts/site-work.py runs first and turns them into what the site reads.
site-src/ holds the three files that only the real site has: page.css, main.js, and settings.json (his settings from the lab)."""
import json, os, re, shutil, subprocess, sys
from PIL import Image
L = os.path.join(os.path.expanduser(os.environ.get('PORTFOLIO_LAB', '~/OS/portfolio-lab')), ''); R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))) + '/'; O = R + 'public/site/'; D = R + 'data/site/'
# Films whose music is not cleared for a website: they go out without their sound track. Take a name off once the licence is there.
SILENT = ['kir-assistant', 'kir-find', 'kir-folders', 'kir-stamps']
rd = lambda p: open(p, encoding='utf-8').read()
def one(s, a, b):
    assert s.count(a) == 1, f'{s.count(a)} times: {a[:70]}'; return s.replace(a, b)
subprocess.run([sys.executable, R + 'scripts/site-work.py'], check=True)
shutil.rmtree(O, ignore_errors=True); os.makedirs(O); os.makedirs(D, exist_ok=True)
skip = shutil.ignore_patterns('.DS_Store', 'harness.html', '*.md', '__pycache__')
for d in 'b g m map p s scene v'.split(): shutil.copytree(L + d, O + d, ignore=skip)
for f in 'projects.js content.js photos.js search.js site.js site.css three.module.js nohemi.ttf'.split(): shutil.copy(L + f, O + f)
for f in 'page.css main.js'.split(): shutil.copy(R + 'site-src/' + f, O + f)
dev = rd(L + 'dev.js')
for n in SILENT:
    dev, k = re.subn(rf"(src: '{n}',[^}}]*?) sound: 1,", r'\1', dev); assert k == 1, n
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{L}v/{n}.mp4', '-an', '-c:v', 'copy', '-movflags', '+faststart', f'{O}v/{n}.mp4'], check=True)
# projects that Remi took off ("off" in site-src/work.json): their part of dev.js stays in the lab, and so do the films and pictures only they use
gone = ''
for n in json.load(open(R + 'site-src/work.json')).get('off', []):
    m = re.search(rf"\n    '{n}': \(\) => .*?(?=\n    '[a-z-]+': \(\) => |\n  \}};)", dev, re.S); assert m, n; gone += m.group(0); dev = dev.replace(m.group(0), '')
    c = re.search(rf", '{n}': \[[^\]]*\]", dev)
    if c: gone += c.group(0); dev = dev.replace(c.group(0), '')
for n in sorted(set(re.findall(r"(?:src|tall|poster|tallPoster): '([\w-]+)'", gone)) | set(re.findall(r'm/([\w-]+)\.', gone))):
    if re.search(rf"['/]{n}['.]", dev): continue
    for f in [f'v/{n}.mp4'] + [f'm/{n}.{e}' for e in ('jpg', 'webp')]:
        if os.path.exists(O + f): os.remove(O + f)
open(O + 'dev.js', 'w').write(dev)
# clips of hidden or removed work stay in the lab
code = '\n'.join(rd(os.path.join(a, f)) for a, _, fs in os.walk(O) for f in fs if f.endswith('.js') and f != 'three.module.js')
for f in os.listdir(O + 'v'):
    n = re.sub(r'-[sl]\.mp4$', '', f)
    if n != f and not re.search(rf'(?<![\w-]){re.escape(n)}(?![\w])', code):
        os.remove(O + 'v/' + f)
        if os.path.exists(f'{O}m/{n}.jpg'): os.remove(f'{O}m/{n}.jpg')
for f in os.listdir(O + 'g'):
    if not re.search(rf'^"?(window\.CONTENT=\{{)?"?{re.escape(f[:-5])}"', rd(O + 'content.js'), re.M): os.remove(O + 'g/' + f)
# pictures and stickers made for work that has left the site
for f in json.load(open(R + 'site-src/made.json')):
    if f[0] in 'mbs' and os.path.exists(O + f) and f not in code: os.remove(O + f)
# settings: the lab's defaults with his changes on top
node = lambda code: json.loads(subprocess.run(['node', '-e', code], capture_output=True, text=True, check=True).stdout)
deflt = re.search(r'const DEF = (\{.*?\n  \});', rd(L + 'panel.js'), re.S).group(1)
S = {**node(f'console.log(JSON.stringify({deflt}))'), **json.load(open(R + 'site-src/settings.json'))}
open(O + 'settings.js', 'w').write('window.SETTINGS = ' + json.dumps(S, ensure_ascii=False) + ';\n')
# the page itself, without the panel
h = rd(L + 'index.html'); body = re.search(r'(<svg width="0".*?</main>)', h, re.S).group(1)
body = one(body, '<p id="line"></p>', f'<p id="line">{S["line"]}</p>')
arrow = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h10v10"/><path d="M7 17 17 7"/></svg>'
body = one(body, '<p><a href="https://instagram.com/karlinremi"', f'<p><a href="mailto:%EMAIL%">Email{arrow}</a><a href="https://instagram.com/karlinremi"')
one(body, '<section id="sheet" inert></section>', ''); one(body, '<section id="home" class="wait"', '')
open(D + 'body.html', 'w').write(body)
# what the server needs to know about each project
X = node('global.window=global;const fs=require("fs");require("vm").runInThisContext(["projects.js","content.js"].map(f=>fs.readFileSync("%s"+f,"utf8")).join("\\n")+";globalThis.X={PROJECTS,CONTENT,AGENCY,TRAVEL}");console.log(JSON.stringify(X))' % L)
def pic(p):
    if p['id'] == 'central-pattana': f = 'm/cpn-map.webp'
    else: f = p['media'][0]['img']
    w, hh = Image.open(L + f).size; return dict(src='/site/' + f, w=w, h=hh)
# the sticker, and what stands under it: the first film's still, or the cover
def art(p):
    own = lambda u: u.replace('https://remikarlin.com', '') if u.startswith('http') else '/site/' + u; f = (p.get('fx') or [{}])[0]
    return dict(sticker='/site/' + p['sticker'], sk=p['sk'], pic=own(f.get('poster') or p.get('cover')) if f.get('poster') or p.get('cover') else '', ar=f['ar'] if f.get('poster') else 1.778) if p.get('sk') else None
P = []
for p in X['PROJECTS']:
    c = X['CONTENT'].get(p['id']) or {}
    P.append(dict(id=p['id'], page=p['page'], title=p.get('full') or p['title'], headline=p.get('headline') or c.get('sub') or '', year=p.get('year') or '', loc=p.get('loc') or '', client=p.get('client') or '', agency=p.get('agency') or '', about=p.get('about') or '', text=c.get('text') or p.get('about') or '', credits=c.get('credits') or {}, roles=p.get('roles') or [], url=p.get('url') or '', pic=pic(p), art=art(p)))
c = X['CONTENT']['havas-play']; T = X['TRAVEL']; lead = next(p for p in P if p['id'] == 'colombia')
json.dump(dict(projects=P, agency=dict(title=X['AGENCY']['title'], headline=X['AGENCY']['headline'], text=c['text'], credits=c['credits'], art=art(X['AGENCY'])), travel=dict(headline=T['headline'], text=T['text'], year=T['year'], roles=T['roles'], pic=lead['pic'], art=art(T)), modules=sorted('/site/scene/' + f for f in os.listdir(O + 'scene') if f.endswith('.js'))), open(D + 'pages.json', 'w'), ensure_ascii=False, indent=1)
print('public/site', subprocess.run(['du', '-sh', O], capture_output=True, text=True).stdout.split()[0], '|', len(P), 'projects')
