import "@tanstack/react-start/server-only";

/**
 * Signature checks for the two inbound webhooks, on Web Crypto alone so they
 * run on any runtime.
 */

const encoder = new TextEncoder();

async function hmac(key: Uint8Array, message: string): Promise<Uint8Array> {
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    key as unknown as ArrayBuffer,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(await crypto.subtle.sign("HMAC", cryptoKey, encoder.encode(message)));
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

function toBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary);
}

function fromBase64(text: string): Uint8Array {
  const binary = atob(text);
  return Uint8Array.from(binary, (c) => c.charCodeAt(0));
}

/** Five minutes either way, as both Stripe and Svix recommend. */
const TOLERANCE_SECONDS = 5 * 60;

function fresh(timestampSeconds: number): boolean {
  return (
    Number.isFinite(timestampSeconds) &&
    Math.abs(Date.now() / 1000 - timestampSeconds) <= TOLERANCE_SECONDS
  );
}

/** Stripe: `Stripe-Signature: t=…,v1=…` over `${t}.${body}`, hex HMAC. */
export async function verifyStripeSignature(
  payload: string,
  header: string | null,
  secret: string,
): Promise<boolean> {
  if (!header) return false;
  const parts = header.split(",").map((p) => p.split("=") as [string, string]);
  const t = parts.find(([k]) => k === "t")?.[1];
  const signatures = parts.filter(([k]) => k === "v1").map(([, v]) => v);
  if (!t || !signatures.length || !fresh(Number(t))) return false;
  const expected = toHex(await hmac(encoder.encode(secret), `${t}.${payload}`));
  return signatures.some((sig) => timingSafeEqual(sig, expected));
}

/**
 * Resend signs webhooks with Svix: `svix-signature: v1,<base64> …` over
 * `${svix-id}.${svix-timestamp}.${body}`, keyed by the base64 part of the
 * `whsec_…` secret.
 */
export async function verifySvixSignature(
  payload: string,
  headers: Headers,
  secret: string,
): Promise<boolean> {
  const id = headers.get("svix-id");
  const timestamp = headers.get("svix-timestamp");
  const signatureHeader = headers.get("svix-signature");
  if (!id || !timestamp || !signatureHeader || !fresh(Number(timestamp))) return false;

  const key = fromBase64(secret.startsWith("whsec_") ? secret.slice(6) : secret);
  const expected = toBase64(await hmac(key, `${id}.${timestamp}.${payload}`));
  return signatureHeader
    .split(" ")
    .map((s) => s.split(",")[1] ?? "")
    .some((sig) => timingSafeEqual(sig, expected));
}
