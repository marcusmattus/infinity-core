import type React from "react";

/*
 * InfinityOS phone screens, redrawn from the InfinityID Labs mobile app design.
 * Every screen is laid out on the design's 390 × 844 artboard and scaled down
 * inside PhoneFrame. They are pictures of the app, not the app: nothing in
 * them is focusable, and each frame is labelled as a design mockup.
 */

const W = 390;
const H = 844;

type Persona = "solar" | "nova";

/* ------------------------------------------------------------------- orb */

const ORB = {
  solar: {
    color: "#E8B84A",
    light: "#F6D98B",
    deep: "#8A6218",
    core: ["#FFF6DD", "#F6D98B", "#B9852A"],
  },
  nova: {
    color: "#2F6BFF",
    light: "#5B8CFF",
    deep: "#12308F",
    core: ["#E2EAFF", "#5B8CFF", "#1B45C9"],
  },
} as const;

function orbPaths(solar: boolean) {
  const f = (n: number) => n.toFixed(1);
  const R = 30;
  const pts: Array<[number, number]> = [[0, 0]];
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 6 + (k * Math.PI) / 3;
    pts.push([R * Math.cos(a), R * Math.sin(a)]);
    pts.push([2 * R * Math.cos(a), 2 * R * Math.sin(a)]);
  }
  let lattice = "";
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) {
      const [ax, ay] = pts[i] as [number, number];
      const [bx, by] = pts[j] as [number, number];
      lattice += `M${f(ax)} ${f(ay)}L${f(bx)} ${f(by)}`;
    }
  let nodes = "";
  for (const [x, y] of pts) nodes += `M${f(x - 15)} ${f(y)}a15 15 0 1 0 30 0a15 15 0 1 0 -30 0`;
  const n = solar ? 24 : 12;
  let rays = "";
  for (let k = 0; k < n; k++) {
    const a = (2 * Math.PI * k) / n - Math.PI / 2;
    const r2 = solar ? (k % 2 ? 78 : 88) : 90;
    rays += `M${f(66 * Math.cos(a))} ${f(66 * Math.sin(a))}L${f(r2 * Math.cos(a))} ${f(r2 * Math.sin(a))}`;
  }
  let ticks = "";
  if (!solar)
    for (let k = 0; k < 12; k++) {
      const a = (2 * Math.PI * (k + 0.5)) / 12 - Math.PI / 2;
      ticks += `M${f(70 * Math.cos(a))} ${f(70 * Math.sin(a))}L${f(76 * Math.cos(a))} ${f(76 * Math.sin(a))}`;
    }
  return { lattice, nodes, rays, ticks };
}

const PATHS = { solar: orbPaths(true), nova: orbPaths(false) };

