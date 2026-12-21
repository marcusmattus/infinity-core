import { useRef, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, Copy, ShieldCheck, Smartphone } from "lucide-react";
import { getStoreOffers, type StoreOffer } from "@/lib/store.functions";
import { PodImg } from "@/components/pod/PodImg";
import { PhoneFrame } from "@/components/app/PhoneScreens";
import { WaitlistForm } from "@/components/waitlist/WaitlistForm";
import { JourneyLine } from "@/components/journey/JourneyLine";
import { JourneyStage } from "@/components/journey/JourneyStage";
import { ChapterRail, JourneyFooter, JourneyNav } from "@/components/journey/JourneyChrome";
import { APP_STORE_URL, CHAPTERS, EXPLAINERS, FIRST_FUNNEL } from "@/components/journey/chapters";
import { PRODUCT_LINKS } from "@/lib/site";

const TITLE = "How HoloDock works — the hologram computer | InfinityID Labs";
const DESCRIPTION =
  "Your phone does the compute. HoloDock adds the light, the depth sensing and the space. Scroll through what it does, then join the waitlist, hold a device or get the app.";

export const Route = createFileRoute("/how-it-works")({
  loader: () => getStoreOffers(),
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
  component: HowItWorksPage,
});

function HowItWorksPage() {
  const offers = Route.useLoaderData();
  const wrap = useRef<HTMLElement | null>(null);
  // Everything shows until the line has measured itself, so server output and
  // no-JS readers get the whole page.
  const [reached, setReached] = useState(CHAPTERS.length - 1);
  const [complete, setComplete] = useState(false);
  const funnel = reached >= FIRST_FUNNEL;

  return (
    <div className="journey min-h-screen bg-void">
      <JourneyNav />
      <JourneyStage chapter={reached} funnel={funnel} />
      <ChapterRail current={reached} />

      <main ref={wrap} className="relative z-10">
        <JourneyLine wrap={wrap} onReach={setReached} onComplete={setComplete} />

        <Hero />

        {(["power", "depth", "anchors", "windows", "agent"] as const).map((id) => {
          const index = CHAPTERS.findIndex((c) => c.id === id);
          const copy = EXPLAINERS[id]!;
          return (
            <ExplainerChapter key={id} id={id} index={index} reached={reached}>
              <p className="label-mono text-blue-light">
                {CHAPTERS[index]?.number} · {copy.eyebrow}
              </p>
              <h2 className="display-tight mt-5 text-[2.25rem] text-white sm:text-[2.75rem]">
                {copy.title}
              </h2>
              <Points items={copy.points} />
            </ExplainerChapter>
          );
        })}

        <ExplainerChapter id="space" index={6} reached={reached}>
          <p className="label-mono text-blue-light">06 · The whole space</p>
          <h2 className="display-tight mt-5 text-[2.25rem] text-white sm:text-[2.75rem]">
            One phone. One dock. A room you can work in.
          </h2>
          <dl className="rule-grid mt-8 grid-cols-2 overflow-hidden rounded-[14px] border border-graphite">
            {[
              ["Compute", "Your phone"],
              ["Link", "USB-C"],
              ["Sensing", "Depth and gesture"],
              ["Software", "SpatialOS"],
            ].map(([term, value]) => (
              <div key={term} className="bg-carbon p-4">
                <dt className="label-mono text-ash">{term}</dt>
                <dd className="mt-2 text-[0.9375rem] font-semibold text-white">{value}</dd>
              </div>
            ))}
          </dl>
          <a
            href={PRODUCT_LINKS.pod}
            className="group mt-5 flex items-center justify-between gap-4 rounded-[14px] border border-graphite bg-void/60 p-4 transition-colors hover:border-blue-light"
          >
            <span>
              <span className="block text-sm font-semibold text-white">Meet the Pod</span>
              <span className="mt-1 block text-sm text-ash">Standalone, with Nova inside.</span>
            </span>
            <ArrowRight className="size-4 text-blue-light transition-transform group-hover:translate-x-0.5" />
          </a>
        </ExplainerChapter>

        <FunnelBand />

        <WaitlistChapter reached={reached} />
        <DepositChapter reached={reached} offers={offers} />
        <AppChapter reached={reached} complete={complete} />
      </main>

      <JourneyFooter />
    </div>
  );
}

/* ------------------------------------------------------------------ pieces */

