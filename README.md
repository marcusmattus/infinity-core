# Infinity Core

Create a new project with Cloud enabled.

Welcome to InfinityID Labs

â•”â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•—

â•‘  [âˆž] InfinityID Labs  â”‚  NAV: [Why Us] [Device] [MCP SDK] [App]   â•‘

â•šâ•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•

ðŸŽ™ï¸ AI Trend 2: Voice-Activated Interface

"Hey Infinity, calibrate holographic camera feed and initialize spatial canvas."

Tap or speak to navigate effortlessly. Voice-activated interfaces provide hands-free control, enhanced accessibility, and personalized assistanceâ€”taking control far beyond standard search.

Voice Command Center: Say commands like "Show Hardware Specs" or "Launch MCP Inspector".

Intelligent Chatbot: Ask technical questions naturally using voice or text.

Pioneered by Industry Leaders: Joining top brands like Walmart, Dominoâ€™s, Nike, ASOS, H&M, and Sephora that leverage voice navigation for next-gen interactive web platforms.

ðŸ“± Hero Product: The Infinity-1 Spatial Node

An ultra-sleek, handheld spatial computing hardware device designed for sensory input and holographic spatial interfaces.

                  â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”

                  â”‚  [ðŸ“· Spatial Camera Sensor] â”‚

                  â”‚  [ðŸŽ™ï¸ Array Microphones]     â”‚

                  â”‚                             â”‚

                  â”‚   â”Œâ”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”   â”‚

                  â”‚   â”‚   HOLOGRAPHIC       â”‚   â”‚

                  â”‚   â”‚   RAY PROJECTOR     â”‚   â”‚

                  â”‚   â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜   â”‚

                  â”‚                             â”‚

                  â”‚  [âš¡ MCP Server Node]        â”‚

                  â””â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”¬â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”˜

                                 â”‚

Core Capabilities:

Camera Access MCP Server: Direct hardware abstraction via standard Model Context Protocol (MCP) servers. Connects live OpenCV video feeds and spatial cameras directly to AI agents without custom driver glue.

Holographic Software Tools: SDKs for rendering 3D spatial UI overlays and interactive mobile sensory controls.

Sensory Input Fusion: Real-time multi-modal processing merging depth vision, voice input, and spatial orientation tracking.

ðŸ“Š AI Trend 3: Progressive Lead Nurturing & Dev Kit Access

Smarter adaptive workflows learn your developer persona over time. Instead of dynamic friction, our smart onboarding tailors technical follow-ups, device allocations, and software tools based on your ongoing interactions.

Start Your Developer Onboarding

Step

Interactive Field

AI Context Adaptation

1. Primary Objective

[ Select: Hardware / MCP SDK / App Dev ]

Adapts documentation preview

2. Target Deployment

[ Select: Mobile / Holographic Web / Wearable ]

Pre-configures sample code downloads

3. Access Key Request

[ Input: Developer Email ]

Generates instant API & MCP credentials

ðŸ› ï¸ Developer Code Example: Connecting to the Camera MCP Server

# Sample implementation connecting your Holographic App to the InfinityID Camera MCP Server

import mcp.client as mcp

async def main():

    async with mcp.connect("mcp://device.local:8080/camera") as mcp_client:

        # Discover sensory capabilities

        tools = await mcp_client.list_tools()

        

        # Trigger spatial depth frame capture

        frame = await mcp_client.call_tool(

            "quick_capture",

            {"mode": "holographic_depth", "device_index": 0}

        )

        print("Sensory frame captured for 3D holographic rendering.")

if **name** == "**main**":

    import asyncio

    asyncio.run(main())

Would you like me to generate a fully interactive HTML/CSS/JavaScript template for this layout, or refine the camera MCP server architecture specs?

## Stack and hosting

TanStack Start (React) with plain Vite, deployed to Vercel through Nitro, on
its own Postgres (Neon) over `DATABASE_URL`. Email goes through Resend. No
Lovable services are used at runtime or build time.

| Piece               | Where                                                             |
| ------------------- | ----------------------------------------------------------------- |
| Database connection | `src/lib/sql.server.ts` (postgres.js, `DATABASE_URL`)             |
| Schema              | `db/migrations/*.sql`, applied with `bun run db:migrate`          |
| Purchases           | `POST /api/stripe/webhook` → `purchases` table                    |
| Live feed           | `/studio/live`, streamed from `GET /api/live/stream`              |
| Nurture emails      | `src/lib/waitlist/drip.server.ts`, sent by `GET /api/cron/funnel` |

