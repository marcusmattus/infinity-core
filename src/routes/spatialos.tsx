import { createFileRoute, redirect } from "@tanstack/react-router";

// The developer pages were retired; send old links home.
export const Route = createFileRoute("/spatialos")({
  beforeLoad: () => {
    throw redirect({ to: "/", statusCode: 301 });
  },
});
