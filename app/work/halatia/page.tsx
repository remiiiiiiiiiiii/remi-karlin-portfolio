import { notFound } from "next/navigation";
import images from "@/data/halatia-images.json";
import { getProject } from "@/lib/projects";
import { headlineFor, shot } from "@/lib/project-page";
import { pageMeta } from "@/lib/seo";
import { Intro, ProjectShell, Shots } from "@/components/project/parts";

export const metadata = pageMeta({
  title: "Halatia — Remi Karlin",
  description: "Brand identity for Halatia Paris, an eau de parfum started with friends that never reached production.",
  path: "/work/halatia",
});

export default function HalatiaPage() {
  const project = getProject("halatia");
  if (!project) notFound();
  const [cover, ...board] = images.map(shot);

  return (
    <ProjectShell project={project}>
      <div className="pp-wrap">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="pp-cover" src={cover.path} width={cover.width} height={cover.height} alt="Halatia brand board, cover" />
      </div>
      <Intro headline={headlineFor(project)} text={project.description} />
      <Shots title="Brand board" images={board} alt="Halatia brand board" fill={[3.4, 3.4, 3.4, 5.2]} />
    </ProjectShell>
  );
}
