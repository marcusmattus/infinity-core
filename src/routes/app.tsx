import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { BrandNav } from "@/components/brand/BrandNav";
import { BrandFooter } from "@/components/brand/LandingSections";
import { Reveal } from "@/components/infinity/Reveal";
import { PhoneFrame, type ScreenId } from "@/components/app/PhoneScreens";

const TITLE = "InfinityOS app + HoloDock — how it works | InfinityID Labs";
const DESCRIPTION =
  "How the InfinityOS phone app runs HoloDock: create your space, dock and pair your phone, map your room with Optics, place apps around you and talk to Solar or Nova.";

export const Route = createFileRoute("/app")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AppPage,
});

type Step = {
  screen: ScreenId;
  label: string;
  title: string;
  body: string;
  points: string[];
};

const STEPS: Step[] = [
  {
    screen: "welcome",
    label: "Set up",
    title: "Create your space.",
    body: "Open InfinityOS and sign in. Setup is seven short steps and takes about four minutes.",
    points: [
      "Pick Personal, or Developer if you build apps. Developer adds the Model Lab.",
      "Choose a voice: Solar speaks in gold, Nova in blue. You can switch any time.",
      "Meet your crew: five agents that each look after one kind of job.",
    ],
  },
  {
    screen: "pair",
    label: "Pair",
    title: "Dock your phone.",
    body: "Set your phone on HoloDock and tap Pair. The status reads “HoloDock paired · 12 nodes live” once the optical nodes are up.",
    points: [
      "Camera lets Optics map your surfaces.",
      "Microphone lets your assistant hear you.",
      "Local network is how the app talks to HoloDock beside you.",
      "Motion keeps windows steady as you move. Every permission is optional and can be changed later.",
    ],
  },
  {
    screen: "scan",
    label: "Optics",
    title: "Map your space.",
    body: "Point the camera at your desk and move slowly from left to right. Optics marks surfaces in blue and anchors in gold as it finds them.",
    points: [
      "Surfaces are the flat places content can rest on, like the desk or a wall.",
      "Anchors are fixed points that keep a window in the same place when you look away.",
      "Orbit sets how far windows sit from you: near, mid or far. Lock the one that suits you.",
      "Rescan any time from the Scan tab if you move things around.",
    ],
  },
  {
    screen: "space",
    label: "Space",
    title: "Live in your space.",
    body: "Space is home. It shows what HoloDock is projecting right now, which agents are on, and anything waiting for you.",
    points: [
      "The counts show your mapped surfaces, anchors and open windows.",
      "Your crew sits below. A gold ring means that agent is working on something.",
      "Agents never change your space on their own. They send an approval card, and nothing happens until you tap Approve.",
    ],
  },
  {
    screen: "voice",
    label: "Voice",
    title: "Talk to Solar.",
    body: "Hold the orb in the middle of the tab bar, speak, then let go. Solar answers out loud and in text, and hands the work to the right agent.",
    points: [
      "Try “What can fit on my desk?” or “Put my calendar on the left.”",
      "When an agent needs to act, its approval card appears in the conversation.",
      "Switch between Solar and Nova at the top of the Voice tab.",
    ],
  },
];

const SPLIT: Array<[string, string]> = [
  [
    "Your phone",
    "Runs InfinityOS, your apps, your agents and your account. The compute stays here.",
  ],
  ["HoloDock", "Adds the light field, depth sensing and twelve optical nodes over USB-C."],
  [
    "You",
    "Approve every change an agent wants to make. Permissions can be switched off at any time.",
  ],
];

