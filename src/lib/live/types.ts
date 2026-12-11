/** Shared between the live stream endpoint and the /studio/live page. */

export type LiveKind = "signup" | "confirmed" | "purchase";

export type LiveItem = {
  id: string;
  at: string;
  kind: LiveKind;
  /** Masked: "ma•••@gmail.com". The screen may be on a wall or a stream. */
  who: string;
  persona: string | null;
  source: string | null;
  product: string | null;
  amount: number | null;
  currency: string | null;
};

export type LiveTotals = {
  subscribers: number;
  confirmed: number;
  joinedToday: number;
  purchases: number;
  purchasesToday: number;
  /** Paid deposits by currency, minor units. */
  revenue: Record<string, number>;
};

export type LiveMessage =
  | { type: "hello"; items: LiveItem[]; totals: LiveTotals }
  | { type: "items"; items: LiveItem[]; totals: LiveTotals }
  | { type: "totals"; totals: LiveTotals };
