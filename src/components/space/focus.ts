import { useEffect, useRef, type MutableRefObject } from "react";

/** What the camera is looking at in the compute space. */
export const FOCI = ["overview", "device", "depth", "anchors", "windows", "agent"] as const;
export type Focus = (typeof FOCI)[number];

export type FocusRef = MutableRefObject<Focus>;

export function isFocus(value: unknown): value is Focus {
  return typeof value === "string" && (FOCI as readonly string[]).includes(value);
}

/**
 * Point the scene at whichever `[data-focus]` section crosses the middle of
 * the viewport. The ref changes without a React render, so scrolling never
 * re-renders the page.
 */
export function useScrollFocus(initial: Focus = "overview"): FocusRef {
  const focus = useRef<Focus>(initial);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;
    const nodes = Array.from(document.querySelectorAll<HTMLElement>("[data-focus]"));
    if (nodes.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const next = (entry.target as HTMLElement).dataset["focus"];
          if (isFocus(next)) focus.current = next;
        }
      },
      // A thin band across the middle of the screen.
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 },
    );
    nodes.forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);

  return focus;
}
