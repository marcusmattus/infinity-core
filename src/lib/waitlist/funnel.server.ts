import "@tanstack/react-start/server-only";
import {
  confirmUrl,
  readIpSalt,
  readWaitlistConfig,
  referralUrl,
  statusUrl,
  unsubscribeUrl,
} from "./config.server";
import { isUniqueViolation, sql } from "@/lib/sql.server";
import { logEvent, type BroadcastRow, type SubscriberRow } from "./db.server";
import { scheduleDrip } from "./drip.server";
import { sendEmail } from "./mailer.server";
import { broadcastEmail, confirmEmail, welcomeEmail } from "./templates.server";
import {
  REFERRAL_CODE_PATTERN,
  normaliseEmail,
  type Deployment,
  type Persona,
  type Segment,
  type Standing,
} from "./types";

/**
 * The funnel itself: join → confirm → welcome → updates, plus the status
 * corrections that come back from the provider.
 *
 * Two rules run through all of it. Nothing is ever mailed to an address that
 * has not confirmed, and every state change writes a row to
 * `waitlist_events`, so the dashboard can show a real timeline rather than a
 * current-state guess.
 */

/** A pending subscriber re-submitting inside this window gets no second mail. */
const CONFIRM_RESEND_COOLDOWN_MS = 2 * 60 * 1000;

/**
 * New signups allowed from one network in an hour. High enough for a meetup
 * or an office on one wifi, low enough that a script cannot use the form to
 * mail-bomb a list of strangers with confirmation requests.
 */
const SIGNUPS_PER_SOURCE_PER_HOUR = 20;

