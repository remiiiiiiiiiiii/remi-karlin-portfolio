"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import raw from "@/data/photo-map.json";
import { colourScores, combine, SHOWN, textScores, type SearchPhoto } from "@/lib/photo-search";
import ColourPicker, { hsvToHex, type Hsv } from "./ColourPicker";
import GroupBar, { type Group } from "./GroupBar";
import { ArrowLeftIcon, ArrowRightIcon } from "../icons";
import SearchBar from "./SearchBar";
import { useGalleryFilter } from "./useGalleryFilter";
import "./photo-map.css";

const photos = raw.photos as unknown as (SearchPhoto & { src: string })[];

// Keep in step with the media queries in photo-map.css.
const MAP_QUERY = "(min-width: 900px) and (hover: hover) and (pointer: fine)";

const SETTINGS = {
  seed: 1, size: 118, variety: 70, gap: 44, groupGap: 70, mess: 60, open: 56, lens: 1.7, reach: 380, pull: 100,
  glide: 0.9, delay: 0.03, hold: 70, zone: 64, follow: 18, wake: 50, fade: 45, tint: 0, glass: 80, glassSize: 56,
  glow: 30, soft: 25, edgeFade: 16, round: 3, lines: true, lineCount: 6, drift: 1500, edge: 44, menu: false,
  depth: 55, card: true, mix: true,
};

type MapApi = {
  resize(w: number, h: number): void;
  group(g: Group): void;
  match(scores: Float32Array | null): void;
  shuffle(): void;
  glass(elements: HTMLElement[]): void;
  destroy(): void;
};

declare global {
  interface Window {
    __photoMap?: MapApi;
  }
}

/** A warm coral to start from. Nothing is filtered until the picker is touched. */
const START: Hsv = { h: 12, s: 0.72, v: 0.86 };

