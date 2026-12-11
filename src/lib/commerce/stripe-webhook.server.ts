import "@tanstack/react-start/server-only";
import { sql } from "@/lib/sql.server";
import { logEvent } from "@/lib/waitlist/db.server";
import { verifyStripeSignature } from "@/lib/webhook-signatures.server";

/**
 * POST /api/stripe/webhook
 *
 * Records every completed deposit checkout (the three Payment Links) as a row
 * in `purchases`, links it to the waitlist subscriber with the same email,
 * and marks refunds. That row is what the live feed shows the moment someone
 * pays.
 *
 * Subscribe the endpoint in Stripe → Developers → Webhooks to:
 *   checkout.session.completed, checkout.session.async_payment_succeeded,
 *   charge.refunded
 */

type CheckoutSession = {
  id: string;
  amount_total: number | null;
  currency: string | null;
  payment_status: string;
  payment_intent: string | null;
  customer: string | null;
  customer_details?: { email?: string | null } | null;
  customer_email?: string | null;
  metadata?: Record<string, string> | null;
};

type Charge = { payment_intent: string | null; refunded: boolean };

type StripeEvent = { id: string; type: string; data: { object: unknown } };

/**
 * Which product a deposit was for. The Payment Links carry no product id on
 * the session, so the amount decides, overridable with metadata.product on
 * the link. Amounts are in minor units (pence).
 */
const PRODUCTS_BY_AMOUNT: Record<number, string> = {
  29900: "HoloDock",
  19900: "HoloDock Pod",
  7900: "HoloDock Mat",
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

async function recordCheckout(event: StripeEvent, session: CheckoutSession): Promise<void> {
  if (session.payment_status !== "paid") return; // async methods finish later

  const email =
    (session.customer_details?.email ?? session.customer_email ?? "").trim().toLowerCase() || null;
  const amount = session.amount_total ?? 0;
  const product = session.metadata?.["product"] ?? PRODUCTS_BY_AMOUNT[amount] ?? "Deposit";
  const currency = (session.currency ?? "gbp").toLowerCase();

  const [subscriber] = email
    ? await sql<{ id: string }[]>`select id from waitlist_subscribers where email = ${email}`
    : [];

  const inserted = await sql<{ id: string }[]>`
    insert into purchases (
      stripe_event_id, stripe_session_id, stripe_payment_intent_id, stripe_customer_id,
      product, amount, currency, email, subscriber_id
    ) values (
      ${event.id}, ${session.id}, ${session.payment_intent}, ${session.customer},
      ${product}, ${amount}, ${currency}, ${email}, ${subscriber?.id ?? null}
    )
    on conflict do nothing
    returning id
  `;
  if (!inserted.length || !subscriber) return; // redelivery, or a buyer not on the list

  await sql`
    update waitlist_subscribers set
      deposit_status = 'paid',
      deposit_amount = ${amount},
      deposit_currency = ${currency},
      deposit_paid_at = now(),
      stripe_checkout_session_id = ${session.id},
      stripe_payment_intent_id = ${session.payment_intent},
      stripe_customer_id = ${session.customer}
    where id = ${subscriber.id}
  `;
  await logEvent(subscriber.id, "deposit_paid", {
    product,
    amount,
    currency,
    sessionId: session.id,
  });
}

async function recordRefund(charge: Charge): Promise<void> {
  if (!charge.refunded || !charge.payment_intent) return;
  const refunded = await sql<{ subscriber_id: string | null; product: string }[]>`
    update purchases set status = 'refunded', refunded_at = now()
    where stripe_payment_intent_id = ${charge.payment_intent} and status = 'paid'
    returning subscriber_id, product
  `;
  for (const row of refunded) {
    if (!row.subscriber_id) continue;
    await sql`
      update waitlist_subscribers set deposit_status = 'refunded'
      where id = ${row.subscriber_id} and stripe_payment_intent_id = ${charge.payment_intent}
    `;
    await logEvent(row.subscriber_id, "deposit_refunded", { product: row.product });
  }
}

export async function handleStripeWebhook(request: Request): Promise<Response> {
  const secret = process.env["STRIPE_WEBHOOK_SECRET"];
  if (!secret) return json({ error: "STRIPE_WEBHOOK_SECRET not set" }, 503);

  const payload = await request.text();
  if (!(await verifyStripeSignature(payload, request.headers.get("stripe-signature"), secret))) {
    return json({ error: "bad signature" }, 400);
  }

  const event = JSON.parse(payload) as StripeEvent;
  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await recordCheckout(event, event.data.object as CheckoutSession);
        break;
      case "charge.refunded":
        await recordRefund(event.data.object as Charge);
        break;
      default:
        break;
    }
  } catch (error) {
    // A 500 makes Stripe retry, which is what we want for a database blip.
    console.error("[stripe] webhook failed:", error instanceof Error ? error.message : error);
    return json({ error: "processing failed" }, 500);
  }
  return json({ received: true });
}
