import data from "@/data/projects.json";
import havasCopy from "@/data/havas-copy.json";
import newData from "@/data/new.json";

export type ProjectVideoEntry = {
  title: string;
  youtubeId?: string;
  localVideo?: string;
  previewVideo?: string;
  description?: string;
  /** "9:16" | "16:9" | "1:1" | "4:5" | "3:2" | "other". Sizes the native player. */
  aspect?: string;
  /** "self" = native player on localVideo; "youtube" = facade (or pending until a youtubeId is filled). */
  hosting?: "self" | "youtube";
  /** true while hosting is "youtube" and youtubeId is still empty: poster plus "Full film coming soon". */
  pending?: boolean;
  /** Other cuts of the same film, e.g. ["6s", "10s"]. */
  variants?: string[];
  durationSec?: number;
};

export type ProjectGallery = {
  title: string;
  images: { path: string; width?: number; height?: number }[];
};

export type Project = {
  slug: string;
  title: string;
  subtitle: string;
  shortDescription: string;
  tag: string;
  category: "film" | "travel" | "other";
  year: string;
  location: string;
  roles: string[];
  description: string;
  /** May be "" (category "other" projects have no clip). Guard before building a poster path. */
  previewVideo: string;
  coverImage: string;
  /** Still for the homepage index, e.g. /images/thumbs/<slug>.webp. Falls back to the preview poster. */
  thumbnail?: string;
  /** 16:9 still for the phone grid, e.g. /images/thumbs/<slug>-16x9.webp (+ -tiny.webp). Falls back to the preview poster. */
  poster?: string;
  videos: ProjectVideoEntry[];
  credits: Record<string, string>;
  /** 1 = first tile on the landing; absent = not on the landing */
  featured?: number;
  /** true = page exists but is listed nowhere */
  hidden?: boolean;
  /** true = the project has its own page under app/work/<slug>/ (a hub). The generic [slug] template skips it (no static params, 404). */
  custom?: boolean;
  /** Explicit preview paths the homepage hero cycles for this project. When set it replaces the derived list (previewVideo need not be first). */
  heroClips?: string[];
  /** Hero rows made of still images only: ms each still stays on screen (the hero default is 3000). */
  heroStillMs?: number;
  photoGrid?: { title: string; images: string[] };
  /** Agency the work was made for, e.g. { name: "Havas Play", slug: "havas-play" }. slug is the hub page /work/<slug>. */
  agency?: { name: string; slug: string };
  /** slug of the hub page this project is reached through; such projects are not listed in the work index. */
  hub?: string;
  /** Brand the work was made for (the agency's client). */
  client?: string;
  galleries?: ProjectGallery[];
  /** Optional external links shown under the description (opens in a new tab). */
  links?: { label: string; url: string }[];
  /** Hub entries only: other projects' sections shown on this hub too (e.g. a film's process section), without
   *  taking those projects out of the work index. `hash` is the anchor on their page, `title` the label here. */
  hubLinks?: { slug: string; title?: string; hash?: string }[];
  instagram?: string;
  instagramUrl?: string;
  bannerImage?: string;
  instagramGridImage?: string;
  campaignBody?: string;
  mascotImage?: string;
  campaignDesignImage?: string;
};

export const projects: Project[] = data.projects as unknown as Project[];

export function getProject(slug: string): Project | undefined {
  return projects.find((p) => p.slug === slug);
}

export function getProjectIndex(slug: string): number {
  return projects.findIndex((p) => p.slug === slug);
}

/** All unique preview clips for a project, in order. */
export function getPreviewVideos(project: Project): string[] {
  const all = [
    project.previewVideo,
    ...project.videos.map((v) => v.previewVideo).filter((v): v is string => !!v),
  ];
  return [...new Set(all)].filter(Boolean);
}

/**
 * Clips for the full-bleed 16:9 desktop hero. Vertical (9:16, 4:5) clips would be cropped to a
 * thin slice, so they are left out; the project's own previewVideo always stays first. Clips with
 * no aspect info are kept. An explicit `heroClips` list wins over all of that.
 */
export function getHeroClips(project: Project): string[] {
  if (project.heroClips && project.heroClips.length > 0) return [...new Set(project.heroClips)];
  return getPreviewVideos(project).filter((src, i) => {
    if (i === 0) return true;
    const aspect = project.videos.find((v) => v.previewVideo === src)?.aspect;
    return aspect !== "9:16" && aspect !== "4:5";
  });
}