export default function PhotoMap({ line, children }: { line: string; children: ReactNode }) {
  const [query, setQuery] = useState("");
  const [hsv, setHsv] = useState<Hsv>(START);
  const [picked, setPicked] = useState(false);
  const [open, setOpen] = useState(false);
  const [group, setGroup] = useState<Group>("colour");
  const [status, setStatus] = useState<"wait" | "ready" | "nogl">("wait");
  const [announce, setAnnounce] = useState("");
  const [keyed, setKeyed] = useState(false); // the arrow keys have been used, so the hint can go
  const keyAt = useRef(-1e9);

  const map = useRef<MapApi | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const empty = useRef<HTMLParagraphElement>(null);
  const gallery = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const ring = useRef<HTMLButtonElement>(null);

  const colour = picked ? hsvToHex(hsv) : null;
  const text = useMemo(() => textScores(photos, query), [query]);
  const tint = useMemo(() => (colour ? colourScores(photos, colour) : null), [colour]);
  const scores = useMemo(() => combine(text, tint), [text, tint]);
  const count = useMemo(() => (scores ? scores.reduce((n, v) => n + (v >= SHOWN ? 1 : 0), 0) : null), [scores]);
  const searching = scores !== null;
  const nothing =
    count === 0
      ? `No photos for '${query.trim()}'${tint && text?.some((v) => v >= SHOWN) ? " in this colour" : ""}`
      : null;

  /* ---------- the map: started only where it is shown ---------- */
  useEffect(() => {
    const host = stage.current;
    if (!host) return;
    const media = window.matchMedia(MAP_QUERY);
    let gone = false;
    let started = false;
    let observer: ResizeObserver | null = null;

    const start = async () => {
      if (started || !media.matches) return;
      started = true;
      try {
        const { createPhotoMap } = await import("./engine");
        if (gone) return;
        const canvas = document.createElement("canvas");
        canvas.className = "pm-canvas";
        canvas.tabIndex = 0;
        canvas.setAttribute("role", "application");
        canvas.setAttribute(
          "aria-label",
          "Map of photographs. Drag or scroll to move around, use the arrow keys to open one photo after another, Escape to close it.",
        );
        host.appendChild(canvas);
        // Pressing on the map must not leave a focus ring, even after the keyboard was last used.
        canvas.addEventListener("pointerdown", () => canvas.setAttribute("data-pointer", ""));
        canvas.addEventListener("blur", () => canvas.removeAttribute("data-pointer"));
        canvas.addEventListener("keydown", (e) => {
          if (!e.key.startsWith("Arrow") || e.metaKey || e.ctrlKey || e.altKey) return;
          keyAt.current = performance.now();
          // the photo that opens shows where the reader is, no ring needed
          canvas.setAttribute("data-pointer", "");
          setKeyed(true);
        }, true);
        const api = createPhotoMap(canvas, raw, { ...SETTINGS, seed: 1 + Math.floor(Math.random() * 1e6), group: "colour" }, {
          // Opened with the keyboard: say which photo it is. With the mouse there is nothing to announce.
          focus(i: number) {
            if (i >= 0 && performance.now() - keyAt.current < 300)
              setAnnounce([photos[i].alt, photos[i].at].filter(Boolean).join(" "));
          },
          fail() {
            setStatus("nogl");
          },
        }) as MapApi | null;
        if (!api) {
          canvas.remove();
          setStatus("nogl");
          return;
        }
        map.current = api;
        if (process.env.NODE_ENV === "development") window.__photoMap = api;
        observer = new ResizeObserver(() => {
          // Zero while the gallery face is showing.
          if (host.clientWidth) api.resize(host.clientWidth, host.clientHeight);
        });
        observer.observe(host);
        api.resize(host.clientWidth, host.clientHeight);
        setStatus("ready");
      } catch {
        if (!gone) setStatus("nogl");
      }
    };

    start();
    media.addEventListener("change", start);
    return () => {
      gone = true;
      media.removeEventListener("change", start);
      observer?.disconnect();
      map.current?.destroy();
      map.current = null;
      delete window.__photoMap;
      host.querySelector("canvas")?.remove();
    };
  }, []);

  // With no results every photo shrinks, including any that only half matched.
  useLayoutEffect(() => {
    if (status === "ready") map.current?.match(count === 0 ? new Float32Array(photos.length) : scores);
  }, [scores, count, status]);

  useEffect(() => {
    if (status === "ready") map.current?.group(group);
  }, [group, status]);

  /* ---------- where the canvas draws glass ---------- */
  // The engine follows each element's box every frame, so this only runs when the list itself changes.
  useLayoutEffect(() => {
    if (status !== "ready") return;
    const menu = document.querySelectorAll<HTMLElement>(".nav > .glass");
    const elements = [pill.current, open ? panel.current : null, bar.current, empty.current, ...Array.from(menu)];
    map.current?.glass(elements.filter((el): el is HTMLDivElement => el !== null));
  }, [status, open, nothing]);

  /* ---------- the gallery face ---------- */
  useGalleryFilter(gallery, photos, scores);

  // Results start at the top of the page, so bring the reader there when a search or the picker begins.
  useEffect(() => {
    if ((searching || open) && gallery.current?.offsetParent) document.getElementById("scrollRoot")?.scrollTo({ top: 0 });
  }, [searching, open]);

  /* ---------- keys, outside press, announcements ---------- */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
      // Arrow keys work straight away, without clicking the map first.
      const canvas = stage.current?.querySelector("canvas");
      if (canvas && e.key.startsWith("Arrow") && document.activeElement === document.body && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        canvas.focus({ preventScroll: true });
        canvas.dispatchEvent(new KeyboardEvent("keydown", { key: e.key, cancelable: true }));
        return;
      }
      const slash = e.key === "/" && !typing && !e.metaKey && !e.ctrlKey;
      if (!slash && !((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k")) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPress = (e: PointerEvent) => {
      if (e.target instanceof Node && !dock.current?.contains(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      if (panel.current?.contains(document.activeElement)) ring.current?.focus();
      setOpen(false);
    };
    document.addEventListener("pointerdown", onPress, true);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPress, true);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Spoken once the number settles, not on every pointer move.
  useEffect(() => {
    const id = window.setTimeout(
      () => setAnnounce(count === null ? "" : nothing ?? `${count} ${count === 1 ? "photo" : "photos"}`),
      500,
    );
    return () => window.clearTimeout(id);
  }, [count, nothing]);

  const pick = useCallback((next: Hsv) => {
    setHsv(next);
    setPicked(true);
  }, []);

  const root = ["pm-root", status === "nogl" && "pm-nogl", status === "ready" && "is-webgl", searching && "is-searching", open && "is-picking"]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={root}>
      <div className="pm-dock" ref={dock}>
        <div className="pm-dock-inner">
          <SearchBar
            ref={pill}
            query={query}
            onQuery={setQuery}
            colour={colour}
            onClearColour={() => {
              setPicked(false);
              input.current?.focus({ preventScroll: true });
            }}
            count={count}
            open={open}
            onToggle={() => setOpen((v) => !v)}
            inputRef={input}
            ringRef={ring}
          />
          <ColourPicker ref={panel} hsv={hsv} picked={picked} open={open} onPick={pick} onClear={() => setPicked(false)} />
        </div>
      </div>

      <div className="pm-stage" ref={stage}>
        <h1 className="pm-sr">Photography</h1>
        <p className="pm-sr">{line}</p>
      </div>
      {/* After a mouse click on a button the arrow keys go back to the map. A keyboard click has detail 0. */}
      <div
        className="pm-groups-dock"
        onClick={(e) => {
          const canvas = e.detail > 0 ? stage.current?.querySelector("canvas") : null;
          canvas?.setAttribute("data-pointer", "");
          canvas?.focus({ preventScroll: true });
        }}
      >
        <GroupBar ref={bar} group={group} onGroup={setGroup} onShuffle={() => map.current?.shuffle()} />
      </div>

      <p className="pm-keys" data-on={status === "ready" && !keyed} aria-hidden="true">
        <kbd>
          <ArrowLeftIcon />
        </kbd>
        <kbd>
          <ArrowRightIcon />
        </kbd>
        browse
      </p>

      {nothing && (
        <p className="pm-empty pm-glass" ref={empty} aria-hidden="true">
          {nothing}
        </p>
      )}
      <p className="pm-sr" aria-live="polite">
        {announce}
      </p>

      <div className="pm-gallery" ref={gallery}>
        {children}
      </div>
    </div>
  );
}
