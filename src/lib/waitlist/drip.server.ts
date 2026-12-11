import "@tanstack/react-start/server-only";
import { sql } from "@/lib/sql.server";
import { readWaitlistConfig, referralUrl, statusUrl, unsubscribeUrl } from "./config.server";
import { logEvent, type SubscriberRow } from "./db.server";
import { sendEmail } from "./mailer.server";
import { dripEmail } from "./templates.server";

/**
 * The email funnel after confirmation:
 *
 *   confirm → welcome (immediately) → step 1 (+2 days, referrals)
 *           → step 2 (+3 days, deposit) → step 3 (+5 days, dev kit)
 *
 * `drip_step` is the last step sent and `drip_next_at` when the next is due.
 * A cron hits /api/cron/funnel every 15 minutes and sends whatever is due.
 * Unsubscribing, bouncing or complaining clears `drip_next_at`, which stops
 * the sequence.
 */

/** Delay before each step, counted from the previous one. */
export const DRIP_STEPS: Array<{ step: number; afterDays: number; skipIfPaid?: boolean }> = [
  { step: 1, afterDays: 2 },
  { step: 2, afterDays: 3, skipIfPaid: true },
  { step: 3, afterDays: 5 },
];

const BATCH = 40;

export async function scheduleDrip(subscriberId: string): Promise<void> {
  const first = DRIP_STEPS[0];
  if (!first) return;
  await sql`
    update waitlist_subscribers
    set drip_step = 0, drip_next_at = now() + make_interval(days => ${first.afterDays})
    where id = ${subscriberId}
  `;
}

export type DripRunResult = { claimed: number; sent: number; skipped: number; failed: number };

/**
 * Sends every due step, up to one batch per call. Rows are claimed by pushing
 * `drip_next_at` ten minutes out first, so two overlapping cron runs never
 * pick the same person; a crash mid-send just retries them ten minutes later
 * (and the idempotency key stops a duplicate at the provider).
 */
export async function runDueDrips(): Promise<DripRunResult> {
  const claimed = await sql<SubscriberRow[]>`
    update waitlist_subscribers set drip_next_at = now() + interval '10 minutes'
    where id in (
      select id from waitlist_subscribers
      where status = 'confirmed' and drip_next_at is not null and drip_next_at <= now()
      order by drip_next_at
      limit ${BATCH}
      for update skip locked
    )
    returning *
  `;

  const result: DripRunResult = { claimed: claimed.length, sent: 0, skipped: 0, failed: 0 };
  if (!claimed.length) return result;

  const config = readWaitlistConfig();

  for (const row of claimed) {
    const index = DRIP_STEPS.findIndex((s) => s.step === row.drip_step + 1);
    const current = DRIP_STEPS[index];
    if (!current) {
      await sql`update waitlist_subscribers set drip_next_at = null where id = ${row.id}`;
      continue;
    }
    const next = DRIP_STEPS[index + 1];
    const advance = async () => {
      await sql`
        update waitlist_subscribers set
          drip_step = ${current.step},
          drip_next_at = ${next ? sql`now() + make_interval(days => ${next.afterDays})` : null}
        where id = ${row.id}
      `;
    };

    if (current.skipIfPaid && row.deposit_status === "paid") {
      await advance();
      result.skipped += 1;
      continue;
    }

    const [standing] = await sql<{ queue_position: string; referrals: string }[]>`
      select queue_position, referrals from waitlist_standing(${row.id})
    `;
    const email = dripEmail(config, current.step, {
      unsubscribeHref: unsubscribeUrl(config.siteUrl, row.unsubscribe_token),
      shareUrl: referralUrl(config.siteUrl, row.referral_code),
      statusHref: statusUrl(config.siteUrl, row.referral_code),
      position: standing ? Number(standing.queue_position) : null,
      referrals: standing ? Number(standing.referrals) : 0,
      reserveHref: `${config.siteUrl}/reserve?utm_source=newsletter&utm_campaign=drip-${current.step}`,
      devkitHref: `${config.siteUrl}/devkit?utm_source=newsletter&utm_campaign=drip-${current.step}`,
    });

    const outcome = await sendEmail(config, {
      to: row.email,
      subject: email.subject,
      html: email.html,
      text: email.text,
      idempotencyKey: `waitlist-drip-${current.step}-${row.id}`,
      unsubscribeToken: row.unsubscribe_token,
      label: `waitlist-drip-${current.step}`,
    });

    if (outcome.ok) {
      await advance();
      await sql`update waitlist_subscribers set last_emailed_at = now() where id = ${row.id}`;
      await logEvent(row.id, "drip_sent", { step: current.step, messageId: outcome.messageId });
      result.sent += 1;
    } else {
      // Leave the ten-minute lease in place: it retries on a later run.
      await logEvent(row.id, "note", {
        kind: "drip_send_failed",
        step: current.step,
        error: outcome.error,
      });
      result.failed += 1;
    }
  }

  return result;
}
