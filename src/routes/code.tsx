import { createFileRoute } from "@tanstack/react-router";
import { DevPage } from "@/components/brand/DevPage";
import { devHead } from "@/components/brand/devCards";
import { DevOnboardingSection } from "@/components/infinity/DevOnboardingSection";
import { CodeSection } from "@/components/infinity/CodeSection";

export const Route = createFileRoute("/code")({
  head: () =>
    devHead(
      "Build with code | InfinityID Labs",
      "Build your first SpatialOS app: SDK setup by platform, copyable starters in TypeScript and Python, and the path from idea to release build.",
    ),
  component: CodePage,
});

function CodePage() {
  return (
    <DevPage
      current="/code"
      eyebrow="Build with code"
      title={
        <>
          Your first spatial app, <span className="text-gold">in code.</span>
        </>
      }
      intro="Pick your SDK, choose the capabilities you need, and copy a starter. The simulator lets you finish the whole loop before a HoloDock is on your desk."
      toc={[
        ["From idea to spatial app", "#build"],
        ["Starter code", "#mcp"],
      ]}
    >
      <DevOnboardingSection />
      <CodeSection />
    </DevPage>
  );
}
