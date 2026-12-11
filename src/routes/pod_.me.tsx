import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/infinity/PageHeader";
import { FINISHES, FINISH_SPEC, type Finish } from "@/components/pod/finishes";
import { ComputeSpace } from "@/components/space/ComputeSpace";
import type { Focus } from "@/components/space/focus";
import type { SpaceDevice } from "@/components/space/SpaceCanvas";
import { WINDOW_IDS, WINDOW_LABELS, type WindowId } from "@/components/space/windows";

const TITLE = "Your Pod — InfinityID Labs";
const DESCRIPTION =
  "Lay out your own SpatialOS space: name your Pod, pick a finish, add a HoloDock and choose the windows that float above your desk.";

export const Route = createFileRoute("/pod_/me")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: MyPodPage,
});

const SPACES = {
  desk: { name: "Desk", windows: ["nova", "calendar", "code", "metrics", "messages"] },
  kitchen: { name: "Kitchen", windows: ["nova", "weather", "music", "notes", "calendar"] },
  studio: { name: "Studio", windows: ["nova", "code", "metrics", "music", "notes"] },
} satisfies Record<string, { name: string; windows: WindowId[] }>;
type SpaceKey = keyof typeof SPACES;

const MAX_WINDOWS = 6;
const STORE = "infinityid.pod.me";

type Profile = {
  name: string;
  finish: Finish;
  pod: boolean;
  dock: boolean;
  space: SpaceKey;
  windows: WindowId[];
};

const DEFAULT_PROFILE: Profile = {
  name: "",
  finish: "void",
  pod: true,
  dock: false,
  space: "desk",
  windows: [...SPACES.desk.windows],
};

