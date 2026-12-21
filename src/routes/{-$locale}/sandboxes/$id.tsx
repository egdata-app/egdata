import { SandboxShell } from "@/components/app/sandbox-shell";
import i18n from "@/lib/i18n";
import { generateSandboxMeta, pickSandboxMeta } from "@/lib/generate-sandbox-meta";
import { resolveOgImage } from "@/lib/og";
import { sandboxBaseGameQueryOptions, sandboxQueryOptions } from "@/queries/sandbox";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/{-$locale}/sandboxes/$id")({
  component: () => <SandboxShell id={Route.useParams().id} />,

  loader: async ({ context, params }) => {
    const { country, locale, queryClient } = context;
    const { id } = params;
    const sandboxQuery = sandboxQueryOptions(id);
    const baseGameQuery = sandboxBaseGameQueryOptions(id, country);

    if (import.meta.env.SSR) {
      const [sandbox, offer, ogImage] = await Promise.all([
        queryClient.ensureQueryData(sandboxQuery).catch(() => null),
        queryClient.ensureQueryData(baseGameQuery).catch(() => null),
        resolveOgImage({
          kind: "sandbox",
          id,
          country: country ?? "US",
          locale,
        }),
      ]);

      return {
        id,
        sandboxMeta: pickSandboxMeta(
          sandbox,
          offer,
          id === "ue" && offer ? i18n.t("sandboxes.unrealEngineTitle") : undefined,
        ),
        ogImage,
      };
    }

    const cachedSandbox = queryClient.getQueryData(sandboxQuery.queryKey);
    const cachedOffer = queryClient.getQueryData(baseGameQuery.queryKey);
    void queryClient.prefetchQuery(sandboxQuery);
    void queryClient.prefetchQuery(baseGameQuery);

    return {
      id,
      sandboxMeta:
        cachedSandbox === undefined
          ? undefined
          : pickSandboxMeta(
              cachedSandbox,
              cachedOffer,
              id === "ue" && cachedOffer ? i18n.t("sandboxes.unrealEngineTitle") : undefined,
            ),
      ogImage: null,
    };
  },

  head: (ctx) => {
    if (!ctx.loaderData || ctx.loaderData.sandboxMeta === undefined) {
      return {
        meta: [],
      };
    }

    if (!ctx.loaderData.sandboxMeta) {
      return {
        meta: [
          {
            title: i18n.t("sandboxes.notFoundTitle"),
            description: i18n.t("sandboxes.notFoundDescription"),
          },
        ],
      };
    }

    return {
      meta: generateSandboxMeta(
        ctx.loaderData.sandboxMeta,
        undefined,
        undefined,
        ctx.loaderData?.ogImage,
      ),
    };
  },
});
