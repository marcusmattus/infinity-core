export const FINISHES = ["void", "gold", "bluedeep"] as const;
export type Finish = (typeof FINISHES)[number];

/** Colours per finish: body, the lit ∞ (light guide) and the halo ring. */
export const FINISH_SPEC: Record<
  Finish,
  {
    name: string;
    body: string;
    infinity: string;
    infinityName: string;
    ring: string;
    ringName: string;
    roughness: number;
  }
> = {
  void: {
    name: "Void",
    body: "#1C1C21",
    infinity: "#E8B84A",
    infinityName: "Gold ∞",
    ring: "#2F6BFF",
    ringName: "Blue ring",
    roughness: 0.46,
  },
  gold: {
    name: "Gold",
    body: "#E8B84A",
    infinity: "#FAFAF7",
    infinityName: "White ∞",
    ring: "#2F6BFF",
    ringName: "Blue ring",
    roughness: 0.34,
  },
  bluedeep: {
    name: "Blue deep",
    body: "#1B45C9",
    infinity: "#E8B84A",
    infinityName: "Gold ∞",
    ring: "#5B8CFF",
    ringName: "Blue light ring",
    roughness: 0.46,
  },
};