function AppPage() {
  return (
    <div className="min-h-screen bg-void">
      <BrandNav base="/" />
      <main>
        {/* Hero */}
        <section className="pt-28 pb-16 sm:pt-36 sm:pb-20">
          <div className="shell-brand grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <p className="label-mono text-gold">InfinityOS app — HoloDock</p>
              <h1 className="display-tight mt-6 text-[2.75rem] sm:text-[4rem] lg:text-[4.75rem]">
                Your phone runs it. <span className="text-gold">HoloDock shows it.</span>
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-ash sm:text-[1.0625rem]">
                InfinityOS is the InfinityID Labs app that turns your phone and a HoloDock into a
                spatial computer. Here is how to set it up and use it, one screen at a time.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="#steps"
                  className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3.5 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
                >
                  Walk through it <ArrowRight aria-hidden className="size-4" />
                </a>
                <a
                  href="/#waitlist"
                  className="rounded-full border border-graphite px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:border-ash"
                >
                  Join the waitlist
                </a>
              </div>
              <p className="mt-6 text-xs text-ash">
                Screens on this page are design mockups. InfinityOS is not in the app stores yet.
              </p>
            </div>
            <div className="flex justify-center">
              <PhoneFrame screen="welcome" width={280} />
            </div>
          </div>
        </section>

        {/* What does what */}
        <section className="py-12">
          <div className="shell-brand">
            <Reveal className="grid gap-3 md:grid-cols-3">
              {SPLIT.map(([who, what]) => (
                <article key={who} className="rounded-[22px] border border-graphite bg-carbon p-6">
                  <h2 className="text-base font-bold tracking-tight">{who}</h2>
                  <p className="mt-2 text-[0.8125rem] leading-relaxed text-ash">{what}</p>
                </article>
              ))}
            </Reveal>
          </div>
        </section>

        {/* Steps */}
        <section id="steps" className="scroll-mt-20 py-16 sm:py-20">
          <div className="shell-brand">
            <p className="label-mono text-blue-light">Five steps</p>
            <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[2.75rem]">
              From the box to your first window.
            </h2>

            <ol className="mt-14 flex flex-col gap-20 sm:gap-24">
              {STEPS.map((step, i) => (
                <li key={step.screen}>
                  <Reveal
                    className={`grid items-center gap-10 lg:grid-cols-2 lg:gap-16 ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}
                  >
                    <div className="flex justify-center">
                      <PhoneFrame screen={step.screen} width={270} />
                    </div>
                    <div>
                      <p className="label-mono text-ash">
                        <span className="text-gold">{String(i + 1).padStart(2, "0")}</span> —{" "}
                        {step.label}
                      </p>
                      <h3 className="display-tight mt-4 text-[2rem] sm:text-[2.5rem]">
                        {step.title}
                      </h3>
                      <p className="mt-4 max-w-lg text-[0.9375rem] leading-relaxed text-mist">
                        {step.body}
                      </p>
                      <ul className="mt-6 flex max-w-lg flex-col gap-3 border-t border-graphite pt-5">
                        {step.points.map((point) => (
                          <li key={point} className="flex gap-3 text-sm leading-relaxed text-ash">
                            <span
                              aria-hidden
                              className="mt-2 size-1.5 shrink-0 rounded-full bg-blue-light"
                            />
                            {point}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* CTA */}
        <section className="pt-8 pb-24">
          <div className="shell-brand">
            <div className="flex flex-col gap-6 rounded-[22px] border border-graphite bg-carbon p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="display-tight text-[2rem] sm:text-[2.75rem]">Be first to dock.</h2>
                <p className="mt-3 max-w-xl text-ash">
                  Join the waitlist to hear when InfinityOS and HoloDock are ready, or hold a unit
                  from the first run.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <a
                  href="/#waitlist"
                  className="inline-flex items-center gap-2 rounded-full bg-gold px-6 py-3.5 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
                >
                  Join the waitlist <ArrowRight aria-hidden className="size-4" />
                </a>
                <a
                  href="/reserve"
                  className="rounded-full border border-graphite px-6 py-3.5 text-sm font-semibold text-blue-light transition-colors hover:border-blue-light"
                >
                  Reserve a HoloDock
                </a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <BrandFooter />
    </div>
  );
}
