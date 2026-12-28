import pages from "@/data/project-pages.json";
import sizes from "@/data/media-sizes.json";
import stickers from "@/data/stickers.json";
import { getAgencyProjects, HAVAS_ORDER, projects, type Project, type ProjectVideoEntry } from "@/lib/projects";
import { posterPath } from "@/lib/posters";

export type StickerArt = { src: string; width: number; height: number; /** how far the cut shape reaches into the bottom right corner, (x + y) / width */ corner: number };
export type Shot = { path: string; width?: number; height?: number };

const PAGES = pages as Record<string, { headline?: string }>;
const SIZES = sizes as unknown as Record<string, [number, number]>;
const STICKERS = stickers as Record<string, StickerArt>;
const ASPECT: Record<string, number> = { "9:16": 9 / 16, "4:5": 4 / 5, "1:1": 1, "3:2": 3 / 2, "16:9": 16 / 9 };

export const headlineFor = (p: Project) => PAGES[p.slug]?.headline || p.subtitle || p.title;
export const stickerFor = (slug: string): StickerArt | undefined => STICKERS[slug];
export const shot = (path: string): Shot => ({ path, width: SIZES[path]?.[0], height: SIZES[path]?.[1] });
export const shotRatio = (s: Shot) => (s.width && s.height ? s.width / s.height : 3 / 2);

export const hasYouTube = (v: ProjectVideoEntry) => !!v.youtubeId && v.youtubeId !== "YOUR_YOUTUBE_ID";

/** Width / height of a film's frame: its preview clip, else the `aspect` in projects.json, else 16:9. */
export function filmRatio(v: ProjectVideoEntry): number {
  const s = v.previewVideo ? SIZES[posterPath(v.previewVideo)] : undefined;
  return s ? s[0] / s[1] : ASPECT[v.aspect ?? ""] ?? 16 / 9;
}

/** The first sentence or two goes next to the headline, the rest into the notes further down. */
export function splitText(text: string, lead = 230): { lead: string; rest: string[] } {
  const s = text.split(/(?<=[.!?])\s+(?=[A-Z])/);
  let n = 1;
  while (n < s.length && s.slice(0, n + 1).join(" ").length <= lead) n++;
  const rest: string[] = [];
  for (let i = n; i < s.length; i += 2) rest.push(s.slice(i, i + 2).join(" "));
  // no paragraph of one short sentence at the end
  if (rest.length > 1 && rest[rest.length - 1].length < 90) rest.push(rest.splice(-2).join(" "));
  return { lead: s.slice(0, n).join(" "), rest };
}

/** Puts pictures in rows of equal height. `fill` is how wide a row gets, in heights: 3 is two 3:2 pictures side by side. */
export function rowsOf(images: Shot[], fill: number | number[] = 2.4): Shot[][] {
  const want = Array.isArray(fill) ? fill : [fill];
  const rows: Shot[][] = [];
  let row: Shot[] = [];
  let sum = 0;
  for (const s of images) {
    row.push(s);
    sum += shotRatio(s);
    if (sum >= want[rows.length % want.length] - 0.05) {
      rows.push(row);
      row = [];
      sum = 0;
    }
  }
  // what is left over joins the last row rather than standing alone at a giant size
  if (row.length) {
    if (rows.length && sum < 1.4) rows[rows.length - 1].push(...row);
    else rows.push(row);
  }
  return rows;
}

const own = (p: Project) => !p.hidden && !p.agency && p.slug !== "photography" && !(p.category === "travel" && !p.custom);

/**
 * "Next project" at the foot of the page. Havas clients lead to the next client and travel films to the next
 * destination; the last of each leads on to the project that follows its hub, so no list is a dead end.
 */
export function nextProject(slug: string): Project {
  const p = projects.find((x) => x.slug === slug);
  const main = projects.filter(own);
  const after = (hub: string) => main[(main.findIndex((x) => x.slug === hub) + 1) % main.length];
  if (p?.agency) {
    const list = getAgencyProjects(p.agency.slug, HAVAS_ORDER);
    return list[list.findIndex((x) => x.slug === slug) + 1] ?? after(p.agency.slug);
  }
  if (p?.category === "travel" && !p.custom) {
    const list = projects.filter((x) => x.category === "travel" && !x.custom && !x.hidden);
    return list[list.findIndex((x) => x.slug === slug) + 1] ?? after("travel");
  }
  return after(slug);
}
