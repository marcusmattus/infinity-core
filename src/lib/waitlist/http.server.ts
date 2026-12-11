import "@tanstack/react-start/server-only";
import { verifySvixSignature } from "@/lib/webhook-signatures.server";
import { applyProviderEvent, confirm, unsubscribe } from "./funnel.server";

/**
 * The parts of the funnel that are reached from outside the app: confirmation
 * links, unsubscribe links, and the provider's webhook.
 *
 * These cannot be server functions — those are POST-only and CSRF-guarded,
 * which is right for the browser and wrong for a link in an email client.
 * `src/server.ts` offers each request here first and falls through when the
 * path is not ours.
 */

const PREFIX = "/api/waitlist/";

function redirect(location: string): Response {
  return new Response(null, { status: 302, headers: { location } });
}

function text(body: string, status = 200): Response {
  return new Response(body, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });
}

async function tokenFromRequest(request: Request, url: URL): Promise<string> {
  const fromQuery = url.searchParams.get("token");
  if (fromQuery) return fromQuery;
  if (request.method !== "POST") return "";

  const contentType = request.headers.get("content-type") ?? "";
  try {
    if (contentType.includes("application/x-www-form-urlencoded")) {
      return String(new URLSearchParams(await request.text()).get("token") ?? "");
    }
    if (contentType.includes("application/json")) {
      const body = (await request.json()) as { token?: unknown };
      return typeof body.token === "string" ? body.token : "";
    }
  } catch {
    return "";
  }
  return "";
}

export async function handleWaitlistRequest(request: Request): Promise<Response | null> {
  const url = new URL(request.url);
  if (!url.pathname.startsWith(PREFIX)) return null;

  const action = url.pathname.slice(PREFIX.length);

  try {
    if (action === "confirm" && request.method === "GET") {
      const result = await confirm(url.searchParams.get("token") ?? "");
      return redirect(
        result.ok
          ? `/waitlist/confirmed?code=${encodeURIComponent(result.referralCode)}`
          : "/waitlist/confirmed?state=invalid",
      );
    }

    if (action === "unsubscribe") {
      // A GET only *offers* to unsubscribe. Mail scanners and link previewers
      // fetch every URL in a message; if GET did the deed, they would quietly
      // unsubscribe people who never clicked.
      if (request.method === "GET") {
        const token = url.searchParams.get("token") ?? "";
        return redirect(`/waitlist/unsubscribe?token=${encodeURIComponent(token)}`);
      }

      if (request.method === "POST") {
        const result = await unsubscribe(await tokenFromRequest(request, url));

        // RFC 8058 one-click: the mail client wants a bare 200, not a redirect.
        const wantsPage = (request.headers.get("accept") ?? "").includes("text/html");
        if (!wantsPage)
          return text(result.ok ? "unsubscribed" : "invalid token", result.ok ? 200 : 404);

        return redirect(
          result.ok ? "/waitlist/unsubscribed" : "/waitlist/unsubscribed?state=invalid",
        );
      }
    }

    if (action === "webhook" && request.method === "POST") {
      // Resend's delivery webhook (Svix-signed): bounces and complaints flip
      // the subscriber's status so nothing is mailed to them again.
      const secret = process.env["RESEND_WEBHOOK_SECRET"];
      if (!secret) return text("Webhook secret not configured", 503);
      const payload = await request.text();
      if (!(await verifySvixSignature(payload, request.headers, secret))) {
        return text("Bad signature", 401);
      }
      const event = JSON.parse(payload) as {
        type?: string;
        data?: { to?: string[] | string; email_id?: string };
      };
      const mapped = {
        "email.bounced": "email.bounced",
        "email.complained": "email.complaint",
      } as const;
      const type =
        event.type && event.type in mapped ? mapped[event.type as keyof typeof mapped] : null;
      if (type) {
        const recipients = Array.isArray(event.data?.to) ? event.data.to : [event.data?.to ?? ""];
        for (const recipient of recipients.filter(Boolean)) {
          await applyProviderEvent(type, recipient, event.data?.email_id ?? "");
        }
      }
      return text("ok");
    }

    return text("Not found", 404);
  } catch (error) {
    console.error("[waitlist] request failed:", error instanceof Error ? error.message : error);
    return text("Something went wrong handling that link.", 500);
  }
}