/** Salted SHA-256 of the caller's IP, so the table never holds the IP itself. */
export async function hashSignupSource(ip: string): Promise<string> {
  const bytes = new TextEncoder().encode(`${readIpSalt()}|${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function recentSignupsFrom(ipHash: string): Promise<number> {
  try {
    const [row] = await sql<{ n: string }[]>`
      select count(*) as n from waitlist_subscribers
      where signup_ip_hash = ${ipHash} and created_at >= now() - interval '1 hour'
    `;
    return Number(row?.n ?? 0);
  } catch (error) {
    // A failed count must not lock everyone out; the honeypot and double
    // opt-in still stand behind it.
    console.error(
      "[waitlist] rate-limit count failed:",
      error instanceof Error ? error.message : error,
    );
    return 0;
  }
}

/** "a.b+promo@gmail.com" and "ab@gmail.com" are one inbox. Used only to stop self-referral. */
function inboxKey(email: string): string {
  const [local = "", domain = ""] = email.split("@");
  const base = local.split("+")[0] ?? "";
  const gmail = domain === "gmail.com" || domain === "googlemail.com";
  return `${gmail ? base.replace(/\./g, "") : base}@${gmail ? "gmail.com" : domain}`;
}

async function findReferrer(code: string | undefined): Promise<SubscriberRow | null> {
  if (!code || !REFERRAL_CODE_PATTERN.test(code)) return null;
  let data: SubscriberRow | undefined;
  try {
    [data] = await sql<SubscriberRow[]>`
      select * from waitlist_subscribers where referral_code = ${code}
    `;
  } catch (error) {
    console.error(
      "[waitlist] referrer lookup failed:",
      error instanceof Error ? error.message : error,
    );
    return null;
  }
  // Only a confirmed subscriber's link counts: it is the confirmed page that
  // hands the link out, so anything else is a guessed code.
  return data && data.status === "confirmed" ? data : null;
}

export type JoinInput = {
  email: string;
  persona?: Persona;
  deployment?: Deployment;
  name?: string;
  company?: string;
  source: string;
  tags?: string[];
  utm?: Record<string, string>;
  referrer?: string;
  accessKey?: string;
  /** The referral code from a share link, if they arrived through one. */
  ref?: string;
  /** From `hashSignupSource`; absent when the request carried no usable IP. */
  ipHash?: string;
};

export type JoinResult =
  | { state: "confirmation_sent" }
  | { state: "rate_limited" }
  | { state: "confirmation_throttled" }
  | { state: "already_confirmed" }
  | { state: "blocked"; reason: "complained" };

async function findByEmail(email: string): Promise<SubscriberRow | null> {
  const [row] = await sql<SubscriberRow[]>`
    select * from waitlist_subscribers where email = ${email}
  `;
  return row ?? null;
}

async function sendConfirmation(row: SubscriberRow): Promise<"sent" | "failed"> {
  const config = readWaitlistConfig();
  const email = confirmEmail(config, confirmUrl(config.siteUrl, row.confirm_token));

  const outcome = await sendEmail(config, {
    to: row.email,
    subject: email.subject,
    html: email.html,
    text: email.text,
    // Tied to the token, so a resent confirmation after a token rotation is a
    // genuinely new mail while a duplicate submit is not.
    idempotencyKey: `waitlist-confirm-${row.confirm_token.slice(0, 32)}`,
    label: "waitlist-confirm",
  });

  if (!outcome.ok) {
    await logEvent(row.id, "note", { kind: "confirm_send_failed", error: outcome.error });
    return "failed";
  }

  await sql`update waitlist_subscribers set last_emailed_at = now() where id = ${row.id}`;
  await logEvent(row.id, "confirm_requested", { messageId: outcome.messageId });
  return "sent";
}

/**
 * Join, or re-join. Returning a shaped result rather than a boolean lets the
 * form say something true: "check your inbox" and "you are already on the
 * list" are different facts and a waitlist that conflates them trains people
 * to re-submit.
 */
export async function join(input: JoinInput): Promise<JoinResult> {
  const email = normaliseEmail(input.email);
  const existing = await findByEmail(email);

  if (!existing) {
    if (input.ipHash && (await recentSignupsFrom(input.ipHash)) >= SIGNUPS_PER_SOURCE_PER_HOUR) {
      return { state: "rate_limited" };
    }

    const referrer = await findReferrer(input.ref);
    const referredBy =
      referrer && inboxKey(referrer.email) !== inboxKey(email) ? referrer.id : null;

    // Two tries: the second covers a referral-code collision, which the
    // database answers with a fresh default on the retry.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      let data: SubscriberRow | undefined;
      try {
        [data] = await sql<SubscriberRow[]>`
          insert into waitlist_subscribers (
            email, source, persona, deployment, name, company, tags, utm,
            referrer, access_key, referred_by, signup_ip_hash
          ) values (
            ${email}, ${input.source}, ${input.persona ?? "unspecified"},
            ${input.deployment ?? null}, ${input.name ?? null}, ${input.company ?? null},
            ${input.tags ?? []}, ${sql.json(input.utm ?? {})}, ${input.referrer ?? null},
            ${input.accessKey ?? null}, ${referredBy}, ${input.ipHash ?? null}
          )
          returning *
        `;
      } catch (error) {
        // 23505 on the email means the same address arrived twice at once (a
        // double click, two tabs): the other request created the row, so
        // carry on as a re-join.
        if (isUniqueViolation(error, "email")) break;
        if (isUniqueViolation(error) && attempt === 0) continue;
        throw error;
      }

      if (data) {
        await logEvent(data.id, "signup", {
          source: input.source,
          persona: data.persona,
          ...(referredBy ? { referredBy } : {}),
          ...(input.utm?.["utm_source"] ? { utmSource: input.utm["utm_source"] } : {}),
          ...(input.utm?.["utm_campaign"] ? { utmCampaign: input.utm["utm_campaign"] } : {}),
        });
        await sendConfirmation(data);
        return { state: "confirmation_sent" };
      }
      throw new Error("waitlist insert failed: no row returned");
    }

    const raced = await findByEmail(email);
    if (!raced) throw new Error("waitlist insert failed: row vanished after a conflict");
    // Re-run as a re-join; the referral and the rate limit applied to the
    // request that won the race.
    const { ref: _ref, ipHash: _ipHash, ...rejoin } = input;
    return join(rejoin);
  }

  // A spam complaint is the one state we do not quietly reopen: the provider
  // refuses to resubscribe those addresses, so promising mail would be a lie.
  if (existing.status === "complained") return { state: "blocked", reason: "complained" };

  // Late answers enrich the record; a blank field never overwrites a known one.
  const enrichment: Record<string, string | string[]> = {
    ...(input.persona && existing.persona === "unspecified" ? { persona: input.persona } : {}),
    ...(input.deployment && !existing.deployment ? { deployment: input.deployment } : {}),
    ...(input.name && !existing.name ? { name: input.name } : {}),
    ...(input.company && !existing.company ? { company: input.company } : {}),
    ...(input.accessKey ? { access_key: input.accessKey } : {}),
    ...(input.tags?.length ? { tags: Array.from(new Set([...existing.tags, ...input.tags])) } : {}),
  };

  if (Object.keys(enrichment).length > 0) {
    await sql`update waitlist_subscribers set ${sql(enrichment)} where id = ${existing.id}`;
  }

  if (existing.status === "confirmed") {
    await logEvent(existing.id, "signup", { source: input.source, repeat: true });
    return { state: "already_confirmed" };
  }

  // pending, unsubscribed or bounced: a fresh explicit opt-in reopens the door,
  // but only through a new confirmation — never by flipping status here.
  const reopened = existing.status !== "pending";
  if (reopened) {
    await sql`
      update waitlist_subscribers set status = 'pending', unsubscribed_at = null
      where id = ${existing.id}
    `;
  }

  const lastEmailed = existing.last_emailed_at ? Date.parse(existing.last_emailed_at) : 0;
  if (!reopened && Date.now() - lastEmailed < CONFIRM_RESEND_COOLDOWN_MS) {
    return { state: "confirmation_throttled" };
  }

  await logEvent(existing.id, "signup", { source: input.source, repeat: true });
  await sendConfirmation({ ...existing, status: "pending" });
  return { state: "confirmation_sent" };
}

export type ConfirmResult =
  | { ok: true; email: string; referralCode: string; alreadyConfirmed: boolean }
  | { ok: false; reason: "invalid" };

/** The confirmation link. Single use: the token rotates once it is spent. */
export async function confirm(token: string): Promise<ConfirmResult> {
  if (!token) return { ok: false, reason: "invalid" };
  const [data] = await sql<SubscriberRow[]>`
    select * from waitlist_subscribers where confirm_token = ${token}
  `;
  if (!data) return { ok: false, reason: "invalid" };
  if (data.status === "confirmed") {
    return {
      ok: true,
      email: data.email,
      referralCode: data.referral_code,
      alreadyConfirmed: true,
    };
  }

  const [updated] = await sql<SubscriberRow[]>`
    update waitlist_subscribers set status = 'confirmed', confirmed_at = now()
    where id = ${data.id}
    returning *
  `;
  if (!updated) throw new Error("waitlist confirm failed: no row");

  await logEvent(updated.id, "confirmed", {});

  // The referral only counts now, once the referred address has proved it is
  // a real inbox. The referrer's queue position follows from it on the next
  // read; nothing is stored that could drift.
  if (updated.referred_by) {
    await logEvent(updated.referred_by, "referral_credited", { referredId: updated.id });
  }

  const config = readWaitlistConfig();
  const standing = await standingFor(updated);
  const welcome = welcomeEmail(config, {
    unsubscribeHref: unsubscribeUrl(config.siteUrl, updated.unsubscribe_token),
    shareUrl: referralUrl(config.siteUrl, updated.referral_code),
    statusHref: statusUrl(config.siteUrl, updated.referral_code),
    position: standing?.position ?? null,
  });
  const outcome = await sendEmail(config, {
    to: updated.email,
    subject: welcome.subject,
    html: welcome.html,
    text: welcome.text,
    idempotencyKey: `waitlist-welcome-${updated.id}`,
    unsubscribeToken: updated.unsubscribe_token,
    label: "waitlist-welcome",
  });

  if (outcome.ok) {
    await sql`update waitlist_subscribers set last_emailed_at = now() where id = ${updated.id}`;
    await logEvent(updated.id, "welcomed", { messageId: outcome.messageId });
    // Welcome is step 0 of the nurture sequence; the cron sends the rest.
    await scheduleDrip(updated.id);
  } else {
    await logEvent(updated.id, "note", { kind: "welcome_send_failed", error: outcome.error });
  }

  return {
    ok: true,
    email: updated.email,
    referralCode: updated.referral_code,
    alreadyConfirmed: false,
  };
}

/* ------------------------------------------------------------------ standing */

export async function standingFor(row: SubscriberRow): Promise<Standing | null> {
  let first: { queue_position: string; queue_total: string; referrals: string } | undefined;
  try {
    [first] = await sql<{ queue_position: string; queue_total: string; referrals: string }[]>`
      select * from waitlist_standing(${row.id})
    `;
  } catch (error) {
    console.error("[waitlist] standing failed:", error instanceof Error ? error.message : error);
    return null;
  }
  if (!first) return null;
  const config = readWaitlistConfig();
  return {
    position: Number(first.queue_position),
    total: Number(first.queue_total),
    referrals: Number(first.referrals),
    shareUrl: referralUrl(config.siteUrl, row.referral_code),
  };
}

/**
 * A subscriber's place in the queue, looked up by their public share code.
 * The code is already in every link they share, so this reveals nothing
 * beyond a position and a count; never the address.
 */
export async function standingByCode(code: string): Promise<Standing | null> {
  if (!REFERRAL_CODE_PATTERN.test(code)) return null;
  const [data] = await sql<SubscriberRow[]>`
    select * from waitlist_subscribers where referral_code = ${code}
  `;
  if (!data || data.status !== "confirmed") return null;
  return standingFor(data);
}

export type UnsubscribeResult = { ok: true; email: string } | { ok: false; reason: "invalid" };

export async function unsubscribe(token: string): Promise<UnsubscribeResult> {
  if (!token) return { ok: false, reason: "invalid" };
  const [data] = await sql<SubscriberRow[]>`
    select * from waitlist_subscribers where unsubscribe_token = ${token}
  `;
  if (!data) return { ok: false, reason: "invalid" };

  if (data.status !== "unsubscribed") {
    // Clearing drip_next_at stops the nurture sequence with it.
    await sql`
      update waitlist_subscribers
      set status = 'unsubscribed', unsubscribed_at = now(), drip_next_at = null
      where id = ${data.id}
    `;
    await logEvent(data.id, "unsubscribed", { via: "link" });
  }

  return { ok: true, email: data.email };
}

/** Status corrections arriving from the provider's webhook. */
export async function applyProviderEvent(
  type: "email.bounced" | "email.complaint" | "email.unsubscribed" | "email.resubscribed",
  recipient: string,
  messageId: string,
): Promise<void> {
  const email = normaliseEmail(recipient);
  const row = await findByEmail(email);
  if (!row) return;

  const next = {
    "email.bounced": { status: "bounced" as const, event: "bounced" as const },
    "email.complaint": { status: "complained" as const, event: "complained" as const },
    "email.unsubscribed": { status: "unsubscribed" as const, event: "unsubscribed" as const },
    "email.resubscribed": { status: "confirmed" as const, event: "resubscribed" as const },
  }[type];

  await sql`
    update waitlist_subscribers set
      status = ${next.status},
      unsubscribed_at = ${next.status === "unsubscribed" ? sql`now()` : sql`unsubscribed_at`},
      drip_next_at = ${next.status === "confirmed" ? sql`drip_next_at` : null}
    where id = ${row.id}
  `;

  await logEvent(row.id, next.event, { via: "provider", messageId });
}

/* ------------------------------------------------------------------ segments */

function describeSegment(segment: Segment): Record<string, unknown> {
  return {
    ...(segment.persona ? { persona: segment.persona } : {}),
    ...(segment.deployment ? { deployment: segment.deployment } : {}),
    ...(segment.tags?.length ? { tags: segment.tags } : {}),
    ...(segment.since ? { since: segment.since } : {}),
  };
}

/**
 * The WHERE clause for a segment: confirmed subscribers, narrowed. One
 * definition shared by the count and the batch read.
 */
function segmentWhere(segment: Segment) {
  return sql`
    status = 'confirmed'
    ${segment.persona ? sql`and persona = ${segment.persona}` : sql``}
    ${segment.deployment ? sql`and deployment = ${segment.deployment}` : sql``}
    ${segment.tags?.length ? sql`and tags @> ${segment.tags}::text[]` : sql``}
    ${segment.since ? sql`and created_at >= ${segment.since}` : sql``}
  `;
}

/** Confirmed subscribers only. Counted in the database. */
export async function countSegment(segment: Segment): Promise<number> {
  const [row] = await sql<{ n: string }[]>`
    select count(*) as n from waitlist_subscribers where ${segmentWhere(segment)}
  `;
  return Number(row?.n ?? 0);
}

/* ---------------------------------------------------------------- broadcasts */

/**
 * Recipients per batch. Each batch is one request: this many sends, then
 * three bulk writes. Small enough to finish well inside a serverless request
 * and its outbound-call limit, so 10,000 recipients is 250 short requests
 * rather than one that times out at recipient 1,000.
 */
const BROADCAST_BATCH = 40;

export type BroadcastInput = {
  subject: string;
  preheader?: string;
  body: string;
  segment: Segment;
  /** Sends to this address only, and records nothing. For checking a draft. */
  testTo?: string;
};

export type BroadcastResult = {
  broadcastId: string | null;
  recipients: number;
  sent: number;
  failed: number;
  /** False while batches remain; call `continueBroadcast` until it is true. */
  done: boolean;
};

/**
 * Starts an update to a segment and sends the first batch.
 *
 * The recipient set is fixed when the broadcast is created: confirmed
 * subscribers in the segment who joined before that moment. Someone who
 * confirms mid-send gets the next update, not half of this one.
 */
export async function sendBroadcast(input: BroadcastInput): Promise<BroadcastResult> {
  const config = readWaitlistConfig();

  if (input.testTo) {
    const email = broadcastEmail(config, input, "test-token-not-a-real-subscriber");
    const outcome = await sendEmail(config, {
      to: normaliseEmail(input.testTo),
      subject: `[test] ${email.subject}`,
      html: email.html,
      text: email.text,
      idempotencyKey: `waitlist-test-${Date.now()}`,
      label: "waitlist-test",
    });
    return {
      broadcastId: null,
      recipients: 1,
      sent: outcome.ok ? 1 : 0,
      failed: outcome.ok ? 0 : 1,
      done: true,
    };
  }

  const recipients = await countSegment(input.segment);

  const [broadcast] = await sql<BroadcastRow[]>`
    insert into waitlist_broadcasts (subject, body, preheader, segment, status, recipient_count)
    values (
      ${input.subject}, ${input.body}, ${input.preheader ?? null},
      ${sql.json(describeSegment(input.segment) as Record<string, never>)}, 'sending', ${recipients}
    )
    returning *
  `;
  if (!broadcast) throw new Error("could not record broadcast: no row");

  return continueBroadcast(broadcast.id);
}

/**
 * Sends the next batch of a broadcast. Safe to call twice for the same batch:
 * each recipient's send carries an idempotency key, and the cursor only moves
 * once the batch is recorded.
 */
export async function continueBroadcast(broadcastId: string): Promise<BroadcastResult> {
  const config = readWaitlistConfig();

  const [broadcast] = await sql<BroadcastRow[]>`
    select * from waitlist_broadcasts where id = ${broadcastId}
  `;
  if (!broadcast) throw new Error("No such broadcast.");

  const summary = (b: BroadcastRow, done: boolean): BroadcastResult => ({
    broadcastId: b.id,
    recipients: b.recipient_count,
    sent: b.sent_count,
    failed: b.failed_count,
    done,
  });

  if (broadcast.status !== "sending") return summary(broadcast, true);

  // Keyset pagination on (created_at, id), so a retried batch never re-sends.
  const after =
    broadcast.cursor_created_at && broadcast.cursor_id
      ? sql`and (created_at, id) > (${broadcast.cursor_created_at}::timestamptz, ${broadcast.cursor_id}::uuid)`
      : sql``;

  const rows = await sql<SubscriberRow[]>`
    select * from waitlist_subscribers
    where ${segmentWhere(broadcast.segment as Segment)}
      and created_at <= ${broadcast.created_at}
      ${after}
    order by created_at, id
    limit ${BROADCAST_BATCH}
  `;
  const deliveries: Array<{
    broadcast_id: string;
    subscriber_id: string;
    status: "sent" | "failed";
    message_id?: string;
    error?: string;
  }> = [];
  const sentIds: string[] = [];

  for (const recipient of rows) {
    const email = broadcastEmail(config, broadcast, recipient.unsubscribe_token);
    const outcome = await sendEmail(config, {
      to: recipient.email,
      subject: email.subject,
      html: email.html,
      text: email.text,
      idempotencyKey: `waitlist-broadcast-${broadcast.id}-${recipient.id}`,
      unsubscribeToken: recipient.unsubscribe_token,
      label: "waitlist-broadcast",
    });

    if (outcome.ok) {
      sentIds.push(recipient.id);
      deliveries.push({
        broadcast_id: broadcast.id,
        subscriber_id: recipient.id,
        status: "sent",
        ...(outcome.messageId ? { message_id: outcome.messageId } : {}),
      });
    } else {
      deliveries.push({
        broadcast_id: broadcast.id,
        subscriber_id: recipient.id,
        status: "failed",
        error: outcome.error,
      });
    }
  }

  // Three bulk writes per batch instead of three per recipient.
  if (deliveries.length) {
    const values = deliveries.map((d) => ({
      broadcast_id: d.broadcast_id,
      subscriber_id: d.subscriber_id,
      status: d.status,
      message_id: d.message_id ?? null,
      error: d.error ?? null,
    }));
    await sql`
      insert into waitlist_deliveries ${sql(values)}
      on conflict (broadcast_id, subscriber_id) do update set
        status = excluded.status, message_id = excluded.message_id, error = excluded.error
    `;
  }
  if (sentIds.length) {
    await sql`update waitlist_subscribers set last_emailed_at = now() where id = any(${sentIds}::uuid[])`;
    try {
      const detail = sql.json({ broadcastId: broadcast.id, subject: broadcast.subject });
      await sql`
        insert into waitlist_events (subscriber_id, type, detail)
        select unnest(${sentIds}::uuid[]), 'broadcast_sent', ${detail}
      `;
    } catch (eventsError) {
      console.error(
        "[waitlist] could not log broadcast events:",
        eventsError instanceof Error ? eventsError.message : eventsError,
      );
    }
  }

  const sent = broadcast.sent_count + sentIds.length;
  const failed = broadcast.failed_count + (deliveries.length - sentIds.length);
  const last = rows[rows.length - 1];
  const done = rows.length < BROADCAST_BATCH;

  const finalStatus = failed > 0 && sent === 0 ? "failed" : "sent";
  const [updated] = await sql<BroadcastRow[]>`
    update waitlist_broadcasts set
      sent_count = ${sent},
      failed_count = ${failed},
      cursor_created_at = ${last ? last.created_at : sql`cursor_created_at`},
      cursor_id = ${last ? last.id : sql`cursor_id`},
      status = ${done ? finalStatus : sql`status`},
      sent_at = ${done ? sql`now()` : sql`sent_at`}
    where id = ${broadcast.id}
    returning *
  `;
  if (!updated) throw new Error("could not record broadcast progress: no row");

  return summary(updated, done);
}
