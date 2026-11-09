import Footer from "@/components/Footer";
import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = {
  ...pageMeta({
    title: "Privacy policy, clipping-autopost",
    description:
      "Privacy policy for clipping-autopost, Remi Karlin's own tool for uploading videos to his own YouTube channel.",
    path: "/privacy",
  }),
  robots: { index: false, follow: true },
};

const p = { marginTop: "1.4em" } as const;
const h2 = {
  marginTop: "2.4em",
  fontWeight: 400,
  fontSize: 15,
  color: "var(--text)",
} as const;

export default function PrivacyPage() {
  return (
    <main className="page privacy-page">
      <header className="page-header" style={{ paddingBottom: 32 }}>
        <div className="page-eyebrow">Privacy</div>
        <h1 className="page-title">clipping-autopost</h1>
      </header>
      <section style={{ maxWidth: 780, margin: "0 auto", padding: "0 var(--pad-x) 96px" }}>
        <div style={{ fontWeight: 300, fontSize: 15, lineHeight: 1.8, color: "var(--text-2)" }}>
          <p>Last updated: 8 November 2026.</p>
          <p style={p}>
            clipping-autopost is a personal tool made and used by Remi Karlin. It is not a public
            service and nobody else can sign up to it.
          </p>

          <h2 style={h2}>What it accesses</h2>
          <p style={p}>
            The tool uses the YouTube Data API with two permissions: youtube.upload, to upload videos,
            and youtube.readonly, to read the videos and statistics of the channel. It only does this
            on Remi Karlin&apos;s own YouTube channel.
          </p>

          <h2 style={h2}>Where data is kept</h2>
          <p style={p}>
            The access tokens Google issues are stored in the Keychain of Remi Karlin&apos;s own Mac.
            They are not sent to any other server. The tool keeps no data about other people.
          </p>

          <h2 style={h2}>Sharing</h2>
          <p style={p}>No data is sold, rented or shared with anyone.</p>
          <p style={p}>
            The tool&apos;s use of information received from Google APIs follows the Google API
            Services User Data Policy, including the Limited Use requirements.
          </p>

          <h2 style={h2}>Removing access</h2>
          <p style={p}>
            Access can be removed at any time at myaccount.google.com/permissions, by removing
            clipping-autopost from the list of apps with access to the account.
          </p>

          <h2 style={h2}>Contact</h2>
          <p style={p}>remikarlin@gmail.com</p>
        </div>
      </section>
      <Footer />
    </main>
  );
}
