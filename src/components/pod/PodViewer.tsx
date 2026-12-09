import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import { PodImg } from "./PodImg";
import { FINISH_SPEC, type Finish } from "./finishes";

const PodCanvas = lazy(() => import("./PodCanvas"));

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

class CanvasBoundary extends Component<{ fallback: ReactNode; children: ReactNode }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/**
 * The 3D Pod. The three.js chunk loads only when the viewer nears the screen;
 * the product render stands in while it loads, on no-WebGL devices, if the
 * model fails, and for anyone who prefers reduced motion.
 */
export function PodViewer({ finish }: { finish: Finish }) {
  const frame = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<"idle" | "live" | "static">("idle");

  useEffect(() => {
    const node = frame.current;
    if (!node) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced || !webglAvailable() || typeof IntersectionObserver === "undefined") {
      setMode("static");
      return;
    }
    let warmed = false;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!warmed && entry.isIntersecting) {
            warmed = true;
            import("./PodCanvas").then((m) => m.preloadPod()).catch(() => {});
          }
          if (entry.isIntersecting && entry.intersectionRatio > 0.15) {
            setMode("live");
            observer.disconnect();
          }
        }
      },
      { rootMargin: "600px 0px", threshold: [0, 0.15] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const fallback = (
    <PodImg
      shot={`pod-product-${finish}`}
      alt={`HoloDock Pod in ${FINISH_SPEC[finish].name}, product render`}
      ratio={1}
      fit="contain"
      sizes="(min-width: 1024px) 640px, 100vw"
      className="h-full w-full bg-transparent"
    />
  );

  return (
    <div
      ref={frame}
      className="relative aspect-square w-full overflow-hidden rounded-[22px] border border-graphite bg-carbon"
    >
      {mode === "live" ? (
        <CanvasBoundary fallback={fallback}>
          <Suspense fallback={fallback}>
            <PodCanvas finish={finish} />
          </Suspense>
        </CanvasBoundary>
      ) : (
        fallback
      )}
      <p className="label-mono pointer-events-none absolute bottom-4 left-4 text-ash">
        {mode === "live" ? "Drag to orbit · scroll to zoom" : "Render"}
      </p>
    </div>
  );
}
