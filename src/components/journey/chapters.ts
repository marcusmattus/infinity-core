/**
 * The /how-it-works chapters, in scroll order. Index = node on the journey
 * line = stage focus. 0–6 explain the device, 7–9 are the funnel.
 */

export type Chapter = {
  id: string;
  /** Short name for the chapter rail. */
  rail: string;
  number: string;
  funnel?: { step: number; label: string };
};

export const CHAPTERS: Chapter[] = [
  { id: "start", rail: "Start", number: "00" },
  { id: "power", rail: "Power", number: "01" },
  { id: "depth", rail: "Depth", number: "02" },
  { id: "anchors", rail: "Anchors", number: "03" },
  { id: "windows", rail: "Windows", number: "04" },
  { id: "agent", rail: "Agent", number: "05" },
  { id: "space", rail: "The space", number: "06" },
  { id: "waitlist", rail: "Waitlist", number: "07", funnel: { step: 1, label: "Waitlist" } },
  { id: "deposit", rail: "Deposit", number: "08", funnel: { step: 2, label: "Deposit" } },
  { id: "app", rail: "App", number: "09", funnel: { step: 3, label: "App" } },
];

export const FIRST_FUNNEL = CHAPTERS.findIndex((c) => c.funnel);

/** The explainer chapters (1–6): copy for each card. */
export const EXPLAINERS: Record<
  string,
  { eyebrow: string; title: string; points: [string, string, string] }
> = {
  power: {
    eyebrow: "Power",
    title: "Dock your phone. The room boots.",
    points: [
      "USB-C to your phone",
      "Compute stays on the phone",
      "Ring light shows the session is live",
    ],
  },
  depth: {
    eyebrow: "Depth",
    title: "It reads the room first.",
    points: [
      "Depth map of nearby surfaces",
      "Hand and gesture tracking",
      "Range and rate are design targets",
    ],
  },
  anchors: {
    eyebrow: "Anchors",
    title: "Things stay where you put them.",
    points: [
      "Anchors saved per space",
      "Desk, kitchen, studio layouts",
      "Move with a pinch or by voice",
    ],
  },
  windows: {
    eyebrow: "Windows",
    title: "Windows without a monitor.",
    points: [
      "Phone apps placed in the air",
      "Openware gives your app a spatial surface",
      "Look, point or ask to switch",
    ],
  },
  agent: {
    eyebrow: "Agent",
    title: "An agent that asks first.",
    points: [
      "Proposals, never silent actions",
      "Every tool call logged on your phone",
      "Your own MCP servers, scoped and revocable",
    ],
  },
};

/** Set this once the InfinityOS listing is live. Until then the badge reads "Coming soon". */
export const APP_STORE_URL: string | null = null;
