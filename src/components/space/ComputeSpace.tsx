import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import type { Finish } from "@/components/pod/finishes";
import type { FocusRef } from "./focus";
import type { SpaceDevice } from "./SpaceCanvas";
import type { WindowId } from "./windows";

const SpaceCanvas = lazy(() => import("./SpaceCanvas"));

function webglAvailable() {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

class Boundary extends Component<{ fallback: ReactNode; children: ReactNode }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

/** What shows before the scene loads, or instead of it with no WebGL. */
function StillSpace() {
  return (
    <div className="absolute inset-0 overflow-hidden bg-void" aria-hidden>
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-[radial-gradient(ellipse_at_50%_100%,rgba(47,107,255,0.22),transparent_65%)]" />
      <div className="absolute left-1/2 top-[18%] h-[46%] w-[38%] -translate-x-1/2 bg-[radial-gradient(ellipse_at_50%_100%,rgba(91,140,255,0.28),transparent_70%)] [clip-path:polygon(44%_100%,56%_100%,100%_0,0_0)]" />
    </div>
  );
}

/**
 * The compute space: the device, the light it throws, and the SpatialOS
 * session that fills the room above it.
 *
 * `fixed` pins it behind the whole page, so sections scroll over a space that
 * stays put and only the camera moves. Otherwise it fills its parent and stops
 * drawing while off screen.
 *
 * It is a concept render of the interaction model, not of a measured optical
 * result.
 */
export function ComputeSpace({
  device,
  windows,
  focus,
  owner,
  finish,
  fixed = false,
  className = "",
}: {
  device: SpaceDevice;
  windows: WindowId[];
  focus: FocusRef;
  owner?: string | undefined;
  finish?: Finish | undefined;
  fixed?: boolean;
  className?: string;
}) {
  const frame = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<"idle" | "live" | "still">("idle");
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(query.matches);
    setMode(webglAvailable() ? "live" : "still");
  }, []);

  // Contained scenes stop drawing when scrolled away; fixed ones never leave.
  useEffect(() => {
    if (fixed || !frame.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(Boolean(entry?.isIntersecting)),
      {
        rootMargin: "200px 0px",
      },
    );
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, [fixed]);

  // Pause when the tab is hidden.
  useEffect(() => {
    const onVis = () => setVisible(document.visibilityState === "visible");
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const still = <StillSpace />;

  return (
    <div
      ref={frame}
      className={`${fixed ? "fixed inset-0 -z-0" : "relative h-full w-full"} pointer-events-none overflow-hidden bg-void ${className}`}
      aria-hidden
    >
      {mode === "live" ? (
        <Boundary fallback={still}>
          <Suspense fallback={still}>
            <SpaceCanvas
              device={device}
              windows={windows}
              focus={focus}
              owner={owner ?? ""}
              finish={finish ?? "void"}
              reducedMotion={reduced}
              active={visible}
              shift={fixed}
            />
          </Suspense>
        </Boundary>
      ) : (
        still
      )}
      {/* Keep text over the scene readable. */}
      {fixed && (
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(90deg,rgba(9,9,11,0.82)_0%,rgba(9,9,11,0.35)_42%,rgba(9,9,11,0)_70%)]" />
      )}
    </div>
  );
}
