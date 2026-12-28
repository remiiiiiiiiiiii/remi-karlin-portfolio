import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  projects,
  getPreviewVideos,
  type Project,
} from "@/lib/projects";
import {
  SITE_URL,
  PERSON_ID,
  POSTER_WIDTH,
  POSTER_HEIGHT,
  getProjectSeo,
  jsonLdScript,
  pageMeta,
  posterFor,
  projectSection,
} from "@/lib/seo";
import { posterPath } from "@/lib/posters";
import { filmRatio, hasYouTube, headlineFor, shot } from "@/lib/project-page";
import { Film, Films, Intro, ProjectShell, Shots } from "@/components/project/parts";
import B1nbagsProcess from "@/components/process/B1nbagsProcess";
import RuinarktefactProcess from "@/components/process/RuinarktefactProcess";

function isoDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `PT${m ? `${m}M` : ""}${s || !m ? `${s}S` : ""}`;
}

/** Photo series that belong to one project and are not in projects.json. */
const SERIES: Record<string, { title: string; alt: string; fill: number | number[]; images: string[] }> = {
  modessec: {
    title: "Hoodie product photography, 2024",
    alt: "Modessec hoodie",
    fill: 4.5,
    images: Array.from({ length: 29 }, (_, i) => `/images/modessec/NDLE_2024_RK_-${303 + i}.webp`),
  },
  "fan-yan": {
    title: "Artwork product photography",
    alt: "Fan Yan lamp",
    fill: [3, 4.5],
    images: [581, 582, 583, 585, 586, 587, 592, 595, 599, 600].map((n) => `/images/fan-yan/P1129${n}.webp`),
  },
};

// Projects with category "other" (halatia, the-outfiters) and projects flagged `custom` (the
// Travel hub) have their own pages under app/work/<slug>/ (static segments win over [slug]).
// The generic template must never render them.
const hasOwnPage = (p: Project) => p.category === "other" || !!p.custom;

export function generateStaticParams() {
  return projects.filter((p) => !hasOwnPage(p)).map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const p = projects.find((x) => x.slug === params.slug);
  if (!p || hasOwnPage(p)) {
    return { title: "Page not found", robots: { index: false, follow: true } };
  }
  const { title, description } = getProjectSeo(p);
  const poster = posterFor(getPreviewVideos(p)[0]);
  // declare 1280x720 only when the poster is known to be that size: the first film is 16:9, or
  // (older projects without aspect info) not agency work. Anything else omits the dimensions.
  const firstAspect = p.videos[0]?.aspect;
  const landscapePoster = firstAspect ? firstAspect === "16:9" : !p.agency;
  const image = poster ?? p.thumbnail;
  const meta = pageMeta({
    title,
    description,
    path: `/work/${p.slug}`,
    ogType: "video.other",
    image,
    imageWidth: poster && landscapePoster ? POSTER_WIDTH : undefined,
    imageHeight: poster && landscapePoster ? POSTER_HEIGHT : undefined,
    imageAlt: p.agency
      ? `${p.title}, work for ${p.agency.name} by Remi Karlin`
      : `${p.title}, a film by Remi Karlin`,
  });
  // hidden projects stay reachable by URL but are kept out of search results
  return p.hidden ? { ...meta, robots: { index: false, follow: true } } : meta;
}

export default function ProjectPage({ params }: { params: { slug: string } }) {
  const idx = projects.findIndex((p) => p.slug === params.slug);
  if (idx === -1 || hasOwnPage(projects[idx])) notFound();
  const project = projects[idx];
  const { description: seoDescription } = getProjectSeo(project);
  const pageUrl = `${SITE_URL}/work/${project.slug}`;
  const section = projectSection(project);
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
      { "@type": "ListItem", position: 2, name: section.name, item: `${SITE_URL}${section.path}` },
      { "@type": "ListItem", position: 3, name: project.title, item: pageUrl },
    ],
  };
  const ytLd = project.videos.filter(hasYouTube).map((v) => ({
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: v.title === project.title ? v.title : `${v.title} — ${project.title}`,
    description: v.description ?? seoDescription,
    thumbnailUrl: [`https://i.ytimg.com/vi/${v.youtubeId}/hqdefault.jpg`],
    embedUrl: `https://www.youtube-nocookie.com/embed/${v.youtubeId}`,
    contentUrl: `https://www.youtube.com/watch?v=${v.youtubeId}`,
    creator: { "@id": PERSON_ID },
    mainEntityOfPage: pageUrl,
    inLanguage: "en",
  }));
  // self-hosted films: the mp4 itself is the contentUrl
  const selfLd = project.videos
    .filter((v) => !hasYouTube(v) && !!v.localVideo)
    .map((v) => {
      const thumb = v.previewVideo ? posterPath(v.previewVideo) : project.thumbnail;
      return {
        "@context": "https://schema.org",
        "@type": "VideoObject",
        name: v.title === project.title ? v.title : `${v.title} — ${project.title}`,
        description: v.description ?? seoDescription,
        ...(thumb ? { thumbnailUrl: [`${SITE_URL}${thumb}`] } : {}),
        contentUrl: `${SITE_URL}${v.localVideo}`,
        ...(v.durationSec ? { duration: isoDuration(v.durationSec) } : {}),
        creator: { "@id": PERSON_ID },
        mainEntityOfPage: pageUrl,
        inLanguage: "en",
      };
    });
  const videoLd = [...ytLd, ...selfLd];

  const films = project.videos;
  const [first, ...others] = films;
  const tall = films.filter((v) => filmRatio(v) < 0.95).length;
  const intro = <Intro headline={headlineFor(project)} text={project.description} />;
  const galleries = (project.galleries ?? [])
    .filter((g) => g.images.length > 0)
    .map((g) => (
      <Shots
        key={g.title}
        title={g.title}
        images={g.images}
        alt={`${project.title}, ${g.title}`}
        // long sets alternate two and three to a row
        fill={g.images.length > 12 ? [3, 4.5] : undefined}
      />
    ));
  const series = SERIES[project.slug];

  let top;
  if (!first) {
    // pictures only: they take the film's place
    top = (
      <>
        {galleries}
        {intro}
      </>
    );
  } else if (tall > 1 && tall === films.length) {
    top = (
      <>
        <Films videos={films} priority />
        {intro}
      </>
    );
  } else if (filmRatio(first) < 0.95) {
    // one vertical film: the text sits beside it
    top = (
      <>
        <div className="pp-wrap pp-split">
          <Film v={first} caption={films.length > 1} priority />
          {intro}
        </div>
        <Films videos={others} />
      </>
    );
  } else {
    top = (
      <>
        <div className="pp-wrap">
          <Film v={first} caption={films.length > 1} priority />
        </div>
        {intro}
        <Films videos={others} />
      </>
    );
  }

  return (
    <ProjectShell project={project}>
      {jsonLdScript(breadcrumbLd, "breadcrumb")}
      {videoLd.map((d, i) => jsonLdScript(d, `video-${i}`))}
      {top}
      {series && <Shots title={series.title} images={series.images.map(shot)} alt={series.alt} fill={series.fill} />}
      {first && galleries}
      {project.slug === "b1nbags" && <B1nbagsProcess />}
      {project.slug === "ruinarktefact" && <RuinarktefactProcess />}
    </ProjectShell>
  );
}
