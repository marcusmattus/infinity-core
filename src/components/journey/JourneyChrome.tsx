import { useEffect, useState } from "react";
import { InfinityMark, Wordmark } from "@/components/infinity/Wordmark";
import { SITE, CONTACT_MAILTO, PRODUCT_LINKS } from "@/lib/site";
import { CHAPTERS } from "./chapters";

const NAV: Array<[string, string]> = [
  ["HoloDock", PRODUCT_LINKS.holodock],
  ["Pod", PRODUCT_LINKS.pod],
  ["Dev kit", "/devkit"],
  ["App", "/app"],
];

/** Transparent over the stage, blurred black once the page has scrolled. */
export function JourneyNav() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        scrolled ? "border-b border-graphite bg-void/85 backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className="flex h-16 items-center justify-between gap-6 px-5 lg:px-10">
        <a href="/" aria-label="InfinityID Labs — home">
          <Wordmark markClassName="h-5 w-10" />
        </a>
        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {NAV.map(([label, href]) => (
            <a
              key={label}
              href={href}
              className="text-[0.8125rem] font-semibold text-white transition-colors hover:text-blue-light"
            >
              {label}
            </a>
          ))}
        </nav>
        <a
          href={PRODUCT_LINKS.buyHolodock}
          className="rounded-full bg-gold px-5 py-2.5 text-[0.8125rem] font-semibold text-void transition-colors hover:bg-gold-light"
        >
          Reserve
        </a>
      </div>
    </header>
  );
}

/** Desktop only: the chapter list, current in white, done in gold, upcoming in ash. */
export function ChapterRail({ current }: { current: number }) {
  return (
    <nav
      aria-label="Chapters"
      className="fixed top-1/2 right-8 z-40 hidden -translate-y-1/2 lg:block"
    >
      <ol className="space-y-3 border-l border-graphite pl-4">
        {CHAPTERS.map((c, i) => {
          const state = i === current ? "current" : i < current ? "done" : "next";
          return (
            <li key={c.id}>
              <a
                href={`#${c.id}`}
                aria-current={state === "current" ? "step" : undefined}
                className={`label-mono flex items-center gap-2 transition-colors hover:text-blue-light ${
                  state === "current"
                    ? "text-white"
                    : state === "done"
                      ? "text-gold"
                      : "text-ash/60"
                }`}
              >
                <span className="tabular-nums">{c.number}</span>
                {c.rail}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

const FOOTER_LINKS: Array<[string, string]> = [
  ["HoloDock", PRODUCT_LINKS.holodock],
  ["Pod", PRODUCT_LINKS.pod],
  ["Dev kit", "/devkit"],
  ["App", "/app"],
  ["Waitlist", PRODUCT_LINKS.waitlist],
  ["Reserve", PRODUCT_LINKS.buyHolodock],
];

export function JourneyFooter() {
  return (
    <footer className="relative z-30 border-t border-graphite bg-void">
      <div className="flex flex-col gap-8 px-5 py-12 lg:flex-row lg:items-center lg:justify-between lg:px-10">
        <div className="flex items-center gap-4">
          <InfinityMark className="h-8 w-16" />
          <span className="font-display text-sm font-semibold text-white">{SITE.name}</span>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-3">
          {FOOTER_LINKS.map(([label, href]) => (
            <a
              key={label}
              href={href}
              className="text-sm font-semibold text-mist hover:text-blue-light"
            >
              {label}
            </a>
          ))}
        </nav>
        <a href={CONTACT_MAILTO} className="label-mono text-ash hover:text-blue-light">
          {SITE.contactEmail}
        </a>
      </div>
    </footer>
  );
}
