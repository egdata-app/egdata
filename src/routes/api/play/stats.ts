import { createFileRoute } from "@tanstack/react-router";
import { forwardPlayRequest } from "@/lib/play-proxy.server";

export const Route = createFileRoute("/api/play/stats")({
  server: {
    handlers: {
      GET: ({ request }) => forwardPlayRequest(request, "/stats"),
    },
  },
});