/** Period line shown next to the agency name on its projects. */
const AGENCY_DETAIL: Record<string, string> = {
  "havas-play": "Paris · Jan–Jun 2026",
};

export function agencyLine(agency: NonNullable<Project["agency"]>): string {
  const detail = AGENCY_DETAIL[agency.slug];
  return detail ? `${agency.name} · ${detail}` : agency.name;
}

export function countGalleryImages(p: Project): number {
  return (p.galleries ?? []).reduce((n, g) => n + g.images.length, 0);
}

/**
 * Every project made for an agency (project.agency.slug === agencySlug), hidden ones excluded,
 * excluding `exceptSlug`. Sorted by `order` (lower first); projects without one keep their
 * projects.json order, after the numbered ones.
 */
export function getAgencyProjects(
  agencySlug: string,
  order: Record<string, number> = {},
  exceptSlug?: string
): Project[] {
  return childrenOf((p) => p.agency?.slug === agencySlug, order, exceptSlug);
}

/**
 * Every project reached through the hub page `hubSlug`: those with `hub === hubSlug` or
 * `agency.slug === hubSlug`. Hidden ones excluded, excluding `exceptSlug`, in projects.json order.
 */
export function getHubProjects(hubSlug: string, exceptSlug?: string): Project[] {
  return childrenOf((p) => p.hub === hubSlug || p.agency?.slug === hubSlug, {}, exceptSlug);
}

/** One entry of a hub page: the project it points at, the label and the href (hub children, then `hubLinks`). */
export type HubEntry = { project: Project; title: string; href: string };

/**
 * Havas Play hub: `order` and `tier` of each client page come from data/havas-copy.json. The hub page shows
 * the "main" tier as full cards and the "also" tier as a smaller "Also at Havas" section; the homepage bracket
 * row lists the main tier only.
 */
type HavasClientCopy = { order: number; tier?: string };
const HAVAS_CLIENTS = havasCopy.clients as Record<string, HavasClientCopy>;
export const HAVAS_ORDER: Record<string, number> = Object.fromEntries(
  Object.entries(HAVAS_CLIENTS).map(([slug, c]) => [slug, c.order])
);
export const HAVAS_ALSO = new Set(
  Object.entries(HAVAS_CLIENTS)
    .filter(([, c]) => c.tier === "also")
    .map(([slug]) => slug)
);

export function getHubEntries(hubSlug: string, exceptSlug?: string): HubEntry[] {
  const hub = projects.find((p) => p.slug === hubSlug);
  let children = getHubProjects(hubSlug, exceptSlug);
  if (hubSlug === havasCopy.hub.slug) {
    // main tier only, in the order set in havas-copy.json
    children = children
      .filter((p) => !HAVAS_ALSO.has(p.slug))
      .sort((a, b) => (HAVAS_ORDER[a.slug] ?? Number.POSITIVE_INFINITY) - (HAVAS_ORDER[b.slug] ?? Number.POSITIVE_INFINITY));
  }
  const own = children.map((p) => ({ project: p, title: p.title, href: `/work/${p.slug}` }));
  const linked = (hub?.hubLinks ?? [])
    .map((l) => ({ l, project: projects.find((p) => p.slug === l.slug) }))
    .filter((x): x is { l: NonNullable<Project["hubLinks"]>[number]; project: Project } => !!x.project && !x.project.hidden && x.project.slug !== exceptSlug)
    .map(({ l, project }) => ({ project, title: l.title || project.title, href: `/work/${project.slug}${l.hash ? `#${l.hash}` : ""}` }));
  return [...own, ...linked];
}

function childrenOf(match: (p: Project) => boolean, order: Record<string, number>, exceptSlug?: string): Project[] {
  return projects
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => match(p) && !p.hidden && p.slug !== exceptSlug)
    .sort(
      (a, b) =>
        (order[a.p.slug] ?? Number.POSITIVE_INFINITY) - (order[b.p.slug] ?? Number.POSITIVE_INFINITY) || a.i - b.i
    )
    .map(({ p }) => p);
}

/** Newest projects for /new: slugs from data/new.json (newest first), unknown or hidden ones skipped, capped at `max`. */
export function getNewProjects(): Project[] {
  const max = typeof newData.max === "number" && newData.max > 0 ? newData.max : 3;
  const out: Project[] = [];
  for (const slug of newData.slugs) {
    const p = projects.find((x) => x.slug === slug);
    if (p && !p.hidden && !out.includes(p)) out.push(p);
    if (out.length >= max) break;
  }
  return out;
}
