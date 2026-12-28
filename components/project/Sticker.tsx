import type { CSSProperties } from "react";
import type { StickerArt } from "@/lib/project-page";

/**
 * A die-cut sticker whose bottom right corner lifts on hover. All of it is CSS (project-page.css): the front is cut
 * along a diagonal, and a copy mirrored across that line is the paper back of the lifted corner.
 */
export default function Sticker({ art, size = 1, className = "" }: { art: StickerArt; size?: number; className?: string }) {
  const ratio = art.width / art.height;
  const style = {
    "--k": (Math.sqrt(ratio) * size).toFixed(3), // same area for every shape
    "--ratio": ratio.toFixed(4),
    "--corner": art.corner,
    "--art": `url("${art.src}")`,
  } as CSSProperties;
  return (
    <span className={`sticker ${className}`} style={style} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="sticker-front" src={art.src} alt="" width={art.width} height={art.height} draggable={false} />
      <span className="sticker-fold">
        <span className="sticker-back" />
      </span>
    </span>
  );
}
