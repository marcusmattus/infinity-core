import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { KeyRound, Volume2, VolumeX } from "lucide-react";
import type { LiveItem, LiveMessage, LiveTotals } from "@/lib/live/types";

export const Route = createFileRoute("/studio/live")({
  head: () => ({
    meta: [{ title: "Live — InfinityID Studio" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: LiveStudio,
});

/** Same token and storage as /studio/waitlist, so signing in once covers both. */
const TOKEN_KEY = "infinityid.waitlist.token";
const MAX_ITEMS = 80;

const KIND_STYLE = {
  signup: { label: "Joined", color: "#5b8cff" },
  confirmed: { label: "Confirmed", color: "#fafaf7" },
  purchase: { label: "Deposit", color: "#e8b84a" },
} as const;

function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-GB", {
      style: "currency",
      currency: currency.toUpperCase(),
      maximumFractionDigits: 0,
    }).format(amount / 100);
  } catch {
    return `${(amount / 100).toFixed(0)} ${currency.toUpperCase()}`;
  }
}

function ago(iso: string, now: number): string {
  const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

/** A short two-note chime for a purchase. Web Audio, no asset to load. */
function chime(ctx: AudioContext) {
  const t = ctx.currentTime;
  [880, 1320].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.type = "sine";
    gain.gain.setValueAtTime(0.0001, t + i * 0.12);
    gain.gain.exponentialRampToValueAtTime(0.2, t + i * 0.12 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.12 + 0.6);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t + i * 0.12);
    osc.stop(t + i * 0.12 + 0.7);
  });
}

type Pulse = { id: string; x: number; y: number; color: string; big: boolean; born: number };

/**
 * The "image" of the funnel: every person is a point of light on a field.
 * A signup drifts in blue, a confirmation flares white, a deposit lands gold
 * with a ring. Points persist (faded) so the field fills as the list grows.
 */