/** The voice assistant's orb: gold Solar or blue Nova. Never both in one gradient. */
export function Orb({
  persona = "solar",
  size = 120,
  listening = false,
  id,
}: {
  persona?: Persona;
  size?: number;
  listening?: boolean;
  id: string;
}) {
  const c = ORB[persona];
  const p = PATHS[persona];
  return (
    <svg width={size} height={size} viewBox="-100 -100 200 200" aria-hidden>
      <defs>
        <radialGradient id={`${id}-glow`}>
          <stop offset="0" stopColor={c.color} stopOpacity="0.44" />
          <stop offset="1" stopColor={c.color} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${id}-core`} cx="0.4" cy="0.34" r="0.78">
          <stop offset="0" stopColor={c.core[0]} />
          <stop offset="0.45" stopColor={c.core[1]} />
          <stop offset="1" stopColor={c.core[2]} />
        </radialGradient>
        <clipPath id={`${id}-clip`}>
          <circle r="40" />
        </clipPath>
      </defs>
      <circle r="99" fill={`url(#${id}-glow)`} opacity="0.85" />
      {listening && (
        <>
          <circle r="92" fill="none" stroke={c.color} strokeWidth="1.2" opacity="0.35" />
          <circle r="84" fill="none" stroke={c.color} strokeWidth="1.6" opacity="0.7" />
        </>
      )}
      <path
        d={p.rays}
        fill="none"
        stroke={c.color}
        strokeWidth={persona === "solar" ? 3 : 4}
        strokeLinecap="round"
      />
      <path d={p.ticks} fill="none" stroke={c.light} strokeWidth="2" strokeLinecap="round" />
      <path d={p.lattice} fill="none" stroke={c.light} strokeWidth="0.8" opacity="0.5" />
      <path d={p.nodes} fill="none" stroke={c.light} strokeWidth="0.9" opacity="0.4" />
      <circle r="40" fill={`url(#${id}-core)`} />
      <g clipPath={`url(#${id}-clip)`}>
        <path d={p.lattice} fill="none" stroke={c.deep} strokeWidth="0.9" opacity="0.55" />
        <path d={p.nodes} fill="none" stroke={c.deep} strokeWidth="0.9" opacity="0.45" />
      </g>
      <path d="M0 -11Q2.4 -2.4 11 0Q2.4 2.4 0 11Q-2.4 2.4 -11 0Q-2.4 -2.4 0 -11Z" fill="#FAFAF7" />
    </svg>
  );
}

/* ------------------------------------------------------------- pieces */

function Wordmark({ id }: { id: string }) {
  return (
    <span className="flex items-center gap-2">
      <svg width="38" height="16" viewBox="-3.5 -1.5 7 3" aria-hidden>
        <defs>
          <linearGradient
            id={`${id}-spark`}
            x1="-3"
            y1="0"
            x2="3"
            y2="0"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0" stopColor="#F6D98B" />
            <stop offset="0.5" stopColor="#E8B84A" />
            <stop offset="0.5" stopColor="#2F6BFF" />
            <stop offset="1" stopColor="#5B8CFF" />
          </linearGradient>
        </defs>
        <path
          d="M0 0L1.5 -.866A1 1 0 1 1 1.5 .866L-1.5 -.866A1 1 0 1 0 -1.5 .866Z"
          fill="none"
          stroke={`url(#${id}-spark)`}
          strokeWidth="0.7"
        />
        <path
          d="M0 -.62Q.136 -.136 .62 0Q.136 .136 0 .62Q-.136 .136 -.62 0Q-.136 -.136 0 -.62Z"
          fill="#FAFAF7"
        />
      </svg>
      <span className="text-[17px] font-bold tracking-[-0.03em]">
        Infinity<span className="text-gold">OS</span>
      </span>
    </span>
  );
}

function Pill({ dot, children }: { dot?: string; children: React.ReactNode }) {
  return (
    <span className="flex h-7 items-center gap-1.5 rounded-full bg-[#131317] px-[11px] text-[12px] font-semibold">
      {dot && <span className="size-[7px] rounded-full" style={{ background: dot }} />}
      {children}
    </span>
  );
}

function Mono({ n, label }: { n: string; label: string }) {
  return (
    <span className="font-mono text-[11px] tracking-[0.2em] text-[#A3A3AB]">
      <span className="text-gold">{n}</span> — {label}
    </span>
  );
}

function Steps({ done }: { done: number }) {
  return (
    <span className="flex gap-1">
      {[1, 2, 3, 4, 5, 6, 7].map((n) => (
        <span
          key={n}
          className="h-1 w-[22px] rounded-full"
          style={{ background: n <= done ? "#E8B84A" : "#26262C" }}
        />
      ))}
    </span>
  );
}

function Icon({ d, size = 20 }: { d: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={d} />
    </svg>
  );
}

const ICON = {
  space: "M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z",
  store: "M4 8h16l-1.2 11.2a1 1 0 0 1-1 .8H6.2a1 1 0 0 1-1-.8zM9 8a3 3 0 0 1 6 0",
  scan: "M4 8V5h3M17 5h3v3M20 16v3h-3M7 19H4v-3M4 12h16",
  you: "M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8zM4 20a8 8 0 0 1 16 0",
  camera: "M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8a4 4 0 0 0 0 8z",
  mic: "M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  network: "M5 12.5a10 10 0 0 1 14 0M8 15.5a5.5 5.5 0 0 1 8 0M12 19h.01",
  motion: "M12 3v4M12 17v4M3 12h4M17 12h4M12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6z",
};

/** The five-slot tab bar with the voice orb raised in the middle. */
function Dock({
  active,
  persona = "solar",
  id,
}: {
  active: string;
  persona?: Persona;
  id: string;
}) {
  const solar = persona === "solar";
  const tab = (key: string, label: string) => (
    <span
      className="flex flex-1 flex-col items-center justify-center gap-[3px] rounded-[15px]"
      style={{
        background: active === key ? "#26262C" : "transparent",
        color: active === key ? "#FAFAF7" : "#A3A3AB",
      }}
    >
      <Icon d={ICON[key as keyof typeof ICON]} />
      <span className="text-[11px] font-semibold">{label}</span>
    </span>
  );
  return (
    <div className="absolute inset-x-0 bottom-0 flex h-[112px] items-end px-4 pb-4">
      <div className="relative flex h-16 w-full gap-0.5 rounded-[22px] border border-[#26262C] bg-[#131317] p-1.5">
        {tab("space", "Space")}
        {tab("store", "Store")}
        <span
          className="flex flex-1 flex-col items-center justify-end pb-1.5"
          style={{ color: active === "voice" ? "#FAFAF7" : solar ? "#E8B84A" : "#5B8CFF" }}
        >
          <span
            className="absolute -top-8 left-1/2 -ml-[34px] flex size-[68px] items-center justify-center rounded-full border-2 bg-void"
            style={{
              borderColor: solar ? "#E8B84A" : "#2F6BFF",
              boxShadow: `0 8px 22px ${solar ? "rgba(232,184,74,0.35)" : "rgba(47,107,255,0.4)"}`,
            }}
          >
            <Orb persona={persona} size={58} id={`${id}-dock`} />
          </span>
          <span className="text-[11px] font-bold">{solar ? "Solar" : "Nova"}</span>
        </span>
        {tab("scan", "Scan")}
        {tab("you", "You")}
      </div>
    </div>
  );
}

const CREW: Array<{ name: string; tint: string; busy?: boolean }> = [
  { name: "Nova", tint: "#5B8CFF" },
  { name: "Atlas", tint: "#E8B84A", busy: true },
  { name: "Vega", tint: "#8FB0FF" },
  { name: "Lyra", tint: "#F6D98B" },
  { name: "Echo", tint: "#D9D9DE" },
];

/** A crew agent, drawn simply: a rounded head and two eyes. */
function AgentFace({ tint, busy = false }: { tint: string; busy?: boolean | undefined }) {
  return (
    <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden>
      <rect
        x="6"
        y="7"
        width="28"
        height="26"
        rx="11"
        fill="#1A1A1E"
        stroke={tint}
        strokeWidth="1.6"
      />
      <circle cx="15" cy="20" r={busy ? 2.2 : 2.8} fill={tint} />
      <circle cx="25" cy="20" r={busy ? 2.2 : 2.8} fill={tint} />
      <path d="M20 7V3.5" stroke={tint} strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="20" cy="3" r="1.6" fill={tint} />
    </svg>
  );
}

/* ------------------------------------------------------------- screens */

export type ScreenId = "welcome" | "pair" | "scan" | "space" | "voice";

function Welcome({ id }: { id: string }) {
  return (
    <div className="flex h-full flex-col px-6 pt-[60px] pb-10">
      <Wordmark id={id} />
      <div className="relative mt-8 flex justify-center">
        <span className="absolute top-[200px] h-6 w-44 rounded-full bg-[rgba(232,184,74,0.28)] blur-[10px]" />
        <Orb persona="solar" size={240} id={`${id}-orb`} />
      </div>
      <p className="mt-8 font-mono text-[11px] tracking-[0.2em] text-[#A3A3AB]">
        INFINITYID LABS — SPATIAL OS
      </p>
      <p className="mt-3 text-[42px] leading-[0.95] font-semibold tracking-[-0.045em]">
        The interface leaves <span className="text-gold">the screen.</span>
      </p>
      <p className="mt-4 text-[15px] leading-[1.45] text-[#A3A3AB]">
        Your phone keeps the compute and the apps. InfinityOS puts them in the space around you.
      </p>
      <div className="mt-auto flex flex-col gap-2.5">
        <span className="flex h-[52px] items-center justify-center rounded-full bg-gold text-[15px] font-bold text-void">
          Create your space
        </span>
        <span className="flex h-[52px] items-center justify-center rounded-full border border-[#3A3A42] text-[15px] font-semibold">
          I already have an account
        </span>
        <span className="mt-1 text-center font-mono text-[10px] tracking-[0.2em] text-[#A3A3AB]">
          7 STEPS · ABOUT 4 MINUTES
        </span>
      </div>
    </div>
  );
}

function Pair() {
  const perms: Array<[string, string, keyof typeof ICON, boolean]> = [
    ["Camera", "Optics maps your surfaces", "camera", true],
    ["Microphone", "So your assistant can hear you", "mic", true],
    ["Local network", "Talks to HoloDock beside you", "network", true],
    ["Motion", "Keeps windows steady as you move", "motion", false],
  ];
  return (
    <div className="flex h-full flex-col px-5 pt-[56px] pb-8">
      <div className="flex items-center justify-between">
        <Steps done={5} />
        <span className="font-mono text-[11px] text-[#A3A3AB]">5/7</span>
      </div>
      <p className="mt-5">
        <Mono n="STEP 5" label="PAIR" />
      </p>
      <p className="mt-2 text-[36px] leading-[0.92] font-semibold tracking-[-0.045em]">
        Dock your <span className="text-gold">phone.</span>
      </p>
      <p className="mt-3 text-[14px] leading-[1.45] text-[#A3A3AB]">
        Paired. Allow what you are happy with; you can change these later.
      </p>
      {/* Phone on the dock, with the blue light field above it. */}
      <div className="mt-4 flex h-[190px] flex-col items-center justify-end rounded-[24px] border border-[#26262C] bg-[#121216] pb-4">
        <svg width="300" height="140" viewBox="0 0 300 140" aria-hidden>
          <path d="M150 20L60 92H240Z" fill="#2F6BFF" opacity="0.16" />
          <path d="M150 20L60 92M150 20L240 92" stroke="#5B8CFF" strokeDasharray="3 4" />
          <rect
            x="112"
            y="78"
            width="76"
            height="22"
            rx="6"
            fill="#1D1D23"
            stroke="#5B8CFF"
            strokeWidth="1.5"
          />
          <rect x="84" y="100" width="132" height="22" rx="9" fill="#26262C" stroke="#3A3A42" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <circle key={i} cx={110 + i * 16} cy="111" r="2.4" fill="#5B8CFF" />
          ))}
        </svg>
        <span className="flex items-center gap-1.5 text-[12px] font-semibold">
          <span className="size-[7px] rounded-full bg-blue-light" />
          HoloDock paired · 12 nodes live
        </span>
      </div>
      <ul className="mt-4 flex flex-col gap-2">
        {perms.map(([name, why, icon, on]) => (
          <li
            key={name}
            className="flex items-center gap-3 rounded-[18px] bg-[#131317] px-3.5 py-2.5"
          >
            <span className="flex size-9 items-center justify-center rounded-[12px] bg-[#1A1A1E] text-blue-light">
              <Icon d={ICON[icon]} size={18} />
            </span>
            <span className="flex-1">
              <span className="block text-[14px] font-semibold">{name}</span>
              <span className="block text-[12px] text-[#A3A3AB]">{why}</span>
            </span>
            <span
              className="flex h-6 w-10 items-center rounded-full p-0.5"
              style={{
                background: on ? "#2F6BFF" : "#3A3A42",
                justifyContent: on ? "flex-end" : "flex-start",
              }}
            >
              <span className="size-5 rounded-full bg-white" />
            </span>
          </li>
        ))}
      </ul>
      <span className="mt-auto flex h-[52px] items-center justify-center rounded-full bg-gold text-[15px] font-bold text-void">
        Continue · 3 of 4 allowed
      </span>
    </div>
  );
}

