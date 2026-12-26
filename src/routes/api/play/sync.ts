import { createFileRoute } from "@tanstack/react-router";
import { forwardPlayRequest } from "@/lib/play-proxy.server";

export const Route = createFileRoute("/api/play/sync")({
  server: {
    handlers: {
      POST: ({ request }) => forwardPlayRequest(request, "/sync"),
    },
  },
});
