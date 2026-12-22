import { createFileRoute } from "@tanstack/react-router";
import { BrandNav } from "@/components/brand/BrandNav";
import {
  BrandFooter,
  ContactBand,
  PlatformSection,
  WaitlistBand,
} from "@/components/brand/LandingSections";
import { HardwareSection } from "@/components/brand/HubSections";
import {
  DomeHero,
  ExplainerScroll,
  NovaSection,
  RoadmapSection,
} from "@/components/brand/StorySections";
import { WaitlistForm } from "@/components/waitlist/WaitlistForm";

const TITLE = "InfinityID Labs — the interface leaves the screen";
const DESCRIPTION =
  "InfinityID Labs builds SpatialOS and Nova, the agent inside it. See how HoloDock and HoloDock Pod work, explore the spatial city, and join the waitlist.";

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
        <ExplainerScroll />
        <HardwareSection />
        <RoadmapSection />
        <WaitlistBand form={<WaitlistForm source="waitlist" />} />
        <ContactBand />
      </main>
      <BrandFooter />
    </div>
  );
}
