import "@tanstack/react-start/server-only";
import { setEmailUnsubscribe } from "@lovable.dev/email-js";
import {
  confirmUrl,
  readIpSalt,
  readWaitlistConfig,
  referralUrl,
  statusUrl,
  unsubscribeUrl,
} from "./config.server";
import { logEvent, waitlistDb, type BroadcastRow, type SubscriberRow } from "./db.server";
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
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count, error } = await waitlistDb
    .from("waitlist_subscribers")
    .select("id", { count: "exact", head: true })
    .eq("signup_ip_hash", ipHash)
    .gte("created_at", since);
  // A failed count must not lock everyone out; the honeypot and double
  // opt-in still stand behind it.
  if (error) {
    console.error("[waitlist] rate-limit count failed:", error.message);
    return 0;
  }
  return count ?? 0;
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
  const { data, error } = await waitlistDb
    .from("waitlist_subscribers")
    .select("*")
    .eq("referral_code", code)
    .maybeSingle();
  if (error) {
    console.error("[waitlist] referrer lookup failed:", error.message);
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
  const { data, error } = await waitlistDb
    .from("waitlist_subscribers")
    .select("*")
    .eq("email", email)
    .maybeSingle();

  if (error) throw new Error(`waitlist lookup failed: ${error.message}`);
  return data;
}

