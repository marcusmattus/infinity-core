import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Check, Copy } from "lucide-react";
import { PageHeader } from "@/components/infinity/PageHeader";
import { SiteFooter } from "@/components/infinity/SiteFooter";
import { Reveal } from "@/components/infinity/Reveal";
import { GoldButton, PodIndex, PodSectionHeader } from "@/components/pod/PodSections";
import { DevKitSimulator } from "@/components/devkit/DevKitSimulator";
import { TOOL_DOCS, TOOL_NAMES } from "@/lib/devkit/sim";

const TITLE = "SpatialOS Dev Kit — build with MCP | InfinityID Labs";
const DESCRIPTION =
  "Try the SpatialOS Dev Kit simulator: watch a coding agent build a desk scene through the HoloDock Studio MCP server, check the frame budget, and deploy to a HoloDock Pod.";

export const Route = createFileRoute("/devkit")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
    ],
  }),
  component: DevKitPage,
});

function Copyable({ label, code }: { label: string; code: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="min-w-0 rounded-[22px] border border-graphite bg-void">
      <div className="flex items-center justify-between border-b border-graphite px-5 py-3">
        <p className="label-mono text-ash">{label}</p>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard?.writeText(code).then(() => {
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
        <code>{code}</code>
      </pre>
    </div>
  );
}

const FLOW: Array<[string, string]> = [
  ["Coding agent", "Claude, Cursor or any MCP client"],
  ["Studio MCP server", "Turns tool calls into scene edits"],
  ["HoloDock Studio", "Models, renders and simulates on your computer"],
  ["USB-C deploy", "One cable to the Pod"],
  ["Pod", "Runs it on SpatialOS"],
];

const MCP_CONFIG = `{
  "mcpServers": {
    "holodock-studio": {
      "command": "openware",
      "args": ["mcp", "serve", "--studio"]
    }
  }
}`;

const CLI = `openware init my-spatial-app
openware sim
claude mcp add holodock-studio -- openware mcp serve --studio
openware deploy --usb`;

const REAL_VS_SIM: Array<[string, string, string]> = [
  ["Tool calls", "Same names and argument shapes as proposed", "Proposed, may change"],
  ["Rendering", "three.js in your browser", "Pod GPU through the optical path"],
  ["Frame budget", "A toy estimate from the 29 ms target split", "Measured on device"],
  ["Gestures", "Scripted replays", "Recorded hands from the tracking cameras"],
  ["Deploy", "A status change, no device", "USB-C to a Pod"],
];

function DevKitPage() {
  return (
    <div className="theme-nova min-h-screen">
      <PageHeader cta={{ label: "Join the developer waitlist", href: "/waitlist" }} />
      <main>
        {/* Hero */}
        <section className="px-5 pb-16 pt-32 sm:px-8 lg:pt-40">
          <div className="mx-auto max-w-7xl">
            <PodIndex n="00" label="SpatialOS Dev Kit" />
            <h1 className="display-tight mt-6 max-w-4xl text-[2.75rem] sm:text-[4rem] lg:text-[5.25rem]">
              Build for the desk <span className="text-gold">with your coding agent.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-[1.0625rem] leading-relaxed text-muted-foreground">
              HoloDock Studio runs an MCP server, so Claude, Cursor or any MCP client can build a
              SpatialOS scene, check it in the desktop simulator and deploy it to a Pod. Try the
              simulator below. It runs in your browser.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <GoldButton href="#simulator">
                Try the simulator <ArrowRight aria-hidden className="h-4 w-4" />
              </GoldButton>
              <a
                href="#connect"
                className="inline-flex h-12 items-center rounded-[14px] border border-graphite px-6 text-[0.9375rem] font-semibold text-white hover:border-blue-light"
              >
                Connect your agent
              </a>
            </div>
            <p className="mt-6 text-xs text-ash">
              The Dev Kit is in design. Tool names, the CLI and Studio&rsquo;s name are proposed.
            </p>
          </div>
        </section>

        {/* How it works */}
        <section className="px-5 py-16 sm:px-8">
          <div className="mx-auto max-w-7xl">
            <PodSectionHeader
              n="01"
              label="How it works"
              title="From a prompt to the Pod."
              standfirst="Your agent never touches the device directly. It calls Studio's tools, Studio simulates the result, and you deploy when it looks right."
            />
            <ol className="mt-12 flex flex-col gap-2 md:flex-row md:items-stretch">
              {FLOW.map(([step, line], i) => (
                <li key={step} className="flex-1">
                  <Reveal delay={i * 60} className="h-full">
                    <div
                      className={`h-full rounded-[14px] border bg-carbon p-4 ${step === "Pod" ? "border-gold" : "border-graphite"}`}
                    >
                      <span className="label-mono block text-ash">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span
                        className={`mt-2 block text-sm font-semibold ${step === "Pod" ? "text-gold" : "text-white"}`}
                      >
                        {step}
                      </span>
                      <span className="mt-1 block text-xs text-ash">{line}</span>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Simulator */}
        <section id="simulator" className="scroll-mt-20 px-5 py-16 sm:px-8">
          <div className="mx-auto max-w-7xl">
            <PodSectionHeader
              n="02"
              label="Simulator"
              title="Watch an agent build a scene."
              standfirst="Each step is one MCP call and its result. The 3D view is the desk around a Pod: the soft cone is where it can place content, and gold rings are desk anchors."
            />
            <div className="mt-12">
              <DevKitSimulator />
            </div>
            <p className="mt-6 text-xs text-ash">
              Simulated in your browser. Nothing is sent anywhere, and no device is connected.
            </p>
          </div>
        </section>

        {/* Connect */}
        <section id="connect" className="scroll-mt-20 px-5 py-16 sm:px-8">
          <div className="mx-auto max-w-7xl">
            <PodSectionHeader
              n="03"
              label="Connect"
              title="Add Studio to your agent."
              standfirst="Studio's MCP server is a local process. Point your MCP client at it and the tools below appear in your agent."
            />
            <div className="mt-12 grid gap-6 lg:grid-cols-2">
              <Copyable label="MCP client config · proposed" code={MCP_CONFIG} />
              <Copyable label="CLI · proposed commands" code={CLI} />
            </div>
          </div>
        </section>

        {/* Tool reference */}
        <section className="px-5 py-16 sm:px-8">
          <div className="mx-auto max-w-7xl">
            <PodSectionHeader
              n="04"
              label="Tools"
              title="Nine tools."
              standfirst="Positions are in metres from the Pod, with y as height above the desk. Copy any example into the console above."
            />
            <div className="mt-12 overflow-x-auto rounded-[22px] border border-graphite bg-carbon">
              <table className="w-full min-w-[44rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-graphite">
                    <th className="label-mono px-5 py-3 font-normal text-ash">Tool</th>
                    <th className="label-mono px-5 py-3 font-normal text-ash">What it does</th>
                    <th className="label-mono px-5 py-3 font-normal text-ash">Example arguments</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-graphite">
                  {TOOL_NAMES.map((name) => (
                    <tr key={name} className="align-top">
                      <td className="px-5 py-3 font-mono text-[0.8125rem] text-blue-light">
                        {name}
                      </td>
                      <td className="px-5 py-3 text-mist">{TOOL_DOCS[name].does}</td>
                      <td className="px-5 py-3 font-mono text-[0.75rem] text-ash">
                        {JSON.stringify(TOOL_DOCS[name].example)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Honest comparison */}
        <section className="px-5 py-16 sm:px-8">
          <div className="mx-auto max-w-7xl">
            <PodSectionHeader n="05" label="Simulated vs real" title="What this page fakes." />
            <div className="mt-12 overflow-x-auto">
              <table className="w-full min-w-[36rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-graphite">
                    <th className="label-mono py-2 font-normal text-ash" />
                    <th className="label-mono py-2 font-normal text-ash">This simulator</th>
                    <th className="label-mono py-2 font-normal text-ash">Dev Kit with a Pod</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-graphite">
                  {REAL_VS_SIM.map(([row, sim, real]) => (
                    <tr key={row}>
                      <td className="py-3 pr-4 font-semibold">{row}</td>
                      <td className="py-3 pr-4 text-mist">{sim}</td>
                      <td className="py-3 text-mist">{real}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="px-5 pb-24 pt-8 sm:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 rounded-[22px] border border-graphite bg-carbon p-8 sm:p-12 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="display-tight text-[2rem] sm:text-[2.75rem]">Build with us first.</h2>
              <p className="mt-3 max-w-xl text-muted-foreground">
                Join the developer waitlist for early SDK drops, Studio builds and a Dev Kit Pod
                when they exist. [SHIP DATE]
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <GoldButton href="/waitlist">
                Join the developer waitlist <ArrowRight aria-hidden className="h-4 w-4" />
              </GoldButton>
              <a
                href="/pod#tech"
                className="inline-flex h-12 items-center rounded-[14px] border border-graphite px-6 text-[0.9375rem] font-semibold text-white hover:border-blue-light"
              >
                Pod tech specs
              </a>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter base="/platform" />
    </div>
  );
}
