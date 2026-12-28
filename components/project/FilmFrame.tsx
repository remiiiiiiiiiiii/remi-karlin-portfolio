"use client";

import { useEffect, useRef, useState } from "react";
import PreviewVideo from "@/components/PreviewVideo";
import { PlayIcon } from "@/components/icons";
import { posterPath } from "@/lib/posters";

type Props = {
  title: string;
  ratio: number;
  youtubeId?: string;
  localVideo?: string;
  previewVideo?: string;
  pending?: boolean;
  /** Top of the page: load its picture first. */
  priority?: boolean;
};

const STARTED = "film-started";

/**
 * Only one preview plays at a time: with two, Chrome drops the whole page from 60 or 120 frames a second to 30.
 * It is the film under the cursor, else the one nearest the middle of the screen.
 */
const onScreen = new Map<HTMLElement, (play: boolean) => void>();
let pointed: HTMLElement | null = null;
function choose() {
  const middle = window.innerHeight / 2;
  const away = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return Math.abs((r.top + r.bottom) / 2 - middle);
  };
  const pick =
    pointed && onScreen.has(pointed) ? pointed : [...onScreen.keys()].sort((a, b) => away(a) - away(b))[0];
  onScreen.forEach((play, el) => play(el === pick));
}

/**
 * One film. On a computer the short preview plays silently while it is on screen; "Watch film" puts the whole film,
 * with sound, in the same frame. On a phone nothing plays until it is tapped.
 */
export default function FilmFrame({ title, ratio, youtubeId, localVideo, previewVideo, pending = false, priority = false }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const player = useRef<HTMLIFrameElement & HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [film, setFilm] = useState(false);
  const canWatch = !pending && !!(youtubeId || localVideo);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const wide = window.matchMedia("(min-width: 769px)");
    let seen = false;
    const update = () => {
      if (seen && wide.matches) onScreen.set(el, setNear);
      else if (onScreen.delete(el)) setNear(false);
      choose();
    };
    const io = new IntersectionObserver(
      ([e]) => {
        seen = e.intersectionRatio >= 0.29;
        update();
      },
      { root: document.getElementById("scrollRoot"), threshold: [0.3, 0.5, 0.7, 0.85, 1] }
    );
    const point = (on: boolean) => () => {
      pointed = on ? el : null;
      if (on) choose(); // on the way out it keeps playing until the page moves
    };
    const enter = point(true);
    const leave = point(false);
    io.observe(el);
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    wide.addEventListener("change", update);
    return () => {
      io.disconnect();
      onScreen.delete(el);
      if (pointed === el) pointed = null;
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      wide.removeEventListener("change", update);
    };
  }, []);

  // one film with sound at a time: starting another puts this one back to its preview
  useEffect(() => {
    if (!film) return;
    player.current?.focus();
    window.dispatchEvent(new CustomEvent(STARTED, { detail: box.current }));
    const other = (e: Event) => (e as CustomEvent).detail !== box.current && setFilm(false);
    window.addEventListener(STARTED, other);
    return () => window.removeEventListener(STARTED, other);
  }, [film]);

  return (
    <div className="film" ref={box} style={{ aspectRatio: ratio.toFixed(4) }}>
      {film && youtubeId ? (
        <iframe
          ref={player}
          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&modestbranding=1&autoplay=1&playsinline=1`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : film ? (
        <video ref={player} src={localVideo} poster={previewVideo && posterPath(previewVideo)} controls autoPlay playsInline controlsList="nodownload" aria-label={title} />
      ) : (
        <>
          {previewVideo && <PreviewVideo src={previewVideo} playing={near} priority={priority} />}
          {canWatch ? (
            <button type="button" className="film-watch" onClick={() => setFilm(true)} aria-label={`Watch ${title}`}>
              <span className="film-pill glass">
                <PlayIcon />
                Watch film
              </span>
            </button>
          ) : (
            pending && <span className="film-pill film-soon glass">Full film coming soon</span>
          )}
        </>
      )}
    </div>
  );
}
