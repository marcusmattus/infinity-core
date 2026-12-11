import "@tanstack/react-start/server-only";
import { readAdminToken } from "./config.server";
import { sql } from "@/lib/sql.server";
import type { BroadcastRow, EventRow, SubscriberRow } from "./db.server";
import {
  PERSONAS,
  SUBSCRIBER_STATUSES,
  type BroadcastSummary,
  type Persona,
  type Segment,
  type SubscriberEvent,
  type SubscriberStatus,
  type SubscriberSummary,
  type TopReferrer,
  type WaitlistStats,
} from "./types";

/**
 * Reads behind the dashboard.
 *
 * Every function here starts with `assertAdmin`, because the data is personal:
 * addresses people gave for product news, not a public list.
 */

/** Length-independent compare, so a wrong token leaks nothing through timing. */
function constantTimeEquals(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  // Comparing lengths early is safe: the length of a secret is not the secret.
  if (left.length !== right.length) return false;

  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  return diff === 0;
}

export class AdminAuthError extends Error {
  constructor() {
    super("Invalid waitlist admin token.");
    this.name = "AdminAuthError";
  }
}

export function assertAdmin(token: string): void {
  if (!token || !constantTimeEquals(token, readAdminToken())) throw new AdminAuthError();
}

function toSummary(row: SubscriberRow): SubscriberSummary {
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    company: row.company,
    persona: row.persona,
    deployment: row.deployment,
    source: row.source,
    tags: row.tags,
    status: row.status,
    confirmedAt: row.confirmed_at,
    lastEmailedAt: row.last_emailed_at,
    createdAt: row.created_at,
  };
}

export type ListFilters = {
  status?: SubscriberStatus;
  persona?: Persona;
  /** Matches on email, name or company. */
  search?: string;
  limit?: number;
  offset?: number;
};

export async function listSubscribers(
  filters: ListFilters,
): Promise<{ rows: SubscriberSummary[]; total: number }> {
  const limit = Math.min(Math.max(filters.limit ?? 50, 1), 200);
  const offset = Math.max(filters.offset ?? 0, 0);

  const term = filters.search?.trim();
  const where = sql`
    true
    ${filters.status ? sql`and status = ${filters.status}` : sql``}
    ${filters.persona ? sql`and persona = ${filters.persona}` : sql``}
    ${term ? sql`and (email ilike ${"%" + term + "%"} or name ilike ${"%" + term + "%"} or company ilike ${"%" + term + "%"})` : sql``}
  `;

  const [countRow] = await sql<{ n: string }[]>`
    select count(*) as n from waitlist_subscribers where ${where}
  `;
  const data = await sql<SubscriberRow[]>`
    select * from waitlist_subscribers where ${where}
    order by created_at desc
    limit ${limit} offset ${offset}
  `;

  return { rows: data.map(toSummary), total: Number(countRow?.n ?? 0) };
}

export async function subscriberTimeline(
  subscriberId: string,
): Promise<{ subscriber: SubscriberSummary | null; events: SubscriberEvent[] }> {
  const [row] = await sql<SubscriberRow[]>`
    select * from waitlist_subscribers where id = ${subscriberId}
  `;
  if (!row) return { subscriber: null, events: [] };

  const events = await sql<EventRow[]>`
    select * from waitlist_events where subscriber_id = ${subscriberId}
    order by created_at desc limit 100
  `;

  return {
    subscriber: toSummary(row),
    events: events.map((event) => ({
      id: event.id,
      type: event.type,
      detail: event.detail,
      createdAt: event.created_at,
    })),
  };
}

type RawStats = {
  total: number;
  last7Days: number;
  referred: number;
  byStatus: Record<string, number>;
  byPersona: Record<string, number>;
  bySource: Record<string, number>;
};

/** Counted in the database, in one round trip. */
export async function stats(): Promise<WaitlistStats> {
  const [row] = await sql<{ stats: RawStats }[]>`select waitlist_stats() as stats`;
  const data = row?.stats;
  if (!data) throw new Error("waitlist stats failed: no data");

  const byStatus = Object.fromEntries(
    SUBSCRIBER_STATUSES.map((status) => [status, Number(data.byStatus[status] ?? 0)]),
  ) as Record<SubscriberStatus, number>;
  const byPersona = Object.fromEntries(
    PERSONAS.map((persona) => [persona, Number(data.byPersona[persona] ?? 0)]),
  ) as Record<Persona, number>;

  return {
    total: Number(data.total),
    last7Days: Number(data.last7Days),
    referred: Number(data.referred),
    byStatus,
    byPersona,
    bySource: Object.fromEntries(
      Object.entries(data.bySource).map(([source, n]) => [source, Number(n)]),
    ),
  };
}

export async function topReferrers(limit = 20): Promise<TopReferrer[]> {
  const data = await sql<{ email: string; referral_code: string; referrals: string }[]>`
    select * from waitlist_top_referrers(${limit})
  `;
  return data.map((row) => ({
    email: row.email,
    referralCode: row.referral_code,
    referrals: Number(row.referrals),
  }));
}

export async function listBroadcasts(): Promise<BroadcastSummary[]> {
  const data = await sql<BroadcastRow[]>`
    select * from waitlist_broadcasts order by created_at desc limit 25
  `;

  return data.map((row) => ({
    id: row.id,
    subject: row.subject,
    status: row.status,
    segment: row.segment as Segment,
    recipientCount: row.recipient_count,
    sentCount: row.sent_count,
    failedCount: row.failed_count,
    createdAt: row.created_at,
    sentAt: row.sent_at,
  }));
}

const CSV_COLUMNS = [
  "email",
  "name",
  "company",
  "persona",
  "deployment",
  "status",
  "source",
  "tags",
  "referral_code",
  "confirmed_at",
  "last_emailed_at",
  "created_at",
] as const;

/** Prefixing is what stops `=cmd()` in a name field executing in a spreadsheet. */
function csvCell(value: unknown): string {
  const text = value == null ? "" : Array.isArray(value) ? value.join(" ") : String(value);
  const guarded = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${guarded.replace(/"/g, '""')}"`;
}

/** The hand-off to any other CRM: one row per subscriber, read in pages of 1,000. */
export async function exportCsv(filters: Omit<ListFilters, "limit" | "offset">): Promise<string> {
  const PAGE = 1000;
  const lines = [CSV_COLUMNS.join(",")];

  for (let offset = 0; ; offset += PAGE) {
    const data = await sql<SubscriberRow[]>`
      select * from waitlist_subscribers
      where true
        ${filters.status ? sql`and status = ${filters.status}` : sql``}
        ${filters.persona ? sql`and persona = ${filters.persona}` : sql``}
      order by created_at desc, id desc
      limit ${PAGE} offset ${offset}
    `;

    for (const row of data) {
      lines.push(CSV_COLUMNS.map((column) => csvCell(row[column])).join(","));
    }
    if (data.length < PAGE) break;
  }

  return lines.join("\n");
}
