import "@tanstack/react-start/server-only";
import { sql } from "@/lib/sql.server";
import { AdminAuthError, assertAdmin } from "@/lib/waitlist/admin.server";
import type { LiveItem, LiveKind, LiveMessage, LiveTotals } from "./types";

/**
 * GET /api/live/stream?token=<WAITLIST_ADMIN_TOKEN>
 *
 * Server-sent events: one `hello` with the last 40 events and the totals,
 * then an `items` message whenever someone joins, confirms or pays. Polls the
 * `live_activity` view every two seconds (cheap: an indexed range scan) so it
 * works on any Postgres and any host, no LISTEN/NOTIFY connection to hold.
 *
 * Serverless hosts cap a request's length, so the stream ends itself after
 * ~50 seconds and the browser's EventSource reconnects, resuming from the
 * Last-Event-ID it was given. Nothing is missed across the gap.
 */

const POLL_MS = 2000;
const STREAM_MS = 50_000;
const BACKLOG = 40;

type Row = {
  id: string;
  created_at: string;
  kind: LiveKind;
  email: string | null;
  persona: string | null;
  source: string | null;
  product: string | null;
  amount: number | null;
  currency: string | null;
};

export function maskEmail(email: string | null): string {
  if (!email) return "someone";
  const [local = "", domain = ""] = email.split("@");
  const head = local.slice(0, Math.min(2, Math.max(1, local.length - 1)));
  return `${head}•••@${domain}`;
}

function toItem(row: Row): LiveItem {
  return {
    id: row.id,
    at: row.created_at,
    kind: row.kind,
    who: maskEmail(row.email),
    persona: row.persona,
    source: row.source,
    product: row.product,
    amount: row.amount,
    currency: row.currency,
  };
}

export async function liveTotals(): Promise<LiveTotals> {
  const [row] = await sql<
    {
      subscribers: string;
      confirmed: string;
      joined_today: string;
      purchases: string;
      purchases_today: string;
      revenue: Record<string, number> | null;
    }[]
  >`
    select
      (select count(*) from waitlist_subscribers) as subscribers,
      (select count(*) from waitlist_subscribers where status = 'confirmed') as confirmed,
      (select count(*) from waitlist_subscribers where created_at >= date_trunc('day', now())) as joined_today,
      (select count(*) from purchases where status = 'paid') as purchases,
      (select count(*) from purchases where status = 'paid' and created_at >= date_trunc('day', now())) as purchases_today,
      (select jsonb_object_agg(currency, total) from (
        select currency, sum(amount) as total from purchases where status = 'paid' group by currency
      ) t) as revenue
  `;
  return {
    subscribers: Number(row?.subscribers ?? 0),
    confirmed: Number(row?.confirmed ?? 0),
    joinedToday: Number(row?.joined_today ?? 0),
    purchases: Number(row?.purchases ?? 0),
    purchasesToday: Number(row?.purchases_today ?? 0),
    revenue: Object.fromEntries(
      Object.entries(row?.revenue ?? {}).map(([currency, total]) => [currency, Number(total)]),
    ),
  };
}

async function backlog(): Promise<Row[]> {
  const rows = await sql<Row[]>`
    select * from live_activity order by created_at desc, id desc limit ${BACKLOG}
  `;
  return rows.reverse();
}

async function since(cursor: { at: string; id: string }): Promise<Row[]> {
  return sql<Row[]>`
    select * from live_activity
    where (created_at, id) > (${cursor.at}::timestamptz, ${cursor.id}::uuid)
    order by created_at, id
    limit 200
  `;
}

function parseCursor(value: string | null): { at: string; id: string } | null {
  if (!value) return null;
  const [at, id] = value.split("|");
  if (!at || !id || Number.isNaN(Date.parse(at))) return null;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  return { at, id };
}

export async function handleLiveStream(request: Request): Promise<Response> {
  const url = new URL(request.url);
  try {
    assertAdmin(url.searchParams.get("token") ?? "");
  } catch (error) {
    if (error instanceof AdminAuthError) return new Response("Unauthorized", { status: 401 });
    throw error;
  }

  const encoder = new TextEncoder();
  let cursor = parseCursor(request.headers.get("last-event-id") ?? url.searchParams.get("after"));

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let closed = false;
      request.signal.addEventListener("abort", () => {
        closed = true;
      });

      const send = (message: LiveMessage, rows: Row[] = []) => {
        const last = rows[rows.length - 1];
        if (last) cursor = { at: last.created_at, id: last.id };
        const idLine = cursor ? `id: ${cursor.at}|${cursor.id}\n` : "";
        controller.enqueue(encoder.encode(`${idLine}data: ${JSON.stringify(message)}\n\n`));
      };

      try {
        controller.enqueue(encoder.encode("retry: 1500\n\n"));
        if (cursor) {
          const rows = await since(cursor);
          send({ type: "items", items: rows.map(toItem), totals: await liveTotals() }, rows);
        } else {
          const rows = await backlog();
          send({ type: "hello", items: rows.map(toItem), totals: await liveTotals() }, rows);
        }

        const started = Date.now();
        let ticks = 0;
        while (!closed && Date.now() - started < STREAM_MS) {
          await new Promise((resolve) => setTimeout(resolve, POLL_MS));
          if (closed) break;
          ticks += 1;
          const rows = cursor ? await since(cursor) : await backlog();
          if (rows.length) {
            send({ type: "items", items: rows.map(toItem), totals: await liveTotals() }, rows);
          } else if (ticks % 5 === 0) {
            // Keeps proxies from closing an idle stream, and refreshes totals
            // that change without a feed item (unsubscribes, refunds).
            send({ type: "totals", totals: await liveTotals() });
          }
        }
      } catch (error) {
        console.error("[live] stream failed:", error instanceof Error ? error.message : error);
      } finally {
        if (!closed) controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "content-type": "text/event-stream; charset=utf-8",
      "cache-control": "no-store, no-transform",
      connection: "keep-alive",
      "x-accel-buffering": "no",
    },
  });
}
