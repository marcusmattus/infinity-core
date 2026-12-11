/**
 * The windows a SpatialOS session can put in the air, drawn to canvas so the
 * scene needs no fonts or images from the network.
 *
 * Every window is illustrative: SpatialOS UI is still in design, and nothing
 * here reads real data.
 */

export const WINDOW_IDS = [
  "nova",
  "calendar",
  "code",
  "metrics",
  "messages",
  "music",
  "notes",
  "weather",
] as const;
export type WindowId = (typeof WINDOW_IDS)[number];

export const WINDOW_LABELS: Record<WindowId, { name: string; blurb: string }> = {
  nova: { name: "Nova", blurb: "Your agent. Proposes, you approve." },
  calendar: { name: "Today", blurb: "Your day, pinned beside the desk." },
  code: { name: "Code", blurb: "An editor floating at eye level." },
  metrics: { name: "Dashboard", blurb: "Live numbers from a connected tool." },
  messages: { name: "Messages", blurb: "Threads, with drafts Nova wrote." },
  music: { name: "Now playing", blurb: "Audio from your phone." },
  notes: { name: "Notes", blurb: "A sticky board in the air." },
  weather: { name: "Outside", blurb: "Weather and commute at a glance." },
};

export const DEFAULT_WINDOWS: WindowId[] = ["nova", "calendar", "code", "metrics", "messages"];

const C = {
  bg: "rgba(9,9,11,0.82)",
  edge: "rgba(91,140,255,0.55)",
  white: "#FAFAF7",
  mist: "#D9D9DE",
  ash: "#A3A3AB",
  graphite: "rgba(255,255,255,0.07)",
  gold: "#E8B84A",
  goldLight: "#F6D98B",
  blue: "#2F6BFF",
  blueLight: "#5B8CFF",
};

const SANS = '"Inter Tight", "Inter", ui-sans-serif, system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, SFMono-Regular, monospace';

