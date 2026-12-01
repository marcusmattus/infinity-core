import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/infinity/PageHeader";
import { SiteFooter } from "@/components/infinity/SiteFooter";
import { WaitlistOutcome } from "@/components/waitlist/WaitlistOutcome";
import { SITE } from "@/lib/site";

/** Where the Stripe Payment Link sends people after they pay the deposit. */
export const Route = createFileRoute("/reserve/thanks")({
  head: () => ({
    meta: [
      { title: "HoloDock reserved — InfinityID Labs" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Thanks,
});

function Thanks() {
  return (
    <div className="min-h-screen bg-background">
      <PageHeader cta={{ label: "Explore the device", href: "/holodock" }} />
      <main className="pt-16">
        <WaitlistOutcome
          eyebrow="Reserved"
          title="Your HoloDock is on hold."
          body={`Thank you. Stripe is emailing your receipt. The deposit counts towards the price and is fully refundable until dispatch: just write to ${SITE.contactEmail}.`}
          actions={[
            { label: "Join the waitlist for updates", href: "/waitlist", primary: true },
            { label: "Back to the site", href: "/" },
          ]}
        />
      </main>
      <SiteFooter base="/platform" />
    </div>
  );
}