async function sendConfirmation(row: SubscriberRow): Promise<"sent" | "failed"> {
  // The row is already saved by now. Missing mail settings must not turn a
  // stored signup into an error on the form: treat them like a failed send,
  // which the dashboard shows and a later re-join retries.
  let config: ReturnType<typeof readWaitlistConfig>;
  try {
    config = readWaitlistConfig();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error("[waitlist] confirmation not sent:", message);
    await logEvent(row.id, "note", { kind: "confirm_send_failed", error: message });
    return "failed";
  }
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

  await waitlistDb
    .from("waitlist_subscribers")
    .update({ last_emailed_at: new Date().toISOString() })
    .eq("id", row.id);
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

    const row = {
      email,
      source: input.source,
      ...(input.persona ? { persona: input.persona } : {}),
      ...(input.deployment ? { deployment: input.deployment } : {}),
      ...(input.name ? { name: input.name } : {}),
      ...(input.company ? { company: input.company } : {}),
      ...(input.tags?.length ? { tags: input.tags } : {}),
      ...(input.utm ? { utm: input.utm } : {}),
      ...(input.referrer ? { referrer: input.referrer } : {}),
      ...(input.accessKey ? { access_key: input.accessKey } : {}),
      ...(referredBy ? { referred_by: referredBy } : {}),
      ...(input.ipHash ? { signup_ip_hash: input.ipHash } : {}),
    };

    // Two tries: the second covers a referral-code collision, which the
    // database answers with a fresh default on the retry.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const { data, error } = await waitlistDb
        .from("waitlist_subscribers")
        .insert(row)
        .select("*")
        .single();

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

      // 23505 on the email means the same address arrived twice at once (a
      // double click, two tabs): the other request created the row, so carry
      // on as a re-join.
      if (error?.code === "23505" && error.message.includes("email")) break;
      if (error?.code === "23505" && attempt === 0) continue;
      throw new Error(`waitlist insert failed: ${error?.message ?? "no row"}`);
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
  const enrichment: Partial<SubscriberRow> = {
    ...(input.persona && existing.persona === "unspecified" ? { persona: input.persona } : {}),
    ...(input.deployment && !existing.deployment ? { deployment: input.deployment } : {}),
    ...(input.name && !existing.name ? { name: input.name } : {}),
    ...(input.company && !existing.company ? { company: input.company } : {}),
    ...(input.accessKey ? { access_key: input.accessKey } : {}),
    ...(input.tags?.length ? { tags: Array.from(new Set([...existing.tags, ...input.tags])) } : {}),
  };

  if (Object.keys(enrichment).length > 0) {
    await waitlistDb.from("waitlist_subscribers").update(enrichment).eq("id", existing.id);
  }

  if (existing.status === "confirmed") {
    await logEvent(existing.id, "signup", { source: input.source, repeat: true });
    return { state: "already_confirmed" };
  }

  // pending, unsubscribed or bounced: a fresh explicit opt-in reopens the door,
  // but only through a new confirmation — never by flipping status here.
  const reopened = existing.status !== "pending";
  if (reopened) {
    await waitlistDb
      .from("waitlist_subscribers")
      .update({ status: "pending", unsubscribed_at: null })
      .eq("id", existing.id);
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
  const { data, error } = await waitlistDb
    .from("waitlist_subscribers")
    .select("*")
    .eq("confirm_token", token)
    .maybeSingle();

  if (error) throw new Error(`waitlist confirm lookup failed: ${error.message}`);
  if (!data) return { ok: false, reason: "invalid" };
  if (data.status === "confirmed") {
    return {
      ok: true,
      email: data.email,
      referralCode: data.referral_code,
      alreadyConfirmed: true,
    };
  }

  const { data: updated, error: updateError } = await waitlistDb
    .from("waitlist_subscribers")
    .update({ status: "confirmed", confirmed_at: new Date().toISOString() })
    .eq("id", data.id)
    .select("*")
    .single();

  if (updateError || !updated) {
    throw new Error(`waitlist confirm failed: ${updateError?.message ?? "no row"}`);
  }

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
    await waitlistDb
      .from("waitlist_subscribers")
      .update({ last_emailed_at: new Date().toISOString() })
      .eq("id", updated.id);
    await logEvent(updated.id, "welcomed", { messageId: outcome.messageId });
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

async function standingFor(row: SubscriberRow): Promise<Standing | null> {
  const { data, error } = await waitlistDb.rpc("waitlist_standing", { p_subscriber_id: row.id });
  if (error) {
    console.error("[waitlist] standing failed:", error.message);
    return null;
  }
  const first = data?.[0];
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
  const { data, error } = await waitlistDb
    .from("waitlist_subscribers")
    .select("*")
    .eq("referral_code", code)
    .maybeSingle();
  if (error) throw new Error(`waitlist standing lookup failed: ${error.message}`);
  if (!data || data.status !== "confirmed") return null;
  return standingFor(data);
}

export type UnsubscribeResult = { ok: true; email: string } | { ok: false; reason: "invalid" };

export async function unsubscribe(token: string): Promise<UnsubscribeResult> {
  const { data, error } = await waitlistDb
    .from("waitlist_subscribers")
    .select("*")
    .eq("unsubscribe_token", token)
    .maybeSingle();

  if (error) throw new Error(`waitlist unsubscribe lookup failed: ${error.message}`);
  if (!data) return { ok: false, reason: "invalid" };

  if (data.status !== "unsubscribed") {
    await waitlistDb
      .from("waitlist_subscribers")
      .update({ status: "unsubscribed", unsubscribed_at: new Date().toISOString() })
      .eq("id", data.id);
    await logEvent(data.id, "unsubscribed", { via: "link" });
  }

  // Tell the provider too, so a send that slips past our own check is still
  // suppressed at the edge.
  try {
    const config = readWaitlistConfig();
    if (!config.dryRun) {
      await setEmailUnsubscribe(
        { recipient: data.email, domain: config.senderDomain, subscribed: false },
        { apiKey: config.apiKey },
      );
    }
  } catch (providerError) {
    console.error(
      "[waitlist] provider unsubscribe failed:",
      providerError instanceof Error ? providerError.message : providerError,
    );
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

  await waitlistDb
    .from("waitlist_subscribers")
    .update({
      status: next.status,
      ...(next.status === "unsubscribed" ? { unsubscribed_at: new Date().toISOString() } : {}),
    })
    .eq("id", row.id);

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
 * Narrows a confirmed-subscriber query to a segment. Generic over the builder
 * so the count, the batch read and anything else share one definition of who
 * is in the segment.
 */
function narrow<
  Q extends {
    eq: (column: string, value: string) => Q;
    contains: (column: string, value: string[]) => Q;
    gte: (column: string, value: string) => Q;
  },
>(query: Q, segment: Segment): Q {
  let q = query.eq("status", "confirmed");
  if (segment.persona) q = q.eq("persona", segment.persona);
  if (segment.deployment) q = q.eq("deployment", segment.deployment);
  if (segment.tags?.length) q = q.contains("tags", segment.tags);
  if (segment.since) q = q.gte("created_at", segment.since);
  return q;
}

/** Confirmed subscribers only. Counted in the database, so it stays true past 1,000. */
export async function countSegment(segment: Segment): Promise<number> {
  const { count, error } = await narrow(
    waitlistDb.from("waitlist_subscribers").select("id", { count: "exact", head: true }),
    segment,
  );
  if (error) throw new Error(`waitlist segment count failed: ${error.message}`);
  return count ?? 0;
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

  const { data: broadcast, error } = await waitlistDb
    .from("waitlist_broadcasts")
    .insert({
      subject: input.subject,
      body: input.body,
      ...(input.preheader ? { preheader: input.preheader } : {}),
      segment: describeSegment(input.segment),
      status: "sending",
      recipient_count: recipients,
    })
    .select("*")
    .single();

  if (error || !broadcast) {
    throw new Error(`could not record broadcast: ${error?.message ?? "no row"}`);
  }

  return continueBroadcast(broadcast.id);
}

/**
 * Sends the next batch of a broadcast. Safe to call twice for the same batch:
 * each recipient's send carries an idempotency key, and the cursor only moves
 * once the batch is recorded.
 */
export async function continueBroadcast(broadcastId: string): Promise<BroadcastResult> {
  const config = readWaitlistConfig();

  const { data: broadcast, error } = await waitlistDb
    .from("waitlist_broadcasts")
    .select("*")
    .eq("id", broadcastId)
    .maybeSingle();

  if (error) throw new Error(`broadcast lookup failed: ${error.message}`);
  if (!broadcast) throw new Error("No such broadcast.");

  const summary = (b: BroadcastRow, done: boolean): BroadcastResult => ({
    broadcastId: b.id,
    recipients: b.recipient_count,
    sent: b.sent_count,
    failed: b.failed_count,
    done,
  });

  if (broadcast.status !== "sending") return summary(broadcast, true);

  let query = narrow(
    waitlistDb.from("waitlist_subscribers").select("*"),
    broadcast.segment as Segment,
  ).lte("created_at", broadcast.created_at);

  if (broadcast.cursor_created_at && broadcast.cursor_id) {
    // Keyset pagination on (created_at, id). Quoted, because a timestamp's
    // "+00:00" and ":" would otherwise be read as filter syntax.
    const at = broadcast.cursor_created_at;
    query = query.or(
      `created_at.gt."${at}",and(created_at.eq."${at}",id.gt.${broadcast.cursor_id})`,
    );
  }

  const { data: batch, error: batchError } = await query
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(BROADCAST_BATCH);

  if (batchError) throw new Error(`broadcast batch query failed: ${batchError.message}`);

  const rows = batch ?? [];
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
    await waitlistDb
      .from("waitlist_deliveries")
      .upsert(deliveries, { onConflict: "broadcast_id,subscriber_id" });
  }
  if (sentIds.length) {
    await waitlistDb
      .from("waitlist_subscribers")
      .update({ last_emailed_at: new Date().toISOString() })
      .in("id", sentIds);
    const { error: eventsError } = await waitlistDb.from("waitlist_events").insert(
      sentIds.map((id) => ({
        subscriber_id: id,
        type: "broadcast_sent",
        detail: { broadcastId: broadcast.id, subject: broadcast.subject },
      })),
    );
    if (eventsError)
      console.error("[waitlist] could not log broadcast events:", eventsError.message);
  }

  const sent = broadcast.sent_count + sentIds.length;
  const failed = broadcast.failed_count + (deliveries.length - sentIds.length);
  const last = rows[rows.length - 1];
  const done = rows.length < BROADCAST_BATCH;

  const { data: updated, error: updateError } = await waitlistDb
    .from("waitlist_broadcasts")
    .update({
      sent_count: sent,
      failed_count: failed,
      ...(last ? { cursor_created_at: last.created_at, cursor_id: last.id } : {}),
      ...(done
        ? {
            status: failed > 0 && sent === 0 ? "failed" : "sent",
            sent_at: new Date().toISOString(),
          }
        : {}),
    })
    .eq("id", broadcast.id)
    .select("*")
    .single();

  if (updateError || !updated) {
    throw new Error(`could not record broadcast progress: ${updateError?.message ?? "no row"}`);
  }

  return summary(updated, done);
}
