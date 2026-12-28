"use client";

import { forwardRef, useState, type KeyboardEvent, type PointerEvent } from "react";

/** Hue 0..360, saturation and brightness 0..1. */
export type Hsv = { h: number; s: number; v: number };

export function hsvToHex({ h, s, v }: Hsv): string {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    const c = v - v * s * Math.max(0, Math.min(k, 4 - k, 1));
    return Math.round(c * 255)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(5)}${f(3)}${f(1)}`;
}

function hexToHsv(hex: string, keepHue: number): Hsv {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const d = max - Math.min(r, g, b);
  let h = keepHue;
  if (d) {
    h = max === r ? (g - b) / d : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max ? d / max : 0, v: max };
}

/** "#abc", "abc", "#aabbcc" or "aabbcc" to "#aabbcc", else null. */
function parseHex(text: string, short: boolean): string | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(text.trim());
  if (!m || (m[1].length === 3 && !short)) return null;
  return `#${m[1].length === 3 ? m[1].replace(/./g, "$&$&") : m[1]}`.toLowerCase();
}

const clamp = (v: number, hi = 1) => Math.min(hi, Math.max(0, v));
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

/** Pointer handlers that report the position inside the element, 0..1, on press and on every move. */
function drag(report: (x: number, y: number) => void) {
  const at = (e: PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    report(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height));
  };
  return {
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (e.button) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      at(e);
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) at(e);
    },
  };
}

type Props = {
  hsv: Hsv;
  picked: boolean;
  open: boolean;
  onPick: (hsv: Hsv) => void;
  onClear: () => void;
};

const ColourPicker = forwardRef<HTMLDivElement, Props>(function ColourPicker({ hsv, picked, open, onPick, onClear }, ref) {
  const [draft, setDraft] = useState<string | null>(null);
  const hex = hsvToHex(hsv);
  const pure = hsvToHex({ h: hsv.h, s: 1, v: 1 });
  const percent = (v: number) => Math.round(v * 100);

  const squareKeys = (e: KeyboardEvent) => {
    const d = ARROWS[e.key];
    if (!d) return;
    e.preventDefault();
    const step = e.shiftKey ? 0.1 : 0.02;
    onPick({ h: hsv.h, s: clamp(hsv.s + d[0] * step), v: clamp(hsv.v + d[1] * step) });
  };
  const hueKeys = (e: KeyboardEvent) => {
    const step = e.shiftKey ? 20 : 4;
    const d = ARROWS[e.key];
    let h: number;
    if (d) h = clamp(hsv.h + (d[0] || d[1]) * step, 360);
    else if (e.key === "Home") h = 0;
    else if (e.key === "End") h = 360;
    else return;
    e.preventDefault();
    onPick({ ...hsv, h });
  };
  const commit = () => {
    const full = draft === null ? null : parseHex(draft, true);
    if (full) onPick(hexToHsv(full, hsv.h));
    setDraft(null);
  };

  return (
    <div id="pm-picker" ref={ref} className="pm-panel pm-glass" data-open={open} role="group" aria-label="Colour picker">
      <div
        className="pm-square"
        style={{ backgroundColor: pure }}
        role="slider"
        tabIndex={0}
        aria-label="Saturation and brightness"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent(hsv.s)}
        aria-valuetext={`Saturation ${percent(hsv.s)}%, brightness ${percent(hsv.v)}%`}
        onKeyDown={squareKeys}
        {...drag((x, y) => onPick({ h: hsv.h, s: x, v: 1 - y }))}
      >
        <span className="pm-thumb" style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%`, background: hex }} />
      </div>
      <div
        className="pm-hue"
        role="slider"
        tabIndex={0}
        aria-label="Hue"
        aria-valuemin={0}
        aria-valuemax={360}
        aria-valuenow={Math.round(hsv.h)}
        onKeyDown={hueKeys}
        {...drag((x) => onPick({ ...hsv, h: x * 360 }))}
      >
        <span className="pm-thumb" style={{ left: `${(hsv.h / 360) * 100}%`, background: pure }} />
      </div>
      <div className="pm-row">
        <label className="pm-hex">
          <span className="pm-swatch" style={{ background: hex }} />
          <input
            aria-label="Hex colour"
            value={draft ?? hex}
            maxLength={7}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => {
              setDraft(e.target.value);
              const full = parseHex(e.target.value, false);
              if (full) onPick(hexToHsv(full, hsv.h));
            }}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
            }}
          />
        </label>
        <button type="button" className="pm-text-btn" onClick={onClear} disabled={!picked}>
          Clear colour
        </button>
      </div>
    </div>
  );
});

export default ColourPicker;
