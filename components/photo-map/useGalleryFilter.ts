import { useLayoutEffect, useRef, type RefObject } from "react";
import { SHOWN } from "@/lib/photo-search";

/**
 * The gallery is server HTML, so searching it means marking the images that do not match.
 * They stay in the DOM; CSS hides them and merges what is left into one grid (see photo-map.css).
 */
export function useGalleryFilter(
  root: RefObject<HTMLElement>,
  photos: readonly { src: string }[],
  scores: Float32Array | null,
) {
  const images = useRef<[HTMLImageElement, number][] | null>(null);

  useLayoutEffect(() => {
    if (!root.current) return;
    if (!images.current) {
      const ids = new Map(photos.map((p, i) => [p.src, i]));
      images.current = Array.from(root.current.querySelectorAll<HTMLImageElement>(".pm-results img"), (img) => [
        img,
        ids.get(img.getAttribute("src") ?? "") ?? -1,
      ]);
    }
    for (const [img, id] of images.current) img.toggleAttribute("data-off", !!scores && !(scores[id] >= SHOWN));
  }, [root, photos, scores]);
}