export const WINDOW_W = 768;
export const WINDOW_H = 480;

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function frame(ctx: CanvasRenderingContext2D, title: string, accent: string) {
  ctx.clearRect(0, 0, WINDOW_W, WINDOW_H);
  roundRect(ctx, 6, 6, WINDOW_W - 12, WINDOW_H - 12, 28);
  ctx.fillStyle = C.bg;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = C.edge;
  ctx.stroke();

  // Title bar.
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.arc(46, 52, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.white;
  ctx.font = `600 30px ${SANS}`;
  ctx.fillText(title, 70, 62);
  ctx.fillStyle = C.ash;
  ctx.font = `20px ${MONO}`;
  ctx.textAlign = "right";
  ctx.fillText("SPATIALOS", WINDOW_W - 40, 60);
  ctx.textAlign = "left";
  ctx.fillStyle = C.graphite;
  ctx.fillRect(28, 92, WINDOW_W - 56, 2);
}

function pill(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  label: string,
  fill: string,
  text: string,
) {
  roundRect(ctx, x, y, w, 52, 26);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.fillStyle = text;
  ctx.font = `600 22px ${SANS}`;
  ctx.textAlign = "center";
  ctx.fillText(label, x + w / 2, y + 34);
  ctx.textAlign = "left";
}

function row(
  ctx: CanvasRenderingContext2D,
  y: number,
  left: string,
  right: string,
  accent: string,
) {
  ctx.fillStyle = C.graphite;
  roundRect(ctx, 28, y, WINDOW_W - 56, 58, 14);
  ctx.fill();
  ctx.fillStyle = accent;
  ctx.fillRect(28, y + 12, 5, 34);
  ctx.fillStyle = C.mist;
  ctx.font = `500 24px ${SANS}`;
  ctx.fillText(left, 52, y + 37);
  ctx.fillStyle = C.ash;
  ctx.font = `20px ${MONO}`;
  ctx.textAlign = "right";
  ctx.fillText(right, WINDOW_W - 48, y + 37);
  ctx.textAlign = "left";
}

const DRAW: Record<WindowId, (ctx: CanvasRenderingContext2D, owner: string) => void> = {
  nova(ctx, owner) {
    frame(ctx, "Nova", C.blueLight);
    ctx.fillStyle = C.white;
    ctx.font = `600 40px ${SANS}`;
    ctx.fillText(owner ? `Hi ${owner}.` : "Hi, I'm Nova.", 40, 160);
    ctx.fillStyle = C.ash;
    ctx.font = `24px ${SANS}`;
    ctx.fillText("Your 3 pm moved to 4. Want me to tell", 40, 210);
    ctx.fillText("the team and push the review?", 40, 244);
    roundRect(ctx, 40, 282, WINDOW_W - 80, 76, 16);
    ctx.fillStyle = "rgba(232,184,74,0.10)";
    ctx.fill();
    ctx.strokeStyle = "rgba(232,184,74,0.55)";
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = C.goldLight;
    ctx.font = `20px ${MONO}`;
    ctx.fillText("PROPOSED · calendar.move · messages.send", 62, 328);
    pill(ctx, 40, 384, 200, "Approve", C.gold, "#09090B");
    pill(ctx, 256, 384, 170, "Not now", "rgba(255,255,255,0.08)", C.mist);
  },
  calendar(ctx) {
    frame(ctx, "Today", C.gold);
    row(ctx, 120, "Design review", "09:30", C.blueLight);
    row(ctx, 190, "Lunch with Ade", "12:45", C.gold);
    row(ctx, 260, "Team sync", "16:00", C.blueLight);
    row(ctx, 330, "Gym", "18:30", C.ash);
    ctx.fillStyle = C.ash;
    ctx.font = `20px ${MONO}`;
    ctx.fillText("4 EVENTS · 1 MOVED BY NOVA", 40, 440);
  },
  code(ctx) {
    frame(ctx, "Code", C.blueLight);
    const lines: Array<Array<[string, string]>> = [
      [
        ["import ", C.blueLight],
        ["{ scene } ", C.mist],
        ["from ", C.blueLight],
        ['"@spatialos/sdk"', C.goldLight],
      ],
      [],
      [
        ["const ", C.blueLight],
        ["desk ", C.white],
        ["= ", C.ash],
        ["scene.anchor", C.mist],
        ['("desk")', C.goldLight],
      ],
      [
        ["desk", C.white],
        [".place(", C.mist],
        ["panel", C.white],
        [", { at: ", C.mist],
        ["eyeLevel", C.gold],
        [" })", C.mist],
      ],
      [],
      [
        ["await ", C.blueLight],
        ["agent", C.white],
        [".propose(", C.mist],
        ['"tidy layout"', C.goldLight],
        [")", C.mist],
      ],
      [["// waits for your approval", C.ash]],
    ];
    ctx.font = `22px ${MONO}`;
    lines.forEach((parts, i) => {
      const y = 140 + i * 44;
      ctx.fillStyle = "rgba(163,163,171,0.5)";
      ctx.fillText(String(i + 1).padStart(2, " "), 36, y);
      let x = 84;
      for (const [text, colour] of parts) {
        ctx.fillStyle = colour;
        ctx.fillText(text, x, y);
        x += ctx.measureText(text).width;
      }
    });
  },
  metrics(ctx) {
    frame(ctx, "Dashboard", C.gold);
    ctx.fillStyle = C.white;
    ctx.font = `600 54px ${SANS}`;
    ctx.fillText("2,418", 40, 176);
    ctx.fillStyle = C.ash;
    ctx.font = `20px ${MONO}`;
    ctx.fillText("SAMPLE DATA · CONNECTED TOOL", 40, 212);
    const bars = [0.35, 0.5, 0.42, 0.62, 0.55, 0.74, 0.68, 0.86, 0.8, 0.94];
    const base = 430;
    bars.forEach((h, i) => {
      const x = 40 + i * 70;
      const height = h * 180;
      ctx.fillStyle = i === bars.length - 1 ? C.gold : "rgba(91,140,255,0.65)";
      roundRect(ctx, x, base - height, 48, height, 8);
      ctx.fill();
    });
  },
  messages(ctx) {
    frame(ctx, "Messages", C.blueLight);
    const bubble = (y: number, text: string, mine: boolean) => {
      ctx.font = `24px ${SANS}`;
      const w = ctx.measureText(text).width + 48;
      const x = mine ? WINDOW_W - 40 - w : 40;
      roundRect(ctx, x, y, w, 58, 22);
      ctx.fillStyle = mine ? "rgba(47,107,255,0.85)" : "rgba(255,255,255,0.08)";
      ctx.fill();
      ctx.fillStyle = C.white;
      ctx.fillText(text, x + 24, y + 37);
    };
    bubble(120, "Still on for the review?", false);
    bubble(196, "Yes, moved to 4 pm", true);
    bubble(272, "Perfect, see you then", false);
    ctx.fillStyle = C.goldLight;
    ctx.font = `20px ${MONO}`;
    ctx.fillText("DRAFT BY NOVA · WAITING FOR YOU", 40, 420);
  },
  music(ctx) {
    frame(ctx, "Now playing", C.gold);
    const g = ctx.createLinearGradient(40, 120, 240, 320);
    g.addColorStop(0, C.gold);
    g.addColorStop(1, C.goldLight);
    roundRect(ctx, 40, 120, 200, 200, 22);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.fillStyle = C.white;
    ctx.font = `600 34px ${SANS}`;
    ctx.fillText("Night Drive", 272, 180);
    ctx.fillStyle = C.ash;
    ctx.font = `24px ${SANS}`;
    ctx.fillText("From your phone", 272, 220);
    ctx.fillStyle = C.graphite;
    roundRect(ctx, 272, 280, 440, 10, 5);
    ctx.fill();
    ctx.fillStyle = C.blueLight;
    roundRect(ctx, 272, 280, 260, 10, 5);
    ctx.fill();
    ctx.fillStyle = C.ash;
    ctx.font = `20px ${MONO}`;
    ctx.fillText("2:14", 272, 330);
    ctx.textAlign = "right";
    ctx.fillText("3:58", 712, 330);
    ctx.textAlign = "left";
  },
  notes(ctx) {
    frame(ctx, "Notes", C.gold);
    const notes: Array<[string, string]> = [
      ["Ship the dock layout", "rgba(232,184,74,0.18)"],
      ["Call the printer", "rgba(91,140,255,0.18)"],
      ["Pick up the kit", "rgba(255,255,255,0.08)"],
    ];
    notes.forEach(([text, fill], i) => {
      const x = 40 + i * 236;
      roundRect(ctx, x, 130, 216, 216, 18);
      ctx.fillStyle = fill;
      ctx.fill();
      ctx.fillStyle = C.mist;
      ctx.font = `500 24px ${SANS}`;
      const words = text.split(" ");
      let line = "";
      let y = 180;
      for (const word of words) {
        const next = line ? `${line} ${word}` : word;
        if (ctx.measureText(next).width > 176) {
          ctx.fillText(line, x + 20, y);
          line = word;
          y += 34;
        } else line = next;
      }
      ctx.fillText(line, x + 20, y);
    });
  },
  weather(ctx) {
    frame(ctx, "Outside", C.blueLight);
    ctx.fillStyle = C.goldLight;
    ctx.beginPath();
    ctx.arc(130, 230, 70, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = C.white;
    ctx.font = `600 80px ${SANS}`;
    ctx.fillText("9°", 250, 260);
    ctx.fillStyle = C.ash;
    ctx.font = `24px ${SANS}`;
    ctx.fillText("Clear until 6 pm", 250, 304);
    ctx.font = `20px ${MONO}`;
    ctx.fillText("SAMPLE · COMMUTE 24 MIN", 40, 420);
  },
};

/** Draw one window into `canvas`. Returns the canvas for chaining. */
export function drawWindow(canvas: HTMLCanvasElement, id: WindowId, owner = "") {
  canvas.width = WINDOW_W;
  canvas.height = WINDOW_H;
  const ctx = canvas.getContext("2d");
  if (ctx) DRAW[id](ctx, owner);
  return canvas;
}
