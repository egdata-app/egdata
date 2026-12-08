import { useCallback, useEffect, useState } from "react";
import {
  dehydrate,
  HydrationBoundary,
  useQuery,
  type DehydratedState,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  CheckCircle2,
  CircuitBoard,
  Cpu,
  Gauge,
  Inbox,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
} from "lucide-react";
import { Link } from "@/components/app/localized-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  cleanHardwareListSearch,
  extractHardwareHighlights,
  getHardwareBrandTheme,
  getHardwareDisplayName,
  updateHardwareListSearch,
  validateHardwareListSearch,
  type HardwareListSearch,
} from "@/lib/hardware";
import i18n from "@/lib/i18n";
import { useTranslation } from "@/lib/paraglide-react";
import { cn } from "@/lib/utils";
import { hardwareListQueryOptions } from "@/queries/hardware";
import type { HardwareEntry, HardwareKind } from "@/types/hardware";

const MANUFACTURERS = ["AMD", "NVIDIA", "Intel", "Apple"] as const;

export const Route = createFileRoute("/{-$locale}/hardware/")({
  validateSearch: validateHardwareListSearch,
  loaderDeps: ({ search }) => search,
  headers: () => ({
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600",
  }),
  loader: async ({ context, deps }) => {
    await context.queryClient
      .prefetchQuery(
        hardwareListQueryOptions({
          kind: deps.kind,
          manufacturer: deps.manufacturer,
          q: deps.q,
          page: deps.page,
          limit: deps.pageSize,
        }),
      )
      .catch(() => null);

    return {
      dehydratedState: dehydrate(context.queryClient),
    };
  },
  head: () => {
    const title = i18n.t("hardware.directory.metaTitle");
    const description = i18n.t("hardware.directory.metaDescription");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
      ],
    };
  },
  component: HardwareDirectoryRoute,
});

function HardwareDirectoryRoute() {
  const { dehydratedState } = Route.useLoaderData() as {
    dehydratedState: DehydratedState;
  };
  return (
    <HydrationBoundary state={dehydratedState}>
      <HardwareDirectoryPage />
    </HydrationBoundary>
  );
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex cursor-pointer items-center whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        active
          ? "border-primary/60 bg-primary/15 text-primary"
          : "border-border/60 bg-card/40 text-muted-foreground hover:border-primary/60 hover:text-foreground",
      )}
    >
      {children}
    </button>
  );
}

function HardwareCatalogCard({ entry }: { entry: HardwareEntry }) {
  const { t } = useTranslation();
  const displayName = getHardwareDisplayName(entry);
  const kind = entry.kind?.toLowerCase();
  const Icon = kind === "cpu" || kind === "soc" ? Cpu : CircuitBoard;
  const brandTheme = getHardwareBrandTheme(entry.manufacturer);
  const highlights = extractHardwareHighlights(entry);
  const isVerified = entry.verificationStatus?.toLowerCase() === "verified";
  const topEstimate = entry.performanceEstimates?.[0];

  const kindLabel =
    kind === "cpu"
      ? t("hardware.kinds.cpu")
      : kind === "gpu"
        ? t("hardware.kinds.gpu")
        : kind === "soc"
          ? t("hardware.kinds.soc")
          : t("hardware.kinds.other");

  return (
    <Link
      to="/{-$locale}/hardware/$id"
      params={{ id: entry.id }}
      className="group flex flex-col justify-between gap-4 rounded-xl border border-white/10 bg-card/80 p-4 shadow-sm transition-[border-color,background-color,box-shadow] duration-150 hover:border-primary/60 hover:bg-card hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className={cn(
                "flex size-10 shrink-0 items-center justify-center rounded-lg border",
                brandTheme.iconBoxClass,
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                variant="secondary"
                className={cn("border text-[11px]", brandTheme.badgeClass)}
              >
                {kindLabel}
              </Badge>
              {entry.manufacturer && (
                <Badge variant="outline" className="border-white/15 bg-background/50 text-[11px]">
                  {entry.manufacturer}
                </Badge>
              )}
            </div>
          </div>
          {isVerified && (
            <span
              title={t("hardware.verification.verified")}
              className="inline-flex shrink-0 items-center text-emerald-400"
            >
              <CheckCircle2 className="size-4" aria-hidden="true" />
              <span className="sr-only">{t("hardware.verification.verified")}</span>
            </span>
          )}
        </div>

        <h2 className="font-display text-base font-semibold leading-snug tracking-tight text-foreground transition-colors group-hover:text-primary line-clamp-2">
          {displayName}
        </h2>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/50 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {highlights.slice(0, 3).map((highlight) => (
            <span
              key={`${highlight.kind}-${highlight.value}`}
              className="inline-flex items-center rounded-md border border-white/10 bg-background/50 px-2 py-0.5 text-[11px] text-muted-foreground tabular-nums"
            >
              {highlight.value}
            </span>
          ))}
        </div>
        {topEstimate && (
          <span
            title={t("hardware.performance.title")}
            className="inline-flex items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary tabular-nums"
          >
            <Gauge className="size-3" aria-hidden="true" />
            {Math.round(topEstimate.point)}
          </span>
        )}
      </div>
    </Link>
  );
}