function load(): Profile {
  try {
    const raw = window.localStorage.getItem(STORE);
    if (!raw) return DEFAULT_PROFILE;
    const p = JSON.parse(raw) as Partial<Profile>;
    return {
      name: typeof p.name === "string" ? p.name.slice(0, 24) : "",
      finish: FINISHES.includes(p.finish as Finish) ? (p.finish as Finish) : "void",
      pod: p.pod !== false,
      dock: p.dock === true,
      space: p.space && p.space in SPACES ? p.space : "desk",
      windows: Array.isArray(p.windows)
        ? p.windows
            .filter((w): w is WindowId => WINDOW_IDS.includes(w as WindowId))
            .slice(0, MAX_WINDOWS)
        : [...SPACES.desk.windows],
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

const VIEWS: Array<[Focus, string]> = [
  ["overview", "Whole space"],
  ["windows", "Windows"],
  ["agent", "Nova"],
  ["device", "Device"],
];

function MyPodPage() {
  const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
  const [loaded, setLoaded] = useState(false);
  const [view, setView] = useState<Focus>("overview");
  const focus = useRef<Focus>("overview");

  useEffect(() => {
    setProfile(load());
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(STORE, JSON.stringify(profile));
    } catch {
      /* private mode: the page still works, it just forgets */
    }
  }, [profile, loaded]);

  const update = (patch: Partial<Profile>) => setProfile((p) => ({ ...p, ...patch }));

  const toggleWindow = (id: WindowId) =>
    setProfile((p) => {
      if (p.windows.includes(id)) {
        return p.windows.length > 1 ? { ...p, windows: p.windows.filter((w) => w !== id) } : p;
      }
      return p.windows.length >= MAX_WINDOWS ? p : { ...p, windows: [...p.windows, id] };
    });

  const setView2 = (next: Focus) => {
    focus.current = next;
    setView(next);
  };

  const device: SpaceDevice = profile.pod && profile.dock ? "both" : profile.dock ? "dock" : "pod";
  const owner = profile.name.trim().split(/\s+/)[0] ?? "";

  return (
    <div className="theme-nova relative min-h-screen bg-void text-white">
      {/* The space: full screen behind the panel on desktop, a top band on phones. */}
      <div className="fixed inset-x-0 top-0 h-[52svh] lg:inset-y-0 lg:left-[440px] lg:h-auto">
        <ComputeSpace
          device={device}
          windows={profile.windows}
          focus={focus}
          owner={owner}
          finish={profile.finish}
        />
        <div className="absolute bottom-4 right-4 flex flex-wrap justify-end gap-2">
          {VIEWS.map(([f, label]) => (
            <button
              key={f}
              type="button"
              onClick={() => setView2(f)}
              aria-pressed={view === f}
              className="rounded-full border border-graphite bg-void/70 px-3.5 py-1.5 text-xs font-semibold text-mist backdrop-blur transition-colors hover:border-blue-light aria-pressed:border-gold aria-pressed:bg-gold aria-pressed:text-void"
            >
              {label}
            </button>
          ))}
        </div>
        <p className="label-mono pointer-events-none absolute left-4 top-20 text-ash lg:left-6">
          Concept render · your layout
        </p>
      </div>

      <PageHeader cta={{ label: "Reserve a Pod", href: "/reserve#pod" }} />

      <main className="relative z-10 pt-[52svh] lg:w-[440px] lg:pt-16">
        <div className="min-h-[calc(100svh-4rem)] border-r border-graphite bg-void px-5 pb-16 pt-8 sm:px-8">
          <p className="label-mono inline-flex rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-gold-light">
            Preview
          </p>
          <h1 className="display-tight mt-5 text-[2.25rem] leading-[1]">
            {owner ? (
              <>
                {owner}&rsquo;s <span className="text-gold">space.</span>
              </>
            ) : (
              <>
                Your <span className="text-gold">space.</span>
              </>
            )}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-ash">
            Lay out what your Pod puts in the room. When Pods ship, this page is where you manage
            yours. For now it is a preview: it saves to this browser only and sends nothing to us.
          </p>

          <Block title="You">
            <label className="block">
              <span className="label-mono text-ash">First name</span>
              <input
                value={profile.name}
                onChange={(e) => update({ name: e.target.value.slice(0, 24) })}
                placeholder="What Nova calls you"
                autoComplete="given-name"
                className="mt-2 w-full rounded-xl border border-graphite bg-carbon px-4 py-3 text-sm text-white outline-none placeholder:text-ash/60 focus:border-blue-light"
              />
            </label>
          </Block>

          <Block title="Devices">
            <DeviceRow
              name="HoloDock Pod"
              note="Standalone, Nova on board"
              on={profile.pod}
              onToggle={() => update({ pod: !profile.pod || !profile.dock ? true : false })}
            />
            {profile.pod && (
              <div className="mt-3 flex flex-wrap gap-2 pl-1">
                {FINISHES.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => update({ finish: f })}
                    aria-pressed={profile.finish === f}
                    className="flex items-center gap-2 rounded-full border border-graphite px-3 py-1.5 text-xs font-semibold text-mist transition-colors hover:border-blue-light aria-pressed:border-white aria-pressed:text-white"
                  >
                    <span
                      className="size-3.5 rounded-full border border-white/20"
                      style={{ background: FINISH_SPEC[f].body }}
                      aria-hidden
                    />
                    {FINISH_SPEC[f].name}
                  </button>
                ))}
              </div>
            )}
            <DeviceRow
              name="HoloDock"
              note="Turns your phone into the computer"
              on={profile.dock}
              onToggle={() =>
                update({ dock: !profile.dock, pod: profile.dock ? true : profile.pod })
              }
            />
          </Block>

          <Block title="Space">
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(SPACES) as SpaceKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => update({ space: key, windows: [...SPACES[key].windows] })}
                  aria-pressed={profile.space === key}
                  className="rounded-xl border border-graphite bg-carbon px-3 py-3 text-sm font-semibold text-mist transition-colors hover:border-blue-light aria-pressed:border-gold aria-pressed:text-white"
                >
                  {SPACES[key].name}
                </button>
              ))}
            </div>
          </Block>

          <Block title={`Windows · ${profile.windows.length} of ${MAX_WINDOWS}`}>
            <ul className="space-y-2">
              {WINDOW_IDS.map((id) => {
                const on = profile.windows.includes(id);
                const full = !on && profile.windows.length >= MAX_WINDOWS;
                return (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => toggleWindow(id)}
                      disabled={full}
                      aria-pressed={on}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-graphite bg-carbon px-4 py-3 text-left transition-colors hover:border-blue-light disabled:opacity-40 aria-pressed:border-blue-light/60"
                    >
                      <span>
                        <span className="block text-sm font-semibold">
                          {WINDOW_LABELS[id].name}
                        </span>
                        <span className="block text-xs text-ash">{WINDOW_LABELS[id].blurb}</span>
                      </span>
                      <span
                        className={`flex size-5 shrink-0 items-center justify-center rounded-full border text-[0.65rem] ${
                          on ? "border-gold bg-gold text-void" : "border-graphite text-transparent"
                        }`}
                        aria-hidden
                      >
                        ✓
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </Block>

          <Block title="Next">
            <div className="grid gap-2">
              <a
                href="/reserve#pod"
                className="rounded-full bg-gold px-5 py-3 text-center text-sm font-semibold text-void transition-colors hover:bg-gold-light"
              >
                Reserve a Pod
              </a>
              <a
                href="/waitlist"
                className="rounded-full border border-graphite px-5 py-3 text-center text-sm font-semibold transition-colors hover:border-blue-light"
              >
                Join the waitlist
              </a>
              <button
                type="button"
                onClick={() => setProfile(DEFAULT_PROFILE)}
                className="label-mono mt-2 text-ash transition-colors hover:text-white"
              >
                Reset this page
              </button>
            </div>
          </Block>

          <p className="label-mono mt-10 text-ash">
            Windows show sample content. SpatialOS UI is in design and may change.
          </p>
        </div>
      </main>
    </div>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-8 border-t border-graphite pt-6">
      <h2 className="label-mono mb-4 text-ash">{title}</h2>
      {children}
    </section>
  );
}

function DeviceRow({
  name,
  note,
  on,
  onToggle,
}: {
  name: string;
  note: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className="mt-2 flex w-full items-center justify-between gap-3 rounded-xl border border-graphite bg-carbon px-4 py-3 text-left transition-colors hover:border-blue-light"
    >
      <span>
        <span className="block text-sm font-semibold">{name}</span>
        <span className="block text-xs text-ash">{note}</span>
      </span>
      <span
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${on ? "bg-blue" : "bg-graphite"}`}
        aria-hidden
      >
        <span
          className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${on ? "left-[1.375rem]" : "left-0.5"}`}
        />
      </span>
    </button>
  );
}
