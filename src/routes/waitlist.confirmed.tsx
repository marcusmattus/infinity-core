import { useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Check, Copy } from "lucide-react";
import { z } from "zod";
import { PageHeader } from "@/components/infinity/PageHeader";
import { SiteFooter } from "@/components/infinity/SiteFooter";
import { WaitlistOutcome } from "@/components/waitlist/WaitlistOutcome";
import { getWaitlistStanding } from "@/lib/waitlist.functions";
import type { Standing } from "@/lib/waitlist/types";

/**
 * Where the confirmation link lands, and where the welcome email's "your
 * status" link points: the same page, keyed by the subscriber's share code.
 */
export const Route = createFileRoute("/waitlist/confirmed")({
  validateSearch: z.object({
    state: z.enum(["invalid"]).optional().catch(undefined),
    code: z
      .string()
      .regex(/^[0-9a-f]{8}$/)
      .optional()
      .catch(undefined),
  }),
  loaderDeps: ({ search }) => ({ code: search.code }),
  loader: async ({ deps }): Promise<Standing | null> =>
    deps.code ? getWaitlistStanding({ data: { code: deps.code } }) : null,
  head: () => ({
    // A status page carries someone's share code; keep it out of search results.
    meta: [
      { title: "Your waitlist place — InfinityID Labs" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Confirmed,
});

const SHARE_TEXT =
  "I just joined the HoloDock waitlist: a desk dock that turns your phone into a holographic display. Join through my link:";

function ShareLink({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked: the field is selectable, so the link is still one tap away.
    }
  }

  const encoded = encodeURIComponent(url);
  const text = encodeURIComponent(SHARE_TEXT);
  const intents: Array<[string, string]> = [
    ["X", `https://twitter.com/intent/tweet?text=${text}&url=${encoded}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${encoded}`],
    ["WhatsApp", `https://wa.me/?text=${text}%20${encoded}`],
    [
      "Email",
      `mailto:?subject=${encodeURIComponent("HoloDock waitlist")}&body=${text}%20${encoded}`,
    ],
  ];

  return (
    <div className="rounded-[22px] border border-graphite bg-carbon p-6 sm:p-8">
      <p className="label-mono text-steel">Your link</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          aria-label="Your referral link"
          className="h-12 w-full min-w-0 rounded-[14px] border border-graphite bg-void px-4 font-mono text-sm outline-none focus:border-blue-light"
        />
        <button
          type="button"
          onClick={copy}
          className="flex h-12 shrink-0 items-center justify-center gap-2 rounded-[14px] bg-gold px-6 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {intents.map(([label, href]) => (
          <a
            key={label}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-[8px] border border-graphite px-4 py-2.5 text-sm font-semibold text-ash transition-colors hover:border-border-strong hover:text-white"
          >
            {label}
          </a>
        ))}
      </div>
    </div>
  );
}

function Confirmed() {
  const { state } = Route.useSearch();
  const standing = Route.useLoaderData();
  const invalid = state === "invalid";

  if (invalid) {
    return (
      <Page>
        <WaitlistOutcome
          eyebrow="Link not recognised"
          title="That link has expired."
          body="Confirmation links are single use, and they stop working once used. If you have not confirmed yet, join again and we will send a fresh one."
          actions={[
            { label: "Join again", href: "/waitlist", primary: true },
            { label: "Explore the HoloDock", href: "/holodock" },
          ]}
        />
      </Page>
    );
  }

  if (!standing) {
    return (
      <Page>
        <WaitlistOutcome
          eyebrow="Confirmed"
          title="You're on the list."
          body="Nothing else to do. You will hear from us when the dev kit, the SDK or the MCP Gateway opens up — and from nobody else."
          actions={[
            { label: "Explore the HoloDock", href: "/holodock", primary: true },
            { label: "Start building", href: "/platform#build" },
          ]}
        />
      </Page>
    );
  }

  const referrals =
    standing.referrals === 0
      ? "No confirmed referrals yet."
      : `${standing.referrals} confirmed referral${standing.referrals === 1 ? "" : "s"}.`;

  return (
    <Page>
      <WaitlistOutcome
        eyebrow="You're on the list"
        title={`#${standing.position.toLocaleString("en-GB")} of ${standing.total.toLocaleString("en-GB")}`}
        body={`${referrals} First units and first SDK seats go out in queue order, and people with more confirmed referrals go first. Share your link: a friend counts once they confirm their own address.`}
        actions={[
          { label: "Reserve a unit", href: "/reserve", primary: true },
          { label: "Explore the HoloDock", href: "/holodock" },
        ]}
      >
        <div className="mb-8">
          <ShareLink url={standing.shareUrl} />
        </div>
      </WaitlistOutcome>
    </Page>
  );
}

function Page({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background">
      <PageHeader cta={{ label: "Explore the device", href: "/holodock" }} />
      <main className="pt-16">{children}</main>
      <SiteFooter base="/platform" />
    </div>
  );
}