### Going live on Vercel + Neon

1. **Database.** Vercel → project → Storage → add Neon. That sets
   `DATABASE_URL` (pooled) and `DATABASE_URL_UNPOOLED`. Then locally:
   `DATABASE_URL=<unpooled url> bun run db:migrate`.
2. **Copy the old data** (optional, re-runnable):
   `OLD_SUPABASE_URL=https://ehrlleyzimuhfaboneyg.supabase.co OLD_SUPABASE_SERVICE_ROLE_KEY=… DATABASE_URL=<unpooled> bun run db:import-lovable`.
   Tokens and referral codes are kept, so links already in inboxes keep working.
3. **Email.** Verify the sending domain in Resend, set `RESEND_API_KEY`, and
   add a Resend webhook to `https://<site>/api/waitlist/webhook` for
   `email.bounced` and `email.complained`; put its signing secret in
   `RESEND_WEBHOOK_SECRET`.
4. **Stripe.** Add a webhook endpoint `https://<site>/api/stripe/webhook` for
   `checkout.session.completed`, `checkout.session.async_payment_succeeded`
   and `charge.refunded`; put its signing secret in `STRIPE_WEBHOOK_SECRET`.
5. **Cron.** Due nurture emails go out when `/api/cron/funnel` is called with
   `Authorization: Bearer $CRON_SECRET`. `vercel.json` calls it daily (the
   Hobby limit); `.github/workflows/funnel-cron.yml` calls it every 15 minutes
   once the repo has secret `CRON_SECRET` and variable `SITE_URL`.
6. Set the rest of `.env.example`, deploy, then point the domain at Vercel.

## Waitlist funnel

Signup, double opt-in, update broadcasts and a small CRM, all in this repo.

| Piece                                                     | Where                                                          |
| --------------------------------------------------------- | -------------------------------------------------------------- |
| Schema                                                    | `db/migrations/0001_init.sql`                                  |
| Funnel (join → confirm → welcome → broadcast)             | `src/lib/waitlist/funnel.server.ts`                            |
| Emails                                                    | `src/lib/waitlist/templates.server.ts`                         |
| Public endpoints (confirm, unsubscribe, provider webhook) | `src/lib/waitlist/http.server.ts`, served from `src/server.ts` |
| Client-callable functions                                 | `src/lib/waitlist.functions.ts`                                |
| Join page                                                 | `/waitlist`                                                    |
| Dashboard                                                 | `/studio/waitlist`                                             |

### How it works

1. Someone joins from `/waitlist` or the developer-access form. Nothing is
   mailed to them yet — the row is `pending`.
2. They get one confirmation mail. The link is single use: the token rotates
   when it is spent.
3. Confirming sends the welcome mail and flips the row to `confirmed`. Three
   nurture mails follow on a cron: queue position and share link (+2 days),
   reserve a unit (+3, skipped if they already paid a deposit), dev kit (+5).
   **Only `confirmed` rows are ever included in a broadcast.**
4. Updates are written and sent from `/studio/waitlist`, to the whole list or a
   segment (persona, deployment). Each send records a row per recipient, so a
   retry resumes instead of sending twice.
5. Bounces, complaints and unsubscribes arrive on
   `POST /api/waitlist/webhook` (Resend, Svix-signed) and correct the status
   automatically.

Every state change writes to `waitlist_events`, which is what the dashboard
shows as a per-person timeline.

### Setup

See "Going live on Vercel + Neon" above.

`WAITLIST_EMAIL_DRY_RUN=1` logs sends instead of making them, so the whole
funnel can be exercised locally without mailing anyone.

### Getting the list into another CRM

**Export CSV** in the dashboard writes one row per subscriber with status,
persona, source and timestamps — the import shape HubSpot, Attio and Airtable
all accept. For a live sync instead of a file, the hook is
`logEvent` in `src/lib/waitlist/db.server.ts`: every funnel event passes
through it.

### Known limits

- The dashboard is gated by a shared token, not user accounts. Rotate it by
  changing `WAITLIST_ADMIN_TOKEN`; there is no per-user audit.
- Signups are throttled per address (one confirmation per two minutes) and
  carry a honeypot field, but there is no CAPTCHA, so a determined script can
  still create rows with addresses it controls.
- Broadcasts send sequentially inside one request. That is fine for a list in
  the low thousands; past that it wants a queue.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
