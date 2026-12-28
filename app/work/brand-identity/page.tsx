import { notFound } from "next/navigation";
import AgencyCard from "@/components/AgencyCard";
import { getHubEntries, getProject } from "@/lib/projects";
import { headlineFor } from "@/lib/project-page";
import { pageMeta } from "@/lib/seo";
import { Intro, ProjectShell } from "@/components/project/parts";

const SLUG = "brand-identity";
const INTRO =
  "Identity work for four projects: Halatia, an eau de parfum, and The Outfiters, a Vietnamese streetwear project, both started with friends and never launched; B1NBAGS, a clothing label in Hong Kong; and the Volcan'Archik student campaign, made with teammates. Logo, palette, type and the first visuals for each.";

export const metadata = pageMeta({
  title: "Brand Identity — Halatia, The Outfiters, B1NBAGS, Volcan'Archik | Remi Karlin",
  description:
    "Brand identity and art direction case studies by Remi Karlin: Halatia Paris eau de parfum, The Outfiters, the B1NBAGS clothing brand and the Volcan'Archik campaign.",
  path: `/work/${SLUG}`,
});

export default function BrandIdentityHub() {
  const project = getProject(SLUG);
  if (!project) notFound();

  return (
    <ProjectShell project={project} notes={false}>
      <Intro headline={headlineFor(project)} text={INTRO} />
      <section className="pp-wrap pp-hub" aria-label="Brands">
        {/* every project reached through this hub, in projects.json order */}
        {getHubEntries(SLUG).map((e) => (
          <AgencyCard key={e.href} p={e.project} title={e.title} href={e.href} detail />
        ))}
      </section>
    </ProjectShell>
  );
}
