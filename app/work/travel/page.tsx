import Link from "next/link";
import { notFound } from "next/navigation";
import { getProject, projects } from "@/lib/projects";
import { headlineFor } from "@/lib/project-page";
import { SITE_URL, PERSON_ID, WEBSITE_ID, jsonLdScript, pageMeta } from "@/lib/seo";
import { Films, Intro, ProjectShell } from "@/components/project/parts";

const SLUG = "travel";
const hub = getProject(SLUG);

export const metadata = pageMeta({
  title: "Travel Films — Hong Kong to Colombia | Remi Karlin",
  description:
    hub?.description ??
    "Personal travel films shot between Hong Kong and Colombia, filmed on a Lumix S5II and a Sony a5100 and graded in DaVinci Resolve.",
  path: `/work/${SLUG}`,
});

export default function TravelHub() {
  if (!hub) notFound();

  // One section per destination, in projects.json order (hub itself and hidden ones excluded).
  const destinations = projects.filter(
    (p) => p.category === "travel" && !p.custom && !p.hidden && p.videos.length > 0
  );

  const pageUrl = `${SITE_URL}/work/${SLUG}`;
  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#page`,
    url: pageUrl,
    name: "Travel Films — Hong Kong to Colombia",
    description: hub.description,
    inLanguage: "en",
    isPartOf: { "@id": WEBSITE_ID },
    author: { "@id": PERSON_ID },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: destinations.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: p.title,
        url: `${SITE_URL}/work/${p.slug}`,
      })),
    },
  };

  return (
    <ProjectShell project={hub}>
      {jsonLdScript(collectionLd, "collection")}
      <Intro headline={headlineFor(hub)} text={hub.description} />
      {destinations.map((p, i) => (
        <section key={p.slug} className="pp-place" aria-labelledby={`travel-${p.slug}`}>
          <h2 className="pp-wrap pp-place-title" id={`travel-${p.slug}`}>
            <Link href={`/work/${p.slug}`}>{p.title}</Link>
          </h2>
          <Films videos={p.videos} priority={i === 0} />
        </section>
      ))}
    </ProjectShell>
  );
}
