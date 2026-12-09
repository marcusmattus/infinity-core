import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

const W = 320;
const H = 200;

type Intent =
  | "look → target"
  | "pinch → grab"
  | "move → translate"
  | "twist → rotate"
  | "spread → scale"
  | "open hand → release";

/**
 * A stand-in for the Pod's gesture layer: drag the panel (pinch, move), turn
 * it (twist) and size it (two-hand spread). The mono line shows the intent the
 * tracking stack would emit. Keyboard: arrows move, [ ] rotate, + − scale.
 */
export function GestureDemo() {
  const [pos, setPos] = useState({ x: W / 2, y: H / 2 });
  const [angle, setAngle] = useState(0);
  const [scale, setScale] = useState(1);
  const [intent, setIntent] = useState<Intent>("look → target");
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const svg = useRef<SVGSVGElement | null>(null);

  const toLocal = (event: PointerEvent) => {
    const rect = svg.current!.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * W,
      y: ((event.clientY - rect.top) / rect.height) * H,
    };
  };
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  // Snap to the desk grid, as the Pod snaps to the desk surface.
  const snap = (v: number) => Math.round(v / 10) * 10;

  function onDown(event: PointerEvent<SVGGElement>) {
    const p = toLocal(event);
    drag.current = { dx: p.x - pos.x, dy: p.y - pos.y };
    (event.target as Element).setPointerCapture?.(event.pointerId);
    setIntent("pinch → grab");
  }
  function onMove(event: PointerEvent<SVGSVGElement>) {
    if (!drag.current) return;
    const p = toLocal(event);
    setPos({
      x: clamp(snap(p.x - drag.current.dx), 30, W - 30),
      y: clamp(snap(p.y - drag.current.dy), 30, H - 30),
    });
    setIntent("move → translate");
  }
  function onUp() {
    if (!drag.current) return;
    drag.current = null;
    setIntent("open hand → release");
  }
  function onKey(event: KeyboardEvent<SVGGElement>) {
    const step = 10;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (move) {
      const [dx, dy] = move;
      setPos((p) => ({ x: clamp(p.x + dx, 30, W - 30), y: clamp(p.y + dy, 30, H - 30) }));
      setIntent("move → translate");
    } else if (event.key === "[" || event.key === "]") {
      setAngle((a) => clamp(a + (event.key === "]" ? 15 : -15), -180, 180));
      setIntent("twist → rotate");
    } else if (event.key === "+" || event.key === "=" || event.key === "-") {
      setScale((s) => clamp(+(s + (event.key === "-" ? -0.1 : 0.1)).toFixed(2), 0.5, 1.8));
      setIntent("spread → scale");
    } else {
      return;
    }
    event.preventDefault();
  }

  return (
    <div className="rounded-[22px] border border-graphite bg-carbon p-5">
      <div className="flex items-center justify-between gap-4">
        <p className="label-mono text-ash">Try it · gesture → intent</p>
        <p className="font-mono text-xs text-blue-light" aria-live="polite">
          {intent}
        </p>
      </div>
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        className="mt-4 w-full touch-none select-none rounded-[14px] bg-void"
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
        role="application"
        aria-label="Gesture demo: a floating panel above the desk"
      >
        <defs>
          <pattern id="pod-grid" width="10" height="10" patternUnits="userSpaceOnUse">
            <path d="M10 0H0V10" fill="none" stroke="#26262C" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width={W} height={H} fill="url(#pod-grid)" />
        <g
          tabIndex={0}
          role="button"
          aria-label={`Panel. Arrow keys move it, [ and ] rotate it, + and − scale it. Rotation ${angle}°, scale ${scale.toFixed(1)}×.`}
          transform={`translate(${pos.x} ${pos.y}) rotate(${angle}) scale(${scale})`}
          onPointerDown={onDown}
          onFocus={() => setIntent("look → target")}
          onKeyDown={onKey}
          className="cursor-grab outline-none focus-visible:[&>rect:first-child]:stroke-blue-light"
        >
          <rect
            x={-40}
            y={-26}
            width={80}
            height={52}
            rx={8}
            fill="#131317"
            stroke="#5B8CFF"
            strokeWidth={1.5}
          />
          <rect x={-30} y={-16} width={36} height={4} rx={2} fill="#FAFAF7" />
          <rect x={-30} y={-6} width={56} height={3} rx={1.5} fill="#A3A3AB" />
          <rect x={-30} y={2} width={46} height={3} rx={1.5} fill="#A3A3AB" />
          <circle cx={26} cy={14} r={5} fill="#E8B84A" />
        </g>
      </svg>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="label-mono text-ash">Twist · rotate {angle}°</span>
          <input
            type="range"
            min={-180}
            max={180}
            step={5}
            value={angle}
            onChange={(e) => {
              setAngle(Number(e.target.value));
              setIntent("twist → rotate");
            }}
            className="mt-2 w-full accent-[#2F6BFF]"
          />
        </label>
        <label className="block">
          <span className="label-mono text-ash">Spread · scale {scale.toFixed(1)}×</span>
          <input
            type="range"
            min={0.5}
            max={1.8}
            step={0.1}
            value={scale}
            onChange={(e) => {
              setScale(Number(e.target.value));
              setIntent("spread → scale");
            }}
            className="mt-2 w-full accent-[#2F6BFF]"
          />
        </label>
      </div>
    </div>
  );
}
