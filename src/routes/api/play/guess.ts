import { createFileRoute } from "@tanstack/react-router";
import { forwardPlayRequest } from "@/lib/play-proxy.server";

export const Route = createFileRoute("/api/play/guess")({
  server: {
    handlers: {
      POST: ({ request }) => forwardPlayRequest(request, "/guess"),
    },
  },
});
