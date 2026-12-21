import { columns } from "@/components/tables/builds/columns";
import { DataTable } from "@/components/tables/builds/table";
import { Skeleton } from "@/components/ui/skeleton";
import { generateItemMeta, pickItemMeta } from "@/lib/generate-item-meta";
import { resolveOgImage } from "@/lib/og";
import { httpClient } from "@/lib/http-client";
import type { Build } from "@/types/builds";
import type { SingleItem } from "@/types/single-item";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import type { ColumnFiltersState } from "@tanstack/react-table";
import { useTranslation } from "@/lib/paraglide-react";
import i18n from "@/lib/i18n";

export const Route = createFileRoute("/{-$locale}/items/$id/builds")({
  component: ItemBuildsPage,

  loader: async ({ context, params }) => {
    const { id } = params;
    const { country, locale, queryClient } = context;
    const itemQuery = {
      queryKey: ["item", { id }] as const,
      queryFn: () => httpClient.v1Get<SingleItem>(`/items/${id}`).catch(() => null),
    };

    if (import.meta.env.SSR) {
      const [item, ogImage] = await Promise.all([
        queryClient.ensureQueryData(itemQuery).catch(() => null),
        resolveOgImage({
          kind: "item",
          id,
          country: country ?? "US",
          locale,
          section: "Builds",
        }),
      ]);
      return {
        itemMeta: pickItemMeta(item),
        ogImage,
      };
    }

    void queryClient.prefetchQuery({
      queryKey: ["item", "builds", { id }],
      queryFn: () => httpClient.v1Get<Build[]>(`/items/${id}/builds`).catch(() => []),
    });
    const cachedItem = queryClient.getQueryData<SingleItem | null>(itemQuery.queryKey);
    return {
      itemMeta: cachedItem === undefined ? undefined : pickItemMeta(cachedItem),
      ogImage: null,
    };
  },

  head: (ctx) => {
    if (!ctx.loaderData || ctx.loaderData.itemMeta === undefined) {
      return {
        meta: [],
      };
    }

    if (!ctx.loaderData.itemMeta) {
      return {
        meta: [
          {
            title: i18n.t("items.notFound"),
            description: i18n.t("items.notFound"),
          },
        ],
      };
    }

    return {
      meta: generateItemMeta(
        ctx.loaderData.itemMeta,
        i18n.t("items.builds.title"),
        ctx.loaderData?.ogImage,
      ),
    };
  },
});

function ItemBuildsPage() {
  const { t } = useTranslation();
  const { id } = Route.useParams();
  const [page, setPage] = useState({ pageIndex: 0, pageSize: 20 });
  const [filters, setFilters] = useState<ColumnFiltersState>([]);
  const { data: builds, isLoading } = useQuery({
    queryKey: ["item", "builds", { id }],
    queryFn: () => httpClient.v1Get<Build[]>(`/items/${id}/builds`).catch(() => []),
  });

  if (isLoading) {
    return (
      <div className="flex flex-col items-start justify-start h-full gap-4 w-full">
        <h2 className="text-xl font-bold">{t("items.builds.title")}</h2>
        <div className="w-full rounded-xl border border-white/10 bg-card/60 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Skeleton className="h-9 w-56 rounded-lg" />
            <Skeleton className="h-9 w-28 rounded-lg" />
          </div>
          <div className="space-y-2 pt-2">
            {["b1", "b2", "b3", "b4", "b5", "b6"].map((key) => (
              <Skeleton key={key} className="h-11 w-full rounded-lg" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!builds) {
    return null;
  }

  return (
    <div className="flex flex-col items-start justify-start h-full gap-4 w-full">
      <h2 className="text-xl font-bold">{t("items.builds.title")}</h2>
      <DataTable<Build, unknown>
        columns={columns}
        data={builds}
        setPage={setPage}
        page={page}
        total={builds.length}
        filters={filters}
        setFilters={setFilters}
      />
    </div>
  );
}