/** A point on the line, positioned by the `.j-at-*` classes. */
function Anchor({
  kind,
  index,
  at,
  className = "",
}: {
  kind: "node" | "funnel" | "waypoint" | "end";
  index?: number;
  at?: "a" | "b" | "rail";
  className?: string;
}) {
  return (
    <span
      aria-hidden
      data-journey={kind}
      data-index={index}
      className={`absolute block size-px ${at ? `j-at-${at}` : ""} ${className}`}
    />
  );
}

function Points({ items }: { items: readonly string[] }) {
  return (
    <ul className="mt-8 space-y-px overflow-hidden rounded-[14px] border border-graphite bg-graphite">
      {items.map((item, i) => (
        <li key={item} className="flex items-baseline gap-4 bg-carbon/90 px-4 py-3.5">
          <span className="label-mono shrink-0 text-ash">{String(i + 1).padStart(2, "0")}</span>
          <span className="text-[0.9375rem] text-mist">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Hero() {
  return (
    <section
      id="start"
      className="relative flex min-h-svh items-end pb-16 max-lg:pt-[54svh] lg:items-center lg:pt-24 lg:pb-24"
    >
      <div className="j-col">
        <div className="relative">
          <Anchor kind="node" index={0} at="a" className="top-2" />
          <p className="label-mono text-gold">HoloDock · the hologram computer</p>
          <h1 className="display-tight mt-6 text-[2.875rem] text-white sm:text-[3.75rem] lg:text-[4.5rem]">
            A computer that lives <span className="gold-text">in the air.</span>
          </h1>
          <p className="mt-6 max-w-md text-[1rem] leading-relaxed text-mist">
            Dock your phone and HoloDock throws a SpatialOS session into the room: windows, an agent
            and objects you can walk around.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#waitlist"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-gold px-6 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
            >
              Join the waitlist <ArrowRight className="size-4" />
            </a>
            <a
              href="#power"
              className="inline-flex h-12 items-center rounded-full border border-graphite bg-void/40 px-6 text-sm font-semibold text-white backdrop-blur transition-colors hover:border-blue-light hover:text-blue-light"
            >
              See how it works
            </a>
          </div>
          <p className="label-mono mt-8 text-ash">Concept render. The optics are in development.</p>
        </div>
      </div>
    </section>
  );
}

function ExplainerChapter({
  id,
  index,
  reached,
  children,
}: {
  id: string;
  index: number;
  reached: number;
  children: ReactNode;
}) {
  const at = index % 2 === 0 ? "a" : "b";
  return (
    <section
      id={id}
      className="relative flex min-h-svh items-end pb-16 max-lg:pt-[54svh] lg:items-center lg:py-24"
    >
      <div className="j-col">
        <div className="relative">
          <Anchor kind="node" index={index} at={at} className="top-9" />
          <span
            aria-hidden
            className={`label-mono absolute top-9 hidden -translate-y-1/2 pl-5 text-ash lg:block j-at-${at}`}
          >
            {CHAPTERS[index]?.number}
          </span>
          <article
            data-reached={reached >= index}
            className="j-card glass max-w-[500px] rounded-[22px] p-6 sm:p-8"
          >
            {children}
          </article>
        </div>
      </div>
    </section>
  );
}

/** The bend between the explainer and the funnel: the line sweeps to the left rail. */
function FunnelBand() {
  return (
    <div className="relative h-[40svh] lg:h-[55svh]">
      <Anchor kind="waypoint" className="j-band-a top-0" />
      <Anchor kind="waypoint" className="j-band-rail bottom-0" />
      <p className="label-mono absolute top-1/2 right-5 -translate-y-1/2 text-right text-gold lg:right-56">
        Three steps from here
      </p>
    </div>
  );
}

function FunnelChapter({
  id,
  index,
  reached,
  children,
}: {
  id: string;
  index: number;
  reached: number;
  children: ReactNode;
}) {
  const step = CHAPTERS[index]?.funnel;
  return (
    <section id={id} className="relative py-20 lg:flex lg:min-h-svh lg:items-center lg:py-28">
      <div className="j-funnel w-full">
        <div className="relative">
          <Anchor kind="funnel" index={index} at="rail" className="top-3.5" />
          <div data-reached={reached >= index} className="j-card">
            {step && (
              <span className="label-mono inline-flex items-center gap-2 rounded-full border border-gold/60 px-3 py-1.5 text-gold">
                Step {step.step} · {step.label}
              </span>
            )}
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ funnel */

function WaitlistChapter({ reached }: { reached: number }) {
  return (
    <FunnelChapter id="waitlist" index={7} reached={reached}>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-start">
        <div>
          <h2 className="display-tight text-[2.5rem] text-white sm:text-[3.25rem]">
            Get in line for the <span className="gold-text">light.</span>
          </h2>
          <p className="mt-5 max-w-md text-[0.9375rem] leading-relaxed text-mist">
            Invite friends to move up. Confirmed referrals go first.
          </p>

          {/* What arrives after confirming. A picture of the card, not the card. */}
          <figure className="mt-8 max-w-md rounded-[22px] border border-graphite bg-carbon p-5">
            <figcaption className="label-mono text-ash">After you confirm</figcaption>
            <p className="mt-3 text-sm text-mist">Your place in the queue, and a link to share.</p>
            <div aria-hidden className="mt-4 flex items-center gap-2">
              <span className="flex h-10 min-w-0 flex-1 items-center truncate rounded-[12px] border border-graphite bg-void px-3 font-mono text-[0.8125rem] text-ash">
                infinityidlabs.xyz/waitlist?ref=••••••••
              </span>
              <span className="flex h-10 items-center gap-1.5 rounded-[12px] border border-graphite px-3 text-[0.8125rem] font-semibold text-white">
                <Copy className="size-3.5" /> Copy
              </span>
            </div>
          </figure>
        </div>
        <WaitlistForm source="holodock" askPersona={false} />
      </div>
      <a
        href={PRODUCT_LINKS.waitlist}
        className="mt-6 inline-block text-sm font-semibold text-blue-light hover:underline"
      >
        More about the waitlist
      </a>
    </FunnelChapter>
  );
}

function DepositChapter({
  reached,
  offers,
}: {
  reached: number;
  offers: Record<"holodock" | "pod" | "mat", StoreOffer>;
}) {
  const price = (offer: StoreOffer) => offer.label ?? "[PRICE]";
  return (
    <FunnelChapter id="deposit" index={8} reached={reached}>
      <h2 className="display-tight mt-6 text-[2.5rem] text-white sm:text-[3.25rem]">
        Hold a device from the first run.
      </h2>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        <DepositCard
          image={
            <PodImg
              shot="pod-hero-void"
              alt="The HoloDock in the void finish, lit against black. Concept render."
              ratio={4 / 3}
              sizes="(min-width: 768px) 30vw, 100vw"
            />
          }
          kind="Device"
          name="HoloDock"
          line="The dock for your phone. One USB-C cable, and the phone drives the light."
          price={`${price(offers.holodock)} deposit`}
        >
          <a
            href={PRODUCT_LINKS.buyHolodock}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
          >
            Reserve a HoloDock <ArrowRight className="size-4" />
          </a>
        </DepositCard>

        <DepositCard
          image={
            <PodImg
              shot="pod-product-gold"
              fallback="pod-lineup"
              alt="HoloDock Pod in the gold finish. Concept render."
              ratio={4 / 3}
              sizes="(min-width: 768px) 30vw, 100vw"
            />
          }
          kind="Device"
          name="HoloDock Pod"
          line="Standalone, Nova inside."
          price={`${price(offers.pod)} deposit`}
        >
          <a
            href={PRODUCT_LINKS.buyPod}
            className="inline-flex h-11 items-center rounded-full border border-graphite px-5 text-sm font-semibold text-white transition-colors hover:border-gold hover:text-gold"
          >
            Reserve a Pod
          </a>
          <a
            href={PRODUCT_LINKS.buyMat}
            className="label-mono mt-3 inline-flex w-fit items-center rounded-full border border-gold/50 px-3 py-1 text-gold hover:border-gold"
          >
            Mat, special add-on
          </a>
        </DepositCard>

        <DepositCard
          image={<TerminalArt />}
          kind="Software"
          name="SpatialOS Dev Kit"
          line="SDK access starts before hardware ships, on the SpatialOS simulator."
          price="Start building today"
        >
          <a
            href="/devkit"
            className="inline-flex h-11 items-center rounded-full border border-graphite px-5 text-sm font-semibold text-blue-light transition-colors hover:border-blue-light"
          >
            Open the dev kit
          </a>
        </DepositCard>
      </div>

      <ul className="mt-8 flex flex-col gap-3 text-sm text-mist sm:flex-row sm:flex-wrap sm:gap-x-8">
        {[
          "Fully refundable before dispatch",
          "Deposit comes off the device price",
          "Balance due before dispatch",
        ].map((t) => (
          <li key={t} className="flex items-center gap-2">
            <ShieldCheck className="size-4 shrink-0 text-blue-light" /> {t}
          </li>
        ))}
      </ul>
    </FunnelChapter>
  );
}

function DepositCard({
  image,
  kind,
  name,
  line,
  price,
  children,
}: {
  image: ReactNode;
  kind: string;
  name: string;
  line: string;
  price: string;
  children: ReactNode;
}) {
  return (
    <article className="flex flex-col overflow-hidden rounded-[22px] border border-graphite bg-carbon">
      {image}
      <div className="flex flex-1 flex-col p-6">
        <p className="label-mono text-ash">{kind}</p>
        <h3 className="mt-2 text-[1.375rem] font-semibold text-white">{name}</h3>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-ash">{line}</p>
        <p className="mt-5 text-[1.25rem] font-semibold text-white">{price}</p>
        <div className="mt-auto flex flex-col items-start pt-6">{children}</div>
      </div>
    </article>
  );
}

/** The dev kit card's picture: the simulator in a terminal. */
function TerminalArt() {
  return (
    <div
      aria-hidden
      className="relative aspect-[4/3] overflow-hidden border-b border-graphite bg-void p-5 font-mono text-[0.75rem] leading-relaxed"
    >
      <div className="mb-4 flex gap-1.5">
        <span className="size-2.5 rounded-full bg-graphite" />
        <span className="size-2.5 rounded-full bg-graphite" />
        <span className="size-2.5 rounded-full bg-graphite" />
      </div>
      <p className="text-ash">
        <span className="text-blue-light">$</span> spatialos sim start
      </p>
      <p className="text-ash">› dock: simulated (USB-C)</p>
      <p className="text-ash">› scene: desk · 3 anchors</p>
      <p className="text-mist">
        <Check className="mr-1 inline size-3 text-blue-light" />
        session live on :4317
      </p>
      <p className="mt-2 text-ash">
        <span className="text-blue-light">$</span> <span className="soft-pulse">▍</span>
      </p>
    </div>
  );
}

function AppChapter({ reached, complete }: { reached: number; complete: boolean }) {
  const badge = (
    <>
      <Smartphone className="size-6 shrink-0" />
      <span className="flex flex-col leading-none">
        <span className="text-[0.625rem] font-medium">Download on the</span>
        <span className="mt-1 text-[1.25rem] font-semibold tracking-[-0.02em]">App Store</span>
      </span>
    </>
  );
  const badgeClass = `relative inline-flex h-14 items-center gap-3 rounded-[12px] border border-[#3a3a42] bg-black px-5 text-white ${
    complete ? "j-pulse-once" : ""
  }`;

  return (
    <FunnelChapter id="app" index={9} reached={reached}>
      <div className="mt-6 grid gap-12 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div>
          <h2 className="display-tight text-[2.5rem] text-white sm:text-[3.25rem]">
            Your phone runs it. <span className="gold-text">HoloDock shows it.</span>
          </h2>
          <p className="mt-5 max-w-md text-[0.9375rem] leading-relaxed text-mist">
            InfinityOS pairs the dock, scans the room and keeps the log of every tool Nova calls.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-4">
            {APP_STORE_URL ? (
              <a href={APP_STORE_URL} className={badgeClass}>
                <Anchor kind="end" className="top-1/2 left-0" />
                {badge}
              </a>
            ) : (
              <span className={badgeClass} aria-label="App Store, coming soon">
                <Anchor kind="end" className="top-1/2 left-0" />
                {badge}
              </span>
            )}
            {!APP_STORE_URL && <span className="label-mono text-gold">Coming soon</span>}
          </div>

          <a
            href="/app"
            className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-blue-light hover:underline"
          >
            What the app does <ArrowRight className="size-4" />
          </a>
        </div>

        <div className="flex flex-col items-center gap-3 lg:items-end">
          <PhoneFrame screen="space" width={240} />
          <p className="label-mono text-ash">Design mockup</p>
        </div>
      </div>
    </FunnelChapter>
  );
}
