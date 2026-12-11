import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { Reveal } from "@/components/infinity/Reveal";
import { PodImg } from "./PodImg";
import { PodViewer } from "./PodViewer";
import { PodTech } from "./PodTech";
import { FINISHES, FINISH_SPEC, type Finish } from "./finishes";

/* ------------------------------------------------------------------ */
/* Shared bits                                                          */
/* ------------------------------------------------------------------ */

/** "01 — HARDWARE": the number in gold, the rest in Ash. */
export function PodIndex({ n, label }: { n: string; label: string }) {
  return (
    <p className="label-mono text-ash">
      <span className="text-gold">{n}</span> — {label}
    </p>
  );
}

export function PodSectionHeader({
  n,
  label,
  title,
  standfirst,
}: {
  n: string;
  label: string;
  title: ReactNode;
  standfirst?: ReactNode;
}) {
  return (
    <div className="grid gap-6 lg:grid-cols-[7rem_1fr] lg:gap-12">
      <PodIndex n={n} label={label} />
      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-16">
        <h2 className="display-tight text-[2.25rem] sm:text-[3rem] lg:text-[3.75rem]">{title}</h2>
        {standfirst && (
          <p className="max-w-md text-[0.95rem] leading-relaxed text-muted-foreground">
            {standfirst}
          </p>
        )}
      </div>
    </div>
  );
}

export function GoldButton({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className="inline-flex h-12 items-center gap-2 rounded-[14px] bg-gold px-6 text-[0.9375rem] font-semibold text-void transition-colors hover:bg-gold-light"
    >
      {children}
    </a>
  );
}

