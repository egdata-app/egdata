import { SandboxQueryState } from "@/components/app/sandbox-catalog";
import { fetchV1SandboxSectionPage } from "@/lib/v1-adapters";
import type { Build } from "@/types/builds";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { formatSandboxCount, SandboxPageHeader } from "@/components/app/sandbox-layout";
import { DataTable } from "@/components/tables/builds/table";
import { columns } from "@/components/tables/builds/columns";
import { generateSandboxMeta, pickSandboxMeta } from "@/lib/generate-sandbox-meta";
import { resolveOgImage } from "@/lib/og";
import { cn } from "@/lib/utils";
import { sandboxBaseGameQueryOptions, sandboxQueryOptions } from "@/queries/sandbox";
import { useEffect, useState } from "react";
import type { ColumnFiltersState } from "@tanstack/react-table";
import { PackageIcon, RefreshCw } from "lucide-react";
import { useTranslation } from "@/lib/paraglide-react";
import i18n from "@/lib/i18n";

export const Route = createFileRoute("/{-$locale}/sandboxes/$id/builds")({
  component: SandboxBuildsPage,

  loader: async ({ context, params }) => {
    const { id } = params;
    const { country, locale, queryClient } = context;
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
          section: "Builds",
        }),
      ]);

      return {
        sandboxMeta: pickSandboxMeta(
          sandbox,
          offer,
          id === "ue" && offer ? i18n.t("sandboxes.unrealEngineTitle") : undefined,
        ),
        ogImage,
      };
    }

    void queryClient.prefetchQuery({
      queryKey: ["sandbox", "builds", { id, page: 1, limit: 20, filters: [] }],
      queryFn: () => fetchV1SandboxSectionPage<Build>(id, "builds", 1, 20, []),
    });

    const cachedSandbox = queryClient.getQueryData(sandboxQuery.queryKey);
    const cachedOffer = queryClient.getQueryData(baseGameQuery.queryKey);

    return {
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
        i18n.t("sandboxes.metaBuildsTitle"),
        ctx.loaderData?.ogImage,
      ),
    };
  },
});

const editorialTableSurface =
  "[&_.rounded-md.border]:rounded-xl [&_.rounded-md.border]:border-white/10 [&_.rounded-md.border]:bg-card/40 [&_thead_tr]:border-border/50 [&_tbody_tr]:border-border/30 [&_tbody_tr:hover]:bg-card/80";

function SandboxBuildsPage() {
  const { t } = useTranslation();
  const { id } = Route.useParams();
  const [page, setPage] = useState({ pageIndex: 0, pageSize: 20 });
  const [filters, setFilters] = useState<ColumnFiltersState>([]);
  const recordsQuery = useQuery({
    queryKey: [
      "sandbox",
      "builds",
      { id, page: page.pageIndex + 1, limit: page.pageSize, filters },
    ],
    queryFn: () =>
      fetchV1SandboxSectionPage<Build>(id, "builds", page.pageIndex + 1, page.pageSize, filters),

    placeholderData: keepPreviousData,
  });

  const {
    data: buildsData,
    isPending,
    isError,
    isFetching,
    isPlaceholderData,
    refetch,
  } = recordsQuery;
  const updateFilters: typeof setFilters = (next) => {
    setFilters(next);
    setPage((current) => ({ ...current, pageIndex: 0 }));
  };

  useEffect(() => {
    if (buildsData && !isPlaceholderData && buildsData.page - 1 !== page.pageIndex) {
      setPage((current) => ({ ...current, pageIndex: buildsData.page - 1 }));
    }
  }, [buildsData, isPlaceholderData, page.pageIndex]);

  return (
    <div className="flex w-full min-w-0 flex-col gap-6">
      <SandboxPageHeader
        icon={PackageIcon}
        eyebrow={t("sandboxes.buildsEyebrow")}
        title={t("sandboxes.buildsTitle")}
        description={t("sandboxes.buildsDescription")}
        stats={[
          { label: t("sandboxes.totalBuildsLabel"), value: formatSandboxCount(buildsData?.count) },
        ]}
      >
        {isFetching && !isPending && (
          <span
            role="status"
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-card/80 px-3 py-1 text-xs text-muted-foreground"
          >
            <RefreshCw className="size-3 animate-spin" />
            {t("sandboxCatalog.refreshing")}
          </span>
        )}
      </SandboxPageHeader>
      {isPending ? (
        <SandboxQueryState loading />
      ) : isError ? (
        <SandboxQueryState error retry={() => void refetch()} />
      ) : (
        <div
          aria-busy={isFetching}
          className={cn(
            "transition-opacity duration-150",
            editorialTableSurface,
            isPlaceholderData && "opacity-60",
          )}
        >
          <DataTable
            columns={columns}
            data={buildsData?.elements ?? []}
            setPage={setPage}
            page={page}
            total={buildsData?.total ?? null}
            hasMore={buildsData?.hasMore}
            cursorMode
            isPlaceholderData={isPlaceholderData}
            filters={filters}
            setFilters={updateFilters}
            emptyContent={
              <SandboxQueryState
                empty={!filters.length}
                reset={filters.length ? () => updateFilters([]) : undefined}
              />
            }
          />
        </div>
      )}
    </div>
  );
}
