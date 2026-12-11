import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/infinity/PageHeader";
import { SiteFooter } from "@/components/infinity/SiteFooter";
import { ComputeSpace } from "@/components/space/ComputeSpace";
import { useScrollFocus, type Focus } from "@/components/space/focus";
import { DEFAULT_WINDOWS } from "@/components/space/windows";

const TITLE = "HoloDock, the hologram computer — InfinityID Labs";
const DESCRIPTION =
  "Dock your phone and HoloDock throws a SpatialOS session into the room: windows, an agent and objects that stay where you put them. Your phone does the compute; HoloDock adds the light, the depth sensing and the space.";

export const Route = createFileRoute("/holodock")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "product" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HoloDockPage,
});

const chapters: Array<{
  focus: Focus;
  index: string;
  label: string;
  title: string;
  body: string;
  points: string[];
}> = [
  {
    focus: "device",
    index: "01",
    label: "Power",
    title: "Dock your phone. The room boots.",
    body: "Plug in over USB-C and the aperture lights. Your phone keeps doing the compute, storage and apps. HoloDock adds the light, the sensing and the space to put things in.",
    points: [
      "USB-C to your phone",
      "Compute stays on the phone",
      "Ring light shows the session is live",
    ],
  },
  {
    focus: "depth",
    index: "02",
    label: "Depth",
    title: "It reads the room first.",
    body: "Before anything appears, the depth sensors sample the desk and the surfaces around it, so SpatialOS knows where things can sit and where your hands are.",
    points: [
      "Depth map of the surfaces nearby",
      "Hand and gesture tracking",
      "Range and rate are design targets",
    ],
  },
  {
    focus: "anchors",
    index: "03",
    label: "Anchors",
    title: "Things stay where you put them.",
    body: "Every window is pinned to a point in the room. Walk away, come back, dock again: the layout is where you left it.",
    points: [
      "Anchors saved per space",
      "Desk, kitchen, studio layouts",
      "Moves with a pinch or by voice",
    ],
  },
  {
    focus: "windows",
    index: "04",
    label: "Windows",
    title: "Windows without a monitor.",
    body: "Calendar beside you, code at eye level, a dashboard off to the side. Apps you already use get a spatial surface through Openware.",
    points: [
      "Phone apps, placed in the air",
      "Openware gives your app a spatial surface",
      "Look, point or ask to switch",
    ],
  },
  {
    focus: "agent",
    index: "05",
    label: "Agent",
    title: "An agent that asks first.",
    body: "Nova works through tools you connect over the MCP Gateway. It proposes a change, shows you exactly which tools it will call, and waits for your approval.",
    points: [
      "Proposals, never silent actions",
      "Every tool call logged on your phone",
      "Your own MCP servers, scoped and revocable",
    ],
  },
];

const stack: Array<[string, string]> = [
  ["Compute", "Your phone"],
  ["Link", "USB-C"],
  ["Sensing", "Depth and gesture"],
  ["Software", "SpatialOS"],
  ["Tools", "MCP Gateway"],
  ["Apps", "Openware"],
];

