import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { PodImg } from "@/components/pod/PodImg";
import { Reveal } from "@/components/infinity/Reveal";
import type { StoreItem, StoreOffer } from "@/lib/store.functions";

type Entry = {
  id: StoreItem;
  name: string;
  kind: "Device" | "Add-on";
  line: string;
  facts: string[];
  specs: { label: string; href: string };
  buyLabel: string;
  image: ReactNode;
};

const ENTRIES: Entry[] = [
  {
    id: "pod",
    name: "HoloDock Pod",
    kind: "Device",
    line: "Standalone. Nova on your desk, paired with the app over Bluetooth only.",
    facts: ["Ø60 × 18 mm (target)", "Void, Gold or Blue deep", "Rendering and tracking on board"],
    specs: { label: "Pod tech specs", href: "/pod#tech" },
    buyLabel: "Reserve a Pod",
    image: (
      <PodImg
        shot="pod-lineup"
        alt="The three HoloDock Pod finishes on their charging bases. Render."
        ratio={16 / 9}
        sizes="(min-width: 768px) 50vw, 100vw"
      />
    ),
  },
  {
    id: "holodock",
    name: "HoloDock",
    kind: "Device",
    line: "The dock for your phone. Plug into USB-C and the phone drives the projection.",
    facts: ["52 × 14 mm", "One cable for power and data", "Phone drives the projection"],
    specs: { label: "HoloDock teardown", href: "/holodock" },
    buyLabel: "Reserve a HoloDock",
    image: (
      <PodImg
        shot="pod-hero-void"
        alt="The HoloDock in the void finish, lit against black. Render."
        ratio={16 / 9}
        sizes="(min-width: 768px) 50vw, 100vw"
      />
    ),
  },
];

const MAT: Entry = {
  id: "mat",
  name: "HoloDock Mat",
  kind: "Add-on",
  line: "A full desk mat with a Qi2 charging ring built in. Set the Pod down on the gold ring and it charges.",
  facts: [
    "900 × 400 × 4 mm",
    "Qi2 15 W ring, top right (target)",
    "Powered by USB-C from your PC",
    "Sold separately",
  ],
  specs: { label: "Mat tech specs", href: "/pod#mat" },
  buyLabel: "Buy the Mat",
  image: (
    <PodImg
      shot="pod-desk-work"
      alt="HoloDock Pod charging on the gold ring of the HoloDock Mat, beside a keyboard and monitor. Render."
      ratio={16 / 9}
      sizes="(min-width: 1024px) 55vw, 100vw"
    />
  ),
};

function withEmail(link: string, email?: string) {
  if (!email) return link;
  const url = new URL(link);
  url.searchParams.set("prefilled_email", email);
  return url.toString();
}

function Buy({
  entry,
  offer,
  email,
}: {
  entry: Entry;
  offer: StoreOffer;
  email?: string | undefined;
}) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <div>
        <p className="label-mono text-ash">Deposit</p>
        <p className="mt-1 text-[1.5rem] font-semibold text-white">
          {offer.label ?? <span className="text-ash">[PRICE]</span>}
        </p>
      </div>
      {offer.link ? (
        <a
          href={withEmail(offer.link, email)}
          className="inline-flex h-11 items-center gap-2 rounded-[14px] bg-gold px-5 text-[0.875rem] font-semibold text-void transition-colors hover:bg-gold-light"
        >
          {entry.buyLabel} <ArrowRight aria-hidden className="h-4 w-4" />
        </a>
      ) : (
        <span className="inline-flex h-11 items-center rounded-[14px] border border-graphite px-5 text-[0.875rem] font-semibold text-ash">
          Opening soon
        </span>
      )}
      <a
        href={entry.specs.href}
        className="text-[0.875rem] font-semibold text-blue-light hover:underline"
      >
        {entry.specs.label}
      </a>
    </div>
  );
}

function Facts({ facts }: { facts: string[] }) {
  return (
    <ul className="mt-4 space-y-1.5 text-[0.875rem] text-mist">
      {facts.map((f) => (
        <li key={f} className="flex gap-3">
          <span aria-hidden className="mt-2 h-1 w-1 shrink-0 rounded-full bg-ash" />
          {f}
        </li>
      ))}
    </ul>
  );
}

/**
 * Everything you can buy, each with its own Stripe Payment Link: the two
 * devices, then the Mat as a separate add-on.
 */
export function DeviceList({
  offers,
  email,
}: {
  offers: Record<StoreItem, StoreOffer>;
  email?: string | undefined;
}) {
  return (
    <div>
      <p className="label-mono text-ash">
        <span className="text-gold">Devices</span> — each bought on its own
      </p>
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {ENTRIES.map((entry, i) => (
          <Reveal key={entry.id} delay={i * 80}>
            <article
              id={entry.id}
              className="flex h-full scroll-mt-24 flex-col overflow-hidden rounded-[22px] border border-graphite bg-carbon"
            >
              {entry.image}
              <div className="flex flex-1 flex-col p-6">
                <p className="label-mono text-ash">{entry.kind}</p>
                <h3 className="mt-2 text-[1.375rem] font-semibold text-white">{entry.name}</h3>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
                  {entry.line}
                </p>
                <Facts facts={entry.facts} />
                <div className="mt-auto pt-6">
                  <Buy entry={entry} offer={offers[entry.id]} email={email} />
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </div>

      <p className="label-mono mt-14 text-ash">
        <span className="text-gold">Add-ons</span> — sold separately
      </p>
      <Reveal className="mt-6">
        <article
          id="mat"
          className="grid scroll-mt-24 overflow-hidden rounded-[22px] border border-gold/50 bg-carbon lg:grid-cols-[1.2fr_1fr]"
        >
          {MAT.image}
          <div className="flex flex-col p-6 sm:p-8">
            <span className="label-mono w-fit rounded-full border border-gold px-3 py-1 text-gold">
              Special add-on
            </span>
            <h3 className="mt-4 text-[1.5rem] font-semibold text-white">{MAT.name}</h3>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-muted-foreground">
              {MAT.line}
            </p>
            <Facts facts={MAT.facts} />
            <div className="mt-auto pt-6">
              <Buy entry={MAT} offer={offers.mat} email={email} />
            </div>
          </div>
        </article>
      </Reveal>

      <p className="mt-6 text-[0.875rem] leading-relaxed text-ash">
        Each amount is a refundable deposit, not the full price. It comes off what the device costs,
        and the balance is due before dispatch.
      </p>
    </div>
  );
}
