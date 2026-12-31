import { readFileSync } from "fs";
import { join } from "path";
import pages from "@/data/site/pages.json";
import { projects as catalogue } from "@/lib/projects";
import { posterPath } from "@/lib/posters";
import { getProjectSeo, HOME_DESCRIPTION, HOME_TITLE, PERSON_ID, siteJsonLd, SITE_NAME, SITE_URL } from "@/lib/seo";

/**
 * The site is one page (public/site) that opens a different part of itself for each address.
 * This writes that page for one address, with the title, description, share picture and text that belong to it.
 * public/site and data/site are written by scripts/from-lab.py: do not edit them by hand.
 */
type Entry = (typeof pages.projects)[number];
type Head = { title: string; description: string; image?: { src: string; w: number; h: number }; type?: string; ld?: unknown[]; content?: string };

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const clean = (s: string) => s.replace(/\s*—\s*/g, ", ");
const json = (d: unknown) => JSON.stringify(d).replace(/</g, "\\u003c");
const body = readFileSync(join(process.cwd(), "data/site/body.html"), "utf8");
const EMAIL = "remikarlin@gmail.com";

const SECTIONS: Record<string, Head> = {
  "/": { title: HOME_TITLE, description: HOME_DESCRIPTION },
  "/about": { title: "About Remi Karlin", description: "Raised in Hong Kong, living in Paris. Remi Karlin studies at ESSEC and spent six months at Havas Play as an editor and art director.", type: "profile" },
  "/video": { title: "Films by Remi Karlin", description: "Documentary, music video, fashion and travel films, directed, shot, edited and graded by Remi Karlin." },
  "/photography": { title: "Photography by Remi Karlin", description: "An endless map of 131 photographs by Remi Karlin, sorted by subject, colour or place." },
  "/art-direction": { title: "Art direction by Remi Karlin", description: "Brand identity and art direction by Remi Karlin: Halatia, The Outfiters, B1NBAGS and the Ruinarktefact campaign." },
  "/development": { title: "Apps and websites by Remi Karlin", description: "Apps and websites Remi Karlin builds with AI: Keep It Reel, an app that finds what you saved." },
};
/** The only details a project page gives. */
const FACTS = ["Client", "Year", "Roles"];
const EXTRA_TITLES: Record<string, string> = { "keep-it-reel": "Keep It Reel, app", "hago-race": "Hago Race, web app", "poker-chips": "Poker Chips, web app", "megan-sterling": "Megan Sterling, website", "fanyan-site": "Fan Yan, website and shop", "photo-map": "Photo map, web project", "central-pattana": "Central Pattana, pitch deck" };

function videoLd(slug: string, description: string): Record<string, unknown>[] {
  const p = catalogue.find((x) => x.slug === slug);
  return (p?.videos ?? []).flatMap((v): Record<string, unknown>[] => {
    const base = { "@context": "https://schema.org", "@type": "VideoObject", name: clean(v.title === p!.title ? v.title : `${v.title}, ${p!.title}`), description: clean(v.description ?? description), creator: { "@id": PERSON_ID }, mainEntityOfPage: `${SITE_URL}/work/${slug}`, inLanguage: "en" };
    if (v.youtubeId) return [{ ...base, thumbnailUrl: [`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`], embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtubeId}`, contentUrl: `https://www.youtube.com/watch?v=${v.youtubeId}` }];
    // only films that are on the site: the longer ones are not in the repo
    if (v.localVideo?.startsWith("/videos/full/")) return [{ ...base, thumbnailUrl: v.previewVideo ? [SITE_URL + posterPath(v.previewVideo)] : undefined, contentUrl: SITE_URL + v.localVideo, duration: v.durationSec ? `PT${Math.round(v.durationSec)}S` : undefined }];
    return [];
  });
}

/** The first sentence or two stands next to the headline, the rest further down. The same rule as split() in the site's own code. */
function split(text: string, lead = 230): { lead: string; rest: string[] } {
  const a = clean(text).split(/(?<=[.!?])\s+(?=[A-Z])/), rest: string[] = [];
  let n = 1;
  while (n < a.length && a.slice(0, n + 1).join(" ").length <= lead) n++;
  for (let i = n; i < a.length; i += 2) rest.push(a.slice(i, i + 2).join(" "));
  if (rest.length > 1 && rest[rest.length - 1].length < 90) rest.push(rest.splice(-2).join(" "));
  return { lead: a.slice(0, n).join(" "), rest };
}

/** A project page as the site draws it, for search engines and for the moment before the site has started. Keep it in step with projectHTML() in the lab's site.js. */
function article(title: string, headline: string, text: string, facts: [string, string][], art?: Entry["art"], pic?: Entry["pic"]) {
  const t = esc(clean(title)), { lead, rest } = split(text), [w, h, corner] = art?.sk ?? [1, 1, 1], r = w / h;
  const sticker = art ? `<span class="sr">${t}</span><span class="sticker top still" style="--k:${Math.sqrt(r).toFixed(3)};--ratio:${r.toFixed(4)};--corner:${corner}" aria-hidden="true"><img class="front" src="${art.sticker}" alt="" width="${w}" height="${h}"></span>` : t;
  const lede = `<div class="lede"><h2>${esc(clean(headline))}</h2><p>${esc(lead)}</p></div>`;
  const film = art?.pic ? `<figure class="film" style="--ar:${art.ar}"><div class="fr"><img src="${art.pic}" alt=""></div></figure>` : pic ? `<figure class="plain"><img src="${pic.src}" alt="${t}" width="${pic.w}" height="${pic.h}"></figure>` : "";
  const side = `<div class="side"><dl>${facts.filter(([, v]) => v).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(clean(v))}</dd></div>`).join("")}</dl></div>`;
  return `<article class="pp project show"><h1 class="ttl">${sticker}</h1>${art && art.ar < 0.95 ? `<div class="split">${film}${lede}</div>` : film + lede}<section class="notes${rest.length ? "" : " bare"}">${rest.length ? `<div class="work"><h2 class="lab">The work</h2>${rest.map((x) => `<p>${esc(x)}</p>`).join("")}</div>` : ""}${side}</section></article>`;
}

function projectHead(p: Entry): Head {
  const known = catalogue.find((x) => x.slug === p.id), seo = known && getProjectSeo(known);
  const title = seo ? clean(seo.title).replace(" | ", ", ") : `${EXTRA_TITLES[p.id] ?? p.title} by ${SITE_NAME}`, description = clean(seo?.description ?? p.about), url = `${SITE_URL}/work/${p.id}`;
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` }, { "@type": "ListItem", position: 2, name: clean(p.title), item: url }] };
  const videos = videoLd(p.id, description);
  return { title, description, image: p.pic, type: videos.length ? "video.other" : "website", ld: [crumbs, ...videos], content: article(p.title, p.headline || p.about, p.text, [["Client", p.client], ["Year", p.year], ["Roles", (p.credits as Record<string, string>).Roles || p.roles.join(", ")]], p.art ?? undefined, p.art ? undefined : p.pic) };
}

