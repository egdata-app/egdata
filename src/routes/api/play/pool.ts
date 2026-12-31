import { createFileRoute } from "@tanstack/react-router";
import { forwardPlayRequest } from "@/lib/play-proxy.server";

export const Route = createFileRoute("/api/play/pool")({
  server: {
    handlers: {
      GET: ({ request }) =>
        forwardPlayRequest(request, "/pool", {
          cacheControl: "public, max-age=300, stale-while-revalidate=600",
          includeSession: false,
        }),
    },
  },
});
