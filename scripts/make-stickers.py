#!/usr/bin/env python3
"""Draws the die-cut sticker of every project page into public/stickers/ and lists them in data/stickers.json.

    python3 scripts/make-stickers.py            all of them
    python3 scripts/make-stickers.py solene     only that one

A project that is not in LETTERS or ART gets a plain one: its title, in colours taken from its own picture.

Needs: pip install fonttools uharfbuzz pillow
Lettering is outlined from public/fonts/Nohemi-VF.ttf, so the SVGs need no font. A project with its own artwork is cut
from that picture instead (ART below). To use your own sticker: put public/stickers/<slug>.webp or .svg in place, set
its width, height and "corner" in data/stickers.json, and take the project out of LETTERS so this script leaves it.
"""
import json, math, sys
from pathlib import Path
import uharfbuzz as hb
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/stickers"
INDEX = ROOT / "data/stickers.json"
WHITE = "#fbfaf6"

# slug: lines, shape, letter colour, body colour, outer edge, slant. Colours come from the project's own pictures.
LETTERS = {
    "fan-yan": (["Fan Yan"], "label", "#1c2624", "#eadfc8", WHITE, 0),
    "solene": (["Solène"], "contour", "#ffd7a1", "#123c48", WHITE, -8),
    "havas-kfc": (["KFC"], "pill", "#fff6ec", "#1d6d68", "#f0713a", -8),
    "havas-renault": (["Renault"], "contour", "#ffffff", "#1c78b8", WHITE, 0),
    "havas-kellogs": (["Kellogg's"], "contour", "#ffd23c", "#5b2a1a", WHITE, -6),
    "havas-nissan": (["Nissan"], "label", "#ffffff", "#17181b", "#d8332a", 0),
    "havas-allianz": (["Allianz"], "pill", "#16386b", "#cfe3ee", WHITE, 0),
    "havas-sanofi": (["Sanofi"], "contour", "#ffffff", "#1b2a49", "#4fb3e6", -8),
    "havas-paris-fc": (["Paris FC"], "label", "#ffffff", "#1d3264", "#8fb7da", 0),
    "havas-ffj": (["Fédération", "Française", "de Judo"], "contour", "#fff4e0", "#d8541f", "#1f3f8f", 0),
    "havas-louis-burton": (["Louis", "Burton"], "contour", "#0f2c3a", "#d9b98c", WHITE, 0),
    "havas-internal": (["Internal"], "pill", "#f3ffe9", "#2f7a3c", WHITE, -8),
    "colombia": (["Colombia"], "contour", "#f6e7cb", "#3f6b3a", WHITE, -6),
    "travel": (["Travel"], "pill", "#123f49", "#e8e7a6", "#2b7f8c", -8),
    "hong-kong": (["Hong", "Kong"], "contour", "#fff3dc", "#b5542b", WHITE, 0),
    "france": (["France"], "contour", "#eaf3d8", "#2c5a2b", "#c79a6b", 0),
    "spain": (["Spain"], "label", "#ffffff", "#2850a0", WHITE, -8),
    "morocco": (["Morocco"], "pill", "#3a1c0d", "#dc9a45", WHITE, 0),
    "amsterdam": (["Amsterdam"], "contour", "#ffffff", "#a8452f", "#2f5f9f", 0),
    "vietnam": (["Vietnam"], "contour", "#fff3d6", "#c42a22", "#3aa6a8", -6),
    "venice": (["Venice"], "contour", "#f3b9a0", "#0f4a55", WHITE, -8),
    "new-york": (["New", "York"], "contour", "#eef0b4", "#17606a", WHITE, 0),
    "b1nbags": (["B1NBAGS"], "label", "#eef4f6", "#2c5570", WHITE, 0),
    "brand-identity": (["Brand", "Identity"], "contour", "#fdf8f0", "#143cb4", "#f58b2c", 0),
    "modessec": (["Modessec"], "contour", "#15110f", "#f2643a", WHITE, -6),
    "rmx": (["RMX"], "pill", "#15140f", "#efe6b8", WHITE, -10),
}

font = hb.Font(hb.Face(hb.Blob.from_file_path(str(ROOT / "public/fonts/Nohemi-VF.ttf"))))
UPM, CAP = 4000, 2860
font.set_variations({"wght": 900})


