import { useEffect, useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { zodSearchValidator } from "@tanstack/router-zod-adapter";
import { SearchContainer } from "@/components/search/SearchContainer";
import {
  formatTechnologyKey,
  TechnologyProfileHeader,
} from "@/components/technology/TechnologyProfileHeader";
import i18n from "@/lib/i18n";
import { useTranslation } from "@/lib/paraglide-react";
import { technologyProfileQueryOptions } from "@/queries/technology-profile";
import { formSchema } from "@/stores/searchStore";
import type { TechnologyResponse } from "@/types/technology-profile";
import {
  buildOgImageMetaTags,
  DEFAULT_OG_IMAGE_URL,
  resolveOgImage,
  type OgImageMeta,
} from "@/lib/og";

export const Route = createFileRoute("/{-$locale}/technologies/$id")({
  component: TechnologyPage,
  validateSearch: zodSearchValidator(formSchema),
  headers: () => ({
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600",
  }),
  loader: async ({ context, params }) => {
    const query = technologyProfileQueryOptions(params.id);
    let technology: TechnologyResponse | null = null;

    if (import.meta.env.SSR) {
      technology = await context.queryClient.ensureQueryData(query).catch(() => null);
    } else {
      technology = context.queryClient.getQueryData(query.queryKey) ?? null;
      void context.queryClient.prefetchQuery(query);
    }

    const techMeta =
      technology?.status === "ready"
        ? {
            displayName: technology.profile.displayName,
            summary: technology.profile.summary,
            logoUrl: technology.logo?.url ?? null,
          }
        : null;

    let ogImage: OgImageMeta | null = null;
    if (import.meta.env.SSR && techMeta) {
      ogImage = await resolveOgImage({
        kind: "generic",
        title: techMeta.displayName,
        subtitle: techMeta.summary ?? undefined,
        badge: "TECHNOLOGY",
        footerLabel: "Platform",
        footerValue: "egdata.app",
        logoUrl: techMeta.logoUrl ?? undefined,
      });
    }

    return {
      id: params.id,
      techMeta,
      ogImage,
    };
  },
  head: ({ params, loaderData }) => {
    const fallbackName = formatTechnologyKey(params.id);
    const techMeta = loaderData?.techMeta;
    const name = techMeta ? techMeta.displayName : fallbackName;
    const description = techMeta
      ? techMeta.summary
      : i18n.t("technologies.meta.description", { name });
    const title = i18n.t("technologies.meta.title", { name });
    const logoAlt = i18n.t("technologies.logoAlt", { name });
    const ogImage = loaderData?.ogImage ?? null;
    const twitterCard = ogImage
      ? "summary_large_image"
      : techMeta?.logoUrl
        ? "summary"
        : "summary_large_image";

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: twitterCard },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        ...buildOgImageMetaTags(ogImage, techMeta?.logoUrl || DEFAULT_OG_IMAGE_URL, logoAlt),
      ],
    };
  },
});

function TechnologyPage() {
  const { t } = useTranslation();
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const fallbackName = formatTechnologyKey(id);
  const initialSearch = useMemo(
    () => ({
      ...search,
      technologies: undefined,
    }),
    [search],
  );

  useEffect(() => {
    if (search.technologies === undefined) return;

    navigate({
      to: "/{-$locale}/technologies/$id",
      params: { id },
      search: initialSearch,
      replace: true,
      resetScroll: false,
    });
  }, [id, initialSearch, navigate, search.technologies]);

  return (
    <div className="flex min-h-[85vh] w-full flex-col gap-8 py-4">
      <TechnologyProfileHeader id={id} />

      <section>
        <SearchContainer
          contextId={`technology-${id}`}
          fixedParams={{ technologies: [id] }}
          controls={{ showTechnologies: false }}
          title={t("technologies.matchingGames", { name: fallbackName })}
          initialSearch={initialSearch}
          onSearchChange={(nextSearch) => {
            navigate({
              to: "/{-$locale}/technologies/$id",
              params: { id },
              search: {
                ...nextSearch,
                technologies: undefined,
              },
              resetScroll: false,
            });
          }}
        />
      </section>
    </div>
  );
}
