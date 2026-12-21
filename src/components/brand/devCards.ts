import { BookOpen, Boxes, Plug, TerminalSquare, type LucideIcon } from "lucide-react";

/** The four developer destinations the hub and every developer page link to. */
type DevCard = {
  href: string;
  title: string;
  kicker: string;
  body: string;
  icon: LucideIcon;
  bullets: string[];
};

export const DEV_CARDS: DevCard[] = [
  {
    href: "/spatialos",
    title: "SpatialOS docs",
    kicker: "Read",
    body: "How the operating layer schedules apps, agents, devices and space, and what each subsystem exposes.",
    icon: BookOpen,
    bullets: ["Architecture and runtime", "Scenes, anchors and input", "Permissions and identity"],
  },
  {
    href: "/code",
    title: "Build with code",
    kicker: "Write",
    body: "Your first spatial app in TypeScript, Python, Swift or React Native, with copyable starters.",
    icon: TerminalSquare,
    bullets: ["Starter snippets", "SDK setup by platform", "From idea to release build"],
  },
  {
    href: "/mcp",
    title: "MCP Gateway",
    kicker: "Connect",
    body: "Give agents safe access to software, sensors and devices through one policy-checked gateway.",
    icon: Plug,
    bullets: ["Connect your MCP server", "Studio MCP tool reference", "Policy, audit and rotation"],
  },
  {
    href: "/devkit",
    title: "SpatialOS Dev Kit",
    kicker: "Try",
    body: "Watch a coding agent build a scene through the Studio MCP server, in your browser, no hardware needed.",
    icon: Boxes,
    bullets: ["Live simulator", "Frame budget check", "Deploy to a Pod (simulated)"],
  },
];

/** Head tags every developer page shares. */
export function devHead(title: string, description: string) {
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
