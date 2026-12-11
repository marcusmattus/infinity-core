import "@tanstack/react-start/server-only";
import { sql } from "@/lib/sql.server";
import type { Deployment, EventDetail, Persona, SubscriberStatus } from "./types";

/** Row types for the waitlist tables (see db/migrations/0001_init.sql). */

export type SubscriberRow = {
  id: string;
  email: string;
  name: string | null;
  company: string | null;
  persona: Persona;
  deployment: Deployment | null;
  source: string;
  tags: string[];
  status: SubscriberStatus;
  confirm_token: string;
  unsubscribe_token: string;
  confirmed_at: string | null;
  unsubscribed_at: string | null;
  last_emailed_at: string | null;
  utm: Record<string, string>;
  referrer: string | null;
  access_key: string | null;
  /** Their share code: /waitlist?ref=<code>. */
  referral_code: string;
  /** Who referred them, if anyone. Credited only once they confirm. */
  referred_by: string | null;
  /** Salted hash of the signup IP, kept only for the hourly signup limit. */
  signup_ip_hash: string | null;
  deposit_status: "none" | "pending" | "paid" | "refunded";
  drip_step: number;
  drip_next_at: string | null;
  created_at: string;
  updated_at: string;
};

export type EventRow = {
  id: string;
  subscriber_id: string;
  type: string;
  detail: EventDetail;
  created_at: string;
};

export type BroadcastRow = {
  id: string;
  subject: string;
  preheader: string | null;
  body: string;
  segment: Record<string, unknown>;
  status: "draft" | "sending" | "sent" | "failed";
  recipient_count: number;
  sent_count: number;
  failed_count: number;
  created_at: string;
  sent_at: string | null;
  /** How far a batched send has got: the last (created_at, id) reached. */
  cursor_created_at: string | null;
  cursor_id: string | null;
};

export type DeliveryRow = {
  id: string;
  broadcast_id: string;
  subscriber_id: string;
  status: "sent" | "failed" | "skipped";
  message_id: string | null;
  error: string | null;
  created_at: string;
};

/** Appends to the subscriber timeline. Never throws — a lost event must not fail a send. */
export async function logEvent(
  subscriberId: string,
  type: EventRow["type"],
  detail: EventDetail = {},
): Promise<void> {
  try {
    await sql`
      insert into waitlist_events (subscriber_id, type, detail)
      values (${subscriberId}, ${type}, ${sql.json(detail)})
    `;
  } catch (error) {
    console.error(
      `[waitlist] could not log ${type}:`,
      error instanceof Error ? error.message : error,
    );
  }
}
