import ScrollReveal from "@/components/ScrollReveal";
import { Shots } from "@/components/project/parts";
import { shot } from "@/lib/project-page";
import processImages from "@/data/ruinarktefact-process-images.json";

const campaignAssets = [
  "/images/ruinarktefact/mascot.webp",
  "/images/ruinarktefact/campaign-3d-no-bg.webp",
  "/images/ruinarktefact/campaign-3d.webp",
  "/images/ruinarktefact/campaign-vrk-no-bg.webp",
  "/images/ruinarktefact/campaign-vrk.webp",
  "/images/ruinarktefact/instagram-grid.webp",
];

/** Ruinarktefact creative process: slides + campaign assets, near the foot of /work/ruinarktefact. */
export default function RuinarktefactProcess() {
  return (
    <section id="process" className="pp-process">
      <ScrollReveal className="pp-wrap pp-intro">
        <h2 className="pp-headline pp-headline--small">Creative process</h2>
        <p className="pp-text">
          The creative process behind VOLCAN'ARCHIK, the BDE ESSEC 2024/25 campaign. The design work began with mascot concepting in Procreate, refined through Photoshop and Illustrator for vectorisation, then extended into 3D name designs built in Blender, Photoshop, and Adobe Firefly with Midjourney-generated backgrounds. The centrepiece was a 20-minute declaration short film — scripted, moodboarded shot-by-shot, filmed on a Sony FX3 with a 24-70 GM lens, graded in DaVinci Resolve with phantom LUTs, and finished in Premiere Pro and After Effects for 3D special effects. The campaign reached over 40,000 views across platforms. Teammates helped with sound design, mascot design, derushing and planning.
        </p>
      </ScrollReveal>
      <Shots images={processImages.map(shot)} alt="Ruinarktefact process" fill={1.7} />
      <Shots title="Campaign assets" images={campaignAssets.map(shot)} alt="Campaign asset" fill={4.4} />
    </section>
  );
}