function Scan({ id }: { id: string }) {
  return (
    <div className="flex h-full flex-col px-5 pt-[44px]">
      <div className="flex h-11 items-center justify-between">
        <Mono n="04" label="OPTICS" />
        <Pill dot="#5B8CFF">Camera on</Pill>
      </div>
      <p className="mt-2 text-[36px] leading-[0.92] font-semibold tracking-[-0.045em]">
        Rescan
        <br />
        <span className="text-gold">your space.</span>
      </p>
      <div className="relative mt-3.5 h-[300px] overflow-hidden rounded-[24px] border border-[#26262C] bg-[#131317]">
        <svg
          width="350"
          height="300"
          viewBox="0 0 350 300"
          aria-hidden
          className="absolute inset-0"
        >
          <rect width="350" height="300" fill="#121216" />
          <path d="M0 190H350V300H0Z" fill="#17171C" />
          <path
            d="M0 190L-60 300M88 190L52 300M175 190V300M262 190L298 300M350 190L410 300"
            stroke="#26262C"
          />
          <rect x="236" y="40" width="80" height="96" rx="4" fill="#1D1D23" stroke="#3A3A42" />
          <path d="M276 40V136M236 88H316" stroke="#3A3A42" />
          <path d="M60 176H284L304 196H40Z" fill="#26262C" stroke="#3A3A42" />
          <path
            d="M54 196V260M290 196V260"
            stroke="#3A3A42"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M60 176H284L304 196H40Z"
            fill="#2F6BFF"
            fillOpacity="0.28"
            stroke="#5B8CFF"
            strokeWidth="1.5"
          />
          <path d="M0 190H350V300H0Z" fill="#2F6BFF" fillOpacity="0.08" />
          <path
            d="M20 30H214V168H20Z"
            fill="#2F6BFF"
            fillOpacity="0.07"
            stroke="#5B8CFF"
            strokeDasharray="5 5"
          />
          <g fill="#E8B84A">
            <path d="M100 180l6 6-6 6-6-6z" />
            <path d="M244 180l6 6-6 6-6-6z" />
            <path d="M116 96l6 6-6 6-6-6z" />
          </g>
          <path
            d="M48 160Q175 98 302 160"
            fill="none"
            stroke="#5B8CFF"
            strokeWidth="1.5"
            strokeDasharray="2 5"
          />
          <path d="M0 120H350" stroke="#5B8CFF" strokeWidth="2" opacity="0.7" />
          <rect y="100" width="350" height="20" fill="#2F6BFF" opacity="0.12" />
        </svg>
        {[
          ["Calendar", 50, 90],
          ["Notes", 142, 70],
          ["Mail", 234, 90],
        ].map(([label, x, y]) => (
          <span
            key={label as string}
            className="absolute flex h-[46px] w-[66px] items-end rounded-[10px] border-[1.5px] border-blue-light bg-[rgba(12,20,48,0.72)] px-[7px] py-[5px] text-[10px] font-semibold text-[#D9D9DE]"
            style={{ left: x as number, top: y as number }}
          >
            {label}
          </span>
        ))}
        <span className="absolute top-3 left-3 rounded-[6px] bg-[rgba(9,9,11,0.7)] px-2 py-1 font-mono text-[9px] tracking-[0.15em] text-blue-light">
          SCANNING
        </span>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-1 rounded-[20px] bg-[#131317] px-4 py-3">
        {[
          ["4", "Surfaces"],
          ["7", "Anchors"],
          ["3", "Windows"],
        ].map(([n, l]) => (
          <span key={l}>
            <span className="block text-[20px] font-bold">{n}</span>
            <span className="block text-[12px] text-[#A3A3AB]">{l}</span>
          </span>
        ))}
      </div>
      <div className="mt-2.5 flex gap-1.5">
        {["Surfaces", "Anchors", "Depth", "Orbit"].map((l) => (
          <span
            key={l}
            className="flex h-8 flex-1 items-center justify-center rounded-full border border-blue bg-[#0C1430] text-[12px] font-semibold text-blue-light"
          >
            {l}
          </span>
        ))}
      </div>
      <div className="mt-2.5 flex rounded-full bg-[#131317] p-1">
        {["Near", "Mid", "Far"].map((l) => (
          <span
            key={l}
            className="flex h-8 flex-1 items-center justify-center rounded-full text-[13px] font-semibold"
            style={{
              background: l === "Mid" ? "#2F6BFF" : "transparent",
              color: l === "Mid" ? "#FAFAF7" : "#A3A3AB",
            }}
          >
            {l}
          </span>
        ))}
      </div>
      <Dock active="scan" id={id} />
    </div>
  );
}

function Space({ id }: { id: string }) {
  return (
    <div className="h-full pt-11">
      <div className="flex h-10 items-center justify-between px-5">
        <Wordmark id={id} />
        <span className="flex gap-1.5">
          <span className="flex h-7 items-center rounded-full border border-[#26262C] px-[11px] text-[12px] font-semibold">
            Personal
          </span>
          <Pill dot="#5B8CFF">HoloDock</Pill>
        </span>
      </div>
      <div className="relative flex h-[160px] flex-col items-center">
        <span className="absolute top-[110px] h-[22px] w-[140px] rounded-full bg-[rgba(232,184,74,0.28)] blur-[8px]" />
        <Orb persona="solar" size={130} id={`${id}-orb`} />
        <span className="relative mt-0.5 flex h-6 items-center gap-1.5 rounded-full border border-[#26262C] bg-[#131317] px-[11px] text-[12px] font-semibold">
          <span className="size-[7px] rounded-full bg-gold" />
          Tap Solar below to talk
        </span>
      </div>
      <div className="absolute inset-x-0 top-[250px] bottom-0 flex flex-col gap-2.5 rounded-t-[30px] border-t border-[#1A1A1E] bg-[#0E0E11] px-5 pt-[18px]">
        <div className="flex items-end justify-between">
          <p className="text-[30px] leading-[0.95] font-semibold tracking-[-0.045em]">
            Your space,
            <br />
            <span className="text-gold">mapped.</span>
          </p>
          <Mono n="01" label="SPACE" />
        </div>
        <div className="flex items-center gap-3.5 rounded-[24px] bg-[#131317] px-3.5 py-3">
          <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden>
            <circle cx="26" cy="26" r="24" fill="#0C1430" stroke="#1B45C9" />
            <circle cx="26" cy="26" r="15" fill="none" stroke="#1B45C9" />
            <circle cx="26" cy="26" r="6" fill="none" stroke="#1B45C9" />
            <path d="M26 26L44 12A24 24 0 0 1 50 26Z" fill="#2F6BFF" opacity="0.45" />
            <circle cx="38" cy="18" r="2.5" fill="#5B8CFF" />
            <circle cx="16" cy="33" r="2" fill="#E8B84A" />
          </svg>
          <div className="grid flex-1 grid-cols-3 gap-1">
            {[
              ["4", "Surfaces"],
              ["7", "Anchors"],
              ["3", "Windows"],
            ].map(([n, l]) => (
              <span key={l}>
                <span className="block text-[20px] font-bold">{n}</span>
                <span className="block text-[12px] text-[#A3A3AB]">{l}</span>
              </span>
            ))}
          </div>
        </div>
        <div className="flex justify-between">
          <span className="font-mono text-[11px] tracking-[0.2em] text-[#A3A3AB]">YOUR CREW</span>
          <span className="text-[12px] text-[#A3A3AB]">5 on</span>
        </div>
        <div className="grid grid-cols-5 gap-2">
          {CREW.map((a) => (
            <span key={a.name} className="flex flex-col items-center gap-1">
              <span
                className="relative flex size-14 items-center justify-center rounded-[16px] border-[1.5px] bg-[#131317]"
                style={{ borderColor: a.busy ? "#E8B84A" : "#26262C" }}
              >
                <AgentFace tint={a.tint} busy={a.busy} />
                <span
                  className="absolute -top-[3px] -right-[3px] size-3 rounded-full border-2 border-[#0E0E11]"
                  style={{ background: a.busy ? "#E8B84A" : "#5B8CFF" }}
                />
              </span>
              <span className="text-[12px] font-semibold">{a.name}</span>
            </span>
          ))}
        </div>
        <div className="flex flex-col gap-2.5 rounded-[24px] border-[1.5px] border-gold bg-[#131317] p-3.5">
          <div className="flex items-center">
            <span className="font-mono text-[11px] tracking-[0.2em] text-gold">
              ATLAS · APPROVAL
            </span>
            <span className="ml-auto flex h-[18px] items-center rounded-[6px] border border-gold px-[7px] font-mono text-[9px] tracking-[0.15em] text-gold">
              AGENT
            </span>
          </div>
          <p className="text-[16px] leading-[1.3] font-semibold">
            Update Forma Studio to the Dock layout?
          </p>
          <div className="flex gap-2">
            <span className="flex h-11 flex-1 items-center justify-center rounded-full bg-gold text-[15px] font-bold text-void">
              Approve
            </span>
            <span className="flex h-11 flex-1 items-center justify-center rounded-full border border-[#3A3A42] text-[15px] font-semibold">
              Not now
            </span>
          </div>
        </div>
      </div>
      <Dock active="space" id={id} />
    </div>
  );
}

function Voice({ id }: { id: string }) {
  return (
    <div className="flex h-full flex-col px-5 pt-[44px]">
      <div className="flex h-11 items-center justify-between">
        <Mono n="03" label="VOICE" />
        <span className="flex rounded-full bg-[#131317] p-1">
          <span className="flex h-7 items-center rounded-full bg-gold px-3 text-[12px] font-bold text-void">
            Solar
          </span>
          <span className="flex h-7 items-center rounded-full px-3 text-[12px] font-semibold text-[#A3A3AB]">
            Nova
          </span>
        </span>
      </div>
      <div className="relative mt-4 flex flex-col items-center">
        <span className="absolute top-[150px] h-6 w-40 rounded-full bg-[rgba(232,184,74,0.28)] blur-[10px]" />
        <Orb persona="solar" size={180} listening id={`${id}-orb`} />
        <span className="mt-2 text-[13px] font-semibold text-gold">Listening…</span>
      </div>
      <div className="mt-5 flex flex-col gap-2.5">
        <div className="self-end rounded-[20px] rounded-br-[6px] bg-[#26262C] px-4 py-2.5">
          <span className="block font-mono text-[9px] tracking-[0.2em] text-[#A3A3AB]">YOU</span>
          <span className="text-[15px]">What can fit on my desk?</span>
        </div>
        <div className="max-w-[300px] rounded-[20px] rounded-bl-[6px] bg-[#131317] px-4 py-2.5">
          <span className="block font-mono text-[9px] tracking-[0.2em] text-gold">SOLAR</span>
          <span className="text-[15px] leading-[1.4]">
            Your desk has room for two trays. Forma Studio fits best as a Dock layout. Want Atlas to
            set it up?
          </span>
        </div>
        <div className="flex flex-col gap-2 rounded-[22px] border-[1.5px] border-gold bg-[#131317] p-3.5">
          <span className="font-mono text-[10px] tracking-[0.2em] text-gold">
            ATLAS · APPS.INSTALL
          </span>
          <span className="text-[15px] font-semibold">Set up Forma Studio as a Dock layout?</span>
          <span className="flex gap-2">
            <span className="flex h-10 flex-1 items-center justify-center rounded-full bg-gold text-[14px] font-bold text-void">
              Approve
            </span>
            <span className="flex h-10 flex-1 items-center justify-center rounded-full border border-[#3A3A42] text-[14px] font-semibold">
              Not now
            </span>
          </span>
        </div>
      </div>
      <Dock active="voice" id={id} />
    </div>
  );
}

const LABEL: Record<ScreenId, string> = {
  welcome: "Welcome screen",
  pair: "Pair with HoloDock screen",
  scan: "Optics scan screen",
  space: "Space home screen",
  voice: "Voice assistant screen",
};

/**
 * A phone bezel holding one screen, scaled from the 390 × 844 artboard to
 * `width`. The whole frame reads to assistive tech as one labelled image.
 */
export function PhoneFrame({
  screen,
  width = 280,
  className = "",
}: {
  screen: ScreenId;
  width?: number;
  className?: string;
}) {
  const s = width / W;
  const id = `ph-${screen}`;
  return (
    <figure
      role="img"
      aria-label={`InfinityOS ${LABEL[screen]}, design mockup`}
      className={`relative shrink-0 overflow-hidden border border-graphite bg-void shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] ${className}`}
      style={{ width, height: H * s, borderRadius: 54 * s }}
    >
      <div
        aria-hidden
        className="absolute top-0 left-0 origin-top-left font-display text-[#FAFAF7]"
        style={{ width: W, height: H, transform: `scale(${s})` }}
      >
        {/* Status bar */}
        <div className="absolute inset-x-0 top-0 z-10 flex h-11 items-center justify-between px-8 text-[14px] font-semibold">
          <span>9:41</span>
          <span className="h-[30px] w-[112px] rounded-full bg-black" />
          <span className="flex gap-1">
            <span className="h-2.5 w-4 rounded-[3px] border border-white/70" />
          </span>
        </div>
        <div className="relative h-full">
          {screen === "welcome" && <Welcome id={id} />}
          {screen === "pair" && <Pair />}
          {screen === "scan" && <Scan id={id} />}
          {screen === "space" && <Space id={id} />}
          {screen === "voice" && <Voice id={id} />}
        </div>
      </div>
    </figure>
  );
}
