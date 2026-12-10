import { createServerFn } from "@tanstack/react-start";

/**
 * One Stripe Payment Link per thing you can buy, so each device and add-on is
 * bought separately. Same model as the deposit: no Checkout API, no webhook,
 * no key — everything is managed in the Stripe dashboard. The HoloDock entry
 * reads the existing deposit variables unchanged.
 *
 * Every item is a refundable deposit, not the full price. The fallback labels
 * match the live Payment Links (£299 / £199 / £79); they are only a display
 * string, so if a price changes in Stripe the matching `*_PRICE_LABEL` must
 * change with it or the page will quote a number the checkout does not charge.
 */

export const STORE_ITEMS = ["holodock", "pod", "mat"] as const;
export type StoreItem = (typeof STORE_ITEMS)[number];
export type StoreOffer = { link: string | null; label: string | null };

const STRIPE_LINK = /^https:\/\/(buy|checkout)\.stripe\.com\//;

function read(linkVar: string, labelVar: string, fallbackLabel: string | null): StoreOffer {
  const link = process.env[linkVar]?.trim() ?? "";
  const label = process.env[labelVar]?.trim() || fallbackLabel;
  return { link: STRIPE_LINK.test(link) ? link : null, label };
}

export const getStoreOffers = createServerFn({ method: "GET" }).handler(
  async (): Promise<Record<StoreItem, StoreOffer>> => ({
    holodock: read("STRIPE_PAYMENT_LINK", "DEPOSIT_LABEL", "£299"),
    pod: read("STRIPE_PAYMENT_LINK_POD", "POD_PRICE_LABEL", "£199"),
    mat: read("STRIPE_PAYMENT_LINK_MAT", "MAT_PRICE_LABEL", "£79"),
  }),
);
