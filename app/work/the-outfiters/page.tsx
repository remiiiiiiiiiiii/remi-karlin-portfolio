import { notFound } from "next/navigation";
import MilanoteEmbed from "@/components/MilanoteEmbed";
import SlideDeck from "@/components/SlideDeck";
import ScrollReveal from "@/components/ScrollReveal";
import brandImages from "@/data/outfiters-brand-images.json";
import { getProject } from "@/lib/projects";
import { headlineFor } from "@/lib/project-page";
import { pageMeta } from "@/lib/seo";
import { Intro, ProjectShell } from "@/components/project/parts";

export const metadata = pageMeta({
  title: "The Outfiters — Remi Karlin",
  description: "Art direction for The Outfiters, a project started with friends to bring Vietnamese streetwear to European buyers. It never took off. Brand board, logo system and mood board.",
  path: "/work/the-outfiters",
});

const MOODBOARD_URL = "https://app.milanote.com/1XfiCd1keSSa5d?p=iuDdY4z8Qcs";
// paste the src of Milanote's embed code here (Share → read-only link → Generate HTML embed code)
const MOODBOARD_EMBED = "https://app.milanote.com/1XfiCd1keSSa5d?p=iuDdY4z8Qcs";
// Whole-board picture shown first (the live frame opens on an empty corner at 100%). Refresh after editing the
// board: npm run moodboard -- "<read-only link>" public/images/the-outfiters/moodboard.webp
const MOODBOARD_SNAPSHOT = { src: "/images/the-outfiters/moodboard.webp", tiny: "/images/the-outfiters/moodboard-tiny.webp", width: 2400, height: 3076 };

export default function OutfitersPage() {
  const project = getProject("the-outfiters");
  if (!project) notFound();

  return (
    <ProjectShell project={project}>
      {brandImages.length > 0 && (
        <div className="pp-wrap pp-deck">
          <SlideDeck images={brandImages} alt="The Outfiters brand board" />
        </div>
      )}
      <Intro headline={headlineFor(project)} text={project.description} />
      <section className="pp-band pp-shots" aria-label="Mood board">
        <ScrollReveal className="pp-wrap">
          <h2 className="pp-label">Mood board</h2>
          <MilanoteEmbed src={MOODBOARD_EMBED} title="The Outfiters mood board" boardUrl={MOODBOARD_URL} snapshot={MOODBOARD_SNAPSHOT} />
        </ScrollReveal>
      </section>
    </ProjectShell>
  );
}
