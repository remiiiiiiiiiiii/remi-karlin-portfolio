"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * The bent edge of every `.glass` control (app/globals.css), as an SVG displacement filter the size of the control.
 * Only Chrome and Edge can put one behind an element, so it is added there, on computers; everywhere else the glass
 * is the same without the bend. The idea follows archisvaze/liquid-glass (MIT, github.com/archisvaze/liquid-glass).
 */
const NS = "http://www.w3.org/2000/svg";
const RIM = 13; // how far in from the edge the glass is curved, px
const PULL = 26; // the furthest it moves the picture, px

/** Red and green say how far each pixel looks sideways and down; 128 is "straight through". */
function bendMap(w: number, h: number, r: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (!g) return "";
  const img = g.createImageData(w, h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - w / 2;
      const py = y + 0.5 - h / 2;
      const qx = Math.abs(px) - (w / 2 - r);
      const qy = Math.abs(py) - (h / 2 - r);
      const ox = Math.max(qx, 0);
      const oy = Math.max(qy, 0);
      const len = Math.hypot(ox, oy);
      const inside = r - len - Math.min(Math.max(qx, qy), 0); // distance to the edge
      const t = Math.min(1, Math.max(0, 1 - inside / RIM));
      const bend = 1 - Math.sqrt(1 - t * t); // the profile of a round rim
      const nx = len ? ox / len : qx > qy ? 1 : 0;
      const ny = len ? oy / len : qx > qy ? 0 : 1;
      const i = (y * w + x) * 4;
      img.data[i] = 128 - Math.sign(px) * nx * bend * 127;
      img.data[i + 1] = 128 - Math.sign(py) * ny * bend * 127;
      img.data[i + 2] = 128;
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  return c.toDataURL();
}

const set = (el: Element, attrs: Record<string, string | number>) => {
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
};

function filterFor(w: number, h: number, r: number) {
  const id = `glass-${w}-${h}-${r}`;
  if (document.getElementById(id)) return id;
  let svg = document.getElementById("glass-filters");
  if (!svg) {
    svg = document.createElementNS(NS, "svg") as unknown as HTMLElement;
    set(svg, { id: "glass-filters", width: 0, height: 0, "aria-hidden": "true", style: "position:absolute" });
    document.body.appendChild(svg);
  }
  const make = (tag: string, attrs: Record<string, string | number>) => set(document.createElementNS(NS, tag), attrs);
  const filter = make("filter", { id, x: 0, y: 0, width: w, height: h, filterUnits: "userSpaceOnUse", primitiveUnits: "userSpaceOnUse", "color-interpolation-filters": "sRGB" });
  filter.append(
    make("feImage", { href: bendMap(w, h, r), x: 0, y: 0, width: w, height: h, preserveAspectRatio: "none", result: "map" }),
    make("feDisplacementMap", { in: "SourceGraphic", in2: "map", scale: PULL * 2, xChannelSelector: "R", yChannelSelector: "G" }),
  );
  svg.appendChild(filter);
  return id;
}

export default function GlassLayer() {
  const pathname = usePathname();

  useEffect(() => {
    const chromium = "userAgentData" in navigator;
    if (!chromium || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const watch = new ResizeObserver((entries) => {
      for (const { target } of entries) {
        const el = target as HTMLElement;
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        if (!w || !h) continue;
        const r = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, h / 2, w / 2);
        el.style.setProperty("--glass-bend", `url(#${filterFor(w, h, Math.round(r))})`);
        el.style.setProperty("--glass-blur", "5px");
      }
    });
    document.querySelectorAll<HTMLElement>(".glass").forEach((el) => watch.observe(el, { box: "border-box" }));
    return () => watch.disconnect();
  }, [pathname]);

  return null;
}
