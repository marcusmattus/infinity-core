import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

/*
 * The gold journey line. It reads its own geometry from the page: every
 * element inside `wrap` marked `data-journey` is a point on the path —
 *
 *   data-journey="node"      a chapter node (12px), data-index = chapter
 *   data-journey="funnel"    a funnel node (20px), data-index = chapter
 *   data-journey="waypoint"  a bend with no node, used to route the line
 *   data-journey="end"       where the line finishes (the App Store badge)
 *
 * Where each point sits is decided by CSS (see `.journey` in styles.css), so
 * the line follows the responsive layout instead of a hard-coded curve, and
 * circles are drawn in real pixels, never stretched.
 *
 * The drawn length is scrubbed straight from scroll position: the leading tip
 * rides a fixed line across the viewport (55% down on desktop, 72% on mobile,
 * below the pinned stage), with the start and end eased so that at the top of
 * the page nothing is drawn and at the bottom everything is.
 */

type Kind = "node" | "funnel" | "waypoint" | "end";
type Point = { x: number; y: number; kind: Kind; index: number };
type Geometry = { d: string; width: number; height: number; points: Point[] };

const KINDS = new Set<Kind>(["node", "funnel", "waypoint", "end"]);

function buildPath(points: Point[]) {
  const first = points[0];
  if (!first) return "";
  let d = `M${first.x.toFixed(1)} ${first.y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1] as Point;
    const b = points[i] as Point;
    const dy = b.y - a.y;
    if (b.kind === "end") {
      // Run down the rail, then turn and flow into the badge from the side.
      d += ` C${a.x.toFixed(1)} ${(a.y + dy * 0.85).toFixed(1)} ${(a.x + (b.x - a.x) * 0.25).toFixed(1)} ${b.y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
    } else {
      // Vertical tangents at both ends: an S-curve between gutter columns.
      const my = a.y + dy / 2;
      d += ` C${a.x.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${my.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
    }
  }
  return d;
}

export function JourneyLine({
  wrap,
  onReach,
  onComplete,
}: {
  wrap: RefObject<HTMLElement | null>;
  /** Called with the highest chapter index the line has reached. */
  onReach: (index: number) => void;
  /** Called once each time the line arrives at the end. */
  onComplete?: (complete: boolean) => void;
}) {
  const [geo, setGeo] = useState<Geometry | null>(null);
  const pathRef = useRef<SVGPathElement | null>(null);
  const tipRef = useRef<SVGCircleElement | null>(null);
  const nodeRefs = useRef<Array<SVGCircleElement | null>>([]);
  const reachedRef = useRef(-1);
  const completeRef = useRef(false);
  const onReachRef = useRef(onReach);
  const onCompleteRef = useRef(onComplete);
  onReachRef.current = onReach;
  onCompleteRef.current = onComplete;

  // Measure every point relative to the wrapper.
  const measure = useCallback(() => {
    const root = wrap.current;
    if (!root) return;
    const box = root.getBoundingClientRect();
    const points: Point[] = [];
    root.querySelectorAll<HTMLElement>("[data-journey]").forEach((el) => {
      const kind = el.dataset["journey"] as Kind;
      if (!KINDS.has(kind) || el.offsetParent === null) return;
      const r = el.getBoundingClientRect();
      points.push({
        x: r.left + r.width / 2 - box.left,
        y: r.top + r.height / 2 - box.top,
        kind,
        index: Number(el.dataset["index"] ?? -1),
      });
    });
    points.sort((a, b) => a.y - b.y);
    setGeo({ d: buildPath(points), width: box.width, height: box.height, points });
  }, [wrap]);

  // A passive effect: the parent's ref is only attached after child layout effects.
  useEffect(() => {
    measure();
    const root = wrap.current;
    if (!root || typeof ResizeObserver === "undefined") return;
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    });
    ro.observe(root);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => {
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [measure, wrap]);

  // Scrub the stroke from scroll.
  useEffect(() => {
    const path = pathRef.current;
    const root = wrap.current;
    if (!geo || !path || !root || !geo.d) return;

    const total = path.getTotalLength();
    // Length → y lookup. The path only ever moves down, so y is monotonic.
    const step = 6;
    const count = Math.max(2, Math.ceil(total / step) + 1);
    const lens = new Float32Array(count);
    const ys = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const l = Math.min(total, i * step);
      lens[i] = l;
      ys[i] = path.getPointAtLength(l).y;
    }
    const lengthAtY = (y: number) => {
      if (y <= (ys[0] ?? 0)) return 0;
      if (y >= (ys[count - 1] ?? 0)) return total;
      let lo = 0;
      let hi = count - 1;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if ((ys[mid] ?? 0) < y) lo = mid;
        else hi = mid;
      }
      const y0 = ys[lo] ?? 0;
      const y1 = ys[hi] ?? 0;
      const t = y1 === y0 ? 0 : (y - y0) / (y1 - y0);
      return (lens[lo] ?? 0) + t * ((lens[hi] ?? 0) - (lens[lo] ?? 0));
    };

    const marks = geo.points
      .filter((p) => p.kind === "node" || p.kind === "funnel")
      .map((p) => ({ index: p.index, at: lengthAtY(p.y) }));
    const startY = geo.points[0]?.y ?? 0;
    const endY = geo.points[geo.points.length - 1]?.y ?? 0;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

    path.style.strokeDasharray = `${total}`;

    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const desktop = window.innerWidth >= 1024;
      const line = vh * (desktop ? 0.55 : 0.72);
      const scrollY = window.scrollY;
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const wrapTop = root.getBoundingClientRect().top + scrollY;

      // Where the tip should be, in wrapper coordinates.
      let target = scrollY + line - wrapTop;
      // Top of the page: nothing drawn yet, the tip sits on the first node.
      const lead = Math.max(0, line - (wrapTop + startY)) * (1 - Math.min(1, scrollY / vh));
      target = Math.max(startY, target - lead);
      // Bottom of the page: whatever is left is drawn by the last screen of scroll.
      const shortfall = endY - (maxScroll + line - wrapTop);
      if (shortfall > 0) {
        const remaining = maxScroll - scrollY;
        target += shortfall * (1 - Math.min(1, remaining / vh));
      }
      if (scrollY >= maxScroll - 2) target = Math.max(target, endY);

      const drawn = lengthAtY(target);
      path.style.strokeDashoffset = `${reduced ? 0 : total - drawn}`;

      const tip = tipRef.current;
      if (tip) {
        const show = !reduced && drawn > 1 && drawn < total - 1;
        tip.style.opacity = show ? "1" : "0";
        if (show) {
          const pt = path.getPointAtLength(drawn);
          tip.setAttribute("cx", pt.x.toFixed(1));
          tip.setAttribute("cy", pt.y.toFixed(1));
        }
      }

      let reached = 0;
      marks.forEach((m, i) => {
        const on = drawn >= m.at - 0.5;
        if (on) reached = Math.max(reached, m.index);
        const node = nodeRefs.current[i];
        if (node) node.dataset["on"] = String(on);
      });
      if (reached !== reachedRef.current) {
        reachedRef.current = reached;
        onReachRef.current(reached);
      }
      const complete = drawn >= total - 1;
      if (complete !== completeRef.current) {
        completeRef.current = complete;
        onCompleteRef.current?.(complete);
      }
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [geo, wrap]);

  if (!geo || !geo.d) return null;

  const first = geo.points[0];
  const nodes = geo.points.filter((p) => p.kind === "node" || p.kind === "funnel");

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute top-0 left-0 z-10 overflow-visible"
      width={geo.width}
      height={geo.height}
      viewBox={`0 0 ${geo.width} ${geo.height}`}
    >
      <defs>
        <filter id="journey-glow" x="-200%" y="-200%" width="500%" height="500%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Where the journey is going: a faint graphite guide. */}
      <path
        d={geo.d}
        fill="none"
        stroke="var(--color-graphite)"
        strokeWidth={2}
        strokeDasharray="4 6"
        strokeLinecap="round"
      />
      {/* Where it has been: solid gold. Dash values are set from scroll. */}
      <path
        ref={pathRef}
        d={geo.d}
        fill="none"
        stroke="var(--color-gold)"
        strokeWidth={2}
        strokeLinecap="round"
      />

      {first && (
        <circle
          cx={first.x}
          cy={first.y}
          r={6}
          fill="none"
          stroke="var(--color-gold)"
          strokeWidth={1.5}
          className="j-dot-pulse"
        />
      )}

      {nodes.map((n, i) => {
        const big = n.kind === "funnel";
        return (
          <circle
            key={`${n.index}-${n.kind}`}
            ref={(el) => {
              nodeRefs.current[i] = el;
            }}
            cx={n.x}
            cy={n.y}
            r={big ? 10 : 6}
            strokeWidth={2}
            data-on="false"
            className="fill-void stroke-graphite transition-[fill,stroke] duration-300 data-[on=true]:fill-gold data-[on=true]:stroke-gold"
          />
        );
      })}

      <circle
        ref={tipRef}
        r={4}
        fill="var(--color-gold-light)"
        filter="url(#journey-glow)"
        style={{ opacity: 0 }}
      />
    </svg>
  );
}
