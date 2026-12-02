/**
 * The Pod renders, read from `src/assets/holodock/pod/` at build time.
 *
 * Globbed rather than imported one by one so Vite still fingerprints every
 * file, and so a missing render degrades to a placeholder instead of breaking
 * the build. Files follow `<shot>-<width>.webp` (or `<shot>.webp` for a single
 * size); `srcSetFor(shot)` collects every width that exists.
 */

const FILES = import.meta.glob<string>("/src/assets/holodock/pod/*.{webp,jpg,jpeg,png}", {
  eager: true,
  import: "default",
});

type Variant = { url: string; width: number | null };

const SHOTS = new Map<string, Variant[]>();
let OG: string | null = null;

for (const [path, url] of Object.entries(FILES)) {
  const file = path.split("/").pop() ?? "";
  const stem = file.replace(/\.(webp|jpe?g|png)$/, "");
  if (stem === "pod-og-1200x630") {
    OG = url;
    continue;
  }
  if (!file.endsWith(".webp")) continue;
  const match = stem.match(/^(.*)-(\d{3,4})$/);
  const shot = match?.[1] ?? stem;
  const width = match?.[2] ? Number(match[2]) : null;
  const list = SHOTS.get(shot) ?? [];
  list.push({ url, width });
  SHOTS.set(shot, list);
}

for (const list of SHOTS.values()) list.sort((a, b) => (a.width ?? 0) - (b.width ?? 0));

export type PodShot =
  | `pod-hero-${"void" | "gold" | "bluedeep"}`
  | `pod-product-${"void" | "gold" | "bluedeep"}`
  | "pod-lineup"
  | "pod-exploded"
  | "pod-desk-work"
  | "pod-desk-gaming"
  | "pod-app"
  | "pod-top-void";

export type PodImage = { src: string; srcSet?: string } | null;

/** `src` is the largest width; `srcSet` lists every width found. */
export function podImage(shot: PodShot): PodImage {
  const list = SHOTS.get(shot);
  if (!list?.length) return null;
  const largest = list[list.length - 1];
  if (!largest) return null;
  const widths = list.filter((v) => v.width);
  return {
    src: largest.url,
    ...(widths.length > 1 ? { srcSet: widths.map((v) => `${v.url} ${v.width}w`).join(", ") } : {}),
  };
}

export const podOgImage = (): string | null => OG;
