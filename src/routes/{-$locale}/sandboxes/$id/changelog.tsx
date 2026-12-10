import * as React from "react";
import { createFileRoute } from "@tanstack/react-router";
import type { DehydratedState } from "@tanstack/react-query";
import { dehydrate, HydrationBoundary, keepPreviousData, useQuery } from "@tanstack/react-query";
import { FileClock, RefreshCw } from "lucide-react";
import { SandboxQueryState } from "@/components/app/sandbox-catalog";
import { DynamicPagination } from "@/components/app/dynamic-pagination";
import { formatSandboxCount, SandboxPageHeader } from "@/components/app/sandbox-layout";
import {
  ChangelogDensityToggle,
  ChangelogSkeleton,
  ChangelogTimeline,
} from "@/components/app/changelog/timeline";
import { getQueryClient } from "@/lib/client";
import { generateSandboxMeta } from "@/lib/generate-sandbox-meta";
import { getFetchedQuery } from "@/lib/get-fetched-query";
import { httpClient } from "@/lib/http-client";
import i18n, { useTranslation } from "@/lib/i18n";
import {
  fetchV1CursorPageAt,
  getV1TotalPages,
  type V1CursorPaginationMeta,
} from "@/lib/v1-adapters";
import {
  sandboxBaseGameQueryOptions,
  sandboxQueryOptions,
  type SandboxBaseGame,
  type SandboxIdentity,
} from "@/queries/sandbox";
import type { ChangelogEntry } from "@/types/changelog";

interface SandboxChangelogResponse {
  hits: ChangelogEntry[];
  limit: number;
  estimatedTotalHits: number;
  hasMore?: boolean;
  totalPages?: number | null;
}

async function fetchSandboxChangelogPage(
  id: string,
  page: number,
): Promise<SandboxChangelogResponse> {
  const { envelope, hasMore, total } = await fetchV1CursorPageAt<
    { hits: ChangelogEntry[] },
    V1CursorPaginationMeta
  >(
    (cursor) =>
      httpClient.v1GetEnvelope<{ hits: ChangelogEntry[] }, V1CursorPaginationMeta>(
        `/sandboxes/${id}/changelog`,
        { params: { cursor, limit: 20 } },
      ),
    page,
    `sandbox-changelog:${id}:20`,
  );
  const hits = Array.isArray(envelope?.data?.hits) ? envelope.data.hits : [];
  return {
    hits,
    limit: envelope?.meta?.pagination?.limit ?? 20,
    estimatedTotalHits: total ?? hits.length,
    hasMore,
    totalPages: getV1TotalPages(envelope?.meta?.pagination, 20),
  };
}

export const Route = createFileRoute("/{-$locale}/sandboxes/$id/changelog")({
  component: () => {
    const { dehydratedState } = Route.useLoaderData() as {
      dehydratedState: DehydratedState;
      params: { id: string };
    };

    return (
      <HydrationBoundary state={dehydratedState}>
        <SandboxChangelogPage />
      </HydrationBoundary>
    );
  },

  loader: async ({ params, context }) => {
    const { country, queryClient } = context;

    await queryClient.prefetchQuery({
      queryKey: ["sandbox-changelog", { id: params.id, page: 1, limit: 20 }],
      queryFn: () => fetchSandboxChangelogPage(params.id, 1),
    });

    return {
      params,
      country,
      dehydratedState: dehydrate(queryClient),
    };
  },

  head: (ctx) => {
    const { params } = ctx;
    const queryClient = getQueryClient();

    if (!ctx.loaderData) {
      return {
        meta: [
          {
            title: i18n.t("sandboxes.notFoundTitle"),
            description: i18n.t("sandboxes.notFoundDescription"),
          },
        ],
      };
    }

    const { id } = params;

    const sandbox = getFetchedQuery<SandboxIdentity>(
      queryClient,
      ctx.loaderData?.dehydratedState,
      sandboxQueryOptions(id).queryKey,
    );
    const offer = getFetchedQuery<SandboxBaseGame>(
      queryClient,
      ctx.loaderData?.dehydratedState,
      sandboxBaseGameQueryOptions(id, ctx.loaderData?.country).queryKey,
    );

    if (!sandbox) {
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
      meta: generateSandboxMeta(sandbox, offer, i18n.t("sandboxes.metaChangelogTitle")),
    };
  },
});

function SandboxChangelogPage() {
  const { t } = useTranslation();
  const { id } = Route.useParams();
  const [page, setPage] = React.useState(1);
  const [compact, setCompact] = React.useState(false);

  const {
    data,
    isPending: isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    placeholderData: keepPreviousData,
    queryKey: ["sandbox-changelog", { id, page, limit: 20 }],
    queryFn: () => fetchSandboxChangelogPage(id, page),
  });

  const handlePageChange = (newPage: number) => {
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const validHits = React.useMemo(
    () => (data?.hits ?? []).filter((hit) => Boolean(hit?.metadata)),
    [data?.hits],
  );

  if (isLoading) {
    return (
      <div className="flex w-full flex-col gap-6">
        <SandboxPageHeader
          icon={FileClock}
          eyebrow={t("sandboxes.changelogEyebrow")}
          title={t("sandboxes.changelogTitle")}
          description={t("sandboxes.changelogDescription")}
          stats={[{ label: t("sandboxes.totalChangesLabel"), value: "—" }]}
        />
        <ChangelogSkeleton count={4} />
      </div>
    );
  }

  if (isError) return <SandboxQueryState error retry={() => void refetch()} />;

  return (
    <div className="flex w-full flex-col gap-6">
      <SandboxPageHeader
        icon={FileClock}
        eyebrow={t("sandboxes.changelogEyebrow")}
        title={t("sandboxes.changelogTitle")}
        description={t("sandboxes.changelogDescription")}
        stats={[
          {
            label: t("sandboxes.totalChangesLabel"),
            value: formatSandboxCount(data?.estimatedTotalHits),
          },
        ]}
      >
        <div className="flex items-center gap-2">
          {isFetching && (
            <span
              role="status"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-card/80 px-3 py-1 text-xs text-muted-foreground"
            >
              <RefreshCw className="size-3 animate-spin" />
              {t("sandboxCatalog.refreshing")}
            </span>
          )}
          <ChangelogDensityToggle compact={compact} onChange={setCompact} />
        </div>
      </SandboxPageHeader>

      {validHits.length === 0 ? (
        <SandboxQueryState empty />
      ) : (
        <ChangelogTimeline entries={validHits} compact={compact} />
      )}

      {validHits.length > 0 && (
        <DynamicPagination
          cursorMode
          totalPages={data?.totalPages ?? null}
          hasMore={data?.hasMore}
          currentPage={page}
          setPage={handlePageChange}
        />
      )}
    </div>
  );
}