def line_path(text, tracking):
    """One line of text as an SVG path starting at 0,0 on the baseline, its points, and its inked width."""
    buf = hb.Buffer()
    buf.add_str(text)
    buf.guess_segment_properties()
    hb.shape(font, buf, {"kern": True, "liga": False})
    d, pts, x = [], [], 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        ox = x + pos.x_offset

        def P(a, b, ox=ox):
            pts.append((ox + a, -b))
            return f"{ox + a:.0f} {-b:.0f}"


        funcs = hb.DrawFuncs()
        funcs.set_move_to_func(lambda a, b, _: d.append("M" + P(a, b)))
        funcs.set_line_to_func(lambda a, b, _: d.append("L" + P(a, b)))
        funcs.set_quadratic_to_func(lambda a, b, c, e, _: d.append("Q" + P(a, b) + " " + P(c, e)))
        funcs.set_cubic_to_func(lambda a, b, c, e, f, g, _: d.append("C" + P(a, b) + " " + P(c, e) + " " + P(f, g)))
        funcs.set_close_path_func(lambda _: d.append("Z"))
        font.draw_glyph(info.codepoint, funcs)
        x += pos.x_advance + tracking
    return "".join(d), pts


def letters(slug, lines, shape, ink, body, edge, slant):
    gap = CAP * 1.16
    sk = math.tan(math.radians(-slant))
    drawn, pts = [], []
    for i, text in enumerate(lines):
        d, p = line_path(text, -10 if shape == "contour" else 30)
        x0, x1 = min(a for a, _ in p), max(a for a, _ in p)
        dx, dy = -(x0 + x1) / 2, i * gap
        drawn.append(f'<path transform="translate({dx:.0f} {dy:.0f})" d="{d}"/>')
        pts += [((a + dx) - sk * (b + dy), b + dy) for a, b in p]
    x0, x1 = min(a for a, _ in pts), max(a for a, _ in pts)
    y0, y1 = min(b for _, b in pts), max(b for _, b in pts)
    skew = f' transform="skewX({slant})"' if slant else ""
    art = f'<g id="t"{skew}>{"".join(drawn)}</g>'
    if shape == "contour":
        a, b = (470 if len(lines) > 2 else 400), 330  # body round the letters, then the cut edge
        r = a + b
        parts = (f'<use href="#t" fill="{edge}" stroke="{edge}" stroke-width="{2 * r}"/>'
                 f'<use href="#t" fill="{body}" stroke="{body}" stroke-width="{2 * a}"/><use href="#t" fill="{ink}"/>')
        box = (x0 - r, y0 - r, x1 + r, y1 + r)
        corner = max(p + q for p, q in pts) + r * math.sqrt(2)
    else:
        px, py, b = (1250, 900, 330) if shape == "pill" else (820, 700, 330)
        bx = (x0 - px, y0 - py, x1 + px, y1 + py)
        w, h = bx[2] - bx[0], bx[3] - bx[1]
        rad = h / 2 if shape == "pill" else 520
        parts = (f'<rect x="{bx[0] - b:.0f}" y="{bx[1] - b:.0f}" width="{w + 2 * b:.0f}" height="{h + 2 * b:.0f}" rx="{rad + b:.0f}" fill="{edge}"/>'
                 f'<rect x="{bx[0]:.0f}" y="{bx[1]:.0f}" width="{w:.0f}" height="{h:.0f}" rx="{rad:.0f}" fill="{body}"/><use href="#t" fill="{ink}"/>')
        box = (bx[0] - b, bx[1] - b, bx[2] + b, bx[3] + b)
        R = rad + b
        corner = box[2] + box[3] - R * (2 - math.sqrt(2))
    W, H = box[2] - box[0], box[3] - box[1]
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{box[0]:.0f} {box[1]:.0f} {W:.0f} {H:.0f}" width="{W / 10:.0f}" height="{H / 10:.0f}">'
           f'<defs>{art}</defs><g stroke-linejoin="round" stroke-linecap="round">{parts}</g></svg>')
    (OUT / f"{slug}.svg").write_text(svg)
    return {"src": f"/stickers/{slug}.svg", "width": round(W / 10), "height": round(H / 10),
            "corner": round((corner - box[0] - box[1]) / W, 4)}