function Swatch({ colour, label }: { colour: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-[0.8125rem] text-mist">
      <span
        aria-hidden
        className="h-3.5 w-3.5 rounded-full border border-white/15"
        style={{ background: colour }}
      />
      {label}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* 1. Hero                                                              */
/* ------------------------------------------------------------------ */

export function FinishSwitcher({
  finish,
  onChange,
  name = "finish",
}: {
  finish: Finish;
  onChange: (f: Finish) => void;
  name?: string;
}) {
  return (
    <fieldset>
      <legend className="label-mono mb-3 text-ash">Finish</legend>
      <div className="flex flex-wrap gap-3">
        {FINISHES.map((f) => {
          const spec = FINISH_SPEC[f];
          const id = `${name}-${f}`;
          return (
            <label
              key={f}
              htmlFor={id}
              className="group flex cursor-pointer items-center gap-2.5 rounded-full border border-graphite bg-carbon py-1.5 pr-4 pl-1.5 text-[0.875rem] font-medium text-white transition-colors has-[:checked]:border-blue-light has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-3 has-[:focus-visible]:outline-blue-light"
            >
              <input
                id={id}
                type="radio"
                name={name}
                value={f}
                checked={finish === f}
                onChange={() => onChange(f)}
                className="sr-only"
              />
              <span
                aria-hidden
                className="h-7 w-7 rounded-full ring-2 ring-transparent ring-offset-2 ring-offset-carbon transition-shadow group-has-[:checked]:ring-blue-light"
                style={{
                  background: spec.body,
                  boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.14)",
                }}
              />
              {spec.name}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

export function PodHero({ finish, onFinish }: { finish: Finish; onFinish: (f: Finish) => void }) {
  // Keep every finish the visitor has seen mounted, so switching back is
  // instant and the cross-fade has both images to blend.
  const [seen, setSeen] = useState<Finish[]>([finish]);
  useEffect(() => {
    setSeen((s) => (s.includes(finish) ? s : [...s, finish]));
  }, [finish]);

  return (
    <section className="relative overflow-hidden border-b border-graphite pt-16">
      <div className="shell-brand grid gap-10 py-14 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-14 lg:py-20">
        <div>
          <p className="label-mono text-ash">
            <span className="text-gold">HoloDock Pod</span> — Rev B design target
          </p>
          <h1 className="display-tight mt-5 text-[3.25rem] sm:text-[4.5rem] lg:text-[5.5rem]">
            Nova, <span className="text-gold">on your desk.</span>
          </h1>
          <p className="mt-6 max-w-lg text-[1.0625rem] leading-relaxed text-mist">
            A standalone pod that floats a SpatialOS session above your desk. It pairs with the
            InfinityID app over Bluetooth only, with no cable to your phone, and rendering, tracking
            and SpatialOS all run on the pod itself.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <GoldButton href="/reserve#pod">
              Reserve a Pod <ArrowRight aria-hidden className="h-4 w-4" />
            </GoldButton>
            <a
              href="#tech"
              className="inline-flex h-12 items-center rounded-[14px] border border-graphite px-6 text-[0.9375rem] font-semibold text-white transition-colors hover:border-blue-light hover:text-blue-light"
            >
              Read the tech
            </a>
          </div>

          <div className="mt-10">
            <FinishSwitcher finish={finish} onChange={onFinish} name="hero-finish" />
          </div>
        </div>

        <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] border border-graphite bg-carbon">
          {seen.map((f) => (
            <div
              key={f}
              aria-hidden={f !== finish}
              className="absolute inset-0 transition-opacity duration-300 ease-out motion-reduce:transition-none"
              style={{ opacity: f === finish ? 1 : 0 }}
            >
              <PodImg
                shot={`pod-hero-${f}`}
                fallback={f === "gold" ? "pod-product-gold" : "pod-lineup"}
                alt={`HoloDock Pod in ${FINISH_SPEC[f].name} on a dark desk, a session floating above it. Render.`}
                ratio={4 / 3}
                sizes="(min-width: 1024px) 55vw, 100vw"
                priority={f === seen[0]}
                className="h-full"
              />
            </div>
          ))}
          <span className="label-mono absolute bottom-3 left-4 text-ash">Render</span>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Line-up and finishes                                              */
/* ------------------------------------------------------------------ */

export function PodLineup({ finish, onFinish }: { finish: Finish; onFinish: (f: Finish) => void }) {
  return (
    <section className="border-b border-graphite py-20 lg:py-28">
      <div className="shell-brand">
        <Reveal>
          <PodSectionHeader
            n="01"
            label="Line-up"
            title="Three finishes, one ∞."
            standfirst="Anodised aluminium 6061 with a diamond-cut chamfer and sapphire windows. The ∞ on top is lit, and a ring light runs round the foot."
          />
        </Reveal>

        <Reveal className="mt-12">
          <PodImg
            shot="pod-lineup"
            alt="The three HoloDock Pod finishes side by side: Void, Gold and Blue deep. Render."
            ratio={16 / 9}
            sizes="(min-width: 1280px) 1200px, 100vw"
            className="rounded-[22px] border border-graphite"
          />
        </Reveal>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {FINISHES.map((f, i) => {
            const spec = FINISH_SPEC[f];
            const active = f === finish;
            return (
              <Reveal key={f} delay={i * 80}>
                <button
                  type="button"
                  onClick={() => onFinish(f)}
                  aria-pressed={active}
                  className={`block w-full overflow-hidden rounded-[22px] border bg-carbon text-left transition-colors ${
                    active ? "border-blue-light" : "border-graphite hover:border-ash/50"
                  }`}
                >
                  <PodImg
                    shot={`pod-product-${f}`}
                    alt={`HoloDock Pod in ${spec.name}. Render.`}
                    ratio={1}
                    sizes="(min-width: 768px) 33vw, 100vw"
                  />
                  <div className="p-5">
                    <div className="flex items-center justify-between">
                      <span className="text-[1.125rem] font-semibold text-white">{spec.name}</span>
                      {active && <span className="label-mono text-blue-light">Selected</span>}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2">
                      <Swatch colour={spec.body} label={`Body ${spec.body}`} />
                      <Swatch colour={spec.infinity} label={spec.infinityName} />
                      <Swatch colour={spec.ring} label={spec.ringName} />
                    </div>
                  </div>
                </button>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3. 3D viewer                                                         */
/* ------------------------------------------------------------------ */

export function PodViewerSection({
  finish,
  onFinish,
}: {
  finish: Finish;
  onFinish: (f: Finish) => void;
}) {
  return (
    <section className="border-b border-graphite py-20 lg:py-28">
      <div className="shell-brand grid gap-10 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-16">
        <Reveal>
          <PodIndex n="02" label="In 3D" />
          <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[3rem]">Turn it over.</h2>
          <p className="mt-5 max-w-md text-[0.95rem] leading-relaxed text-muted-foreground">
            The pod on its HoloDock Base. Ø60 × 18 mm, with the projector window in the ∞'s right
            loop, the sensor window in its left, one side button and USB-C on the back.
          </p>
          <div className="mt-8">
            <FinishSwitcher finish={finish} onChange={onFinish} name="viewer-finish" />
          </div>
        </Reveal>
        <Reveal delay={80}>
          <PodViewer finish={finish} />
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Inside                                                            */
/* ------------------------------------------------------------------ */

const LAYERS = [
  "Top cap",
  "∞ light guide and windows",
  "Light engine and sensors",
  "Main board",
  "Battery",
  "Qi2 coil and ferrite",
  "Bottom shell",
];

export function PodInside() {
  return (
    <section className="border-b border-graphite py-20 lg:py-28">
      <div className="shell-brand">
        <Reveal>
          <PodSectionHeader
            n="03"
            label="Inside"
            title="Seven layers, 18 mm."
            standfirst="From the sapphire-windowed cap down to the Qi2 coil, everything stacks on one axis."
          />
        </Reveal>
        <div className="mt-12 grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-center">
          <Reveal>
            <PodImg
              shot="pod-exploded"
              alt="Exploded view of the HoloDock Pod showing its seven layers stacked on one axis. Render."
              ratio={4 / 5}
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="mx-auto max-w-md rounded-[22px] border border-graphite"
            />
          </Reveal>
          <Reveal delay={80}>
            <ol className="divide-y divide-graphite border-y border-graphite">
              {LAYERS.map((layer, i) => (
                <li key={layer} className="flex items-baseline gap-5 py-3.5">
                  <span className="label-mono w-6 text-gold">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-[1rem] text-white">{layer}</span>
                </li>
              ))}
            </ol>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Tech                                                              */
/* ------------------------------------------------------------------ */

export function PodTechSection() {
  return (
    <section id="tech" className="scroll-mt-20 border-b border-graphite py-20 lg:py-28">
      <div className="shell-brand">
        <Reveal>
          <PodSectionHeader
            n="04"
            label="Tech"
            title="How it works."
            standfirst="Every figure here is a rev B design target, not a measured result. The CLI and tool names are proposed."
          />
        </Reveal>
        <div className="mt-12">
          <PodTech />
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Charging and desk setups                                          */
/* ------------------------------------------------------------------ */

export function PodCharging() {
  const cards = [
    {
      name: "HoloDock Base",
      shot: "pod-top-void" as const,
      fallback: "pod-hero-void" as const,
      alt: "HoloDock Pod sitting in its round charging Base. Render.",
      facts: ["Ø74 × 7 mm disc", "1.2 mm recess holds the pod", "Qi2 15 W (target)"],
      setting: "Charger",
      href: undefined,
    },
    {
      name: "HoloDock Mat",
      shot: "pod-desk-gaming" as const,
      fallback: "pod-desk-work" as const,
      alt: "HoloDock Pod on the gold charging ring of the HoloDock Mat at a desk. Render.",
      facts: [
        "900 × 400 × 4 mm desk mat",
        "Gold Qi2 charging ring, top right",
        "Qi2 15 W (target), powered by USB-C from your PC",
      ],
      setting: "Add-on",
      href: "#mat",
    },
  ];
  return (
    <section className="border-b border-graphite py-20 lg:py-28">
      <div className="shell-brand">
        <Reveal>
          <PodSectionHeader
            n="05"
            label="Charging"
            title="Set it down to charge."
            standfirst="USB-C PD 15 W on the back, or Qi2 15 W from the Base or the Mat. Both are design targets."
          />
        </Reveal>
        <div className="mt-12 grid gap-5 md:grid-cols-2">
          {cards.map((c, i) => (
            <Reveal key={c.name} delay={i * 80}>
              <article className="overflow-hidden rounded-[22px] border border-graphite bg-carbon">
                <PodImg
                  shot={c.shot}
                  fallback={c.fallback}
                  alt={c.alt}
                  ratio={16 / 10}
                  sizes="(min-width: 768px) 50vw, 100vw"
                />
                <div className="p-6">
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-[1.25rem] font-semibold text-white">{c.name}</h3>
                    <span className="label-mono rounded-[8px] border border-graphite px-2 py-1 text-ash">
                      {c.setting}
                    </span>
                  </div>
                  <ul className="mt-4 space-y-2 text-[0.9375rem] text-mist">
                    {c.facts.map((f) => (
                      <li key={f} className="flex gap-3">
                        <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ash" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  {c.href && (
                    <a
                      href={c.href}
                      className="mt-5 inline-block text-[0.875rem] font-semibold text-blue-light hover:underline"
                    >
                      Mat tech specs, sold separately →
                    </a>
                  )}
                </div>
              </article>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 6b. HoloDock Mat (add-on, sold separately)                           */
/* ------------------------------------------------------------------ */

const MAT_SPECS: Array<[string, ReactNode]> = [
  ["Size", "900 × 400 × 4 mm desk mat"],
  [
    "Charging",
    <>
      Qi2 wireless, 15 W <MatTarget />
    </>,
  ],
  ["Charging spot", "Gold ring, top right (exact spot still being decided)"],
  ["Power", "USB-C from your PC"],
  ["Works with", "HoloDock Pod. Set it on the ring and it charges, no Base needed"],
  ["Made for", "Work and gaming desks: keyboard, mouse and Pod on one surface"],
  ["Surface", "[MATERIAL]"],
  ["Certification", "Not certified yet"],
  ["Price", "To be announced · sold separately from the Pod"],
];

function MatTarget() {
  return <span className="label-mono ml-2 align-middle text-[0.625rem] text-gold">target</span>;
}

export function PodMat() {
  return (
    <section id="mat" className="scroll-mt-20 border-b border-graphite py-20 lg:py-28">
      <div className="shell-brand">
        <Reveal>
          <div className="grid gap-6 lg:grid-cols-[7rem_1fr] lg:gap-12">
            <PodIndex n="06" label="Add-on" />
            <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr] lg:items-end lg:gap-16">
              <div>
                <span className="label-mono inline-block rounded-full border border-gold px-3 py-1 text-gold">
                  Special add-on
                </span>
                <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[3rem] lg:text-[3.75rem]">
                  HoloDock Mat.
                </h2>
              </div>
              <p className="max-w-md text-[0.95rem] leading-relaxed text-muted-foreground">
                Your whole desk, with a charger in it. The Mat is sold separately, so you can add it
                with your Pod or later.
              </p>
            </div>
          </div>
        </Reveal>

        <div className="mt-12 grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-start">
          <Reveal>
            <PodImg
              shot="pod-desk-work"
              alt="HoloDock Pod charging on the gold ring of the HoloDock Mat, beside a keyboard and monitor. Render."
              ratio={16 / 9}
              sizes="(min-width: 1024px) 60vw, 100vw"
              className="rounded-[22px] border border-graphite"
            />
          </Reveal>
          <Reveal delay={80}>
            <p className="label-mono text-ash">Tech specs</p>
            <dl className="mt-4 divide-y divide-graphite border-y border-graphite">
              {MAT_SPECS.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[7.5rem_1fr] gap-4 py-3">
                  <dt className="label-mono pt-0.5 text-ash">{k}</dt>
                  <dd className="text-[0.9375rem] text-white">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <a
                href="/reserve#mat"
                className="inline-flex h-12 items-center gap-2 rounded-[14px] border border-gold px-6 text-[0.9375rem] font-semibold text-gold transition-colors hover:bg-gold hover:text-void"
              >
                Buy the Mat separately <ArrowRight aria-hidden className="h-4 w-4" />
              </a>
              <span className="text-[0.8125rem] text-ash">Render. Figures are design targets.</span>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 7. The app and Nova                                                  */
/* ------------------------------------------------------------------ */

export function PodApp() {
  return (
    <section className="border-b border-graphite py-20 lg:py-28">
      <div className="shell-brand grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:gap-16">
        <Reveal>
          <PodImg
            shot="pod-app"
            alt="The InfinityID app paired with a HoloDock Pod, showing the Talk to Nova button. Render."
            ratio={16 / 9}
            sizes="(min-width: 1024px) 45vw, 100vw"
            className="rounded-[22px] border border-graphite"
          />
        </Reveal>
        <Reveal delay={80}>
          <PodIndex n="07" label="The app and Nova" />
          <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[3rem]">
            Your phone holds the keys.
          </h2>
          <ul className="mt-8 space-y-6">
            <li className="flex gap-4">
              <span className="label-mono mt-1 text-gold">01</span>
              <p className="text-[1rem] leading-relaxed text-mist">
                <strong className="font-semibold text-white">Pair over Bluetooth.</strong> The
                passkey shows on the pod's ring light, so you can see which pod you're pairing.
              </p>
            </li>
            <li className="flex gap-4">
              <span className="label-mono mt-1 text-gold">02</span>
              <div className="text-[1rem] leading-relaxed text-mist">
                <span className="inline-flex h-10 items-center gap-2 rounded-[14px] bg-gold px-4 text-[0.9375rem] font-semibold text-void">
                  Talk to Nova
                </span>
                <p className="mt-3">
                  Ask out loud or tap. "Nova, move it left" does the same as the gesture.
                </p>
              </div>
            </li>
            <li className="flex gap-4">
              <span className="label-mono mt-1 text-gold">03</span>
              <p className="text-[1rem] leading-relaxed text-mist">
                <strong className="font-semibold text-white">Nova proposes, you approve.</strong>{" "}
                Every action is logged in the app.
              </p>
            </li>
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 8. Open questions                                                    */
/* ------------------------------------------------------------------ */

const OPEN = [
  ["Optics", "Aerial-imaging plate, head-tracked light field, or surface projection."],
  ["SoC", "Which XR-class chip with GPU and NPU."],
  ["Bluetooth vs Wi-Fi", "Whether Bluetooth LE alone carries enough for richer scenes."],
  ["Battery against height", "More than ~2 h of projection means a taller pod."],
  ["Mat charging spot", "Where the Qi2 ring sits on the Mat."],
  ["Name", "HoloDock Pod and HoloDock Studio are working names."],
  ["Certification", "Not started. No certifications are claimed yet."],
  ["CAD", "Final mechanical CAD is still in progress."],
] as const;

export function PodOpenQuestions() {
  return (
    <section className="border-b border-graphite py-20 lg:py-24">
      <div className="shell-brand grid gap-10 lg:grid-cols-[7rem_1fr] lg:gap-12">
        <PodIndex n="08" label="Open" />
        <div>
          <h2 className="display-tight text-[2rem] sm:text-[2.5rem]">What we're still deciding</h2>
          <dl className="mt-8 grid gap-x-10 sm:grid-cols-2">
            {OPEN.map(([k, v]) => (
              <div key={k} className="border-t border-graphite py-4">
                <dt className="text-[0.9375rem] font-semibold text-white">{k}</dt>
                <dd className="mt-1 text-[0.875rem] leading-relaxed text-muted-foreground">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-6 text-[0.875rem] text-ash">
            Ship date to be announced. Deposits and editions are on the reserve page.
          </p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 9. CTA band                                                          */
/* ------------------------------------------------------------------ */

export function PodCta() {
  return (
    <section className="py-20 lg:py-28">
      <div className="shell-brand">
        <div className="rounded-[22px] border border-graphite bg-carbon px-6 py-12 text-center sm:px-12">
          <h2 className="display-tight text-[2.25rem] sm:text-[3rem]">
            Put Nova <span className="text-gold">on your desk.</span>
          </h2>
          <p className="mx-auto mt-4 max-w-lg text-[0.95rem] leading-relaxed text-muted-foreground">
            Reserve a Pod with a deposit, or join the developer waitlist to build for SpatialOS.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <GoldButton href="/reserve#pod">
              Reserve a Pod <ArrowRight aria-hidden className="h-4 w-4" />
            </GoldButton>
            <a
              href="/waitlist"
              className="inline-flex h-12 items-center rounded-[14px] bg-blue-deep px-6 text-[0.9375rem] font-semibold text-white transition-colors hover:bg-blue"
            >
              Join the developer waitlist
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
