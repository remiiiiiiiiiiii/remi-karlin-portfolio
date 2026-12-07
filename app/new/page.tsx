import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { getNewProjects, agencyLine, type ProjectVideoEntry } from "@/lib/projects";
import { pageMeta } from "@/lib/seo";
import Footer from "@/components/Footer";
import ProjectVideo from "@/components/ProjectVideo";
import ScrollReveal from "@/components/ScrollReveal";
import ImageGallery from "@/components/ImageGallery";

export const metadata: Metadata = pageMeta({
  title: "New",
  description: "Recent work by Remi Karlin.",
  path: "/new",
});

function videoKey(v: ProjectVideoEntry, i: number) {
  return `${v.title}-${i}`;
}

export default function NewPage() {
  const items = getNewProjects();

  return (
    <main className="page project-page">
      <header className="page-header" style={{ paddingBottom: 32 }}>
        <div className="page-eyebrow">Recent work</div>
        <h1 className="page-title">New</h1>
      </header>

      {items.length === 0 && (
        <section className="project-section">
          <p className="project-section-body">Nothing new right now.</p>
        </section>
      )}

      {items.map((project, pi) => {
        const agency = project.agency;
        // The label above already shows the tag, so this line is only location and year.
        const meta = [project.location, project.year].filter(Boolean).join(" · ");
        return (
          <section key={project.slug} className="project-section" aria-label={project.title}>
            <div className="project-section-label">{agency ? `${agency.name} · ${project.tag}` : project.tag}</div>
            <h2 className="project-section-title">
              <Link href={`/work/${project.slug}`}>{project.title}</Link>
            </h2>
            {meta && (
              <div className="page-subtitle" style={{ marginTop: 0, marginBottom: 24 }}>
                {meta}
              </div>
            )}
            <p className="project-section-body">{project.description}</p>

            {project.videos.length > 0 && (
              <div style={{ marginTop: 40 }}>
                {project.videos.map((v, i) => (
                  <ScrollReveal key={videoKey(v, i)} delay={i * 100} className="project-additional-video">
                    <h3 className="project-additional-video-title">{v.title}</h3>
                    <ProjectVideo
                      youtubeId={v.youtubeId}
                      localVideo={v.localVideo}
                      previewVideo={v.previewVideo}
                      title={v.title}
                      aspect={v.aspect}
                      pending={v.pending}
                      priority={pi === 0 && i === 0}
                    />
                    {v.description && (
                      <div className="project-additional-video-caption">{v.description}</div>
                    )}
                  </ScrollReveal>
                ))}
              </div>
            )}

            {/* Same galleries as the project page (photos, posters) */}
            {(project.galleries ?? [])
              .filter((g) => g.images.length > 0)
              .map((g, gi) => (
                <div key={`${g.title}-${gi}`} style={{ marginTop: 40 }}>
                  <ScrollReveal>
                    <div className="project-section-label">{g.title}</div>
                    <ImageGallery images={g.images} alt={`${project.title}, ${g.title}`} />
                  </ScrollReveal>
                </div>
              ))}

            <div style={{ marginTop: 40 }}>
            <ScrollReveal className="project-credits">
              <dl>
                {agency && (
                  <>
                    <dt>Agency</dt>
                    <dd>
                      <Link href={`/work/${agency.slug}`}>{agencyLine(agency)}</Link>
                    </dd>
                  </>
                )}
                {project.client && !("Client" in project.credits) && (
                  <>
                    <dt>Client</dt>
                    <dd>{project.client}</dd>
                  </>
                )}
                {Object.entries(project.credits).map(([k, v]) => (
                  <React.Fragment key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </React.Fragment>
                ))}
              </dl>
            </ScrollReveal>
            </div>
          </section>
        );
      })}

      <Footer />
    </main>
  );
}
