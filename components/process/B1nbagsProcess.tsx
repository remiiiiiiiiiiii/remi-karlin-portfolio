import ScrollReveal from "@/components/ScrollReveal";
import { Shots } from "@/components/project/parts";
import { shot } from "@/lib/project-page";
import processImages from "@/data/b1nbags-process-images.json";

const brandImages = ["/images/b1nbags/banner.webp", "/images/b1nbags/instagram-grid.webp"];

/** B1NBAGS creative process: slides + brand assets, near the foot of /work/b1nbags. */
export default function B1nbagsProcess() {
  return (
    <section id="process" className="pp-process">
      <ScrollReveal className="pp-wrap pp-intro">
        <h2 className="pp-headline pp-headline--small">Creative process</h2>
        <p className="pp-text">
          The creative and production process behind B1NBAGS — a Hong Kong clothing brand started in 2023 with patterns drawn from scans of old Hong Kong dollar bills. Physically, designs are brought into Photoshop as bitmap exports and converted to .tif files, and screen-printed by hand with water-based paint onto reworked vintage jeans, jackets, hoodies and t-shirts. On the visual side, photography is shot on a Lumix S5II with film-emulating colour profiles in Lightroom C. Video colour grading was developed over two years of research in DaVinci Resolve, mixing film emulation plug-ins to build a consistent vintage, textured look. In 2025 the brand restarted with a sharper focus on communicating the creative lifestyle over the product itself. It is on pause for now.
        </p>
      </ScrollReveal>
      <Shots images={processImages.map(shot)} alt="B1NBAGS process" fill={1.7} />
      <Shots title="Brand assets" images={brandImages.map(shot)} alt="B1NBAGS brand" fill={3} />
    </section>
  );
}
