import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  Cable,
  Code2,
  Eye,
  Hand,
  KeyRound,
  Mic,
  Play,
  Radio,
  ShieldCheck,
  Smartphone,
  Wand2,
  Wifi,
  type LucideIcon,
} from "lucide-react";
import { Reveal } from "@/components/infinity/Reveal";
import { PhoneFrame } from "@/components/app/PhoneScreens";
import { StructureFlow } from "@/components/motion/StructureFlow";
import { NovaOrb } from "@/components/motion/NovaOrb";
import { PRODUCT_LINKS } from "@/lib/site";

function Eyebrow({
  index,
  label,
  tone = "gold",
}: {
  index: string;
  label: string;
  tone?: "gold" | "blue";
}) {
  return (
    <p className={`label-mono ${tone === "gold" ? "text-gold" : "text-blue-light"}`}>
      {index} — {label}
    </p>
  );
}

/* ------------------------------------------------------------------- hero */

export function DomeHero() {
  return (
    <section
      id="top"
      className="relative flex min-h-[720px] items-start overflow-hidden pt-36 sm:min-h-[100svh] sm:pt-44"
    >
      <StructureFlow />
      {/* Optional scrim: keeps the headline on clean darkness at any size. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[55%] bg-[linear-gradient(to_bottom,var(--color-void),transparent)]"
      />

      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-[linear-gradient(to_top,var(--color-void),transparent)]"
      />

      {/* Coordinate readouts at 47% height, hidden on small screens. */}
      <div
        aria-hidden
        className="label-mono pointer-events-none absolute inset-x-0 top-[47%] hidden justify-between px-10 text-[0.625rem] text-ash min-[820px]:flex"
      >
        <span className="space-y-1">
          <span className="block">R · 25.00 u</span>
          <span className="block">φ cap · 0.20–1.00</span>
        </span>
        <span className="space-y-1 text-right">
          <span className="block">ω y · 0.0008 rad/f</span>
          <span className="block">ω z · 0.0002 rad/f</span>
        </span>
      </div>

      <div className="shell-brand relative flex w-full flex-col items-center text-center">
        <p className="label-mono rounded-full border border-graphite bg-void/60 px-3.5 py-1.5 text-[0.625rem] text-ash">
          The human interface layer
        </p>
        <h1 className="display-tight mt-7 max-w-4xl text-[clamp(2.75rem,7vw,6.75rem)] tracking-[-0.035em]">
          The interface <span className="text-gold">leaves the screen.</span>
        </h1>
        <p className="mt-7 max-w-xl text-base leading-relaxed text-ash sm:text-[1.0625rem]">
          InfinityID Labs builds SpatialOS: the layer that connects people, AI agents and the spaces
          around them, from your phone, to HoloDock, to the city.
        </p>
        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <a
            href="#build"
            className="rounded-full bg-gold px-6 py-3.5 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
          >
            Start building
          </a>
          <a
            href={PRODUCT_LINKS.buyHolodock}
            className="rounded-full border border-graphite bg-void/50 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-ash"
          >
            Buy HoloDock
          </a>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------- nova */

const CREW: Array<{ name: string; role: string; line: string; tint: string; deep: string }> = [
  {
    name: "Nova",
    role: "Your assistant",
    line: "Hears you, plans the steps, asks before it acts.",
    tint: "#8FB0FF",
    deep: "#1B45C9",
  },
  {
    name: "Atlas",
    role: "Space & maps",
    line: "Knows where every surface and window sits.",
    tint: "#F6D98B",
    deep: "#B9852A",
  },
  {
    name: "Vega",
    role: "Builder",
    line: "Writes and places scenes through the Studio MCP tools.",
    tint: "#B7C9FF",
    deep: "#2F6BFF",
  },
  {
    name: "Lyra",
    role: "Wellbeing",
    line: "Keeps your health readings on your device, shared only on your say.",
    tint: "#FBE9BC",
    deep: "#E8B84A",
  },
  {
    name: "Echo",
    role: "Memory",
    line: "Remembers what you asked, forgets what you tell it to.",
    tint: "#FAFAF7",
    deep: "#A3A3AB",
  },
  {
    name: "Solar",
    role: "Phone voice",
    line: "The assistant in the InfinityOS app, in gold.",
    tint: "#F6D98B",
    deep: "#E8B84A",
  },
];

const TOOLS: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: Eye,
    title: "Sees the room",
    body: "Reads depth and anchors from the dock, so a request like “put it by the window” lands in the right place.",
  },
  {
    icon: Wand2,
    title: "Uses real tools",
    body: "Calls apps, devices and your own MCP servers through the InfinityID Gateway, one checked call at a time.",
  },
  {
    icon: ShieldCheck,
    title: "Asks first",
    body: "Every action is signed to you. Nova shows the plan and waits for a yes before anything changes.",
  },
];

