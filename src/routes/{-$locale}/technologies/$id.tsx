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

    return {
      id: params.id,
      techMeta,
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
    const logoUrl = techMeta ? techMeta.logoUrl : null;
    const logoAlt = i18n.t("technologies.logoAlt", { name });

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        ...(logoUrl
          ? [
              { property: "og:image", content: logoUrl },
              { property: "og:image:alt", content: logoAlt },
              { name: "twitter:card", content: "summary" },
              { name: "twitter:image", content: logoUrl },
              { name: "twitter:image:alt", content: logoAlt },
            ]
          : []),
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
