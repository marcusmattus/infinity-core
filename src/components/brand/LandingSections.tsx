import type React from "react";
import { Box, Code2, Crosshair, Smartphone, type LucideIcon } from "lucide-react";
import { PodImg } from "@/components/pod/PodImg";
import { InfinityMark } from "@/components/infinity/Wordmark";
import { Reveal } from "@/components/infinity/Reveal";
import { CONTACT_MAILTO, PRODUCT_LINKS, SITE } from "@/lib/site";
import { PhoneFrame } from "@/components/app/PhoneScreens";

/* Section eyebrow: "01 — PLATFORM". Gold for the voice, blue for the device. */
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

export function BrandHero() {
  return (
    <section id="top" className="relative overflow-hidden pt-28 pb-24 sm:pt-32 sm:pb-32">
      <div className="shell-brand relative flex flex-col items-center text-center">
        <div className="relative w-full max-w-[420px]">
          {/* Blue halo only: the stage light behind the mark, never mixed with gold. */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-[-18%_-12%] rounded-[50%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-blue-deep)_42%,transparent),transparent)] blur-2xl"
          />
          <InfinityMark className="relative h-auto w-full" animated />
        </div>

        <p className="label-mono mt-8 rounded-full border border-graphite px-3.5 py-1.5 text-[0.625rem] text-ash">
          The human interface layer
        </p>

        <h1 className="display-tight mt-7 max-w-4xl text-[3rem] sm:text-[4.5rem] lg:text-[5.25rem]">
          The interface <span className="text-gold">leaves the screen.</span>
        </h1>

        <p className="mt-7 max-w-xl text-base leading-relaxed text-ash sm:text-[1.0625rem]">
          InfinityID Labs connects people, AI agents and the spaces around them — from your phone,
          to HoloDock, to the city.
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
            className="rounded-full border border-graphite px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-ash"
          >
            Buy HoloDock
          </a>
        </div>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- platform */

const LAYERS: Array<{ name: string; body: string; icon: LucideIcon; tile: string }> = [
  {
    name: "HumanOS",
    body: "The grounding layer on your phone: your identity, your permissions, your agents.",
    icon: Smartphone,
    tile: "bg-gold text-void",
  },
  {
    name: "SpatialOS",
    body: "Space, sensors and devices — the room becomes part of the interface.",
    icon: Box,
    tile: "bg-gold-light text-void",
  },
  {
    name: "Openware",
    body: "MCP Gateway and Agent Kernel: agents reach software, sensors and devices safely.",
    icon: Code2,
    tile: "bg-blue text-white",
  },
  {
    name: "Quantum Infra",
    body: "The secure compute and identity backbone every agent action is signed against.",
    icon: Crosshair,
    tile: "bg-white text-void",
  },
];