function HoloDockPage() {
  const focus = useScrollFocus("overview");

  return (
    <div className="relative min-h-screen bg-void text-white">
      <ComputeSpace device="dock" windows={DEFAULT_WINDOWS} focus={focus} fixed />
      <PageHeader cta={{ label: "Reserve a HoloDock", href: "/reserve" }} />

      <main className="relative z-10">
        {/* Hero: the whole space, alive. */}
        <section
          data-focus="overview"
          className="flex min-h-[100svh] items-end pb-20 pt-28 sm:items-center sm:pb-0"
        >
          <div className="shell w-full">
            <div className="max-w-xl">
              <p className="label-mono text-gold">HoloDock · the hologram computer</p>
              <h1 className="display-tight mt-6 text-[2.75rem] leading-[0.95] sm:text-[4.25rem] lg:text-[5.25rem]">
                A computer that lives <span className="text-gold">in the air.</span>
              </h1>
              <p className="mt-6 max-w-md text-[0.95rem] leading-relaxed text-mist">
                Dock your phone and HoloDock throws a SpatialOS session into the room: windows, an
                agent and objects you can walk around. The phone does the compute. HoloDock adds the
                light, the depth sensing and the space.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <a
                  href="/reserve"
                  className="rounded-full bg-gold px-6 py-3 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
                >
                  Reserve a HoloDock
                </a>
                <a
                  href="/waitlist"
                  className="rounded-full border border-graphite bg-void/60 px-6 py-3 text-sm font-semibold text-white backdrop-blur transition-colors hover:border-blue-light"
                >
                  Join the waitlist
                </a>
              </div>
              <p className="label-mono mt-10 max-w-sm text-ash">
                Concept render of a SpatialOS session. The optics are in development: this shows the
                interaction model, not a measured result.
              </p>
            </div>
          </div>
        </section>

        {chapters.map((chapter) => (
          <section
            key={chapter.index}
            data-focus={chapter.focus}
            className="flex min-h-[100svh] items-end py-24 sm:items-center"
          >
            <div className="shell w-full">
              <article className="max-w-md rounded-[22px] border border-graphite bg-void/70 p-7 backdrop-blur-xl sm:p-9">
                <p className="label-mono text-blue-light">
                  {chapter.index} — {chapter.label}
                </p>
                <h2 className="display-tight mt-5 text-[2rem] leading-[1] sm:text-[2.6rem]">
                  {chapter.title}
                </h2>
                <p className="mt-5 text-sm leading-relaxed text-mist">{chapter.body}</p>
                <ul className="mt-6 space-y-2.5 border-t border-graphite pt-5">
                  {chapter.points.map((point) => (
                    <li key={point} className="flex gap-3 text-[0.8125rem] text-ash">
                      <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-gold" aria-hidden />
                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            </div>
          </section>
        ))}

        {/* The whole space, pulled back. */}
        <section
          data-focus="overview"
          className="flex min-h-[100svh] items-end py-24 sm:items-center"
        >
          <div className="shell w-full">
            <div className="max-w-xl rounded-[22px] border border-graphite bg-void/75 p-7 backdrop-blur-xl sm:p-10">
              <p className="label-mono text-gold">06 — The whole space</p>
              <h2 className="display-tight mt-5 text-[2.25rem] leading-[1] sm:text-[3rem]">
                One phone. One dock. A room you can work in.
              </h2>
              <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-graphite sm:grid-cols-3">
                {stack.map(([term, value]) => (
                  <div key={term} className="bg-void/90 p-4">
                    <dt className="label-mono text-ash">{term}</dt>
                    <dd className="mt-2 text-sm font-semibold">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {[
                  {
                    label: "Take it apart",
                    href: "/holodock/inside",
                    note: "Interactive teardown",
                  },
                  { label: "Meet the Pod", href: "/pod", note: "Standalone, Nova inside" },
                  { label: "Your Pod page", href: "/pod/me", note: "Lay out your space" },
                ].map((link) => (
                  <a
                    key={link.href}
                    href={link.href}
                    className="group rounded-xl border border-graphite bg-void/60 p-4 transition-colors hover:border-blue-light"
                  >
                    <span className="block text-sm font-semibold">
                      {link.label}{" "}
                      <span aria-hidden className="text-blue-light">
                        →
                      </span>
                    </span>
                    <span className="label-mono mt-1 block text-ash">{link.note}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Reserve. */}
        <section className="relative border-t border-graphite bg-void">
          <div className="shell flex flex-col gap-8 py-20 sm:flex-row sm:items-end sm:justify-between sm:py-24">
            <div>
              <h2 className="display-tight text-[2.25rem] sm:text-[3.25rem]">
                Be first to hold <span className="text-gold">the light.</span>
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-ash">
                A refundable deposit holds a HoloDock from the first run. SDK access starts before
                hardware ships, on the SpatialOS simulator.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="/reserve"
                className="rounded-full bg-gold px-6 py-3 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
              >
                Reserve a HoloDock
              </a>
              <a
                href="/devkit"
                className="rounded-full border border-graphite px-6 py-3 text-sm font-semibold transition-colors hover:border-blue-light"
              >
                Try the dev kit
              </a>
            </div>
          </div>
        </section>
      </main>

      <div className="relative z-10 bg-void">
        <SiteFooter base="/platform" />
      </div>
    </div>
  );
}