export const projectIds = [...pages.projects.map((p) => p.id), "havas-play", "travel"];

function headFor(path: string): Head | undefined {
  if (SECTIONS[path]) return SECTIONS[path];
  const id = path.replace("/work/", "");
  if (id === "havas-play") {
    const a = pages.agency;
    return { title: "Havas Play, editor and art director, Paris, by Remi Karlin", description: "Six months at Havas Play, the sports and entertainment agency of Havas in Paris, January to June 2026: editing, art direction and some filming for sports and entertainment brands.", content: article(a.title, a.headline, a.text, Object.entries(a.credits).filter(([k]) => FACTS.includes(k)), a.art ?? undefined) };
  }
  if (id === "travel") {
    const a = pages.travel;
    return { title: "Travel films by Remi Karlin", description: "Short travel films by Remi Karlin from Hong Kong, France, Spain, Morocco, Venice, New York and Colombia.", image: a.pic, content: article("Travel", a.headline, a.text, [["Year", a.year], ["Roles", a.roles.join(" · ")]], a.art ?? undefined) };
  }
  const p = pages.projects.find((x) => x.id === id);
  return p && projectHead(p);
}

/** Every address of the site with its title. The browser uses it to name the tab as you move around. */
export const paths = [...Object.keys(SECTIONS), ...projectIds.map((id) => `/work/${id}`)];
const titles = Object.fromEntries(paths.map((p) => [p, headFor(p)!.title]));

export function sitePage(path: string): Response {
  const h = headFor(path);
  if (!h) return new Response("Not found", { status: 404 });
  const img = h.image ?? { src: "/og.jpg", w: 1200, h: 630 }, url = SITE_URL + (path === "/" ? "/" : path), d = esc(h.description), t = esc(h.title);
  const list = `<noscript><style>#home.wait :is(.pola,.who,.more),#nav.off,#mail.off{opacity:1!important}</style><ul style="position:relative;z-index:99;background:#fff">${paths.map((p) => `<li><a href="${p}">${esc(titles[p])}</a></li>`).join("")}</ul></noscript>`;
  // the opening plays on the front page: the menu is away from the start, or it shows for a moment and leaves again. The 3D code loads after the pictures of the opening (fetchpriority)
  const page = (path === "/" ? body.replace(/<(nav id="nav"|div id="dock"|div id="mail")/g, '<$1 class="off"') : body)
    .replace("%EMAIL%", EMAIL)
    .replace('<section id="sheet" inert></section>', () => (h.content ? `<section id="sheet" class="on now">${h.content}</section>` : '<section id="sheet" inert></section>'));
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<base href="/site/">
<title>${t}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="${d}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index, follow, max-image-preview:large, max-video-preview:-1">
<meta name="author" content="${SITE_NAME}">
<meta name="theme-color" content="#ffffff">
<meta property="og:type" content="${h.type ?? "website"}">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:locale" content="en_GB">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${t}">
<meta property="og:description" content="${d}">
<meta property="og:image" content="${SITE_URL}${img.src}">
<meta property="og:image:width" content="${img.w}">
<meta property="og:image:height" content="${img.h}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<link rel="preload" href="nohemi.ttf" as="font" type="font/ttf" crossorigin>
<link rel="stylesheet" href="page.css">
<link rel="stylesheet" href="site.css">
<link rel="modulepreload" fetchpriority="low" href="three.module.js">
${pages.modules.map((m) => `<link rel="modulepreload" fetchpriority="low" href="${m}">`).join("\n")}
${[siteJsonLd, ...(h.ld ?? [])].map((x) => `<script type="application/ld+json">${json(x)}</script>`).join("\n")}
</head>
<body>
${page}
${list}
<script>window.TITLES=${json(titles)}</script>
${["settings", "projects", "content", "dev", "search", "site", "main"].map((f) => `<script src="${f}.js"></script>`).join("\n")}
<script type="module" src="scene/host.js"></script>
</body>
</html>`;
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