/** A row you can drag on desktop and swipe on touch, with snap points. */
function useDragScroll() {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || !ref.current) return;
    drag.current = { x: event.clientX, left: ref.current.scrollLeft };
    ref.current.style.scrollSnapType = "none";
  };
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current || !ref.current) return;
    ref.current.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
  };
  const end = () => {
    drag.current = null;
    if (ref.current) ref.current.style.scrollSnapType = "";
  };
  return { ref, onPointerDown, onPointerMove, onPointerUp: end, onPointerLeave: end };
}

export function NovaSection() {
  const drag = useDragScroll();
  return (
    <section id="nova" className="relative overflow-hidden py-20 sm:py-28">
      <div className="shell-brand">
        <div className="flex flex-col items-center text-center">
          <Eyebrow index="02" label="Nova, agentic tools" tone="blue" />
          <NovaOrb className="mt-8 size-[280px] sm:size-[420px]" />
          <h2 className="display-tight mt-6 text-[clamp(2.5rem,6vw,5rem)] leading-[0.95] tracking-[-0.04em]">
            Ask like you <span className="text-blue-light">mean it.</span>
          </h2>
          <p className="mt-5 max-w-lg text-[1.0625rem] text-ash">
            Nova is the agent inside SpatialOS. Say what you want and it plans, uses the right
            tools, and shows you before it acts.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href="/devkit"
              className="rounded-full bg-white px-6 py-3.5 text-sm font-semibold text-void transition-colors hover:bg-mist"
            >
              Try Nova's tools in the Dev Kit
            </a>
            <a
              href="/mcp"
              className="inline-flex items-center gap-2 rounded-full border border-graphite px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-blue-light"
            >
              <span aria-hidden className="flex h-3.5 items-end gap-[2px]">
                {[0, 1, 2, 3].map((bar) => (
                  <span
                    key={bar}
                    className="w-[2px] origin-bottom animate-[wave_1.1s_ease-in-out_infinite] rounded-full bg-blue-light motion-reduce:animate-none"
                    style={{ height: "100%", animationDelay: `${bar * 0.15}s` }}
                  />
                ))}
              </span>
              How the tools connect
            </a>
          </div>
        </div>

        <Reveal className="mt-16 grid gap-3 sm:grid-cols-3" delay={60}>
          {TOOLS.map(({ icon: Icon, title, body }) => (
            <article key={title} className="rounded-[22px] border border-graphite bg-carbon p-6">
              <Icon className="size-5 text-blue-light" strokeWidth={1.5} />
              <h3 className="mt-5 text-base font-bold tracking-tight">{title}</h3>
              <p className="mt-2 text-[0.8125rem] leading-relaxed text-ash">{body}</p>
            </article>
          ))}
        </Reveal>
      </div>

      <div className="mt-14">
        <div className="shell-brand flex items-end justify-between">
          <p className="label-mono text-ash">The crew · Nova works with five specialist agents</p>
          <p className="label-mono hidden text-ash sm:block">Drag →</p>
        </div>
        <div
          {...drag}
          role="list"
          aria-label="Nova and the agent crew"
          className="mt-5 flex cursor-grab snap-x snap-mandatory gap-4 overflow-x-auto px-[max(1.25rem,calc((100vw-var(--shell-brand))/2+1.25rem))] pb-4 [mask-image:linear-gradient(to_right,transparent,#000_6%,#000_94%,transparent)] [scrollbar-width:none] active:cursor-grabbing"
        >
          {CREW.map((agent) => (
            <article
              key={agent.name}
              role="listitem"
              className="flex h-[320px] w-[240px] shrink-0 snap-start flex-col justify-between rounded-[22px] border border-graphite bg-carbon p-6 select-none"
            >
              <span
                aria-hidden
                className="size-20 rounded-full shadow-[0_0_40px_-6px_var(--glow)]"
                style={
                  {
                    background: `radial-gradient(circle at 35% 30%, #FAFAF7, ${agent.tint} 40%, ${agent.deep} 85%)`,
                    "--glow": agent.tint,
                  } as CSSProperties
                }
              />
              <div>
                <p className="label-mono text-[0.5625rem] text-ash">{agent.role}</p>
                <h3 className="mt-2 text-xl font-bold tracking-tight">{agent.name}</h3>
                <p className="mt-2 text-[0.8125rem] leading-relaxed text-ash">{agent.line}</p>
              </div>
              <span className="inline-flex items-center gap-2 text-[0.75rem] font-semibold text-blue-light">
                <Play className="size-3.5" strokeWidth={1.5} /> Voice coming with the app
              </span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ----------------------------------------------------- connect to InfinityOS */

const WAYS: Array<{ icon: LucideIcon; title: string; how: string; status: string }> = [
  {
    icon: Smartphone,
    title: "InfinityOS app",
    how: "Your phone is the hub: identity, permissions and your agents live here.",
    status: "iPhone first",
  },
  {
    icon: Cable,
    title: "HoloDock over USB-C",
    how: "Dock the phone. The phone keeps the compute; HoloDock adds the light field.",
    status: "First run",
  },
  {
    icon: Wifi,
    title: "Pod over Wi-Fi",
    how: "The standalone Pod pairs once from the app, then runs on its own.",
    status: "First run",
  },
  {
    icon: Radio,
    title: "Bluetooth pairing",
    how: "Tap to pair new devices and sensors in the room, with a code on both screens.",
    status: "Planned",
  },
  {
    icon: Mic,
    title: "Voice",
    how: "“Nova, …” from across the room. Push-to-talk on the phone when you want quiet.",
    status: "Planned",
  },
  {
    icon: Code2,
    title: "SDK and MCP",
    how: "Developers connect apps, agents and MCP servers through the Gateway.",
    status: "Preview",
  },
];

export function ConnectSection() {
  return (
    <section id="app" className="py-20 sm:py-24">
      <div className="shell-brand grid items-center gap-12 lg:grid-cols-[1.1fr_0.9fr]">
        <Reveal>
          <Eyebrow index="03" label="The app" />
          <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[2.75rem]">
            Six ways into <span className="text-gold">InfinityOS.</span>
          </h2>
          <p className="mt-5 max-w-md text-sm leading-relaxed text-ash">
            The InfinityOS app is where it starts. From there you connect hardware, rooms, your
            voice and your own code.
          </p>
          <ul className="mt-8 grid gap-3 sm:grid-cols-2">
            {WAYS.map(({ icon: Icon, title, how, status }) => (
              <li key={title} className="rounded-[18px] border border-graphite bg-carbon p-5">
                <div className="flex items-center justify-between">
                  <Icon className="size-5 text-gold" strokeWidth={1.5} />
                  <span className="label-mono text-[0.5625rem] text-ash">{status}</span>
                </div>
                <h3 className="mt-4 text-sm font-bold">{title}</h3>
                <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-ash">{how}</p>
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="/app"
              className="rounded-full bg-gold px-5 py-3 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
            >
              How the app works
            </a>
            <a
              href="#waitlist"
              className="rounded-full border border-graphite px-5 py-3 text-sm font-semibold text-white transition-colors hover:border-ash"
            >
              Get early access
            </a>
          </div>
          <p className="mt-5 text-xs text-ash">
            App screens are design mockups. InfinityOS is not in the app stores yet.
          </p>
        </Reveal>

        <Reveal className="relative flex items-end justify-center gap-5" delay={80}>
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-[10%] top-[15%] bottom-[5%] rounded-[50%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-gold-deep)_30%,transparent),transparent)] blur-2xl"
          />
          <PhoneFrame screen="pair" width={240} className="relative" />
          <PhoneFrame screen="voice" width={220} className="relative mb-10 hidden sm:block" />
        </Reveal>
      </div>
    </section>
  );
}

/* --------------------------------------------------------- scroll explainer */

type Chapter = {
  id: string;
  tag: string;
  title: string;
  body: string;
  points: string[];
  note?: string;
};

const CHAPTERS: Chapter[] = [
  {
    id: "room",
    tag: "01 · Your room",
    title: "It starts on your desk.",
    body: "SpatialOS maps the surfaces around you and gives every app and agent a place to stand. Nova works with what it can see.",
    points: [
      "Depth and anchors from HoloDock",
      "Windows placed where you look",
      "One identity, signed to you",
    ],
  },
  {
    id: "city",
    tag: "02 · Smart city plan",
    title: "Then the street, then the city.",
    body: "The same layer, scaled out: people, vehicles and infrastructure on one map, with agents that route, balance and report, and humans who approve.",
    points: [
      "Mobility: fleet and transit views on one live map",
      "Grid: load balancing with signed operator approvals",
      "Public space: wayfinding and accessibility layers",
    ],
    note: "Plan. City pilots are being scoped with partners; nothing here is deployed yet.",
  },
  {
    id: "health",
    tag: "03 · Healthcare plan",
    title: "A check-in that stays yours.",
    body: "A short scan at your desk: posture, breathing rhythm and how you're sleeping, turned into small, practical suggestions. Readings stay on your device unless you choose to share them.",
    points: [
      "Opt-in scan with HoloDock depth sensing",
      "On-device processing, shareable on your say",
      "Wellbeing products delivered and tracked end to end",
    ],
    note: "Concept. Not a medical device and not a diagnosis. Any clinical use will need regulatory approval first.",
  },
  {
    id: "build",
    tag: "04 · Build on it",
    title: "Every layer is open to build on.",
    body: "Docs, SDKs and the MCP Gateway are in preview today, so the room, the city and the clinic can all run your code.",
    points: ["SpatialOS docs", "SDK starters", "MCP Gateway and Dev Kit"],
  },
];

/** The sticky visual for each chapter, drawn in SVG so it scales cleanly. */
function ChapterArt({ id }: { id: string }) {
  if (id === "city") {
    return (
      <svg viewBox="0 0 400 300" className="h-full w-full">
        {Array.from({ length: 9 }).map((_, i) => (
          <line key={`v${i}`} x1={40 + i * 40} y1="30" x2={40 + i * 40} y2="270" stroke="#26262C" />
        ))}
        {Array.from({ length: 7 }).map((_, i) => (
          <line key={`h${i}`} x1="40" y1={30 + i * 40} x2="360" y2={30 + i * 40} stroke="#26262C" />
        ))}
        <path d="M40 230 H160 V110 H280 V70 H360" fill="none" stroke="#5B8CFF" strokeWidth="2" />
        <path
          d="M80 270 V190 H240 V150 H360"
          fill="none"
          stroke="#A3A3AB"
          strokeWidth="1.5"
          strokeDasharray="4 6"
        />
        {[
          [160, 110],
          [280, 70],
          [240, 150],
          [80, 190],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <circle cx={x} cy={y} r="10" fill="#5B8CFF" opacity="0.18" />
            <circle cx={x} cy={y} r="4" fill="#8FB0FF" />
          </g>
        ))}
        <circle cx="200" cy="230" r="6" fill="#E8B84A" />
        <text x="212" y="234" fill="#A3A3AB" fontSize="10" fontFamily="JetBrains Mono, monospace">
          you
        </text>
      </svg>
    );
  }
  if (id === "health") {
    return (
      <svg viewBox="0 0 400 300" className="h-full w-full">
        <ellipse cx="200" cy="70" rx="26" ry="30" fill="none" stroke="#D9D9DE" strokeWidth="1.5" />
        <path
          d="M200 100 C150 110 140 160 150 220 M200 100 C250 110 260 160 250 220 M150 220 H250 M200 100 V270"
          fill="none"
          stroke="#D9D9DE"
          strokeWidth="1.5"
        />
        <rect x="120" y="40" width="160" height="2" fill="#5B8CFF" className="scan-line" />
        {[
          ["Posture", "aligned", 300, 90],
          ["Breathing", "14 / min", 300, 150],
          ["Sleep", "7 h 10", 300, 210],
        ].map(([label, value, x, y]) => (
          <g key={label as string}>
            <text
              x={x as number}
              y={y as number}
              fill="#A3A3AB"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              {label}
            </text>
            <text
              x={x as number}
              y={(y as number) + 16}
              fill="#FAFAF7"
              fontSize="13"
              fontFamily="JetBrains Mono, monospace"
            >
              {value}
            </text>
          </g>
        ))}
        <text x="40" y="285" fill="#A3A3AB" fontSize="9" fontFamily="JetBrains Mono, monospace">
          sample readings · on-device
        </text>
      </svg>
    );
  }
  if (id === "build") {
    return (
      <div className="flex h-full w-full items-center justify-center p-6">
        <pre className="w-full overflow-hidden rounded-[18px] border border-graphite bg-void p-5 font-mono text-[0.75rem] leading-relaxed text-mist">
          <code>{`await nova.tools.call("scene.add_node", {
  kind: "panel",
  at: [0.2, 0.35, -0.4],
  label: "Grid load · Zone 4",
});
// → waits for your yes`}</code>
        </pre>
      </div>
    );
  }
  return (
    <svg viewBox="0 0 400 300" className="h-full w-full">
      <path
        d="M60 230 L200 270 L340 230 L200 190 Z"
        fill="none"
        stroke="#26262C"
        strokeWidth="1.5"
      />
      <rect
        x="110"
        y="90"
        width="80"
        height="60"
        rx="8"
        fill="none"
        stroke="#5B8CFF"
        strokeWidth="1.5"
      />
      <rect
        x="215"
        y="70"
        width="90"
        height="70"
        rx="8"
        fill="none"
        stroke="#D9D9DE"
        strokeWidth="1.5"
      />
      <circle cx="200" cy="215" r="14" fill="none" stroke="#E8B84A" strokeWidth="2" />
      <path d="M150 150 L195 205 M260 140 L205 205" stroke="#26262C" strokeDasharray="3 5" />
    </svg>
  );
}

export function ExplainerScroll() {
  const [active, setActive] = useState(CHAPTERS[0]!.id);
  const [progress, setProgress] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const nodes = CHAPTERS.map((c) => document.getElementById(`chapter-${c.id}`)).filter(
      (n): n is HTMLElement => n !== null,
    );
    const io = new IntersectionObserver(
      (entries) => {
        const hit = entries.find((entry) => entry.isIntersecting);
        if (hit) setActive(hit.target.id.replace("chapter-", ""));
      },
      { rootMargin: "-45% 0px -45% 0px" },
    );
    nodes.forEach((n) => io.observe(n));

    const onScroll = () => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.5;
      setProgress(Math.min(1, Math.max(0, (window.innerHeight * 0.5 - rect.top) / total)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const current = CHAPTERS.find((c) => c.id === active) ?? CHAPTERS[0]!;

  return (
    <section id="explainer" className="py-20 sm:py-24">
      <div className="shell-brand">
        <Eyebrow index="04" label="From the room to the city" />
        <h2 className="display-tight mt-5 max-w-3xl text-[2.25rem] sm:text-[2.75rem]">
          One layer, <span className="text-gold">scaled out.</span>
        </h2>

        <div ref={trackRef} className="relative mt-12 grid gap-10 lg:grid-cols-[1fr_1fr]">
          {/* Gold journey line, drawn as you scroll. */}
          <div aria-hidden className="absolute top-0 bottom-0 left-[7px] w-px bg-graphite">
            <div
              className="w-px bg-gold transition-[height] duration-150 ease-out"
              style={{ height: `${progress * 100}%` }}
            />
          </div>

          <ol className="relative">
            {CHAPTERS.map((chapter) => {
              const on = chapter.id === active;
              return (
                <li
                  key={chapter.id}
                  id={`chapter-${chapter.id}`}
                  className="relative flex min-h-[70svh] flex-col justify-center py-10 pl-10"
                >
                  <span
                    aria-hidden
                    className={`absolute top-1/2 left-0 size-[15px] -translate-y-1/2 rounded-full border-2 transition-colors ${
                      on ? "border-gold bg-gold" : "border-graphite bg-void"
                    }`}
                  />
                  <p className={`label-mono ${on ? "text-gold" : "text-ash"}`}>{chapter.tag}</p>
                  <h3 className="display-tight mt-4 text-[1.75rem] sm:text-[2.25rem]">
                    {chapter.title}
                  </h3>
                  <p className="mt-4 max-w-md text-sm leading-relaxed text-ash">{chapter.body}</p>
                  <ul className="mt-6 space-y-2">
                    {chapter.points.map((point) => (
                      <li key={point} className="flex gap-3 text-[0.8125rem] text-mist">
                        <Hand
                          className="mt-0.5 size-3.5 shrink-0 text-blue-light"
                          strokeWidth={1.5}
                        />
                        {point}
                      </li>
                    ))}
                  </ul>
                  {chapter.note && (
                    <p className="mt-5 max-w-md rounded-[12px] border border-graphite px-3.5 py-2.5 text-[0.75rem] text-ash">
                      {chapter.note}
                    </p>
                  )}
                  {/* Small screens: the art sits inline under each chapter. */}
                  <div className="mt-8 aspect-[4/3] rounded-[22px] border border-graphite bg-carbon lg:hidden">
                    <ChapterArt id={chapter.id} />
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="hidden lg:block">
            <div className="sticky top-28 aspect-[4/3] overflow-hidden rounded-[22px] border border-graphite bg-carbon">
              <div
                key={current.id}
                className="h-full w-full animate-[fade-in_0.6s_cubic-bezier(0.22,1,0.36,1)]"
              >
                <ChapterArt id={current.id} />
              </div>
              <p className="label-mono absolute top-4 left-5 text-[0.625rem] text-ash">
                {current.tag}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- roadmap */

const ROADMAP: Array<{
  phase: string;
  when: string;
  state: "now" | "next" | "later";
  items: string[];
}> = [
  {
    phase: "Now",
    when: "Developer preview",
    state: "now",
    items: [
      "SpatialOS docs and SDK starters",
      "MCP Gateway preview and Dev Kit simulator",
      "HoloDock and Pod reservations open",
    ],
  },
  {
    phase: "Next",
    when: "First production run",
    state: "next",
    items: [
      "HoloDock, Pod and Mat ship to reservers",
      "InfinityOS app on iPhone, with Nova",
      "SDK beta and the Studio MCP server",
    ],
  },
  {
    phase: "Later",
    when: "Scaling out",
    state: "later",
    items: [
      "Smart city pilots: mobility and grid",
      "Healthcare: opt-in wellbeing check-ins",
      "Android and partner devices",
    ],
  },
];

export function RoadmapSection() {
  return (
    <section id="roadmap" className="py-20 sm:py-24">
      <div className="shell-brand">
        <Reveal className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div>
            <Eyebrow index="07" label="Roadmap" />
            <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[2.75rem]">
              Where we are, <span className="text-gold">and where next.</span>
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ash lg:justify-self-end">
            Phases, not promises: order is firm, timing is a target and may move.
          </p>
        </Reveal>
        <Reveal className="mt-10 grid gap-3 md:grid-cols-3" delay={60}>
          {ROADMAP.map(({ phase, when, state, items }) => (
            <article
              key={phase}
              className={`rounded-[22px] border p-6 ${
                state === "now" ? "border-gold bg-carbon" : "border-graphite bg-carbon"
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-xl font-bold tracking-tight">{phase}</h3>
                <span
                  className={`label-mono rounded-full px-2.5 py-1 text-[0.5625rem] ${
                    state === "now" ? "bg-gold text-void" : "border border-graphite text-ash"
                  }`}
                >
                  {when}
                </span>
              </div>
              <ul className="mt-6 space-y-3 border-t border-graphite pt-5">
                {items.map((item) => (
                  <li key={item} className="flex gap-3 text-[0.8125rem] text-mist">
                    <KeyRound
                      className={`mt-0.5 size-3.5 shrink-0 ${state === "now" ? "text-gold" : "text-ash"}`}
                      strokeWidth={1.5}
                    />
                    {item}
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
