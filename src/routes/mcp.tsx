import { createFileRoute, redirect } from "@tanstack/react-router";

// The developer pages were retired; send old links home.
export const Route = createFileRoute("/mcp")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 301 });
  },
});
