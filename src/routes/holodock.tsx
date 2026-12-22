import { createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/infinity/PageHeader";
import { SiteFooter } from "@/components/infinity/SiteFooter";
import { Reveal } from "@/components/infinity/Reveal";
import { HoloDockScrollScene } from "@/components/holodock/HoloDockScrollScene";
import { HoloDockExplorer } from "@/components/holodock/HoloDockExplorer";
import { PRODUCT_LINKS } from "@/lib/site";

const TITLE = "Explore the HoloDock from the inside — InfinityID Labs";
const DESCRIPTION =
  "An interactive teardown of the HoloDock: twelve groups on one assembly axis, from the top cover through the optics, sensors and agent processor to the base — then SpatialOS comes up.";

export const Route = createFileRoute("/holodock")({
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
  component: HoloDockPage,
});

const ctas = [
  { label: "Reserve HoloDock", href: PRODUCT_LINKS.buyHolodock, primary: true },
  { label: "Join waitlist", href: PRODUCT_LINKS.waitlist, primary: false },
  { label: "How it works", href: "/how-it-works", primary: false },
  { label: "Meet the Pod", href: "/pod", primary: false },
];

function HoloDockPage() {
  return (
    <div className="min-h-screen bg-background">
      <PageHeader />

      <main className="pt-16">
        <a
          href="/pod"
          className="block border-b border-border bg-void py-2.5 text-center text-[0.8125rem] font-semibold text-white transition-colors hover:text-blue-light"
        >
          Meet the HoloDock Pod: standalone, Bluetooth, Nova inside →
        </a>

        {/* Hero. */}
        <section className="relative overflow-hidden border-b border-border">
          <div
            className="blueprint-fade pointer-events-none absolute inset-0 opacity-50"
            aria-hidden
          />
          <div className="shell relative py-20 sm:py-28">
            <Reveal>
              <a
                href="/"
                className="label-mono inline-flex items-center gap-2 text-steel transition-colors hover:text-electric"
              >
                <ArrowLeft className="size-3.5" />
                HoloDock
              </a>

              <h1 className="display-tight mt-8 max-w-4xl text-[2.75rem] sm:text-[4rem] lg:text-[5.25rem]">
                Explore the <span className="gradient-text">HoloDock</span>
                <br />
                <span className="text-steel">from the inside.</span>
              </h1>

              <p className="mt-8 max-w-xl text-[0.95rem] leading-relaxed text-muted-foreground">
                HoloDock turns a phone into a spatial computer. Every layer inside it exists to put
                a holographic image in the room, track what is around it, and let an agent act on
                what it sees. Scroll to take the device apart, layer by layer.
              </p>

              <a
                href="#explorer"
                className="label-mono mt-8 inline-flex items-center gap-2 border border-border px-4 py-3 text-steel transition-colors hover:border-electric hover:text-electric"
              >
                Skip to the interactive explorer
                <span aria-hidden>→</span>
              </a>
              <a
                href="/how-it-works"
                className="label-mono mt-8 ml-3 inline-flex items-center gap-2 border border-border px-4 py-3 text-gold transition-colors hover:border-gold"
              >
                How it works, in one scroll
                <span aria-hidden>→</span>
              </a>

              <dl className="mt-14 grid max-w-3xl gap-px bg-border sm:grid-cols-3">
                {[
                  ["12", "Addressable groups"],
                  ["7", "Advanced systems"],
                  ["52 × 14 mm", "Machined body"],
                ].map(([value, term]) => (
                  <div key={term} className="bg-background py-6 pr-6">
                    <dt className="font-display text-3xl font-semibold tracking-[-0.035em]">
                      {value}
                    </dt>
                    <dd className="label-mono mt-2 text-steel">{term}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </section>

        <HoloDockScrollScene />
        <HoloDockExplorer />

        {/* CTA. */}
        <section className="border-b border-border">
          <div className="shell py-20 sm:py-28">
            <Reveal className="border border-border bg-surface p-7 sm:p-12">
              <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
                <div>
                  <h2 className="display-tight text-[2.25rem] sm:text-[3rem]">
                    Bring <span className="gradient-text">HoloDock</span> home.
                  </h2>
                  <p className="mt-6 max-w-xl text-sm leading-relaxed text-muted-foreground">
                    Reserve a HoloDock, or join the waitlist to hear first when it ships. HoloDock
                    Pod is the standalone sibling: Bluetooth, battery, Nova inside.
                  </p>
                </div>

                <div>
                  <div className="grid grid-cols-1 gap-px bg-border sm:grid-cols-2">
                    {ctas.map((cta) => (
                      <a
                        key={cta.label}
                        href={cta.href}
                        className={`px-5 py-3.5 text-sm font-semibold transition-colors ${
                          cta.primary
                            ? "gradient-fill text-primary-foreground hover:opacity-90"
                            : "bg-surface text-foreground hover:text-electric"
                        }`}
                      >
                        {cta.label}
                      </a>
                    ))}
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
