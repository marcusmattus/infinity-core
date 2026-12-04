import { useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GestureDemo } from "./GestureDemo";

/* ------------------------------------------------------------------ bits */

function Target() {
  return <span className="label-mono ml-2 text-[0.55rem] text-gold">target</span>;
}

function Rows({ rows, label = "Spec" }: { rows: Array<[string, ReactNode]>; label?: string }) {
  return (
    <dl aria-label={label} className="divide-y divide-graphite border-y border-graphite">
      {rows.map(([term, value]) => (
        <div key={term} className="grid gap-1 py-3.5 sm:grid-cols-[11rem_1fr] sm:gap-6">
          <dt className="label-mono text-ash">{term}</dt>
          <dd className="text-sm leading-relaxed text-white">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function Sub({ children }: { children: ReactNode }) {
  return <h3 className="label-mono mb-4 mt-12 text-ash first:mt-0">{children}</h3>;
}

function Note({
  title,
  children,
  tone = "gold",
}: {
  title: string;
  children: ReactNode;
  tone?: "gold" | "blue";
}) {
  return (
    <aside
      className={`mt-8 rounded-[22px] border p-5 sm:p-6 ${tone === "gold" ? "border-gold" : "border-blue-light"}`}
    >
      <p className={`label-mono ${tone === "gold" ? "text-gold" : "text-blue-light"}`}>{title}</p>
      <div className="mt-3 text-sm leading-relaxed text-mist">{children}</div>
    </aside>
  );
}

/* -------------------------------------------------------------- hardware */

const SPEC_RAIL: Array<[string, ReactNode]> = [
  [
    "Pod",
    <>
      Ø60 × 18 mm · anodised aluminium 6061 · diamond-cut chamfer · sapphire windows
      <Target />
    </>,
  ],
  ["Top", "A lit ∞: projector window in the right loop, sensor window in the left"],
  ["Body", "Ring light round the foot · one side button · USB-C on the back"],
  [
    "Base",
    <>
      HoloDock Base · Ø74 × 7 mm disc with a 1.2 mm recess · Qi2 15 W<Target />
    </>,
  ],
  [
    "Mat",
    <>
      HoloDock Mat · 900 × 400 × 4 mm desk mat · gold Qi2 15 W charging ring top-right · powered by
      USB-C from the PC
      <Target />
    </>,
  ],
  [
    "USB-C",
    <>
      USB-C PD 15 W charging · builds deploy over USB-C
      <Target />
    </>,
  ],
];

const SUBSYSTEMS: Array<[string, ReactNode]> = [
  ["Optics", "Micro-OLED · beam combiner · 4-element lens"],
  [
    "Tracking cameras",
    <>
      Stereo IR, 60–90 Hz
      <Target />
    </>,
  ],
  [
    "Depth",
    <>
      ToF, 0.2–4 m<Target />
    </>,
  ],
  ["Motion & audio", "6-axis IMU · 2-mic array"],
  [
    "Compute",
    <>
      XR-class SoC with GPU and NPU · 8 GB LPDDR5 · 64 GB storage
      <Target />
    </>,
  ],
  ["Radio", "Bluetooth LE 5.4, 2M PHY"],
  [
    "Battery",
    <>
      About 2,000 mAh (7.7 Wh) · estimated ~2 h of projection, all day on standby
      <Target />
    </>,
  ],
  [
    "Charging",
    <>
      USB-C PD 15 W · Qi2 15 W on the Base or the Mat
      <Target />
    </>,
  ],
];

function Hardware() {
  return (
    <div>
      <Sub>Spec rail</Sub>
      <Rows rows={SPEC_RAIL} label="Pod, Base, Mat and USB-C" />
      <Sub>Subsystems</Sub>
      <Rows rows={SUBSYSTEMS} label="Subsystems" />
      <Note title="Bluetooth limit" tone="blue">
        The Pod pairs with the InfinityID app over Bluetooth only — no cable to the phone. Bluetooth
        carries control, agent messages and sync, not video, which is why rendering, tracking and
        SpatialOS all run on the pod itself.
      </Note>
    </div>
  );
}

/* ---------------------------------------------------------------- render */

const PIPELINE = [
  ["Scene graph", "SpatialOS holds what's on the desk and where."],
  ["Viewer pose", "Head and eye tracking say where you're looking from."],
  ["Render", "The GPU draws the frame for that pose."],
  ["Late warp", "The frame is nudged to the newest pose just before scan-out."],
  ["Optical pre-distortion", "Inverse of the lens, so the image lands straight."],
  ["Projection", "Micro-OLED through the beam combiner and lens."],
];

const BUDGET: Array<[string, number]> = [
  ["Camera", 8],
  ["NPU tracking", 6],
  ["Scene", 2],
  ["GPU render", 8],
  ["Warp & scan-out", 5],
];

function Render() {
  const total = BUDGET.reduce((sum, [, ms]) => sum + ms, 0);
  return (
    <div>
      <Sub>Pipeline</Sub>
      <ol className="grid gap-px overflow-hidden rounded-[22px] border border-graphite bg-graphite sm:grid-cols-2 lg:grid-cols-3">
        {PIPELINE.map(([name, body], i) => (
          <li key={name} className="bg-carbon p-5">
            <span className="label-mono text-gold">{String(i + 1).padStart(2, "0")}</span>
            <p className="mt-3 text-sm font-semibold">{name}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ash">{body}</p>
          </li>
        ))}
      </ol>

      <Sub>
        Motion-to-photon budget · {total} ms at 60 fps <Target />
      </Sub>
      <div
        className="flex h-10 w-full overflow-hidden rounded-[8px]"
        role="img"
        aria-label={`Motion-to-photon budget, ${total} ms: ${BUDGET.map(([n, ms]) => `${n} ${ms} ms`).join(", ")}`}
      >
        {BUDGET.map(([name, ms], i) => (
          <div
            key={name}
            style={{ width: `${(ms / total) * 100}%` }}
            className={`flex items-center justify-center border-r border-void font-mono text-xs text-white last:border-r-0 ${i % 2 ? "bg-blue-deep" : "bg-blue"}`}
          >
            {ms}
          </div>
        ))}
      </div>
      <div className="mt-3 flex w-full">
        {BUDGET.map(([name, ms]) => (
          <p
            key={name}
            style={{ width: `${(ms / total) * 100}%` }}
            className="label-mono pr-1 text-[0.5rem] leading-snug text-ash sm:text-[0.6rem]"
          >
            {name}
          </p>
        ))}
      </div>

      <Note title="Still to prove">
        The optical method that floats the image above the desk isn&apos;t settled. We&apos;re
        testing three: an aerial-imaging plate, a head-tracked light field, and surface projection.
        Every figure on this page is a rev B design target, and the images are renders.
      </Note>
    </div>
  );
}

/* -------------------------------------------------------------- tracking */

const SENSORS: Array<[string, ReactNode]> = [
  [
    "Stereo IR cameras",
    <>
      Hands and head, 60–90 Hz
      <Target />
    </>,
  ],
  [
    "ToF depth",
    <>
      Desk surface and occlusion, 0.2–4 m<Target />
    </>,
  ],
  ["6-axis IMU", "The pod's own motion, so the scene stays put if it's nudged"],
  ["2-mic array", "Voice for Nova"],
];

const MODELS: Array<[string, string]> = [
  ["Hands", "21 joints per hand, both hands, with a gesture classifier."],
  ["Head & eyes", "For parallax and gaze targeting."],
  ["Desk mesh", "The surface, for anchors and occlusion."],
  ["Intent smoothing", "Predicts 20–30 ms ahead (target) so motion feels immediate."],
];

const GESTURES: Array<[string, string]> = [
  ["Look", "Target"],
  ["Pinch", "Grab"],
  ["Move", "Translate, snapping to the desk"],
  ["Twist", "Rotate"],
  ["Two-hand spread", "Scale"],
  ["Open hand", "Release and save an anchor"],
  ["Voice · “Nova, move it left”", "The same action, spoken"],
  ["Swipe in the app", "The same action, from the phone"],
];

function Tracking() {
  return (
    <div>
      <Sub>Sensors</Sub>
      <Rows rows={SENSORS} label="Sensors" />
      <Sub>AI tracking on the NPU</Sub>
      <ul className="grid gap-px overflow-hidden rounded-[22px] border border-graphite bg-graphite sm:grid-cols-2">
        {MODELS.map(([name, body]) => (
          <li key={name} className="bg-carbon p-5">
            <p className="text-sm font-semibold">{name}</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ash">{body}</p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-sm text-ash">No camera image leaves the pod.</p>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <Sub>Gesture → result</Sub>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-graphite">
                <th className="label-mono py-2 font-normal text-ash">Gesture</th>
                <th className="label-mono py-2 font-normal text-ash">Result</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-graphite">
              {GESTURES.map(([g, r]) => (
                <tr key={g}>
                  <td className="py-3 pr-4 font-semibold">{g}</td>
                  <td className="py-3 text-mist">{r}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <GestureDemo />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------- spatialos */

const BLE: Array<[string, string]> = [
  ["Pairing & identity", "Passkey on the ring light; your InfinityID signs the pairing."],
  ["Control", "Gestures from the app, settings, the side button's state."],
  ["Agent", "Nova's proposals out, your approvals back."],
  ["Sync", "Anchors, scenes and app state between pod and phone."],
];

function SpatialOS() {
  return (
    <div>
      <div className="grid gap-px overflow-hidden rounded-[22px] border border-graphite bg-graphite md:grid-cols-2">
        <div className="bg-carbon p-6">
          <p className="label-mono text-gold">On the pod</p>
          <ul className="mt-4 space-y-2 text-sm text-mist">
            <li>SpatialOS runtime</li>
            <li>The tracking models</li>
            <li>Openware apps</li>
            <li>Nova&apos;s local actions</li>
          </ul>
        </div>
        <div className="bg-carbon p-6">
          <p className="label-mono text-blue-light">On the phone</p>
          <ul className="mt-4 space-y-2 text-sm text-mist">
            <li>Identity and approvals</li>
            <li>The app store</li>
            <li>Cloud agent calls through the MCP Gateway</li>
          </ul>
        </div>
      </div>

      <Sub>Bluetooth LE service groups</Sub>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {BLE.map(([name, body]) => (
          <li key={name} className="rounded-[22px] border border-graphite bg-carbon p-5">
            <p className="text-sm font-semibold">{name}</p>
            <p className="mt-2 text-sm leading-relaxed text-ash">{body}</p>
          </li>
        ))}
      </ul>

      <div className="mt-8 space-y-2 text-sm text-mist">
        <p>
          <span className="text-gold">Nova proposes, you approve.</span> Every action is logged.
        </p>
        <p>With the phone away, the pod keeps the session running.</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ developers */

const FLOW = ["Coding agent", "Studio MCP server", "HoloDock Studio", "USB-C deploy", "Pod"];
const TOOLS = [
  "scene.create",
  "scene.add_node",
  "model.import",
  "material.set",
  "anchor.place",
  "sim.run",
  "sim.capture",
  "gesture.replay",
  "device.deploy",
];
const CODE = `openware init my-spatial-app
openware sim
openware mcp add studio
openware deploy --usb`;

const SIMS: Array<[string, string, string]> = [
  ["Runs on", "Your Windows, macOS or Linux machine", "The Pod"],
  ["Input", "Mouse, keyboard, recorded hands", "Replays recorded sessions"],
  [
    "Good for",
    "Fast iteration and agent-driven builds",
    "Checking real optics, tracking and timing",
  ],
];

const LOOP = [
  "Scaffold with `openware init`.",
  "Iterate in the desktop simulator (`openware sim`).",
  "Let an agent drive Studio through its MCP server.",
  "Deploy over USB-C (`openware deploy --usb`).",
  "Replay recorded sessions on the pod, then `publish`.",
];

function CopyBlock() {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-[22px] border border-graphite bg-void">
      <div className="flex items-center justify-between border-b border-graphite px-5 py-3">
        <p className="label-mono text-ash">Proposed commands</p>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(CODE).then(() => {
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            });
          }}
          className="inline-flex items-center gap-1.5 rounded-[8px] px-2 py-1 text-xs text-blue-light hover:bg-carbon"
        >
          {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-5 font-mono text-[0.8rem] leading-relaxed text-mist">
        <code>{CODE}</code>
      </pre>
    </div>
  );
}

function Developers() {
  return (
    <div>
      <Sub>How a build reaches the desk</Sub>
      <ol className="flex flex-col gap-2 md:flex-row md:items-stretch">
        {FLOW.map((step, i) => (
          <li key={step} className="flex flex-1 items-center gap-2 md:flex-col md:items-stretch">
            <div
              className={`flex-1 rounded-[14px] border bg-carbon p-4 text-sm font-semibold ${step === "Pod" ? "border-gold text-gold" : "border-graphite"}`}
            >
              <span className="label-mono mb-2 block text-ash">
                {String(i + 1).padStart(2, "0")}
              </span>
              {step}
            </div>
          </li>
        ))}
      </ol>

      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <div>
          <Sub>Toolchain</Sub>
          <ul className="space-y-3 text-sm text-mist">
            <li>
              <span className="font-semibold text-white">Openware SDK</span> — TypeScript.
            </li>
            <li>
              <span className="font-semibold text-white">openware CLI</span> —{" "}
              <code className="font-mono text-blue-light">init</code>,{" "}
              <code className="font-mono text-blue-light">sim</code>,{" "}
              <code className="font-mono text-blue-light">mcp add</code>,{" "}
              <code className="font-mono text-blue-light">deploy</code>,{" "}
              <code className="font-mono text-blue-light">publish</code>.
            </li>
            <li>
              <span className="font-semibold text-white">HoloDock Studio</span> (working name) —
              desktop app for Windows, macOS and Linux: modelling, rendering and a desktop
              simulator.
            </li>
            <li>
              <span className="font-semibold text-white">Studio MCP server</span> — so Claude,
              Cursor or any MCP client can drive Studio.
            </li>
            <li>Builds deploy over USB-C. On-device simulator mode replays recorded sessions.</li>
          </ul>
          <p className="mt-4 text-xs text-ash">CLI and tool names are proposed.</p>
          <a
            href="/devkit#simulator"
            className="mt-4 inline-flex text-sm font-semibold text-blue-light hover:underline"
          >
            Try the Dev Kit simulator →
          </a>
        </div>
        <div>
          <Sub>Studio MCP tools</Sub>
          <ul className="divide-y divide-graphite rounded-[14px] border border-graphite bg-void">
            {TOOLS.map((tool) => (
              <li key={tool} className="px-4 py-2 font-mono text-[0.8rem] text-blue-light">
                {tool}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Sub>Desktop vs on-device simulator</Sub>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[32rem] text-left text-sm">
          <thead>
            <tr className="border-b border-graphite">
              <th className="label-mono py-2 font-normal text-ash" />
              <th className="label-mono py-2 font-normal text-ash">Desktop simulator</th>
              <th className="label-mono py-2 font-normal text-ash">On-device simulator</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-graphite">
            {SIMS.map(([row, desk, pod]) => (
              <tr key={row}>
                <td className="py-3 pr-4 font-semibold">{row}</td>
                <td className="py-3 pr-4 text-mist">{desk}</td>
                <td className="py-3 text-mist">{pod}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-2">
        <div>
          <Sub>The test loop</Sub>
          <ol className="space-y-3 text-sm text-mist">
            {LOOP.map((step, i) => (
              <li key={step} className="flex gap-3">
                <span className="label-mono text-gold">{String(i + 1).padStart(2, "0")}</span>
                <span>
                  {step.split("`").map((part, j) =>
                    j % 2 ? (
                      <code key={j} className="font-mono text-blue-light">
                        {part}
                      </code>
                    ) : (
                      part
                    ),
                  )}
                </span>
              </li>
            ))}
          </ol>
        </div>
        <CopyBlock />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ tabs */

const TABS: Array<[string, string, () => ReactNode]> = [
  ["hardware", "Hardware", Hardware],
  ["render", "Render", Render],
  ["tracking", "Tracking", Tracking],
  ["spatialos", "SpatialOS", SpatialOS],
  ["developers", "Developers", Developers],
];

export function PodTech() {
  return (
    <Tabs defaultValue="hardware">
      <TabsList className="h-auto w-full flex-wrap justify-start gap-1 rounded-[14px] border border-graphite bg-carbon p-1">
        {TABS.map(([value, label]) => (
          <TabsTrigger
            key={value}
            value={value}
            className="rounded-[8px] px-4 py-2 text-sm font-semibold text-ash data-[state=active]:bg-blue-deep data-[state=active]:text-white data-[state=active]:shadow-none"
          >
            {label}
          </TabsTrigger>
        ))}
      </TabsList>
      {TABS.map(([value, , Panel]) => (
        <TabsContent key={value} value={value} className="mt-10">
          <Panel />
        </TabsContent>
      ))}
    </Tabs>
  );
}