function HardwareDirectoryPage() {
  const { t } = useTranslation();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();

  const update = useCallback(
    (patch: Partial<HardwareListSearch>, replace = false) =>
      void navigate({
        search: (previous) =>
          cleanHardwareListSearch(updateHardwareListSearch(previous, patch)) as HardwareListSearch,
        replace,
        resetScroll: false,
      }),
    [navigate],
  );

  const [draftState, setDraftState] = useState({ base: search.q, value: search.q });
  const draft = draftState.base === search.q ? draftState.value : search.q;

  useEffect(() => {
    if (draft === search.q) return;
    const timer = setTimeout(() => update({ q: draft }, true), 300);
    return () => clearTimeout(timer);
  }, [draft, search.q, update]);

  const query = useQuery(
    hardwareListQueryOptions({
      kind: search.kind,
      manufacturer: search.manufacturer,
      q: search.q,
      page: search.page,
      limit: search.pageSize,
    }),
  );

  const total = query.data?.total ?? null;
  const pages = total !== null ? Math.max(1, Math.ceil(total / search.pageSize)) : null;
  const canGoNext = query.data?.hasMore ?? (pages !== null && search.page < pages);
  const filtered = Boolean(search.kind || search.manufacturer || search.q);

  useEffect(() => {
    if (!query.isSuccess || query.isPlaceholderData) return;
    if (query.data.page !== search.page) {
      update({ page: query.data.page }, true);
      return;
    }
    if (pages !== null && !query.data.hasMore && search.page > pages) {
      update({ page: pages }, true);
    }
  }, [
    query.isSuccess,
    query.isPlaceholderData,
    query.data?.page,
    query.data?.hasMore,
    search.page,
    pages,
    update,
  ]);

  const reset = () => {
    setDraftState({ base: "", value: "" });
    update({ kind: "", manufacturer: "", q: "" });
  };

  const kinds: Array<{ value: "" | HardwareKind; label: string }> = [
    { value: "", label: t("hardware.directory.allKinds") },
    { value: "gpu", label: t("hardware.directory.gpus") },
    { value: "cpu", label: t("hardware.directory.cpus") },
    { value: "soc", label: t("hardware.directory.socs") },
  ];

  return (
    <main className="mx-auto flex min-h-[85vh] w-full max-w-[1600px] flex-col gap-6 px-4 py-6 md:px-8">
      <header className="space-y-2 border-b border-border/60 pb-5">
        <span className="text-xs font-semibold uppercase tracking-wider text-primary">
          {t("hardware.directory.eyebrow")}
        </span>
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          {t("hardware.directory.title")}
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-muted-foreground">
          {t("hardware.directory.subtitle")}
        </p>
      </header>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-60 flex-1">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              className="h-10 rounded-full border-white/10 bg-card/80 ps-10 pe-4 text-sm shadow-sm transition-colors duration-150 hover:border-primary/60 focus-visible:border-primary"
              type="search"
              maxLength={100}
              value={draft}
              onChange={(event) => setDraftState({ base: search.q, value: event.target.value })}
              aria-label={t("hardware.directory.searchPlaceholder")}
              placeholder={t("hardware.directory.searchPlaceholder")}
            />
          </div>

          {filtered && (
            <Button
              variant="ghost"
              size="sm"
              className="rounded-full text-muted-foreground hover:text-foreground"
              onPress={reset}
            >
              {t("hardware.filters.reset")}
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="me-1 text-xs font-medium text-muted-foreground">
              {t("hardware.directory.kindLabel")}:
            </span>
            {kinds.map((k) => (
              <FilterPill
                key={k.value || "all"}
                active={search.kind === k.value}
                onClick={() => update({ kind: k.value })}
              >
                {k.label}
              </FilterPill>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="me-1 text-xs font-medium text-muted-foreground">
              {t("hardware.directory.manufacturerLabel")}:
            </span>
            <FilterPill
              active={search.manufacturer === ""}
              onClick={() => update({ manufacturer: "" })}
            >
              {t("hardware.directory.allManufacturers")}
            </FilterPill>
            {MANUFACTURERS.map((mfg) => (
              <FilterPill
                key={mfg}
                active={search.manufacturer.toLowerCase() === mfg.toLowerCase()}
                onClick={() =>
                  update({
                    manufacturer:
                      search.manufacturer.toLowerCase() === mfg.toLowerCase() ? "" : mfg,
                  })
                }
              >
                {mfg}
              </FilterPill>
            ))}
          </div>
        </div>
      </section>

      <div
        className="flex min-h-6 items-center justify-between text-xs text-muted-foreground"
        role="status"
        aria-live="polite"
      >
        <span className="font-medium tabular-nums">
          {query.data && total !== null
            ? t("hardware.pagination.totalResults", { count: total })
            : ""}
        </span>
        {query.isFetching && !query.isPending && (
          <span className="inline-flex items-center gap-1.5">
            <RefreshCw className="size-3 animate-spin" />
            {t("common.loading")}
          </span>
        )}
      </div>

      {query.isPending ? (
        <div
          role="status"
          className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
        >
          <span className="sr-only">{t("common.loading")}</span>
          {Array.from({ length: 8 }).map((_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: skeleton grid placeholders
            <Skeleton key={index} className="h-36 rounded-xl" />
          ))}
        </div>
      ) : query.isError ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-card/50 px-6 py-12 text-center"
        >
          <span className="mb-3 inline-flex size-10 items-center justify-center rounded-full border border-white/10 bg-background/60 text-destructive">
            <AlertCircle className="size-5" />
          </span>
          <p className="text-sm font-medium text-foreground">{t("hardware.directory.error")}</p>
          <Button
            variant="outline"
            size="sm"
            className="mt-4 border-white/10 bg-card/80 hover:border-primary/60"
            onPress={() => void query.refetch()}
          >
            <RotateCcw className="size-3.5" />
            {t("hardware.retry")}
          </Button>
        </div>
      ) : !query.data.elements.length ? (
        <div
          role="status"
          className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-card/50 px-6 py-12 text-center"
        >
          <span className="mb-3 inline-flex size-10 items-center justify-center rounded-full border border-white/10 bg-background/60 text-muted-foreground">
            {filtered ? <SearchX className="size-5" /> : <Inbox className="size-5" />}
          </span>
          <p className="text-sm font-medium text-foreground">
            {filtered ? t("hardware.directory.noMatches") : t("hardware.directory.empty")}
          </p>
          {filtered && (
            <Button
              variant="outline"
              size="sm"
              className="mt-4 border-white/10 bg-card/80 hover:border-primary/60"
              onPress={reset}
            >
              {t("hardware.filters.reset")}
            </Button>
          )}
        </div>
      ) : (
        <div
          aria-busy={query.isFetching}
          className={cn(
            "grid grid-cols-1 gap-4 transition-opacity duration-150 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4",
            query.isPlaceholderData && "opacity-60",
          )}
        >
          {query.data.elements.map((entry) => (
            <HardwareCatalogCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}

      {query.data &&
        (total === null ? query.data.elements.length > 0 : total > 0) &&
        !query.isError && (
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/60 pt-5">
            <div className="flex items-center gap-2.5 text-xs font-medium text-muted-foreground">
              <span>{t("hardware.pagination.perPage")}</span>
              <Select
                aria-label={t("hardware.pagination.perPage")}
                selectedKey={String(search.pageSize)}
                onSelectionChange={(key) => {
                  if (key === null) return;
                  update({ pageSize: Number(key) });
                }}
              >
                <SelectTrigger className="h-9 min-w-18 rounded-full border-white/10 bg-card/80 px-3 text-xs hover:border-primary/60">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="min-w-20">
                  {[24, 48, 72].map((size) => (
                    <SelectItem key={size} id={String(size)}>
                      {String(size)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2.5">
              <Button
                variant="outline"
                size="sm"
                className="rounded-full border-white/10 bg-card/80 px-4 transition-colors hover:border-primary/60"
                isDisabled={search.page <= 1 || query.isPlaceholderData}
                onPress={() => update({ page: search.page - 1 })}
              >
                {t("hardware.pagination.previous")}
              </Button>
              <span className="px-1 text-xs font-medium tabular-nums text-muted-foreground">
                {pages !== null
                  ? t("hardware.pagination.pageOf", { page: search.page, pages })
                  : t("hardware.pagination.page", { page: search.page })}
              </span>
              <Button
                variant="outline"
                size="sm"
                className="rounded-full border-white/10 bg-card/80 px-4 transition-colors hover:border-primary/60"
                isDisabled={!canGoNext || query.isPlaceholderData}
                onPress={() => update({ page: search.page + 1 })}
              >
                {t("hardware.pagination.next")}
              </Button>
            </div>
          </div>
        )}
    </main>
  );
}
