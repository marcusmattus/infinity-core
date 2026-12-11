import "@tanstack/react-start/server-only";
import { runDueDrips } from "@/lib/waitlist/drip.server";

/**
 * GET /api/cron/funnel — sends due nurture emails.
 *
 * Vercel Cron calls it on the schedule in vercel.json with
 * `Authorization: Bearer $CRON_SECRET`. Any other scheduler can do the same.
 */
export async function handleFunnelCron(request: Request): Promise<Response> {
  const secret = process.env["CRON_SECRET"];
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await runDueDrips();
  return new Response(JSON.stringify(result), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}