function Field({ pulses }: { pulses: Pulse[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pulsesRef = useRef(pulses);
  pulsesRef.current = pulses;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let frame = 0;

    const draw = () => {
      const dpr = window.devicePixelRatio || 1;
      const { width, height } = canvas.getBoundingClientRect();
      if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
        canvas.width = width * dpr;
        canvas.height = height * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const now = performance.now();
      for (const p of pulsesRef.current) {
        const age = (now - p.born) / 1000;
        const x = p.x * width;
        const y = p.y * height;
        // Settled dot.
        ctx.globalAlpha = Math.max(0.5, 1 - age / 8);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, p.big ? 5 : 2.6, 0, Math.PI * 2);
        ctx.fill();
        // Arrival ring.
        if (age < 2.4) {
          const r = (p.big ? 70 : 34) * (age / 2.4);
          ctx.globalAlpha = (1 - age / 2.4) * (p.big ? 0.9 : 0.6);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.big ? 2 : 1;
          ctx.beginPath();
          ctx.arc(x, y, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, []);

  return <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />;
}

/** Deterministic position per event id, so a reload draws the same field. */
function placeFor(id: string): { x: number; y: number } {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  const a = ((h >>> 0) % 10_000) / 10_000;
  const b = (((h >>> 0) / 10_000) % 10_000) / 10_000;
  return { x: 0.06 + a * 0.88, y: 0.1 + b * 0.8 };
}

function Stat({
  label,
  value,
  sub,
  accent,
}: {
  label: string;
  value: string;
  sub?: string | undefined;
  accent?: string | undefined;
}) {
  return (
    <div className="hairline bg-surface/80 p-5 backdrop-blur">
      <p className="label-mono text-steel">{label}</p>
      <p
        className="mt-3 font-display text-4xl font-semibold tabular-nums tracking-[-0.03em]"
        style={accent ? { color: accent } : undefined}
      >
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
    </div>
  );
}

function LiveStudio() {
  const [token, setToken] = useState("");
  const [entry, setEntry] = useState("");
  const [items, setItems] = useState<LiveItem[]>([]);
  const [pulses, setPulses] = useState<Pulse[]>([]);
  const [totals, setTotals] = useState<LiveTotals | null>(null);
  const [state, setState] = useState<"idle" | "connecting" | "live" | "denied">("idle");
  const [sound, setSound] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const audioRef = useRef<AudioContext | null>(null);
  const soundRef = useRef(sound);
  soundRef.current = sound;

  useEffect(() => {
    const stored = sessionStorage.getItem(TOKEN_KEY);
    if (stored) setToken(stored);
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (token.length < 24) return;
    setState("connecting");
    const source = new EventSource(`/api/live/stream?token=${encodeURIComponent(token)}`);
    let opened = false;

    source.onopen = () => {
      opened = true;
      setState("live");
    };
    source.onerror = () => {
      // Never opened: almost always a rejected token. Otherwise the server
      // ended the stream on purpose and EventSource is reconnecting.
      if (!opened) {
        source.close();
        setState("denied");
      } else {
        setState("connecting");
      }
    };
    source.onmessage = (event) => {
      const message = JSON.parse(event.data as string) as LiveMessage;
      setTotals(message.totals);
      if (message.type === "totals") return;

      const fresh = message.type === "items";
      setItems((prev) => {
        const seen = new Set(prev.map((i) => i.id));
        const added = message.items.filter((i) => !seen.has(i.id));
        return [...added.reverse(), ...prev].slice(0, MAX_ITEMS);
      });
      const born = performance.now();
      setPulses((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const added = message.items
          .filter((i) => !seen.has(i.id))
          .map((i, n) => ({
            id: i.id,
            ...placeFor(i.id),
            color: KIND_STYLE[i.kind].color,
            big: i.kind === "purchase",
            // The backlog arrives already settled; new events get their ring.
            born: fresh ? born + n * 150 : born - 10_000,
          }));
        return [...prev, ...added].slice(-600);
      });
      if (fresh && soundRef.current && message.items.some((i) => i.kind === "purchase")) {
        audioRef.current ??= new AudioContext();
        chime(audioRef.current);
      }
    };

    return () => source.close();
  }, [token]);

  if (token.length < 24 || state === "denied") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <form
          onSubmit={(event) => {
            event.preventDefault();
            sessionStorage.setItem(TOKEN_KEY, entry.trim());
            setToken(entry.trim());
            setState("idle");
          }}
          className="hairline w-full max-w-md bg-surface p-7 sm:p-10"
        >
          <p className="label-mono text-electric">InfinityID Studio</p>
          <h1 className="mt-5 font-display text-3xl font-semibold tracking-[-0.035em]">Live</h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Every signup and deposit, as it happens. Enter the `WAITLIST_ADMIN_TOKEN`.
          </p>
          <input
            type="password"
            value={entry}
            onChange={(event) => setEntry(event.target.value)}
            placeholder="admin token"
            autoComplete="off"
            className="mt-7 h-12 w-full border border-input bg-background px-4 font-mono text-sm outline-none focus:border-electric"
          />
          <button
            type="submit"
            disabled={entry.trim().length < 24}
            className="gradient-fill mt-3 flex h-12 w-full items-center justify-center gap-2 text-sm font-semibold text-primary-foreground disabled:opacity-40"
          >
            <KeyRound className="size-4" />
            Go live
          </button>
          {state === "denied" && (
            <p className="mt-4 text-sm text-destructive">That token was not accepted.</p>
          )}
        </form>
      </div>
    );
  }

  const revenue = totals
    ? Object.entries(totals.revenue)
        .map(([currency, amount]) => money(amount, currency))
        .join(" + ") || money(0, "gbp")
    : "—";

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <Field pulses={pulses} />

      <div className="relative z-10 flex min-h-screen flex-col gap-6 p-5 sm:p-8 lg:flex-row">
        <section className="flex flex-1 flex-col">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="relative flex size-2.5">
                {state === "live" && (
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-[#e8b84a] opacity-75" />
                )}
                <span
                  className={`relative inline-flex size-2.5 rounded-full ${state === "live" ? "bg-[#e8b84a]" : "bg-steel"}`}
                />
              </span>
              <p className="label-mono text-steel">
                {state === "live" ? "Live" : "Connecting…"} · InfinityID Studio
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                audioRef.current ??= new AudioContext();
                setSound((s) => !s);
              }}
              className="label-mono flex items-center gap-2 border border-border bg-background/60 px-3 py-1.5 text-steel hover:text-foreground"
            >
              {sound ? <Volume2 className="size-3.5" /> : <VolumeX className="size-3.5" />}
              {sound ? "Chime on" : "Chime off"}
            </button>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat
              label="On the list"
              value={totals ? totals.subscribers.toLocaleString("en-GB") : "—"}
              sub={totals ? `${totals.confirmed.toLocaleString("en-GB")} confirmed` : undefined}
              accent="#5b8cff"
            />
            <Stat
              label="Joined today"
              value={totals ? totals.joinedToday.toLocaleString("en-GB") : "—"}
            />
            <Stat
              label="Deposits"
              value={totals ? totals.purchases.toLocaleString("en-GB") : "—"}
              sub={totals ? `${totals.purchasesToday} today` : undefined}
              accent="#e8b84a"
            />
            <Stat label="Deposit revenue" value={revenue} accent="#e8b84a" />
          </div>

          <div className="mt-auto hidden pt-6 text-xs text-muted-foreground lg:flex lg:gap-5">
            {Object.entries(KIND_STYLE).map(([kind, s]) => (
              <span key={kind} className="flex items-center gap-2">
                <span className="size-2 rounded-full" style={{ background: s.color }} />
                {s.label}
              </span>
            ))}
          </div>
        </section>

        <aside className="hairline flex max-h-[calc(100vh-4rem)] w-full flex-col bg-surface/85 backdrop-blur lg:w-[26rem]">
          <p className="label-mono border-b border-border px-5 py-4 text-steel">Activity</p>
          <ol className="flex-1 overflow-y-auto">
            {items.length === 0 && (
              <li className="px-5 py-8 text-sm text-muted-foreground">
                Waiting for the first signup…
              </li>
            )}
            {items.map((item) => {
              const style = KIND_STYLE[item.kind];
              return (
                <li
                  key={item.id}
                  className="flex animate-in fade-in slide-in-from-top-2 items-start gap-3 border-b border-border/60 px-5 py-3.5 duration-500"
                >
                  <span
                    className="mt-1.5 size-2 shrink-0 rounded-full"
                    style={{ background: style.color }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">
                      <span style={{ color: style.color }}>{style.label}</span>{" "}
                      <span className="text-foreground">{item.who}</span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {item.kind === "purchase" && item.amount != null && item.currency
                        ? `${item.product ?? "Deposit"} · ${money(item.amount, item.currency)}`
                        : [
                            item.persona && item.persona !== "unspecified" ? item.persona : null,
                            item.source,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                    {ago(item.at, now)}
                  </span>
                </li>
              );
            })}
          </ol>
        </aside>
      </div>
    </div>
  );
}
