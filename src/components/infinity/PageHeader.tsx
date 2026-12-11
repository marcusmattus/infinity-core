import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Wordmark } from "./Wordmark";

const SITE_LINKS: Array<[string, string]> = [
  ["HoloDock", "/holodock"],
  ["Pod", "/pod"],
  ["My Pod", "/pod/me"],
  ["Dev Kit", "/devkit"],
  ["Platform", "/platform"],
  ["Waitlist", "/waitlist"],
  ["Company", "/#company"],
];

/**
 * The header every route outside the index shares. The index keeps its own
 * nav for in-page anchors, with the same routes.
 */
export function PageHeader({
  cta = { label: "Join waitlist", href: "/waitlist" },
}: {
  cta?: { label: string; href: string };
}) {
  const [open, setOpen] = useState(false);
  const [path, setPath] = useState("");

  useEffect(() => setPath(window.location.pathname), []);

  const isCurrent = (href: string) => href === path;

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-graphite bg-void/85 backdrop-blur-xl">
      <div className="shell flex h-16 items-center justify-between gap-6">
        <a href="/" aria-label="InfinityID Labs — home">
          <Wordmark markClassName="h-5 w-10" />
        </a>

        <nav className="hidden items-center gap-7 lg:flex" aria-label="Primary">
          {SITE_LINKS.map(([label, href]) => (
            <a
              key={label}
              href={href}
              aria-current={isCurrent(href) ? "page" : undefined}
              className="text-[0.8125rem] font-semibold text-white transition-colors hover:text-blue-light aria-[current=page]:text-gold"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a
            href={cta.href}
            className="hidden rounded-full bg-gold px-5 py-2.5 text-[0.8125rem] font-semibold text-void transition-colors hover:bg-gold-light sm:inline-flex"
          >
            {cta.label}
          </a>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="site-mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            className="flex items-center justify-center rounded-[0.875rem] border border-graphite p-2.5 text-white lg:hidden"
          >
            {open ? <X className="size-4" /> : <Menu className="size-4" />}
          </button>
        </div>
      </div>

      <nav
        id="site-mobile-nav"
        aria-label="Primary, mobile"
        hidden={!open}
        className="border-t border-graphite bg-void lg:hidden"
      >
        <ul className="shell flex flex-col py-2">
          {SITE_LINKS.map(([label, href]) => (
            <li key={label}>
              <a
                href={href}
                onClick={() => setOpen(false)}
                aria-current={isCurrent(href) ? "page" : undefined}
                className="block border-b border-graphite py-4 text-sm font-semibold text-white aria-[current=page]:text-gold"
              >
                {label}
              </a>
            </li>
          ))}
          <li>
            <a href={cta.href} className="block py-4 text-sm font-semibold text-gold">
              {cta.label}
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
