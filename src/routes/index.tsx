import { createFileRoute } from "@tanstack/react-router";
import { BrandNav } from "@/components/brand/BrandNav";
import {
  BrandFooter,
  ContactBand,
  PlatformSection,
  WaitlistBand,
} from "@/components/brand/LandingSections";
import { BuildSection, HardwareSection } from "@/components/brand/HubSections";
import {
  ConnectSection,
  DomeHero,
  ExplainerScroll,
  NovaSection,
  RoadmapSection,
} from "@/components/brand/StorySections";
import { WaitlistForm } from "@/components/waitlist/WaitlistForm";

const TITLE = "InfinityID Labs — the interface leaves the screen";
const DESCRIPTION =
  "InfinityID Labs builds SpatialOS and Nova, the agent inside it. Read the docs, build with code and MCP, try the dev kit, see the smart city and healthcare plans, or buy HoloDock.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <div className="min-h-screen bg-void">
      <BrandNav />
      <main>
        <DomeHero />
        <PlatformSection />
        <NovaSection />
        <ConnectSection />
        <ExplainerScroll />
        <BuildSection />
        <HardwareSection />
        <RoadmapSection />
        <WaitlistBand form={<WaitlistForm source="waitlist" />} />
        <ContactBand />
      </main>
      <BrandFooter />
    </div>
  );
}
