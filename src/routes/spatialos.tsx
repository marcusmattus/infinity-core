import { createFileRoute } from "@tanstack/react-router";
import { DevPage } from "@/components/brand/DevPage";
import { devHead } from "@/components/brand/devCards";
import { StackSection } from "@/components/infinity/StackSection";
import { SpatialOSSection } from "@/components/infinity/SpatialOSSection";
import { OpenwareSection } from "@/components/infinity/OpenwareSection";

export const Route = createFileRoute("/spatialos")({
  head: () =>
    devHead(
      "SpatialOS docs | InfinityID Labs",
      "How SpatialOS schedules apps, agents, devices and space on HoloDock: architecture, runtime, input, rendering and the Openware layer.",
    ),
  component: SpatialOSPage,
});

function SpatialOSPage() {
  return (
    <DevPage
      current="/spatialos"
      eyebrow="SpatialOS docs"
      title={
        <>
          SpatialOS, <span className="text-gold">explained.</span>
        </>
      }
      intro="The operating layer between apps, agents, devices and the space around you. Start with the stack, then open each node of the architecture to see what it owns and what it exposes."
      toc={[
        ["The stack", "#stack"],
        ["Architecture, node by node", "#spatialos"],
        ["Openware: agents and devices", "#openware"],
      ]}
    >
      <StackSection />
      <SpatialOSSection />
      <OpenwareSection />
    </DevPage>
  );
}
