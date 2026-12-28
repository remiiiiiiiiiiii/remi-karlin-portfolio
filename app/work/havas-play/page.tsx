import { notFound } from "next/navigation";
import AgencyCard from "@/components/AgencyCard";
import copy from "@/data/havas-copy.json";
import { getAgencyProjects, getProject, HAVAS_ALSO, HAVAS_ORDER } from "@/lib/projects";
import { headlineFor } from "@/lib/project-page";
import { pageMeta } from "@/lib/seo";
import { Intro, ProjectShell } from "@/components/project/parts";

const SLUG = copy.hub.slug;

export const metadata = pageMeta({
  title: "Havas Play — Editor & Art Director, Paris | Remi Karlin",
  description:
    "Internship at Havas Play, the sports and entertainment agency of Havas in Paris, January to June 2026: editing, art direction and some filming for sports and entertainment brands.",
  path: `/work/${SLUG}`,
});

export default function HavasPlayHub() {
  const project = getProject(SLUG);
  if (!project) notFound();
  // Every project made for Havas Play, in the order set in data/havas-copy.json, in two tiers:
  // the main clients (large cards), then the smaller "Also at Havas" section.
  const all = getAgencyProjects(SLUG, HAVAS_ORDER);
  const clients = all.filter((p) => !HAVAS_ALSO.has(p.slug));
  const also = all.filter((p) => HAVAS_ALSO.has(p.slug));

  return (
    <ProjectShell project={project}>
      <Intro headline={headlineFor(project)} text={project.description} />
      <section className="pp-wrap pp-hub" aria-label={copy.hub.mainLabel}>
        {clients.map((p) => (
          <AgencyCard key={p.slug} p={p} detail />
        ))}
      </section>
      {also.length > 0 && (
        <section className="pp-wrap pp-also" aria-label={copy.hub.alsoLabel}>
          <h2 className="pp-label">{copy.hub.alsoLabel}</h2>
          <div className="pp-hub pp-hub--small">
            {also.map((p) => (
              <AgencyCard key={p.slug} p={p} />
            ))}
          </div>
        </section>
      )}
    </ProjectShell>
  );
}
