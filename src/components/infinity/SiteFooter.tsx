import { InfinityMark, Wordmark } from "./Wordmark";
import { CONTACT_MAILTO, SITE } from "@/lib/site";

const columns: Array<{ title: string; items: Array<{ label: string; href: string }> }> = [
  {
    title: "Device",
    items: [
      { label: "HoloDock", href: "/holodock" },
      { label: "Interactive teardown", href: "/holodock#explorer" },
      { label: "HoloDock Pod", href: "/pod" },
      { label: "How it works", href: "/how-it-works" },
    ],
  },
  {
    title: "Explore",
    items: [
      { label: "The spatial city", href: "/#explainer" },
      { label: "Nova", href: "/#nova" },
      { label: "Roadmap", href: "/#roadmap" },
    ],
  },
  {
    title: "Company",
    items: [
      { label: "Home", href: "/" },
      { label: "Waitlist", href: "/waitlist" },
      { label: "Reserve a HoloDock", href: "/reserve" },
    ],
  },
];

/** The footer the routes outside the index share. Every link is a full path. */
export function SiteFooter() {
  return (
    <footer className="relative overflow-hidden">
      <div className="blueprint-grid pointer-events-none absolute inset-0 opacity-30" aria-hidden />

      <div className="shell relative py-20 sm:py-24">
        <div className="flex items-start gap-6">
          <InfinityMark className="h-10 w-20 shrink-0" animated />
          <h2 className="display-tight max-w-2xl text-[2rem] sm:text-[3rem]">
            Build the interface between people and intelligent machines.
          </h2>
        </div>

        <div className="mt-20 grid gap-10 border-t border-border pt-12 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Wordmark markClassName="h-5 w-10" />
            <p className="label-mono mt-6 max-w-[15rem] text-steel">
              Identity at the centre of computing
            </p>
          </div>

          {columns.map((column) => (
            <nav key={column.title} aria-label={column.title}>
              <h3 className="text-sm font-semibold tracking-tight text-foreground">
                {column.title}
              </h3>
              <ul className="mt-5 space-y-3">
                {column.items.map((item) => (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                    >
                      {item.label}
                    </a>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-16 flex flex-col gap-3 border-t border-border pt-8 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-ash">
            © {new Date().getFullYear()} {SITE.legalName} · Company no. {SITE.companyNumber} ·{" "}
            {SITE.jurisdiction}
          </p>
          <a href={CONTACT_MAILTO} className="text-xs text-blue-light hover:underline">
            {SITE.contactEmail}
          </a>
        </div>
      </div>
    </footer>
  );
}
