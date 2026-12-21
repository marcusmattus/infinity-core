import type { CSSProperties, ReactNode } from "react";

/*
 * The fixed stage behind /how-it-works: a near-black room, a desk, the
 * HoloDock throwing a blue cone of light upward. The stage never scrolls;
 * only the camera and what is inside the light change with the chapter.
 * Everything here is a concept render drawn in SVG, labelled as such.
 *
 * Desktop: full-bleed behind the page, device right of centre.
 * Mobile: pinned to the top half; it slides away for the funnel.
 */

type Camera = { scale: number; x: number; y: number };

// Per chapter: zoom and pan of the scene, in % of the scene box.
const CAMERAS: Camera[] = [
  { scale: 1, x: 0, y: 0 }, // hero
  { scale: 1.45, x: 0, y: -14 }, // power: close on the dock
  { scale: 1.15, x: 0, y: -4 }, // depth
  { scale: 1.05, x: 2, y: 2 }, // anchors
  { scale: 1, x: 0, y: 4 }, // windows
  { scale: 1.12, x: -2, y: 6 }, // agent
  { scale: 0.82, x: 0, y: 0 }, // the whole space
  { scale: 0.82, x: 0, y: 0 }, // funnel
];

function Layer({ on, children, delay = 0 }: { on: boolean; children: ReactNode; delay?: number }) {
  return (
    <g
      style={{
        opacity: on ? 1 : 0,
        transition: `opacity 700ms ease ${on ? delay : 0}ms`,
      }}
    >
      {children}
    </g>
  );
}

