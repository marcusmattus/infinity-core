import "@tanstack/react-start/server-only";
import { escapeHtml, renderBodyHtml, renderBodyText } from "./markdown";
import type { WaitlistConfig } from "./config.server";
import { unsubscribeUrl } from "./config.server";

/**
 * The three emails the funnel sends, in one place.
 *
 * Table layout and inline styles throughout: email clients strip <style>
 * blocks and ignore most of flexbox. The palette is the site's — near-black
 * ground, gold for the action, blue light for links — with light-background fallbacks, since a
 * handful of clients force a light theme regardless of what we ask for.
 */

const BG = "#09090b"; // Void
const PANEL = "#131317"; // Carbon
const BORDER = "#26262c"; // Graphite
const TEXT = "#a3a3ab"; // Ash — body on black
const BRIGHT = "#fafaf7"; // White
const ACCENT = "#5b8cff"; // Blue light — links
const GOLD = "#e8b84a"; // the main action

export type RenderedEmail = { subject: string; html: string; text: string };

function shell({
  config,
  preheader,
  heading,
  bodyHtml,
  cta,
  unsubscribeHref,
  footerNote,
}: {
  config: WaitlistConfig;
  preheader: string;
  heading: string;
  bodyHtml: string;
  cta?: { label: string; href: string };
  unsubscribeHref: string | null;
  footerNote?: string;
}): string {
  const button = cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 8px">
         <tr><td style="background:${GOLD};border-radius:999px">
           <a href="${cta.href}" style="display:inline-block;padding:13px 26px;font-size:14px;font-weight:600;color:${BG};text-decoration:none">${escapeHtml(
             cta.label,
           )}</a>
         </td></tr>
       </table>`
    : "";

  const unsubscribe = unsubscribeHref
    ? `<a href="${unsubscribeHref}" style="color:#8b8b93;text-decoration:underline">Unsubscribe</a>`
    : "";

  const postal = config.postalAddress
    ? `<div style="margin-top:8px">${escapeHtml(config.postalAddress)}</div>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="color-scheme" content="dark light" />
<title>${escapeHtml(heading)}</title>
</head>
<body style="margin:0;padding:0;background:${BG};color:${TEXT};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Inter,Helvetica,Arial,sans-serif">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${BG}">
  <tr>
    <td align="center" style="padding:32px 16px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;background:${PANEL};border:1px solid ${BORDER};border-radius:4px">
        <tr>
          <td style="padding:28px 32px 0">
            <div style="font-size:13px;font-weight:600;letter-spacing:0.18em;text-transform:uppercase;color:${ACCENT}">InfinityID Labs</div>
          </td>
        </tr>
        <tr>
          <td style="padding:20px 32px 32px">
            <h1 style="margin:0 0 18px;font-size:24px;line-height:1.25;font-weight:600;color:${BRIGHT}">${escapeHtml(
              heading,
            )}</h1>
            ${bodyHtml}
            ${button}
          </td>
        </tr>
        <tr>
          <td style="padding:20px 32px 28px;border-top:1px solid ${BORDER};font-size:12px;line-height:1.6;color:#8b8b93">
            ${footerNote ? `<div style="margin-bottom:8px">${escapeHtml(footerNote)}</div>` : ""}
            ${unsubscribe}
            ${postal}
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;
}

export function confirmEmail(config: WaitlistConfig, href: string): RenderedEmail {
  const body = [
    "You asked to hear about HoloDock and SpatialOS. Confirm the address and you are on the list.",
    "If this was not you, ignore this message — nothing is subscribed until you confirm.",
  ];

  return {
    subject: "Confirm your HoloDock waitlist spot",
    html: shell({
      config,
      preheader: "One tap to confirm your place on the HoloDock waitlist.",
      heading: "Confirm your place",
      bodyHtml: body
        .map(
          (line) =>
            `<p style="margin:0 0 18px;font-size:15px;line-height:1.65;color:${TEXT}">${escapeHtml(line)}</p>`,
        )
        .join(""),
      cta: { label: "Confirm my email", href },
      unsubscribeHref: null,
      footerNote: "You received this because someone entered this address on infinityidlabs.xyz.",
    }),
    text: `${body.join("\n\n")}\n\nConfirm: ${href}\n`,
  };
}

