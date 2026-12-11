import "@tanstack/react-start/server-only";
import { unsubscribeUrl, type WaitlistConfig } from "./config.server";

/**
 * Sends through Resend's HTTP API (https://resend.com/docs/api-reference).
 * No SDK: one fetch per mail keeps the bundle small and the host portable.
 */

export type SendOutcome =
  { ok: true; messageId: string | null } | { ok: false; error: string; retryable: boolean };

export type SendInput = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /**
   * Makes a retried send a no-op at the API rather than a second copy in
   * someone's inbox. Always derived from what the mail is *about*, never from
   * the clock. Resend keeps these for 24 hours.
   */
  idempotencyKey: string;
  /** Adds RFC 8058 one-click unsubscribe headers for this subscriber. */
  unsubscribeToken?: string;
  /** Groups sends in the provider's logs: "confirm", "welcome", "broadcast". */
  label: string;
};

const RESEND_URL = "https://api.resend.com/emails";

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function fromHeader(config: WaitlistConfig): string {
  const name = config.from.name.replace(/[<>"]/g, "");
  return `${name} <${config.from.address}>`;
}

/**
 * One send, with a single retry when the provider says the failure is
 * transient (429 or 5xx). Anything else returns a failure the caller records —
 * a broadcast must not abort halfway because one address is undeliverable.
 */
export async function sendEmail(config: WaitlistConfig, input: SendInput): Promise<SendOutcome> {
  if (config.dryRun) {
    console.info(`[waitlist] dry run — would send "${input.subject}" to ${input.to}`);
    return { ok: true, messageId: null };
  }

  const headers: Record<string, string> = {};
  if (input.unsubscribeToken) {
    const href = unsubscribeUrl(config.siteUrl, input.unsubscribeToken);
    headers["List-Unsubscribe"] = `<${href}>`;
    headers["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click";
  }

  const body = JSON.stringify({
    from: fromHeader(config),
    to: [input.to],
    subject: input.subject,
    html: input.html,
    text: input.text,
    ...(config.replyTo ? { reply_to: config.replyTo } : {}),
    ...(Object.keys(headers).length ? { headers } : {}),
    tags: [{ name: "label", value: input.label.replace(/[^a-zA-Z0-9_-]/g, "_") }],
  });

  for (let attempt = 0; attempt < 2; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(RESEND_URL, {
        method: "POST",
        headers: {
          authorization: `Bearer ${config.apiKey}`,
          "content-type": "application/json",
          "idempotency-key": input.idempotencyKey.slice(0, 256),
        },
        body,
      });
    } catch (error) {
      if (attempt === 0) {
        await sleep(1000);
        continue;
      }
      const message = error instanceof Error ? error.message : String(error);
      console.error(`[waitlist] send to ${input.to} failed:`, message);
      return { ok: false, error: message, retryable: true };
    }

    if (response.ok) {
      const json = (await response.json().catch(() => ({}))) as { id?: string };
      return { ok: true, messageId: json.id ?? null };
    }

    const retryable = response.status === 429 || response.status >= 500;
    const detail = await response.text().catch(() => "");
    if (retryable && attempt === 0) {
      const retryAfter = Number(response.headers.get("retry-after") ?? 1);
      await sleep(Math.min(Math.max(retryAfter, 1) * 1000, 5000));
      continue;
    }

    const message = `Resend ${response.status}: ${detail.slice(0, 300)}`;
    console.error(`[waitlist] send to ${input.to} failed:`, message);
    return { ok: false, error: message, retryable };
  }

  return { ok: false, error: "send retries exhausted", retryable: true };
}
