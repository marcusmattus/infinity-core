import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { z } from "zod";
import { PageHeader } from "@/components/infinity/PageHeader";
import { SiteFooter } from "@/components/infinity/SiteFooter";
import { Reveal } from "@/components/infinity/Reveal";
import { getDepositOffer } from "@/lib/waitlist.functions";
import { CONTACT_MAILTO, SITE } from "@/lib/site";

const TITLE = "Reserve a HoloDock — InfinityID Labs";
const DESCRIPTION =
  "Hold a HoloDock from the first production run with a fully refundable deposit that counts towards the price.";

/**
 * The reservation deposit, on its own page and its own system: a Stripe
 * Payment Link. The waitlist (Supabase) never depends on it, and it never
 * looks anyone up on the waitlist.
 */
export const Route = createFileRoute("/reserve/")({
  validateSearch: z.object({ email: z.string().email().max(320).optional().catch(undefined) }),
  loader: () => getDepositOffer(),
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
    "The deposit comes off the HoloDock price; the balance is due before dispatch.",
  ],
  ["Fully refundable", `Change your mind any time before dispatch: write to ${SITE.contactEmail}.`],
  ["First production run", "Deposits are allocated in the order they arrive."],
];

function checkoutHref(link: string, email?: string) {
  if (!email) return link;
  const url = new URL(link);
  url.searchParams.set("prefilled_email", email);
  return url.toString();
}

function ReservePage() {
  const offer = Route.useLoaderData();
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
                Hold a HoloDock
                <br />
                <span className="text-gold">from the first run.</span>
              </h1>
              <p className="mt-8 max-w-xl text-[0.95rem] leading-relaxed text-muted-foreground">
                A {offer.label} deposit reserves your unit. It's separate from the waitlist: you
                don't need to be on the list to reserve, and joining the list never asks you to pay.
              </p>
            </Reveal>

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
                <div className="rounded-[22px] border border-gold/40 bg-void p-6 sm:p-8">
                  <p className="label-mono text-gold">Refundable deposit</p>
                  <p className="display-tight mt-4 text-[3rem] text-white">{offer.label}</p>

                  {offer.link ? (
                    <a
                      href={checkoutHref(offer.link, email)}
                      className="mt-6 inline-flex h-12 items-center gap-2 rounded-[14px] bg-gold px-6 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
                    >
                      <ArrowRight className="size-4" />
                      Reserve with a {offer.label} deposit
                    </a>
                  ) : (
                    <p className="mt-6 text-sm leading-relaxed text-ash">
                      Reservations open soon.{" "}
                      <a href="/waitlist" className="text-blue-light hover:underline">
                        Join the waitlist
                      </a>{" "}
                      to hear the moment they do.
                    </p>
                  )}

                  <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-ash">
                    <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-blue-light" />
                    <span>
                      Payment is handled by Stripe; we never see your card. Questions:{" "}
                      <a href={CONTACT_MAILTO} className="text-blue-light hover:underline">
                        {SITE.contactEmail}
                      </a>
                    </span>
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <SiteFooter base="/platform" />
    </div>
  );
}
