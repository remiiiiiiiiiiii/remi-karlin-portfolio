import type { Metadata, Viewport } from "next";
import "./plain.css";
import { SITE_NAME, SITE_URL, HOME_TITLE, HOME_DESCRIPTION } from "@/lib/seo";

// Only the privacy page and "Page not found" are Next pages. The portfolio itself is written by lib/site-page.ts.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: HOME_TITLE, template: "%s" },
  description: HOME_DESCRIPTION,
  applicationName: SITE_NAME,
};
export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <header className="top">
          {/* a plain link: the portfolio is outside Next's router */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/">Remi Karlin</a>
        </header>
        {children}
      </body>
    </html>
  );
}
