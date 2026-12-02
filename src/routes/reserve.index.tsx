import { createFileRoute } from "@tanstack/react-router";
import { ShieldCheck } from "lucide-react";
import { z } from "zod";
import { PageHeader } from "@/components/infinity/PageHeader";
import { SiteFooter } from "@/components/infinity/SiteFooter";
import { Reveal } from "@/components/infinity/Reveal";
import { getStoreOffers } from "@/lib/store.functions";
import { DeviceList } from "@/components/store/DeviceList";
import { CONTACT_MAILTO, SITE } from "@/lib/site";

const TITLE = "Reserve a HoloDock or a Pod — InfinityID Labs";
const DESCRIPTION =
  "Reserve a HoloDock or a HoloDock Pod from the first production run, and add the HoloDock Mat separately. Each is bought on its own.";

/**
 * The device list. Each device and add-on has its own Stripe Payment Link, on
 * its own system. The waitlist (Supabase) never depends on it, and it never
 * looks anyone up on the waitlist.
 */
export const Route = createFileRoute("/reserve/")({
  validateSearch: z.object({ email: z.string().email().max(320).optional().catch(undefined) }),
  loader: () => getStoreOffers(),
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
    ],
  }),
  component: ReservePage,
});

const TERMS: Array<[string, string]> = [
  [
    "Counts towards the price",
    "A deposit comes off the device price; the balance is due before dispatch.",
  ],
  ["Fully refundable", `Change your mind any time before dispatch: write to ${SITE.contactEmail}.`],
  ["First production run", "Deposits are allocated in the order they arrive."],
];

function ReservePage() {
  const offers = Route.useLoaderData();
  const { email } = Route.useSearch();

  return (
    <div className="min-h-screen bg-background">
      <PageHeader cta={{ label: "Explore the device", href: "/holodock" }} />

      <main className="pt-16">
        <section className="relative overflow-hidden border-b border-border">
          <div
            className="blueprint-fade pointer-events-none absolute inset-0 opacity-50"
            aria-hidden
          />
          <div className="shell relative py-20 sm:py-28">
            <Reveal>
              <p className="label-mono text-gold">Reserve</p>
              <h1 className="display-tight mt-8 max-w-3xl text-[2.75rem] sm:text-[4rem]">
                Reserve your device
                <br />
                <span className="text-gold">from the first run.</span>
              </h1>
              <p className="mt-8 max-w-xl text-[0.95rem] leading-relaxed text-muted-foreground">
                Pick a device, then add the Mat if you want it. Each one is bought on its own, and
                none of it depends on the waitlist: you don't need to be on the list to reserve, and
                joining the list never asks you to pay.
              </p>
            </Reveal>

            <div className="mt-16">
              <DeviceList offers={offers} email={email} />
            </div>

            <Reveal className="rule-grid mt-16 lg:grid-cols-[1.1fr_1fr]" delay={80}>
              <div className="bg-background p-7 sm:p-10">
                <p className="label-mono text-steel">How the deposit works</p>
                <ol className="mt-8 space-y-px bg-border">
                  {TERMS.map(([name, detail], index) => (
                    <li key={name} className="flex items-start gap-4 bg-background py-5">
                      <span className="label-mono shrink-0 text-electric">
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span>
                        <span className="block text-sm font-semibold">{name}</span>
                        <span className="mt-1.5 block text-sm leading-relaxed text-muted-foreground">
                          {detail}
                        </span>
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-surface p-7 sm:p-10">
                <p className="label-mono text-steel">Paying</p>
                <p className="mt-8 flex items-start gap-2 text-sm leading-relaxed text-ash">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-blue-light" />
                  <span>
                    Every device and add-on has its own checkout, handled by Stripe; we never see
                    your card. Questions:{" "}
                    <a href={CONTACT_MAILTO} className="text-blue-light hover:underline">
                      {SITE.contactEmail}
                    </a>
                  </span>
                </p>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <SiteFooter base="/platform" />
    </div>
  );
}
