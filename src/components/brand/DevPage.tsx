import type React from "react";
import { ArrowRight } from "lucide-react";
import { BrandNav } from "@/components/brand/BrandNav";
import { BrandFooter } from "@/components/brand/LandingSections";
import { DEV_CARDS } from "@/components/brand/devCards";
import { Reveal } from "@/components/infinity/Reveal";
import { PRODUCT_LINKS } from "@/lib/site";

/**
 * Frame for /spatialos, /code and /mcp: brand header, an intro block with the
 * preview notice and an on-page index, the page's sections, then links to the
 * other developer pages and the hardware.
 */
export function DevPage({
  current,
  eyebrow,
  title,
  intro,
  toc,
  children,
}: {
  current: string;
  eyebrow: string;
  title: React.ReactNode;
  intro: string;
  toc: Array<[string, string]>;
  children: React.ReactNode;
}) {
  const others = DEV_CARDS.filter((card) => card.href !== current);
  return (
    <div className="min-h-screen bg-void">
      <BrandNav base="/" />
      <main>
        <section className="pt-32 pb-12 sm:pt-40">
          <div className="shell-brand grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <Reveal>
              <p className="label-mono text-blue-light">Developers — {eyebrow}</p>
              <h1 className="display-tight mt-5 max-w-3xl text-[2.75rem] sm:text-[4rem]">
                {title}
              </h1>
              <p className="mt-6 max-w-xl text-base leading-relaxed text-ash">{intro}</p>
              <p className="mt-6 inline-flex rounded-full border border-graphite px-3.5 py-1.5 text-[0.6875rem] text-mist">
                Developer preview · APIs are proposed and may change
              </p>
            </Reveal>
            <Reveal delay={80}>
              <nav
                aria-label="On this page"
                className="rounded-[22px] border border-graphite bg-carbon p-6"
              >
                <p className="label-mono text-[0.625rem] text-gold">On this page</p>
                <ul className="mt-4 space-y-2.5">
                  {toc.map(([label, href]) => (
                    <li key={href}>
                      <a href={href} className="text-sm text-mist hover:text-blue-light">
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </nav>
            </Reveal>
          </div>
        </section>

        {children}

        <section className="py-20">
          <div className="shell-brand">
            <p className="label-mono text-gold">Keep going</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {others.map(({ href, title: cardTitle, body }) => (
                <a
                  key={href}
                  href={href}
                  className="group rounded-[22px] border border-graphite bg-carbon p-6 transition-colors hover:border-blue-light"
                >
                  <span className="flex items-center gap-1.5 text-base font-bold">
                    {cardTitle}
                    <ArrowRight className="size-4 text-blue-light transition-transform group-hover:translate-x-0.5" />
                  </span>
                  <span className="mt-2 block text-[0.8125rem] leading-relaxed text-ash">
                    {body}
                  </span>
                </a>
              ))}
            </div>
            <div className="mt-6 flex flex-col gap-4 rounded-[22px] bg-gold p-7 text-void sm:flex-row sm:items-center sm:justify-between">
              <p className="text-lg font-bold">
                Build on the real thing. HoloDock ships with SpatialOS.
              </p>
              <div className="flex flex-wrap gap-2">
                <a
                  href={PRODUCT_LINKS.buyHolodock}
                  className="rounded-full bg-void px-5 py-3 text-sm font-semibold text-white hover:bg-carbon"
                >
                  Buy HoloDock
                </a>
                <a
                  href={PRODUCT_LINKS.buyMat}
                  className="rounded-full border border-void px-5 py-3 text-sm font-semibold hover:bg-void hover:text-white"
                >
                  Buy the Mat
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
