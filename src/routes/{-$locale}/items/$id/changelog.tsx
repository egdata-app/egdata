import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { zodSearchValidator } from "@tanstack/router-zod-adapter";
import { dehydrate, HydrationBoundary, keepPreviousData, useQuery } from "@tanstack/react-query";
import type { DehydratedState } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { DynamicPagination } from "@/components/app/dynamic-pagination";
import {
  ChangelogDensityToggle,
  ChangelogEmptyState,
  ChangelogSkeleton,
  ChangelogTimeline,
} from "@/components/app/changelog/timeline";
import { useLocale } from "@/hooks/use-locale";
import { httpClient } from "@/lib/http-client";
import { useTranslation } from "@/lib/i18n";
import {
  fetchV1CursorPageAt,
  getV1TotalPages,
  type V1CursorPaginationMeta,
} from "@/lib/v1-adapters";
import type { ChangelogEntry } from "@/types/changelog";

const ITEM_CHANGELOG_LIMIT = 20;

const searchParamsSchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
});

interface ItemChangelogPageData {
  elements: ChangelogEntry[];
  page: number;
  totalCount: number | null;
  totalPages: number | null;
  hasMore: boolean;
}

async function fetchItemChangelogPage(id: string, page: number): Promise<ItemChangelogPageData> {
  const { envelope, resolvedPage, hasMore, total } = await fetchV1CursorPageAt<
    ChangelogEntry[],
    V1CursorPaginationMeta
  >(
    (cursor) =>
      httpClient.v1GetEnvelope<ChangelogEntry[], V1CursorPaginationMeta>(`/items/${id}/changelog`, {
        params: {
          cursor,
          limit: ITEM_CHANGELOG_LIMIT,
        },
      }),
    page,
    `item-changelog:${id}:${ITEM_CHANGELOG_LIMIT}`,
  );

  const elements = Array.isArray(envelope?.data) ? envelope.data : [];
  return {
    elements,
    page: resolvedPage,
    totalCount: total,
    totalPages: getV1TotalPages(envelope?.meta?.pagination, ITEM_CHANGELOG_LIMIT),
    hasMore,
  };
}

export const Route = createFileRoute("/{-$locale}/items/$id/changelog")({
  validateSearch: zodSearchValidator(searchParamsSchema),

  loaderDeps: ({ search }) => ({
    page: search.page ?? 1,
  }),

  loader: async ({ params, context, deps }) => {
    const { id } = params;
    const { queryClient } = context;

    await queryClient.prefetchQuery({
      queryKey: ["item-changelog", { id, page: deps.page }],
      queryFn: () => fetchItemChangelogPage(id, deps.page).catch(() => null),
    });

    return {
      id,
      dehydratedState: dehydrate(queryClient),
    };
  },

  component: () => {
    const { dehydratedState } = Route.useLoaderData() as {
      dehydratedState: DehydratedState;
      id: string;
    };

    return (
      <HydrationBoundary state={dehydratedState}>
        <ItemChangelogPage />
      </HydrationBoundary>
    );
  },
});

function ItemChangelogPage() {
  const { t } = useTranslation();
  const { locale: rawLocale } = useLocale();
  const locale = rawLocale ?? "en-US";
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const page = search.page ?? 1;
  const [compact, setCompact] = React.useState(false);

  const { data, isLoading, isFetching, isPlaceholderData } = useQuery({
    queryKey: ["item-changelog", { id, page }],
    queryFn: () => fetchItemChangelogPage(id, page),
    placeholderData: keepPreviousData,
  });

  React.useEffect(() => {
    if (data && !isPlaceholderData && data.page !== page) {
      void navigate({
        search: { page: data.page },
        replace: true,
        resetScroll: false,
      });
    }
  }, [data, isPlaceholderData, navigate, page]);

  const handlePageChange = (newPage: number) => {
    window.scrollTo({ top: 0, behavior: "smooth" });
    void navigate({
      search: { page: newPage },
    });
  };

  const sortedEntries = React.useMemo(
    () =>
      [...(data?.elements ?? [])]
        .filter((entry) => Boolean(entry?.metadata))
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
    [data?.elements],
  );

  return (
    <section className="mt-6 flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div className="inline-flex items-center gap-2.5">
          <h2 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
            {t("items.changelog.title")}
          </h2>
          {data?.totalCount !== null && data?.totalCount !== undefined && (
            <span className="inline-flex items-center rounded-full border border-white/10 bg-card/80 px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
              {data.totalCount.toLocaleString(locale)}
            </span>
          )}
          {isFetching && !isLoading && (
            <Loader2 className="size-4 animate-spin text-muted-foreground" />
          )}
        </div>

        <ChangelogDensityToggle compact={compact} onChange={setCompact} />
      </div>

      {isLoading ? (
        <ChangelogSkeleton count={4} />
      ) : sortedEntries.length === 0 ? (
        <ChangelogEmptyState title={t("items.changelog.noChangelog")} />
      ) : (
        <ChangelogTimeline entries={sortedEntries} compact={compact} />
      )}

      {sortedEntries.length > 0 && (
        <DynamicPagination
          cursorMode
          totalPages={data?.totalPages ?? null}
          hasMore={data?.hasMore}
          currentPage={page}
          setPage={handlePageChange}
        />
      )}
    </section>
  );
}
