/** @type {import('next').NextConfig} */
const assetCache = [
  { key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" },
];

const nextConfig = {
  reactStrictMode: true,
  async redirects() {
    // Addresses of the site before the redesign of December 2026. The ones that are not permanent can become so once the new site has settled.
    const to = (source, destination, permanent = false) => ({ source, destination, permanent });
    return [
      to("/video-work", "/video"),
      to("/other-work", "/art-direction"),
      to("/new", "/"),
      to("/work", "/"),
      to("/work/photography", "/photography"),
      to("/work/amsterdam", "/work/travel"),
      to("/work/vietnam", "/work/travel"),
      // taken off on 29 December 2026 (site-src/work.json, "off")
      ...["hago-race", "poker-chips", "megan-sterling", "fanyan-site", "central-pattana"].map((id) => to(`/work/${id}`, "/development")),
      to("/work/photo-map", "/photography"),
      to("/work/brand-identity", "/art-direction"),
      to("/work/b1nbags-process", "/work/b1nbags", true),
      to("/work/ruinarktefact-process", "/work/ruinarktefact", true),
      to("/opengraph-image", "/og.jpg"),
    ];
  },
  async headers() {
    return [
      { source: "/videos/:path*", headers: assetCache },
      { source: "/images/:path*", headers: assetCache },
      { source: "/fonts/:path*", headers: assetCache },
      // pictures, films and map data of the site. Its code is checked for a new version on every visit.
      { source: "/site/:dir(b|g|m|map|p|s|v)/:path*.:ext(jpg|webp|svg|mp4|json)", headers: assetCache },
      { source: "/site/nohemi.ttf", headers: assetCache },
    ];
  },
};

export default nextConfig;