export function PlatformSection() {
  return (
    <section id="platform" className="py-20 sm:py-24">
      <div className="shell-brand">
        <Reveal className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-end">
          <div>
            <Eyebrow index="01" label="Platform" />
            <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[2.75rem]">
              One loop. You at the centre.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-ash lg:justify-self-end">
            The physical world on one side, the digital on the other. The spark where they meet is a
            verified human — every agent action traces back to one.
          </p>
        </Reveal>

        <Reveal className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" delay={80}>
          {LAYERS.map(({ name, body, icon: Icon, tile }) => (
            <article
              key={name}
              className="rounded-[22px] border border-graphite bg-carbon p-6 sm:min-h-[11rem]"
            >
              <span className={`flex size-8 items-center justify-center rounded-[8px] ${tile}`}>
                <Icon className="size-4" />
              </span>
              <h3 className="mt-5 text-base font-bold tracking-tight">{name}</h3>
              <p className="mt-2 text-[0.8125rem] leading-relaxed text-ash">{body}</p>
            </article>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/* --------------------------------------------------------------- holodock */

const SPECS: Array<[string, string]> = [
  ["Form factor", "138 × 52 mm"],
  ["Optical nodes", "12"],
  ["Connects", "USB-C"],
];

export function HoloDockPanel() {
  return (
    <section id="holodock" className="py-12 sm:py-16">
      <div className="shell-brand">
        <Reveal className="grid items-center gap-10 rounded-[22px] border border-graphite bg-carbon p-7 sm:p-12 lg:grid-cols-[1fr_1fr]">
          <div>
            <Eyebrow index="02" label="HoloDock" tone="blue" />
            <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[2.75rem]">
              Your phone, now a spatial computer.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-ash">
              The phone keeps the compute, storage and apps. HoloDock adds the light field, the
              depth sensing and the space to put things in. InfinityOS on iPhone runs it.
            </p>

            <dl className="mt-8 grid max-w-md grid-cols-3 gap-4 border-t border-graphite pt-5">
              {SPECS.map(([term, value]) => (
                <div key={term}>
                  <dt className="label-mono text-[0.5625rem] text-ash">{term}</dt>
                  <dd className="mt-2 font-mono text-[0.8125rem] text-white">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="/reserve"
                className="rounded-full bg-gold px-5 py-3 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
              >
                Reserve yours
              </a>
              <a
                href="/holodock"
                className="rounded-full border border-graphite px-5 py-3 text-sm font-semibold text-blue-light transition-colors hover:border-blue-light"
              >
                Explore the teardown
              </a>
            </div>
            <a
              href="/pod"
              className="mt-5 inline-block text-sm font-semibold text-blue-light underline-offset-4 hover:underline"
            >
              New: meet the HoloDock Pod, with Nova inside →
            </a>
          </div>

          {/* Square render, bounded so the panel keeps the proportions the
              landscape line drawing gave it. */}
          <div className="flex justify-center">
            <PodImg
              shot="pod-product-void"
              alt="The HoloDock Pod in the void finish, its gold infinity mark lit on the top face and a blue ring glowing at its base. Render."
              ratio={1}
              sizes="(min-width: 1024px) 20rem, 60vw"
              className="w-full max-w-[20rem] rounded-[18px]"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* -------------------------------------------------------------- mobile app */

const APP_STEPS: Array<[string, string]> = [
  ["Dock your phone", "Set it on HoloDock and pair. The phone keeps the compute and the apps."],
  ["Map your space", "Optics finds your surfaces and anchors, then you pick how near windows sit."],
  ["Talk to Solar", "Ask for what you want. Your crew of agents asks before anything changes."],
];

export function AppSection() {
  return (
    <section id="app" className="py-20 sm:py-24">
      <div className="shell-brand">
        <Reveal className="grid items-center gap-12 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <Eyebrow index="04" label="The app" />
            <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[2.75rem]">
              InfinityOS, <span className="text-gold">in your pocket.</span>
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-ash">
              The InfinityOS app is how you run HoloDock: set up your space, place apps around you
              and talk to your assistant. Solar speaks in gold, Nova in blue.
            </p>
            <ol className="mt-8 flex max-w-md flex-col gap-4 border-t border-graphite pt-6">
              {APP_STEPS.map(([title, body], i) => (
                <li key={title} className="flex gap-4">
                  <span className="font-mono text-xs text-gold">0{i + 1}</span>
                  <span>
                    <span className="block text-sm font-bold">{title}</span>
                    <span className="mt-1 block text-[0.8125rem] leading-relaxed text-ash">
                      {body}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href="/app"
                className="rounded-full bg-gold px-5 py-3 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
              >
                How it works with HoloDock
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
          </div>

          <div className="relative flex items-end justify-center gap-5">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-[10%] top-[15%] bottom-[5%] rounded-[50%] bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-gold-deep)_30%,transparent),transparent)] blur-2xl"
            />
            <PhoneFrame screen="space" width={260} className="relative" />
            <PhoneFrame screen="voice" width={230} className="relative mb-10 hidden sm:block" />
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ---------------------------------------------------------------- pillars */

const PILLARS: Array<{
  numeral: string;
  name: string;
  body: string;
  tone: "gold" | "neutral" | "blue";
}> = [
  {
    numeral: "I",
    name: "HoloDock",
    body: "USB-C spatial hardware that extends the phone you already own.",
    tone: "gold",
  },
  {
    numeral: "II",
    name: "City Mobility & Grid",
    body: "The interface for smart city and fleet operations — people, vehicles and infrastructure on one layer.",
    tone: "neutral",
  },
  {
    numeral: "III",
    name: "Healthcare Distribution",
    body: "Getting wellbeing products to the people who need them, tracked end to end.",
    tone: "blue",
  },
];

const PILLAR_TONE = {
  gold: "bg-[linear-gradient(160deg,color-mix(in_oklab,var(--color-gold-deep)_14%,var(--color-carbon)),var(--color-carbon)_60%)]",
  neutral: "bg-carbon",
  blue: "bg-[linear-gradient(160deg,color-mix(in_oklab,var(--color-blue-deep)_22%,var(--color-carbon)),var(--color-carbon)_60%)]",
} as const;

export function PillarsBand() {
  return (
    <section id="pillars" className="py-20 sm:py-24">
      <div className="shell-brand">
        <Reveal>
          <Eyebrow index="05" label="Three pillars" tone="blue" />
          <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[2.75rem]">
            From your hand to the whole city.
          </h2>
        </Reveal>

        <Reveal className="mt-10 grid gap-3 md:grid-cols-3" delay={80}>
          {PILLARS.map((pillar) => (
            <article
              key={pillar.name}
              className={`rounded-[22px] border border-graphite p-6 sm:min-h-[9.5rem] ${PILLAR_TONE[pillar.tone]}`}
            >
              <p
                className={`font-mono text-xs ${pillar.tone === "gold" ? "text-gold" : "text-blue-light"}`}
              >
                {pillar.numeral}
              </p>
              <h3 className="mt-4 text-lg font-bold tracking-tight">{pillar.name}</h3>
              <p className="mt-2 text-[0.8125rem] leading-relaxed text-ash">{pillar.body}</p>
            </article>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

/* -------------------------------------------------------- contact + footer */

export function ContactBand() {
  return (
    <section id="company" className="py-16 sm:py-20">
      <div className="shell-brand">
        <Reveal className="flex flex-col gap-8 rounded-[22px] bg-gold p-8 text-void sm:p-12 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="display-tight text-[2.25rem] sm:text-[2.75rem]">
              Build the next
              <br />
              interface with us.
            </h2>
            <p className="mt-4 text-sm font-medium">
              Partners, pilots and investors — we’d love to hear from you.
            </p>
          </div>
          <a
            href={CONTACT_MAILTO}
            className="self-start rounded-full bg-void px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-carbon lg:self-auto"
          >
            {SITE.contactEmail}
          </a>
        </Reveal>
      </div>
    </section>
  );
}

const FOOTER_COLUMNS: Array<{ title: string; links: Array<[string, string]> }> = [
  {
    title: "Developers",
    links: [
      ["SpatialOS docs", "/spatialos"],
      ["Build with code", "/code"],
      ["MCP Gateway", "/mcp"],
      ["Dev Kit", "/devkit"],
    ],
  },
  {
    title: "Hardware",
    links: [
      ["HoloDock", PRODUCT_LINKS.holodock],
      ["HoloDock Pod", PRODUCT_LINKS.pod],
      ["Buy HoloDock", PRODUCT_LINKS.buyHolodock],
      ["Buy the Mat", PRODUCT_LINKS.buyMat],
    ],
  },
  {
    title: "Company",
    links: [
      ["Platform deep dive", "/platform"],
      ["InfinityOS app", "/app"],
      ["Waitlist", PRODUCT_LINKS.waitlist],
      ["Contact", CONTACT_MAILTO],
    ],
  },
];

export function BrandFooter() {
  return (
    <footer className="border-t border-graphite">
      <div className="shell-brand grid gap-10 py-12 sm:grid-cols-[1.4fr_repeat(3,1fr)]">
        <div>
          <InfinityMark className="h-5 w-10" />
          <p className="mt-4 max-w-xs text-[0.8125rem] leading-relaxed text-ash">
            The human interface layer: people, AI agents and the spaces around them.
          </p>
        </div>
        {FOOTER_COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <p className="label-mono text-[0.625rem] text-gold">{column.title}</p>
            <ul className="mt-4 space-y-2.5">
              {column.links.map(([label, href]) => (
                <li key={label}>
                  <a href={href} className="text-[0.8125rem] text-mist hover:text-blue-light">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="shell-brand flex flex-col gap-3 border-t border-graphite py-7 text-[0.6875rem] text-ash sm:flex-row sm:items-center sm:justify-between">
        <p>
          {SITE.legalName} · Company no. {SITE.companyNumber} · {SITE.jurisdiction}
        </p>
        <p className="flex flex-wrap gap-x-4 gap-y-1">
          <a href={CONTACT_MAILTO} className="text-blue-light hover:underline">
            {SITE.contactEmail}
          </a>
          <span>{SITE.address}</span>
        </p>
      </div>
      {/* Credits required by the AnimatedWebs free licence for the hero dome and Nova orb. */}
      <div className="shell-brand flex flex-wrap gap-x-4 gap-y-1 pb-7 text-[0.6875rem] text-ash">
        <a
          href="https://animatedwebs.com/templates/threeui-structure-flow?ref=credit"
          className="hover:text-blue-light"
        >
          Motion by AnimatedWebs
        </a>
        <a
          href="https://animatedwebs.com/templates/iridescent-voice-orb?ref=credit"
          className="hover:text-blue-light"
        >
          Motion by AnimatedWebs
        </a>
      </div>
    </footer>
  );
}

/* --------------------------------------------------------------- waitlist */

const STEPS: Array<[string, string]> = [
  [
    "Join the list",
    "Your email, and what you'd build. We send one confirmation link — no newsletter.",
  ],
  [
    "Hold a unit",
    "Optional, and separate from the list: a refundable deposit holds a HoloDock from the first run.",
  ],
  ["Hear first", "Dev kit timing, the SpatialOS SDK and the MCP Gateway — before anyone else."],
];

export function WaitlistBand({ form }: { form: React.ReactNode }) {
  return (
    <section id="waitlist" className="py-20 sm:py-24">
      <div className="shell-brand grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <Reveal>
          <Eyebrow index="08" label="Waitlist" />
          <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[2.75rem]">
            Be first to hold <span className="text-gold">the light.</span>
          </h2>
          <ol className="mt-8 space-y-5">
            {STEPS.map(([name, body], index) => (
              <li key={name} className="flex gap-4">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-graphite font-mono text-[0.6875rem] text-gold">
                  {index + 1}
                </span>
                <span>
                  <span className="block text-sm font-bold">{name}</span>
                  <span className="mt-1 block text-[0.8125rem] leading-relaxed text-ash">
                    {body}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </Reveal>
        <Reveal delay={80}>{form}</Reveal>
      </div>
    </section>
  );
}
