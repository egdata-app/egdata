import { createFileRoute } from "@tanstack/react-router";
import { forwardPlayImageRequest } from "@/lib/play-proxy.server";

export const Route = createFileRoute("/api/play/image")({
  server: {
    handlers: {
      GET: ({ request }) => forwardPlayImageRequest(request),
      HEAD: ({ request }) => forwardPlayImageRequest(request),
    },
  },
});
