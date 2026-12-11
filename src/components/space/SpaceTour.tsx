import { useRef, useState } from "react";
import type { Finish } from "@/components/pod/finishes";
import { ComputeSpace } from "./ComputeSpace";
import type { Focus } from "./focus";
import type { SpaceDevice } from "./SpaceCanvas";
import { DEFAULT_WINDOWS, type WindowId } from "./windows";

const STOPS: Array<{ focus: Focus; label: string; body: string }> = [
  {
    focus: "overview",
    label: "The space",
    body: "The whole session: device, light, windows and the agent, in one room.",
  },
  { focus: "device", label: "Device", body: "The aperture lights when the session is live." },
  {
    focus: "depth",
    label: "Depth",
    body: "It maps the surfaces around it before placing anything.",
  },
  { focus: "anchors", label: "Anchors", body: "Each window is pinned to a point in the room." },
  { focus: "windows", label: "Windows", body: "Apps sit in the air, at the height you left them." },
  { focus: "agent", label: "Nova", body: "Nova proposes; nothing happens until you approve." },
];

/**
 * A contained compute space with stops to step through, for pages where the
 * scene is one section rather than the whole background.
 */
export function SpaceTour({
  device,
  windows = DEFAULT_WINDOWS,
  finish,
  title,
  intro,
  id,
}: {
  device: SpaceDevice;
  windows?: WindowId[];
  finish?: Finish;
  title: string;
  intro: string;
  id?: string;
}) {
  const focus = useRef<Focus>("overview");
  const [current, setCurrent] = useState<Focus>("overview");
  const stop = STOPS.find((s) => s.focus === current) ?? STOPS[0]!;

  const go = (next: Focus) => {
    focus.current = next;
    setCurrent(next);
  };

  return (
    <section id={id} className="border-b border-graphite bg-void py-16 sm:py-24">
      <div className="shell">
        <div className="grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-end">
          <h2 className="display-tight text-[2.25rem] leading-[1] sm:text-[3.25rem]">{title}</h2>
          <p className="max-w-lg text-sm leading-relaxed text-ash">{intro}</p>
        </div>

        <div className="relative mt-10 h-[70svh] min-h-[420px] overflow-hidden rounded-[22px] border border-graphite">
          <ComputeSpace device={device} windows={windows} focus={focus} finish={finish} />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-void via-void/80 to-transparent p-5 pt-16 sm:p-7 sm:pt-20">
            <p className="max-w-md text-sm text-mist" aria-live="polite">
              {stop.body}
            </p>
            <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Move the camera">
              {STOPS.map((s) => (
                <button
                  key={s.focus}
                  type="button"
                  role="tab"
                  aria-selected={current === s.focus}
                  onClick={() => go(s.focus)}
                  className="rounded-full border border-graphite bg-void/70 px-4 py-2 text-[0.8125rem] font-semibold text-mist backdrop-blur transition-colors hover:border-blue-light aria-selected:border-gold aria-selected:bg-gold aria-selected:text-void"
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
          <p className="label-mono pointer-events-none absolute right-4 top-4 text-ash">
            Concept render
          </p>
        </div>
      </div>
    </section>
  );
}
