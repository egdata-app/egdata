import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { calculateSize } from "@/lib/calculate-size";
import { httpClient } from "@/lib/http-client";
import type { BuildInstallOptions } from "@/types/builds";
import { queryOptions, useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "@/lib/paraglide-react";

function buildInstallOptionsQueryOptions(id: string) {
  return queryOptions({
    queryKey: ["builds", "install-options", { id }],
    queryFn: async () =>
      httpClient.v1Get<BuildInstallOptions>(`/builds/${id}/install-options`).catch(() => null),
  });
}

export const Route = createFileRoute("/{-$locale}/builds/$id/install-options")({
  component: () => <InstallOptions />,

  loader: ({ params, context }) => {
    if (!import.meta.env.SSR) {
      void context.queryClient.prefetchQuery(buildInstallOptionsQueryOptions(params.id));
    }
  },
});

function InstallOptions() {
  const { t } = useTranslation();
  const { id } = Route.useParams();
  const { data: installOptions, isLoading } = useQuery(buildInstallOptionsQueryOptions(id));

  return (
    <main className="flex flex-col items-start justify-start h-full gap-1 px-4 w-full">
      <p className="text-lg font-semibold">{t("builds.installOptions.title")}</p>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
        {isLoading
          ? Array.from({ length: 3 }).map((_, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: skeleton
              <Skeleton key={index} className="h-28 w-full rounded-xl" />
            ))
          : installOptions &&
            Object.entries(installOptions).map(([key, { files, size }]) => (
              <Card key={key} className="flex flex-col">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{key}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{calculateSize(size)}</div>
                  <p className="text-xs text-muted-foreground">
                    {files} {t("builds.installOptions.file", { count: files })}
                  </p>
                </CardContent>
              </Card>
            ))}
      </div>
    </main>
  );
}
