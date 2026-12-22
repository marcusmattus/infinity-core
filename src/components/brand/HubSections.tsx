import { PodImg } from "@/components/pod/PodImg";
import { Reveal } from "@/components/infinity/Reveal";
import { PRODUCT_LINKS } from "@/lib/site";

/* Section eyebrow, same shape as the landing sections: "02 — DEVELOPERS". */
function Eyebrow({
  index,
  label,
  tone = "gold",
}: {
  index: string;
  label: string;
  tone?: "gold" | "blue";
}) {
  return (
    <p className={`label-mono ${tone === "gold" ? "text-gold" : "text-blue-light"}`}>
      {index} — {label}
    </p>
  );
}

/* --------------------------------------------------------------- hardware */

export function HardwareSection() {
  return (
    <section id="hardware" className="py-12 sm:py-16">
      <div className="shell-brand">
        <Reveal className="grid items-center gap-10 rounded-[22px] border border-graphite bg-carbon p-7 sm:p-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <Eyebrow index="06" label="Hardware" />
            <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[2.75rem]">
              HoloDock. Your phone, now a spatial computer.
            </h2>
            <p className="mt-5 max-w-md text-sm leading-relaxed text-ash">
              The phone keeps the compute and the apps. HoloDock adds the light field and the space
              to put things in. The Pod is the standalone version, and the Mat is a separate add-on
              for your desk.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <a
                href={PRODUCT_LINKS.buyHolodock}
                className="rounded-full bg-gold px-5 py-3 text-sm font-semibold text-void transition-colors hover:bg-gold-light"
              >
                Buy HoloDock
              </a>
              <a
                href={PRODUCT_LINKS.buyMat}
                className="rounded-full border border-gold px-5 py-3 text-sm font-semibold text-gold transition-colors hover:bg-gold hover:text-void"
              >
                Buy the Mat
              </a>
              <a
                href={PRODUCT_LINKS.holodock}
                className="rounded-full border border-graphite px-5 py-3 text-sm font-semibold text-blue-light transition-colors hover:border-blue-light"
              >
                Explore HoloDock
              </a>
            </div>

            <ul className="mt-8 grid max-w-md gap-2 border-t border-graphite pt-5 text-sm">
              <li>
                <a
                  href={PRODUCT_LINKS.pod}
                  className="font-semibold text-blue-light hover:underline"
                >
                  Meet the HoloDock Pod →
                </a>
              </li>
              <li>
                <a
                  href={PRODUCT_LINKS.buyPod}
                  className="font-semibold text-blue-light hover:underline"
                >
                  Reserve a Pod →
                </a>
              </li>
            </ul>
            <p className="mt-5 text-[0.75rem] text-ash">
              Opens the HoloDock product site. Reservations are refundable deposits.
            </p>
          </div>

          <div className="flex justify-center">
            <PodImg
              shot="pod-product-void"
              alt="The HoloDock Pod in the void finish, its gold infinity mark lit on the top face and a blue ring glowing at its base. Render."
              ratio={1}
              sizes="(min-width: 1024px) 22rem, 70vw"
              className="w-full max-w-[22rem] rounded-[18px]"
            />
          </div>
        </Reveal>
      </div>
    </section>
  );
}
