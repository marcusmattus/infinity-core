import { createFileRoute } from "@tanstack/react-router";
import { DevPage } from "@/components/brand/DevPage";
import { devHead } from "@/components/brand/devCards";
import { McpGatewaySection } from "@/components/infinity/McpGatewaySection";
import { TOOL_DOCS, TOOL_NAMES } from "@/lib/devkit/sim";

export const Route = createFileRoute("/mcp")({
  head: () =>
    devHead(
      "MCP Gateway | InfinityID Labs",
      "Connect agents to software, sensors and HoloDock through the InfinityID MCP Gateway: transports, auth, policy, and the proposed HoloDock Studio MCP tool reference.",
    ),
  component: McpPage,
});

function McpPage() {
  return (
    <DevPage
      current="/mcp"
      eyebrow="MCP Gateway"
      title={
        <>
          Agents reach the world <span className="text-gold">through one gate.</span>
        </>
      }
      intro="SpatialOS has an MCP client built in. The InfinityID MCP Gateway sits between it and your MCP servers, checking policy, writing an audit trail and rotating credentials on every call."
      toc={[
        ["Connect a server", "#mcp-gateway"],
        ["Studio MCP tool reference", "#tools"],
        ["Try it in the Dev Kit", "/devkit"],
      ]}
    >
      <McpGatewaySection />

      <section id="tools" className="border-b border-border py-20 sm:py-24">
        <div className="shell-brand">
          <p className="label-mono text-gold">Reference</p>
          <h2 className="display-tight mt-5 text-[2.25rem] sm:text-[2.75rem]">
            HoloDock Studio MCP tools.
          </h2>
          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-ash">
            The {TOOL_NAMES.length} tools a coding agent uses to build a scene. They are proposed
            and run today only in the{" "}
            <a href="/devkit" className="text-blue-light hover:underline">
              Dev Kit simulator
            </a>
            . Positions are in metres from the device, with y as height above the desk.
          </p>
          <div className="mt-10 overflow-x-auto rounded-[22px] border border-graphite bg-carbon">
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
                    <td className="px-5 py-3 font-mono text-[0.8125rem] text-blue-light">{name}</td>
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
    </DevPage>
  );
}
