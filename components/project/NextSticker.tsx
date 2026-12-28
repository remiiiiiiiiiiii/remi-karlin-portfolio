"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, type MouseEvent, type ReactNode } from "react";

type Doc = Document & { startViewTransition?: (run: () => Promise<void>) => { ready: Promise<void>; finished: Promise<void> } };

let arrived: (() => void) | null = null;

/** Link round the next project's sticker. Where the browser can, the sticker moves up to become the next page's title. */
export default function NextSticker({ href, children }: { href: string; children: ReactNode }) {
  const router = useRouter();

  // the next page is on screen once this link has gone
  useLayoutEffect(() => () => {
    arrived?.();
    arrived = null;
  }, []);

  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    const doc = document as Doc;
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (!doc.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    e.preventDefault();
    // the name moves from this page's title to the sticker that was clicked; the next title carries it by default
    const name = (el: Element | null | undefined, v: string) => el && ((el as HTMLElement).style.viewTransitionName = v);
    name(document.querySelector(".sticker--title"), "none");
    name(e.currentTarget.querySelector(".sticker"), "project-sticker");
    const flight = doc.startViewTransition(
      () =>
        new Promise<void>((done) => {
          arrived = () => {
            document.querySelector<HTMLElement>("main:last-of-type .sticker--title")?.style.setProperty("animation", "none"); // it has already landed
            done();
          };
          window.setTimeout(done, 1500); // a slow page: stop holding the picture
          router.push(href);
        })
    );
    // skipped, in a hidden tab for example: the page still changes
    flight.ready.catch(() => {});
    flight.finished.catch(() => {});
  };

  return (
    <Link href={href} className="pp-next-link" onClick={go}>
      {children}
    </Link>
  );
}
