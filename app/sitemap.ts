import type { MetadataRoute } from "next";
import { paths } from "@/lib/site-page";
import { SITE_URL } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((p) => ({
    url: SITE_URL + p,
    changeFrequency: p.startsWith("/work/") ? "yearly" : "monthly",
    priority: p === "/" ? 1 : p.startsWith("/work/") ? 0.6 : 0.8,
  }));
}