def cut(art, edge_px):
    """White die-cut edge round a picture with a transparent background."""
    pad = edge_px * 2
    im = Image.new("RGBA", (art.width + 2 * pad, art.height + 2 * pad), (0, 0, 0, 0))
    im.paste(art, (pad, pad), art)
    solid = im.getchannel("A").point(lambda v: 255 if v > 90 else 0)
    grown = solid
    for _ in range(edge_px // 4):
        grown = grown.filter(ImageFilter.MaxFilter(9))
    # round the square corners the filter leaves, then close small holes
    grown = grown.filter(ImageFilter.GaussianBlur(edge_px / 2.2)).point(lambda v: 255 if v > 118 else 0)
    hole = grown.copy()
    ImageDraw.floodfill(hole, (0, 0), 128)
    grown = ImageChops.lighter(grown, hole.point(lambda v: 255 if v == 0 else 0)).filter(ImageFilter.GaussianBlur(1.2))
    base = Image.new("RGBA", im.size, (251, 250, 246, 0))
    base.putalpha(grown)
    return Image.alpha_composite(base, im)


def save_art(slug, im, width=900):
    im = im.crop(im.getchannel("A").getbbox())
    im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    im.save(OUT / f"{slug}.webp", quality=88, method=6)
    a = im.getchannel("A").load()
    corner = max(x + y for y in range(im.height) for x in range(im.width) if a[x, y] > 128)
    return {"src": f"/stickers/{slug}.webp", "width": im.width, "height": im.height, "corner": round(corner / im.width, 4)}


def oval(im, box):
    im = im.convert("RGBA").crop(box)
    m = Image.new("L", (im.width * 4, im.height * 4), 0)
    ImageDraw.Draw(m).ellipse((0, 0, m.width - 1, m.height - 1), fill=255)
    im.putalpha(ImageChops.multiply(im.getchannel("A"), m.resize(im.size, Image.LANCZOS)))
    return im


def outfiters():
    im = Image.open(ROOT / "public/images/the-outfiters-brand/out fiters vn (5).webp").convert("RGBA")
    return cut(im.crop(im.getchannel("A").getbbox()), 32)


def halatia():
    # the oval version of the logo, on the board's logo page
    return cut(oval(Image.open(ROOT / "public/images/halatia/16.webp"), (525, 462, 1486, 776)), 8)


def ruinarktefact():
    im = Image.open(ROOT / "public/images/ruinarktefact/campaign-3d-no-bg.webp").convert("RGBA")
    return cut(im.crop(im.getchannel("A").point(lambda v: 255 if v > 90 else 0).getbbox()), 36)


def havas_play():
    im = Image.open(ROOT / "public/images/thumbs/havas-play-16x9.webp").convert("RGB")
    dark = im.convert("L").point(lambda v: 255 if v < 235 else 0).getbbox()
    p = 70
    im = im.crop((dark[0] - p, dark[1] - p, dark[2] + p, dark[3] + p)).convert("RGBA")
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((0, 0, im.width - 1, im.height - 1), 56, fill=255)
    im.putalpha(m)
    return im


ART = {"the-outfiters": outfiters, "halatia": halatia, "ruinarktefact": ruinarktefact, "havas-play": havas_play}

def auto(slug):
    """Lines, shape and colours for a project nobody has drawn a sticker for. None when the font lacks a letter."""
    import colorsys
    p = next((p for p in json.loads((ROOT / "data/projects.json").read_text())["projects"] if p["slug"] == slug), None)
    if not p or not all(font.get_nominal_glyph(ord(c)) for c in p["title"] if c != " "):
        return None
    lines = [""]
    for w in p["title"].split():
        if lines[-1] and len(lines[-1]) + len(w) > 9 and len(lines) < 3:
            lines.append(w)
        else:
            lines[-1] = (lines[-1] + " " + w).strip()
    name = Path(p.get("previewVideo") or "").stem
    pics = [i["path"] if isinstance(i, dict) else i for g in p.get("galleries", []) for i in g["images"]]
    src = next((ROOT / "public" / u.lstrip("/") for u in [f"videos/posters/{name}.webp", p.get("thumbnail"), p.get("coverImage"), *pics] if u and (ROOT / "public" / u.lstrip("/")).is_file()), None)
    body = (40, 40, 40)
    if src:
        im = Image.open(src).convert("RGB")
        im.thumbnail((200, 200))
        body = max(im.quantize(8).convert("RGB").getcolors(1 << 20), key=lambda q: (max(q[1]) - min(q[1]) + 12) * q[0] ** 0.4)[1]
    h, l, s = colorsys.rgb_to_hls(*(v / 255 for v in body))
    dark = l < 0.6
    hexa = lambda l, s: "#%02x%02x%02x" % tuple(round(v * 255) for v in colorsys.hls_to_rgb(h, l, s))
    shape = ["contour", "pill", "label"][sum(map(ord, slug)) % 3] if len(lines) == 1 else "contour"
    return lines, shape, hexa(0.94, min(s, 0.6)) if dark else hexa(0.12, min(s, 0.5)), hexa(min(max(l, 0.22), 0.42) if dark else l, s), WHITE, [0, -6, -8][sum(map(ord, slug)) % 3]


if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    only = set(sys.argv[1:])
    index = json.loads(INDEX.read_text()) if INDEX.exists() else {}
    for slug, spec in LETTERS.items():
        if not only or slug in only:
            index[slug] = letters(slug, *spec)
    for slug, make in ART.items():
        if not only or slug in only:
            index[slug] = save_art(slug, make())
    for slug in only - set(LETTERS) - set(ART):
        spec = auto(slug)
        if spec:
            index[slug] = letters(slug, *spec)
            print("  sticker", slug)
    INDEX.write_text(json.dumps(index, indent=2) + "\n")
    print(len(index), "stickers")