export function JourneyStage({ chapter, funnel }: { chapter: number; funnel: boolean }) {
  const cam = CAMERAS[Math.min(chapter, CAMERAS.length - 1)] ?? CAMERAS[0]!;
  const live = chapter >= 1;
  // The pulled-back view shows everything at once; the funnel shows only the dock.
  const whole = chapter === 6;

  const camera: CSSProperties = {
    transform: `translate(${cam.x}%, ${cam.y}%) scale(${cam.scale})`,
    transition: "transform 1100ms cubic-bezier(0.22, 1, 0.36, 1)",
    transformOrigin: "50% 70%",
  };

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 top-0 z-20 h-[50svh] overflow-hidden bg-void transition-[transform,opacity] duration-700 lg:z-0 lg:h-svh ${
        funnel ? "max-lg:-translate-y-full lg:opacity-40" : ""
      }`}
    >
      {/* Room light. */}
      <div className="absolute inset-0 bg-[radial-gradient(60%_55%_at_64%_62%,#141a2b_0%,#0b0b0e_55%,var(--color-void)_100%)] max-lg:bg-[radial-gradient(80%_70%_at_50%_70%,#141a2b_0%,#0b0b0e_55%,var(--color-void)_100%)]" />
      <div className="blueprint-fade absolute inset-0 opacity-30" />

      {/* The scene: centred on the device. */}
      <div className="absolute top-1/2 left-1/2 aspect-[8/7] h-[118%] -translate-x-1/2 -translate-y-1/2 lg:left-[67%] lg:h-[86%]">
        <div className="h-full w-full" style={camera}>
          <svg viewBox="0 0 800 700" className="h-full w-full overflow-visible">
            <defs>
              <linearGradient id="st-cone" x1="0" y1="1" x2="0" y2="0">
                <stop offset="0" stopColor="var(--color-blue-light)" stopOpacity="0.55" />
                <stop offset="0.55" stopColor="var(--color-blue)" stopOpacity="0.16" />
                <stop offset="1" stopColor="var(--color-blue)" stopOpacity="0" />
              </linearGradient>
              <radialGradient id="st-desk" cx="0.5" cy="0.35" r="0.7">
                <stop offset="0" stopColor="#1b1b22" />
                <stop offset="1" stopColor="#0b0b0e" />
              </radialGradient>
              <radialGradient id="st-pool" cx="0.5" cy="0.5" r="0.5">
                <stop offset="0" stopColor="var(--color-blue-light)" stopOpacity="0.35" />
                <stop offset="1" stopColor="var(--color-blue-light)" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="st-body" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#2a2a31" />
                <stop offset="1" stopColor="#101014" />
              </linearGradient>
              <filter id="st-glow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="5" />
              </filter>
              <clipPath id="st-desk-clip">
                <ellipse cx="400" cy="590" rx="380" ry="92" />
              </clipPath>
            </defs>

            {/* Wall line and desk. */}
            <line
              x1="-400"
              y1="470"
              x2="1200"
              y2="470"
              stroke="var(--color-graphite)"
              strokeWidth="1"
            />
            <ellipse
              cx="400"
              cy="590"
              rx="380"
              ry="92"
              fill="url(#st-desk)"
              stroke="var(--color-graphite)"
            />
            <g clipPath="url(#st-desk-clip)" stroke="#1d1d24" strokeWidth="1">
              {Array.from({ length: 13 }, (_, i) => (
                <line
                  key={`v${i}`}
                  x1={400 + (i - 6) * 26}
                  y1={498}
                  x2={400 + (i - 6) * 120}
                  y2={700}
                />
              ))}
              {Array.from({ length: 6 }, (_, i) => (
                <line
                  key={`h${i}`}
                  x1={0}
                  y1={520 + i * i * 5 + i * 10}
                  x2={800}
                  y2={520 + i * i * 5 + i * 10}
                />
              ))}
            </g>

            {/* Depth: a point cloud across the desk and two hands, with a sweep. */}
            <Layer on={chapter === 2 || whole}>
              <g opacity={whole ? 0.35 : 1}>
                {Array.from({ length: 9 }, (_, row) =>
                  Array.from({ length: 22 }, (_, col) => {
                    const t = row / 8;
                    const x = 400 + (col - 10.5) * (14 + t * 22);
                    const y = 515 + row * (8 + row * 1.6);
                    // Only the points that land on the desk.
                    if (((x - 400) / 372) ** 2 + ((y - 590) / 88) ** 2 > 1) return null;
                    return (
                      <circle
                        key={`${row}-${col}`}
                        cx={x}
                        cy={y}
                        r={1.3 + t}
                        fill="var(--color-blue-light)"
                        opacity={0.25 + t * 0.5}
                      />
                    );
                  }),
                )}
                {[
                  [250, 470],
                  [555, 462],
                ].map(([hx, hy]) => (
                  <g key={hx} fill="var(--color-blue-light)">
                    {Array.from({ length: 5 }, (_, f) =>
                      Array.from({ length: 4 }, (_, k) => (
                        <circle
                          key={`${f}-${k}`}
                          cx={(hx ?? 0) + (f - 2) * 9}
                          cy={(hy ?? 0) - k * 11 - (f === 2 ? 6 : f === 0 ? -8 : 0)}
                          r={1.6}
                          opacity={0.8}
                        />
                      )),
                    )}
                    {Array.from({ length: 12 }, (_, k) => (
                      <circle
                        key={`p${k}`}
                        cx={(hx ?? 0) + ((k % 4) - 1.5) * 10}
                        cy={(hy ?? 0) + 8 + Math.floor(k / 4) * 9}
                        r={1.6}
                        opacity={0.6}
                      />
                    ))}
                  </g>
                ))}
                {chapter === 2 && (
                  <rect
                    x="0"
                    y="440"
                    width="800"
                    height="3"
                    fill="var(--color-blue-light)"
                    opacity="0.7"
                    filter="url(#st-glow)"
                  >
                    <animate
                      attributeName="y"
                      values="430;660;430"
                      dur="4.5s"
                      repeatCount="indefinite"
                    />
                  </rect>
                )}
              </g>
            </Layer>

            {/* The light cone. Idle on the hero, open once a phone is docked. */}
            <g
              style={{
                transformOrigin: "400px 548px",
                transform: `scaleY(${live ? 1 : 0.55})`,
                opacity: live ? 1 : 0.45,
                transition: "transform 900ms cubic-bezier(0.22,1,0.36,1), opacity 900ms ease",
              }}
            >
              <polygon points="372,548 428,548 690,90 110,90" fill="url(#st-cone)" />
              <ellipse cx="400" cy="560" rx="170" ry="30" fill="url(#st-pool)" />
            </g>

            {/* Anchors: pins on the desk and wall, one window snapped to a pin. */}
            <Layer on={chapter === 3 || whole}>
              {[
                [210, 560],
                [600, 548],
                [180, 330],
                [530, 364],
              ].map(([px, py], i) => (
                <g
                  key={i}
                  style={{
                    animation:
                      chapter === 3
                        ? `j-pin-drop 700ms cubic-bezier(0.22,1,0.36,1) ${i * 140}ms both`
                        : undefined,
                  }}
                >
                  <ellipse
                    cx={px}
                    cy={(py ?? 0) + 2}
                    rx="9"
                    ry="3"
                    fill="var(--color-blue-light)"
                    opacity="0.35"
                  />
                  <line
                    x1={px}
                    y1={py}
                    x2={px}
                    y2={(py ?? 0) - 26}
                    stroke="var(--color-blue-light)"
                    strokeWidth="2"
                  />
                  <circle
                    cx={px}
                    cy={(py ?? 0) - 30}
                    r="6"
                    fill="var(--color-void)"
                    stroke="var(--color-blue-light)"
                    strokeWidth="2"
                  />
                </g>
              ))}
              {chapter === 3 && (
                <g transform="translate(-110 50)">
                  <g
                    style={{ animation: "j-pin-drop 800ms cubic-bezier(0.22,1,0.36,1) 700ms both" }}
                  >
                    <rect
                      x="560"
                      y="170"
                      width="160"
                      height="100"
                      rx="12"
                      fill="#131317"
                      fillOpacity="0.85"
                      stroke="var(--color-blue-light)"
                    />
                    <rect
                      x="574"
                      y="186"
                      width="70"
                      height="6"
                      rx="3"
                      fill="var(--color-mist)"
                      opacity="0.8"
                    />
                    <rect
                      x="574"
                      y="202"
                      width="120"
                      height="4"
                      rx="2"
                      fill="var(--color-ash)"
                      opacity="0.5"
                    />
                    <rect
                      x="574"
                      y="214"
                      width="96"
                      height="4"
                      rx="2"
                      fill="var(--color-ash)"
                      opacity="0.5"
                    />
                    <line
                      x1="640"
                      y1="270"
                      x2="640"
                      y2="276"
                      stroke="var(--color-blue-light)"
                      strokeDasharray="2 3"
                    />
                  </g>
                </g>
              )}
            </Layer>

            {/* Windows at eye level around the device. */}
            <Layer on={chapter === 4 || whole}>
              <Window x={130} y={200} w={170} h={130} title="Calendar" tilt={8}>
                {Array.from({ length: 4 }, (_, r) =>
                  Array.from({ length: 6 }, (_, c) => (
                    <rect
                      key={`${r}-${c}`}
                      x={142 + c * 25}
                      y={232 + r * 22}
                      width="20"
                      height="16"
                      rx="3"
                      fill={r === 1 && c === 3 ? "var(--color-blue)" : "#1e1e25"}
                    />
                  )),
                )}
              </Window>
              <Window x={300} y={120} w={200} h={150} title="editor.ts">
                {[110, 70, 130, 90, 60, 120].map((w, i) => (
                  <rect
                    key={i}
                    x={316 + (i % 3 === 1 ? 14 : 0)}
                    y={158 + i * 16}
                    width={w}
                    height="5"
                    rx="2.5"
                    fill={i === 2 ? "var(--color-blue-light)" : "var(--color-ash)"}
                    opacity={i === 2 ? 0.9 : 0.5}
                  />
                ))}
              </Window>
              <Window x={500} y={200} w={170} h={130} title="Dashboard" tilt={-8}>
                {[40, 70, 52, 88, 64, 96].map((h, i) => (
                  <rect
                    key={i}
                    x={516 + i * 24}
                    y={318 - h * 0.85}
                    width="16"
                    height={h * 0.85}
                    rx="3"
                    fill="var(--color-blue-light)"
                    opacity={0.35 + i * 0.1}
                  />
                ))}
              </Window>
            </Layer>

            {/* Nova's proposal: gold, because it is the agent. */}
            <Layer on={chapter === 5}>
              <g>
                <rect
                  x="250"
                  y="150"
                  width="300"
                  height="200"
                  rx="18"
                  fill="#131317"
                  fillOpacity="0.92"
                  stroke="var(--color-gold)"
                />
                <circle cx="278" cy="180" r="8" fill="var(--color-gold)" />
                <text
                  x="294"
                  y="184"
                  fill="var(--color-gold)"
                  fontSize="11"
                  fontFamily="var(--font-mono)"
                  letterSpacing="2"
                >
                  NOVA · PROPOSAL
                </text>
                <text
                  x="270"
                  y="214"
                  fill="var(--color-white)"
                  fontSize="16"
                  fontWeight="600"
                  fontFamily="var(--font-display)"
                >
                  Move stand-up to 10:30
                </text>
                <text
                  x="270"
                  y="238"
                  fill="var(--color-ash)"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                >
                  WILL CALL
                </text>
                <text
                  x="270"
                  y="256"
                  fill="var(--color-mist)"
                  fontSize="11"
                  fontFamily="var(--font-mono)"
                >
                  calendar.update_event
                </text>
                <text
                  x="270"
                  y="272"
                  fill="var(--color-mist)"
                  fontSize="11"
                  fontFamily="var(--font-mono)"
                >
                  team_chat.post_message
                </text>
                <rect x="270" y="296" width="120" height="34" rx="17" fill="var(--color-gold)" />
                <text
                  x="330"
                  y="318"
                  textAnchor="middle"
                  fill="var(--color-void)"
                  fontSize="13"
                  fontWeight="600"
                  fontFamily="var(--font-display)"
                >
                  Approve
                </text>
                <rect
                  x="400"
                  y="296"
                  width="130"
                  height="34"
                  rx="17"
                  fill="none"
                  stroke="var(--color-graphite)"
                />
                <text
                  x="465"
                  y="318"
                  textAnchor="middle"
                  fill="var(--color-white)"
                  fontSize="13"
                  fontWeight="600"
                  fontFamily="var(--font-display)"
                >
                  Decline
                </text>
              </g>
            </Layer>

            {/* The phone, docked over USB-C from chapter 1 on. */}
            <g
              style={{
                transform: live ? "none" : "translateY(-90px)",
                opacity: live ? 1 : 0,
                transition: "transform 900ms cubic-bezier(0.22,1,0.36,1), opacity 600ms ease",
              }}
            >
              <rect
                x="372"
                y="448"
                width="56"
                height="104"
                rx="10"
                fill="#0e0e12"
                stroke="#3a3a42"
                strokeWidth="1.5"
              />
              <rect x="377" y="456" width="46" height="88" rx="6" fill="#151b2e" />
              <circle
                cx="400"
                cy="500"
                r="9"
                fill="none"
                stroke="var(--color-blue-light)"
                strokeWidth="1.5"
                opacity="0.8"
              />
            </g>

            {/* The HoloDock. */}
            <g>
              <path
                d="M330 548 v18 a70 15 0 0 0 140 0 v-18 Z"
                fill="url(#st-body)"
                stroke="#3a3a42"
              />
              <ellipse cx="400" cy="548" rx="70" ry="15" fill="#18181d" stroke="#3a3a42" />
              <ellipse cx="400" cy="548" rx="44" ry="9" fill="#0c0c10" />
              <ellipse
                cx="400"
                cy="566"
                rx="70"
                ry="15"
                fill="none"
                stroke="var(--color-blue-light)"
                strokeWidth="2"
                style={{ opacity: live ? 1 : 0.15, transition: "opacity 700ms ease" }}
              />
              {live && (
                <ellipse
                  cx="400"
                  cy="566"
                  rx="70"
                  ry="15"
                  fill="none"
                  stroke="var(--color-blue-light)"
                  strokeWidth="6"
                  filter="url(#st-glow)"
                  opacity="0.7"
                />
              )}
            </g>
          </svg>
        </div>
      </div>

      {/* Mobile: soften the bottom edge where cards slide beneath. */}
      <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-b from-transparent to-void lg:hidden" />
      <p className="label-mono absolute right-5 bottom-4 text-ash/70 lg:right-48 lg:bottom-6">
        Concept render
      </p>
    </div>
  );
}

function Window({
  x,
  y,
  w,
  h,
  title,
  tilt = 0,
  children,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  tilt?: number;
  children: ReactNode;
}) {
  return (
    <g transform={tilt ? `rotate(${tilt * 0.35} ${x + w / 2} ${y + h / 2})` : undefined}>
      <rect
        x={x}
        y={y}
        width={w}
        height={h * 0.85}
        rx="12"
        fill="#131317"
        fillOpacity="0.82"
        stroke="var(--color-blue-light)"
        strokeOpacity="0.7"
      />
      <text
        x={x + 14}
        y={y + 22}
        fill="var(--color-ash)"
        fontSize="10"
        fontFamily="var(--font-mono)"
        letterSpacing="1.5"
      >
        {title.toUpperCase()}
      </text>
      {children}
    </g>
  );
}