export function welcomeEmail(
  config: WaitlistConfig,
  {
    unsubscribeHref,
    shareUrl,
    statusHref,
    position,
  }: {
    unsubscribeHref: string;
    /** Their personal referral link. */
    shareUrl: string;
    /** Their status page: position and confirmed referrals. */
    statusHref: string;
    /** Place in the queue at the moment they confirmed, when known. */
    position: number | null;
  },
): RenderedEmail {
  const place = position ? `You are **#${position.toLocaleString("en-GB")}** in the queue.` : null;
  const lines = [
    ...(place ? [place] : []),
    "First units and first SDK seats go out in queue order. People with more confirmed referrals go first, so the fastest way up is to share your link:",
    `[${shareUrl}](${shareUrl})`,
    "A friend counts once they confirm their own address. You can check your place any time on [your status page](" +
      statusHref +
      ").",
    "Over the next ten days you will get three short notes: your place in the queue, how to hold a unit, and the dev kit. After that, mail only when one of these opens up:",
    "- **Dev kit** — before general availability, with the hardware timeline as it firms up.",
    "- **SpatialOS SDK** — simulator access first, so you can build before a dock reaches your desk.",
    "- **MCP Gateway** — connection details when it opens to outside servers.",
  ];

  return {
    subject: position
      ? `You're #${position.toLocaleString("en-GB")} on the HoloDock waitlist`
      : "You're on the HoloDock waitlist",
    html: shell({
      config,
      preheader: "Confirmed. Share your link to move up the queue.",
      heading: "You're on the list",
      bodyHtml: renderBodyHtml(lines.join("\n\n"), ACCENT),
      cta: { label: "Share your link", href: statusHref },
      unsubscribeHref,
    }),
    text: `${renderBodyText(lines.join("\n\n"))}\n\nYour link: ${shareUrl}\nYour status: ${statusHref}\n\nUnsubscribe: ${unsubscribeHref}\n`,
  };
}

export function broadcastEmail(
  config: WaitlistConfig,
  input: { subject: string; preheader?: string | null; body: string },
  unsubscribeToken: string,
): RenderedEmail {
  const unsubscribeHref = unsubscribeUrl(config.siteUrl, unsubscribeToken);

  return {
    subject: input.subject,
    html: shell({
      config,
      preheader: input.preheader ?? input.subject,
      heading: input.subject,
      bodyHtml: renderBodyHtml(input.body, ACCENT),
      unsubscribeHref,
    }),
    text: `${input.subject}\n\n${renderBodyText(input.body)}\n\nUnsubscribe: ${unsubscribeHref}\n`,
  };
}

/* ------------------------------------------------------------ nurture drip */

export type DripContext = {
  unsubscribeHref: string;
  shareUrl: string;
  statusHref: string;
  position: number | null;
  referrals: number;
  reserveHref: string;
  devkitHref: string;
};

/**
 * The automated sequence after the welcome mail. Step numbers match
 * `DRIP_STEPS` in drip.server.ts. Copy is deliberately short: one idea and
 * one button per mail.
 */
export function dripEmail(config: WaitlistConfig, step: number, ctx: DripContext): RenderedEmail {
  const place = ctx.position ? `#${ctx.position.toLocaleString("en-GB")}` : null;

  const steps: Record<
    number,
    {
      subject: string;
      preheader: string;
      heading: string;
      lines: string[];
      cta: { label: string; href: string };
    }
  > = {
    1: {
      subject: place
        ? `You're ${place} — here's how to move up`
        : "How to move up the HoloDock queue",
      preheader: "Every friend who confirms moves you ahead.",
      heading: "Move up the queue",
      lines: [
        ...(place
          ? [
              `You are **${place}** in the queue with **${ctx.referrals}** confirmed referral${ctx.referrals === 1 ? "" : "s"}.`,
            ]
          : []),
        "First units ship in queue order, and people with more confirmed referrals go first. Your link:",
        `[${ctx.shareUrl}](${ctx.shareUrl})`,
        "A friend counts as soon as they confirm their own address.",
      ],
      cta: { label: "See my place", href: ctx.statusHref },
    },
    2: {
      subject: "Hold your HoloDock with a refundable deposit",
      preheader: "Lock in a first-batch unit. Fully refundable.",
      heading: "Reserve yours",
      lines: [
        "The first production batch is small. A refundable deposit holds a unit for you in that batch.",
        "You can cancel and get the deposit back any time before it ships.",
      ],
      cta: { label: "Reserve a HoloDock", href: ctx.reserveHref },
    },
    3: {
      subject: "Start building before your dock arrives",
      preheader: "The SpatialOS simulator runs in your browser today.",
      heading: "Build in the simulator",
      lines: [
        "You don't need the hardware to start. The SpatialOS dev kit has a browser simulator with the same scene model the dock uses.",
        "Apps built there run on the dock unchanged when it reaches your desk.",
      ],
      cta: { label: "Open the dev kit", href: ctx.devkitHref },
    },
  };

  const content = steps[step];
  if (!content) throw new Error(`No drip email for step ${step}`);
  const body = content.lines.join("\n\n");

  return {
    subject: content.subject,
    html: shell({
      config,
      preheader: content.preheader,
      heading: content.heading,
      bodyHtml: renderBodyHtml(body, ACCENT),
      cta: content.cta,
      unsubscribeHref: ctx.unsubscribeHref,
    }),
    text: `${renderBodyText(body)}\n\n${content.cta.label}: ${content.cta.href}\n\nUnsubscribe: ${ctx.unsubscribeHref}\n`,
  };
}
