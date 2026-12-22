/** Shared waitlist vocabulary. Safe to import from client code. */

export const SUBSCRIBER_STATUSES = [
  "pending",
  "confirmed",
  "unsubscribed",
  "bounced",
  "complained",
] as const;
export type SubscriberStatus = (typeof SUBSCRIBER_STATUSES)[number];

export const PERSONAS = ["hardware", "mcp-sdk", "app-dev", "unspecified"] as const;
export type Persona = (typeof PERSONAS)[number];

export const DEPLOYMENTS = ["mobile", "holographic-web", "wearable"] as const;
export type Deployment = (typeof DEPLOYMENTS)[number];

// The stored keys predate the current labels: "mcp-sdk" rows now read as the
// Pod and "app-dev" rows as the city. Keep the keys; the database checks them.
export const PERSONA_LABELS: Record<Persona, string> = {
  hardware: "HoloDock",
  "mcp-sdk": "Pod",
  "app-dev": "City",
  unspecified: "Not said",
};

export const DEPLOYMENT_LABELS: Record<Deployment, string> = {
  mobile: "Mobile",
  "holographic-web": "Spatial web",
  wearable: "Wearable",
};

export const STATUS_LABELS: Record<SubscriberStatus, string> = {
  pending: "Awaiting confirmation",
  confirmed: "Confirmed",
  unsubscribed: "Unsubscribed",
  bounced: "Bounced",
  complained: "Complained",
};

/**
 * Who a broadcast goes to. Every field is a narrowing filter; an empty segment
 * means "every confirmed subscriber", because an unconfirmed or unsubscribed
 * address is never a valid recipient — that rule lives in the query, not here.
 */
export type Segment = {
  persona?: Persona | undefined;
  deployment?: Deployment | undefined;
  /** Subscriber must carry all of these tags. */
  tags?: string[] | undefined;
  /** Only people who joined on or after this ISO date. */
  since?: string | undefined;
};

export type SubscriberSummary = {
  id: string;
  email: string;
  name: string | null;
  company: string | null;
  persona: Persona;
  deployment: Deployment | null;
  source: string;
  tags: string[];
  status: SubscriberStatus;
  confirmedAt: string | null;
  lastEmailedAt: string | null;
  createdAt: string;
};

/** Flat scalars only: the timeline crosses the server-function boundary. */
export type EventDetail = Record<string, string | number | boolean | null>;

export type SubscriberEvent = {
  id: string;
  type: string;
  detail: EventDetail;
  createdAt: string;
};

export type WaitlistStats = {
  total: number;
  byStatus: Record<SubscriberStatus, number>;
  byPersona: Record<Persona, number>;
  last7Days: number;
  /** Confirmed subscribers who arrived through someone's referral link. */
  referred: number;
  /** Signups by utm_source, falling back to the form they used. Top 25. */
  bySource: Record<string, number>;
};

export type TopReferrer = { email: string; referralCode: string; referrals: number };

/** A confirmed subscriber's place in the queue, as shown on their status page. */
export type Standing = {
  position: number;
  total: number;
  referrals: number;
  shareUrl: string;
};

/** Referral codes are 8 lowercase hex characters. */
export const REFERRAL_CODE_PATTERN = /^[0-9a-f]{8}$/;

export type BroadcastSummary = {
  id: string;
  subject: string;
  status: string;
  segment: Segment;
  recipientCount: number;
  sentCount: number;
  failedCount: number;
  createdAt: string;
  sentAt: string | null;
};

/** Normalises an address the one way the database will accept it. */
export function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}
