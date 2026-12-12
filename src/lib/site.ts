/** Company facts shown on more than one page. Safe to import from client code. */
export const SITE = {
  name: "InfinityID Labs",
  legalName: "InfinityID Labs Ltd",
  companyNumber: "16544998",
  jurisdiction: "England and Wales",
  address: "3rd Floor, 86–90 Paul Street, London EC2A 4NE",
  contactEmail: "hello@infinityidlabs.xyz",
} as const;

export const CONTACT_MAILTO = `mailto:${SITE.contactEmail}`;

/**
 * Base URL of the HoloDock & Pod product site (holodock-web, a separate app).
 * Set VITE_PRODUCT_SITE_URL once it has its own domain; until then it falls
 * back to the current Vercel deploy. No trailing slash.
 */
export const PRODUCT_SITE = (
  (import.meta.env["VITE_PRODUCT_SITE_URL"] as string | undefined) ||
  "https://holodock-web-cyan.vercel.app"
).replace(/\/+$/, "");

/** Where the company site sends people who want the hardware. */
export const PRODUCT_LINKS = {
  holodock: `${PRODUCT_SITE}/`,
  pod: `${PRODUCT_SITE}/pod`,
  buyHolodock: `${PRODUCT_SITE}/reserve#holodock`,
  buyPod: `${PRODUCT_SITE}/reserve#pod`,
  buyMat: `${PRODUCT_SITE}/reserve#mat`,
  waitlist: `${PRODUCT_SITE}/waitlist`,
} as const;
