"use client";

import { forwardRef, useEffect, useState, type RefObject } from "react";
import { SearchIcon, XIcon } from "../icons";

// Each of these finds photos in data/photo-map.json (checked in scripts/photo-search.test.mjs).
export const EXAMPLES = ["Corfu", "Ilford HP5", "Venice", "yellow", "Peng Chau", "CineStill 400", "portraits", "Colombia"];

type Props = {
  query: string;
  onQuery: (q: string) => void;
  colour: string | null;
  onClearColour: () => void;
  count: number | null;
  open: boolean;
  onToggle: () => void;
  inputRef: RefObject<HTMLInputElement>;
  ringRef: RefObject<HTMLButtonElement>;
};

const SearchBar = forwardRef<HTMLDivElement, Props>(function SearchBar(
  { query, onQuery, colour, onClearColour, count, open, onToggle, inputRef, ringRef },
  ref,
) {
  const [example, setExample] = useState(0);
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (focused || query || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setExample((i) => (i + 1) % EXAMPLES.length), 3600);
    return () => window.clearInterval(id);
  }, [focused, query]);

  return (
    <div className="pm-pill pm-glass" ref={ref} role="search">
      <span className="pm-lead">
        <SearchIcon />
      </span>
      {colour && (
        <button type="button" className="pm-chip" onClick={onClearColour} aria-label={`Clear colour ${colour}`}>
          <span className="pm-swatch" style={{ background: colour }} />
          <XIcon />
        </button>
      )}
      <span className="pm-field">
        <input
          ref={inputRef}
          className="pm-input"
          type="text"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Search photos"
          aria-keyshortcuts="/ Meta+K Control+K"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
            if (e.key !== "Escape" || open) return;
            e.preventDefault();
            if (query) onQuery("");
            else e.currentTarget.blur();
          }}
        />
        {!query && (
          <span className="pm-hint" key={example} aria-hidden="true">
            Try &apos;{EXAMPLES[example]}&apos;
          </span>
        )}
      </span>
      {count !== null && (
        <span className="pm-count" aria-hidden="true">
          {count}
        </span>
      )}
      {query && (
        <button
          type="button"
          className="pm-icon-btn pm-clear"
          aria-label="Clear search"
          onClick={() => {
            onQuery("");
            inputRef.current?.focus();
          }}
        >
          <XIcon />
        </button>
      )}
      <button
        ref={ringRef}
        type="button"
        className="pm-icon-btn pm-ring-btn"
        aria-label="Search by colour"
        aria-expanded={open}
        aria-controls="pm-picker"
        onClick={onToggle}
      >
        <span className="pm-ring" aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} style={{ transform: `rotate(${i * 45}deg) translateY(-7.5px)`, background: `hsl(${i * 45} 85% 52%)` }} />
          ))}
        </span>
      </button>
    </div>
  );
});

export default SearchBar;
