import type { ReactNode } from "react";
import Link from "next/link";
import BackButton from "@/components/BackButton";
import Footer from "@/components/Footer";
import ScrollReveal from "@/components/ScrollReveal";
import FilmFrame from "./FilmFrame";
import NextSticker from "./NextSticker";
import Sticker from "./Sticker";
import { agencyLine, type Project, type ProjectVideoEntry } from "@/lib/projects";
import { filmRatio, hasYouTube, nextProject, rowsOf, shotRatio, splitText, stickerFor, type Shot } from "@/lib/project-page";
import "./project-page.css";

/** The frame every project page shares: back button, sticker title, the page, its notes, the next project. */
export function ProjectShell({ project, children, notes = true }: { project: Project; children: ReactNode; notes?: boolean }) {
  const art = stickerFor(project.slug);
  const next = nextProject(project.slug);
  const nextArt = stickerFor(next.slug);
  return (
    <main className="page pp">
      <BackButton />
      <h1 className="pp-title">
        {art ? (
          <>
            <span className="sr-only">{project.title}</span>
            <Sticker art={art} className="sticker--title" />
          </>
        ) : (
          project.title
        )}
      </h1>
      {children}
      {notes && <Notes project={project} />}
      <section className="pp-next" aria-label="Next project">
        <h2 className="pp-label">Next project</h2>
        <NextSticker key={next.slug} href={`/work/${next.slug}`}>
          {nextArt ? (
            <>
              <span className="sr-only">{next.title}</span>
              <Sticker art={nextArt} size={1.32} className="sticker--next" />
            </>
          ) : (
            <span className="pp-next-text">{next.title}</span>
          )}
        </NextSticker>
      </section>
      <Footer />
    </main>
  );
}

export function Intro({ headline, text }: { headline: string; text: string }) {
  return (
    <ScrollReveal className="pp-wrap pp-intro">
      <h2 className="pp-headline">{headline}</h2>
      <p className="pp-text">{splitText(text).lead}</p>
    </ScrollReveal>
  );
}

const length = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;

export function Film({ v, caption = true, priority }: { v: ProjectVideoEntry; caption?: boolean; priority?: boolean }) {
  return (
    <figure className="pp-film">
      <FilmFrame
        title={v.title}
        ratio={filmRatio(v)}
        youtubeId={hasYouTube(v) ? v.youtubeId : undefined}
        localVideo={v.localVideo}
        previewVideo={v.previewVideo}
        pending={v.pending}
        priority={priority}
      />
      {caption && (
        <figcaption>
          <h3>{v.title}</h3>
          {v.durationSec ? <span>{length(v.durationSec)}</span> : null}
          {v.description && <p>{v.description}</p>}
        </figcaption>
      )}
    </figure>
  );
}

/** Films after the first: tall ones up to three in a row, wide ones in pairs, an odd one out on its own row first. */
export function Films({ videos, priority }: { videos: ProjectVideoEntry[]; priority?: boolean }) {
  const tall = videos.filter((v) => filmRatio(v) < 0.95);
  const wide = videos.filter((v) => filmRatio(v) >= 0.95);
  const rows: ProjectVideoEntry[][] = [];
  if (wide.length % 2) rows.push([wide[0]]);
  for (let i = wide.length % 2; i < wide.length; i += 2) rows.push(wide.slice(i, i + 2));
  const tallRows: ProjectVideoEntry[][] = [];
  for (let i = 0; i < tall.length; i += 3) tallRows.push(tall.slice(i, i + 3));
  return (
    <>
      {[...rows, ...tallRows].map((row) => {
        const small = filmRatio(row[0]) < 1.2;
        return (
          <ScrollReveal key={row[0].title} className={`pp-wrap pp-films${small ? " pp-films--small" : ""}`}>
            {row.map((v) => (
              <Film key={v.title} v={v} priority={priority} />
            ))}
          </ScrollReveal>
        );
      })}
    </>
  );
}

/** Pictures in rows of equal height, on a quiet band. */
export function Shots({ title, images, alt, fill }: { title?: string; images: Shot[]; alt: string; fill?: number | number[] }) {
  let n = 0;
  return (
    <section className={`pp-shots pp-band${images.length > 9 ? " pp-long" : ""}`} aria-label={title ?? alt}>
      <div className="pp-wrap">
        {title && <h2 className="pp-label">{title}</h2>}
        {rowsOf(images, fill).map((row) => {
          const wide = row.reduce((s, i) => s + shotRatio(i), 0);
          return (
            <ScrollReveal key={row[0].path} className="pp-row">
              {row.map((img) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={img.path}
                  src={img.path}
                  alt={`${alt} ${++n}`}
                  width={img.width}
                  height={img.height}
                  loading="lazy"
                  decoding="async"
                  className={shotRatio(img) > 1.2 ? "is-wide" : undefined}
                  style={{ flex: `${(shotRatio(img) / Math.max(wide, wide < 1.4 ? 1.9 : 0)).toFixed(4)} 1 0`, aspectRatio: shotRatio(img).toFixed(4) }}
                />
              ))}
            </ScrollReveal>
          );
        })}
      </div>
    </section>
  );
}

const CREDIT_ORDER = ["Client", "Year", "Location", "Roles", "Website", "Camera", "Cameras", "Lens", "Lenses", "Post"];

export function Notes({ project }: { project: Project }) {
  const { rest } = splitText(project.description);
  const credits = Object.entries({
    ...(project.client ? { Client: project.client } : {}),
    ...(project.year ? { Year: project.year } : {}),
    ...(project.location ? { Location: project.location } : {}),
    ...project.credits,
  }).sort(([a], [b]) => (CREDIT_ORDER.indexOf(a) + 99) % 99 - (CREDIT_ORDER.indexOf(b) + 99) % 99);
  return (
    <ScrollReveal className="pp-wrap">
      <section className={rest.length ? "pp-notes" : "pp-notes pp-notes--credits"} aria-label="Notes and credits">
        {rest.length > 0 && (
          <div className="pp-work">
            <h2 className="pp-label">The work</h2>
            {rest.map((t) => (
              <p className="pp-text" key={t}>
                {t}
              </p>
            ))}
          </div>
        )}
        <div className="pp-side">
          <dl className="pp-credits">
            {project.agency && (
              <div>
                <dt className="pp-label">Agency</dt>
                <dd>
                  <Link href={`/work/${project.agency.slug}`}>{agencyLine(project.agency)}</Link>
                </dd>
              </div>
            )}
            {credits.map(([k, v]) => (
              <div key={k}>
                <dt className="pp-label">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          {project.links?.map((l) => (
            <a key={l.url} className="project-link glass-btn glass" href={l.url} target="_blank" rel="noopener noreferrer">
              {l.label}
            </a>
          ))}
        </div>
      </section>
    </ScrollReveal>
  );
}
