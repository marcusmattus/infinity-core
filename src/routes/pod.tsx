import { SITE } from "@/lib/site";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { PageHeader } from "@/components/infinity/PageHeader";
import { SiteFooter } from "@/components/infinity/SiteFooter";
import { podImage, podOgImage } from "@/components/pod/assets";
import { FINISHES, type Finish } from "@/components/pod/finishes";
import {
  PodApp,
  PodCharging,
  PodCta,
  PodHero,
  PodInside,
  PodLineup,
  PodMat,
  PodOpenQuestions,
  PodTechSection,
  PodViewerSection,
} from "@/components/pod/PodSections";
import { SpaceTour } from "@/components/space/SpaceTour";

const TITLE = "HoloDock Pod — Nova on your desk | InfinityID Labs";
const DESCRIPTION =
  "HoloDock Pod is a standalone Ø60 mm pod that floats a SpatialOS session above your desk, runs Nova, tracking and rendering on board, and pairs with the InfinityID app over Bluetooth only.";

const searchSchema = z.object({
  finish: z.enum(FINISHES).optional().catch(undefined),
});

export const Route = createFileRoute("/pod")({
  validateSearch: searchSchema,
  head: () => {
    const ogPath = podOgImage();
    // Crawlers need an absolute URL for the share card.
    const og = ogPath ? new URL(ogPath, SITE.url).toString() : null;
    const hero = podImage("pod-hero-void");
    return {
      meta: [
        { title: TITLE },
        { name: "description", content: DESCRIPTION },
        { property: "og:title", content: TITLE },
        { property: "og:description", content: DESCRIPTION },
        { property: "og:type", content: "product" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(og
          ? [
              { property: "og:image", content: og },
              { property: "og:image:width", content: "1200" },
              { property: "og:image:height", content: "630" },
              { name: "twitter:image", content: og },
            ]
          : []),
      ],
      links: hero
        ? [
            {
              rel: "preload",
              as: "image",
              href: hero.src,
              ...(hero.srcSet
                ? { imageSrcSet: hero.srcSet, imageSizes: "(min-width: 1024px) 55vw, 100vw" }
                : {}),
              fetchPriority: "high",
            },
          ]
        : [],
    };
  },
  component: PodPage,
});

function PodPage() {
  const { finish: fromUrl } = Route.useSearch();
  const navigate = Route.useNavigate();
  const finish: Finish = fromUrl ?? "void";

  const setFinish = (next: Finish) => {
    void navigate({
      search: (prev) => ({ ...prev, finish: next === "void" ? undefined : next }),
      replace: true,
      resetScroll: false,
    });
  };

  return (
    <div className="theme-nova min-h-screen">
      <PageHeader cta={{ label: "Reserve a Pod", href: "/reserve#pod" }} />
      <main>
        <PodHero finish={finish} onFinish={setFinish} />
        <SpaceTour
          id="space"
          device="pod"
          finish={finish}
          title="The whole space, from one pod."
          intro="The same compute space as HoloDock, thrown by a pod that runs it on board. Step through what the session puts in the room. This is a concept render of the interaction model, not a measured optical result."
        />
        <PodLineup finish={finish} onFinish={setFinish} />
        <PodViewerSection finish={finish} onFinish={setFinish} />
        <PodInside />
        <PodTechSection />
        <PodCharging />
        <PodMat />
        <PodApp />
        <PodOpenQuestions />
        <PodCta />
      </main>
      <SiteFooter base="/platform" />
    </div>
  );
}
