"use client";

import { forwardRef, useRef, type KeyboardEvent } from "react";
import { ShuffleIcon } from "../icons";

export type Group = "colour" | "subject" | "place";

const GROUPS: { id: Group; label: string }[] = [
  { id: "colour", label: "Colour" },
  { id: "subject", label: "Subject" },
  { id: "place", label: "Place" },
];

type Props = { group: Group; onGroup: (g: Group) => void; onShuffle: () => void };

const GroupBar = forwardRef<HTMLDivElement, Props>(function GroupBar({ group, onGroup, onShuffle }, ref) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const at = GROUPS.findIndex((g) => g.id === group);

  const keys = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = (at + step + GROUPS.length) % GROUPS.length;
    onGroup(GROUPS[next].id);
    buttons.current[next]?.focus();
  };

  return (
    <div className="pm-groups pm-glass" ref={ref}>
      <div className="pm-segments" role="radiogroup" aria-label="Group photos by" onKeyDown={keys}>
        <span className="pm-glider" style={{ transform: `translateX(${at * 100}%)` }} aria-hidden="true" />
        {GROUPS.map((g, i) => (
          <button
            key={g.id}
            ref={(el) => {
              buttons.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={g.id === group}
            tabIndex={g.id === group ? 0 : -1}
            onClick={() => onGroup(g.id)}
          >
            {g.label}
          </button>
        ))}
      </div>
      <span className="pm-rule" aria-hidden="true" />
      <button type="button" className="pm-icon-btn pm-shuffle" aria-label="Shuffle photos" onClick={onShuffle}>
        <ShuffleIcon />
        <span className="pm-tip" aria-hidden="true">
          Shuffle
        </span>
      </button>
    </div>
  );
});

export default GroupBar;
