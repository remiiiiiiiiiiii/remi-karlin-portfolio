import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found", robots: { index: false, follow: true } };

export default function NotFound() {
  return (
    <main>
      <h1>Page not found</h1>
      <p>This page does not exist or has moved.</p>
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/">Go to the front page</a>
    </main>
  );
}
