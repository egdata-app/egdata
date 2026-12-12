import { useMemo, useState } from "react";
import {
  dehydrate,
  type DehydratedState,
  HydrationBoundary,
  useQuery,
} from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import {
  AlertCircle,
  ArrowDown,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  GitCompareArrows,
  History,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";
import { FaGooglePlay } from "react-icons/fa6";
import { toast } from "sonner";
import { ChecksumBar } from "@/components/app/downloads/checksum-bar";
import { DownloadPlatformIcon } from "@/components/app/downloads/platform-icon";
import { ReleaseNotes } from "@/components/app/downloads/release-notes";
import { GithubIcon } from "@/components/icons/github";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useLocale } from "@/hooks/use-locale";
import { useOSDetection } from "@/hooks/use-os-detection";
import {
  type AssetVariantKey,
  type ClassifiedAsset,
  type DownloadPlatform,
  formatBytes,
  groupReleaseAssets,
  parseReleaseBody,
  pickRecommendedDownload,
} from "@/lib/downloads";
import i18n, { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  GITHUB_RELEASES_URL,
  githubReleasesQueryOptions,
  type SimplifiedRelease,
} from "@/queries/github-releases";

const INITIAL_ARCHIVE_COUNT = 8;
const GOOGLE_PLAY_URL = "https://play.google.com/store/apps/details?id=com.ignacioaldama.egdata";

const VARIANT_I18N_KEYS: Record<AssetVariantKey, { label: string; description: string }> = {
  windowsSetupExe: {
    label: "misc.downloads.variants.windowsSetupExe",
    description: "misc.downloads.assetInfo.windowsSetupExe",
  },
  windowsMsi: {
    label: "misc.downloads.variants.windowsMsi",
    description: "misc.downloads.assetInfo.msi",
  },
  windowsExe: {
    label: "misc.downloads.variants.windowsExe",
    description: "misc.downloads.assetInfo.exe",
  },
  macAppleSilicon: {
    label: "misc.downloads.variants.macAppleSilicon",
    description: "misc.downloads.assetInfo.appleSilicon",
  },
  macIntel: {
    label: "misc.downloads.variants.macIntel",
    description: "misc.downloads.assetInfo.intel",
  },
  macUniversal: {
    label: "misc.downloads.variants.macUniversal",
    description: "misc.downloads.assetInfo.universal",
  },
  androidApk: {
    label: "misc.downloads.variants.androidApk",
    description: "misc.downloads.assetInfo.androidApk",
  },
  androidAab: {
    label: "misc.downloads.variants.androidAab",
    description: "misc.downloads.assetInfo.androidAab",
  },
  linuxAppImage: {
    label: "misc.downloads.variants.linuxAppImage",
    description: "misc.downloads.assetInfo.linuxAppImage",
  },
  linuxDeb: {
    label: "misc.downloads.variants.linuxDeb",
    description: "misc.downloads.assetInfo.linuxDeb",
  },
  linuxRpm: {
    label: "misc.downloads.variants.linuxRpm",
    description: "misc.downloads.assetInfo.linuxRpm",
  },
  linuxGeneric: {
    label: "misc.downloads.variants.linuxGeneric",
    description: "misc.downloads.assetInfo.linux",
  },
  generic: {
    label: "misc.downloads.variants.generic",
    description: "misc.downloads.assetInfo.generic",
  },
};

function getPlatformTitleKey(platform: DownloadPlatform): string {
  if (platform === "Other") {
    return "misc.downloads.platforms.other";
  }
  return `misc.downloads.platforms.${platform.toLowerCase()}`;
}

function formatPublishedDate(isoDate: string, locale: string | undefined): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) {
    return isoDate;
  }
  try {
    return new Intl.DateTimeFormat(locale || "en-US", {
      dateStyle: "medium",
      timeZone: "UTC",
    }).format(parsed);
  } catch {
    return parsed.toISOString().slice(0, 10);
  }
}

export const Route = createFileRoute("/{-$locale}/downloads")({
  headers: () => ({
    "Cache-Control": "public, s-maxage=300, stale-while-revalidate=3600",
  }),

  loader: async ({ context }) => {
    await context.queryClient.prefetchQuery(githubReleasesQueryOptions());
    return {
      dehydratedState: dehydrate(context.queryClient),
    };
  },

  head: () => ({
    meta: [
      {
        title: i18n.t("misc.downloads.meta.title"),
      },
      {
        name: "description",
        content: i18n.t("misc.downloads.meta.description"),
      },
      {
        property: "og:title",
        content: i18n.t("misc.downloads.meta.title"),
      },
      {
        property: "og:description",
        content: i18n.t("misc.downloads.meta.description"),
      },
      {
        property: "og:type",
        content: "website",
      },
      {
        name: "twitter:title",
        content: i18n.t("misc.downloads.meta.title"),
      },
      {
        name: "twitter:description",
        content: i18n.t("misc.downloads.meta.description"),
      },
    ],
  }),

  component: () => {
    const { dehydratedState } = Route.useLoaderData() as {
      dehydratedState: DehydratedState;
    };

    return (
      <HydrationBoundary state={dehydratedState}>
        <DownloadsPage />
      </HydrationBoundary>
    );
  },
});

function DownloadsSkeleton() {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 sm:px-6">
      <div className="rounded-2xl border border-border/60 bg-card/80 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Skeleton className="h-6 w-56 rounded-full" />
          <Skeleton className="h-8 w-24 rounded-md" />
        </div>
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_290px]">
          <div className="space-y-4">
            <Skeleton className="h-10 w-3/4 max-w-md" />
            <Skeleton className="h-5 w-full max-w-lg" />
            <Skeleton className="h-5 w-2/3 max-w-md" />
            <div className="flex items-center gap-3 pt-2">
              <Skeleton className="h-11 w-60 rounded-xl" />
              <Skeleton className="h-9 w-28 rounded-lg" />
            </div>
          </div>
          <Skeleton className="h-44 w-full rounded-xl" />
        </div>
      </div>

      <div className="space-y-4">
        <Skeleton className="h-7 w-44" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((item) => (
            <div key={item} className="rounded-xl border border-border/60 bg-card/80 p-5 space-y-4">
              <div className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-lg" />
                <Skeleton className="h-6 w-28" />
              </div>
              <Skeleton className="h-16 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <Skeleton className="h-6 w-44" />
        {[0, 1, 2].map((item) => (
          <Skeleton key={item} className="h-14 w-full rounded-xl" />
        ))}
      </div>
    </div>
  );
}

function CommandCopySnippet({ command }: { command: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setCopied(true);
      toast.success(t("misc.downloads.trust.commandCopied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("misc.downloads.checksum.copyFailedToast"));
    }
  };

  return (
    <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-background/70 px-3 py-2">
      <code className="overflow-x-auto font-mono text-xs text-foreground/90 whitespace-nowrap">
        {command}
      </code>
      <button
        type="button"
        onClick={() => void handleCopy()}
        aria-label={t("misc.downloads.trust.copyCommandAria")}
        className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
      >
        {copied ? (
          <>
            <Check className="size-3.5 text-emerald-400" aria-hidden="true" />
            <span className="text-emerald-400">{t("misc.downloads.checksum.copied")}</span>
          </>
        ) : (
          <>
            <Copy className="size-3.5" aria-hidden="true" />
            <span>{t("misc.downloads.trust.copy")}</span>
          </>
        )}
      </button>
    </div>
  );
}

function AssetDownloadRow({
  asset,
  isRecommended = false,
  compact = false,
}: {
  asset: ClassifiedAsset;
  isRecommended?: boolean;
  compact?: boolean;
}) {
  const { t } = useTranslation();
  const variantI18n = VARIANT_I18N_KEYS[asset.variantKey];

  return (
    <div
      className={cn(
        "rounded-lg border transition-colors",
        isRecommended
          ? "border-primary/40 bg-primary/8"
          : "border-white/10 bg-background/50 hover:border-white/15",
        compact ? "p-2.5" : "p-3.5",
      )}
    >
      {!compact && (
        <div className="mb-2.5 space-y-1">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-display text-sm font-semibold text-foreground">
              {t(variantI18n.label)}
            </span>
            <span className="rounded border border-white/10 bg-muted/60 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-muted-foreground">
              {asset.extension}
            </span>
          </div>
          <p className="text-xs leading-relaxed text-muted-foreground">
            {t(variantI18n.description)}
          </p>
        </div>
      )}

      <a
        href={asset.downloadUrl}
        download
        className={cn(
          "group flex items-center justify-between gap-3 rounded-md border transition-colors",
          compact
            ? "border-transparent px-1 py-1 hover:text-primary"
            : "border-white/10 bg-card/90 px-3 py-2.5 hover:border-primary/40 hover:bg-muted/70",
        )}
      >
        <span className="flex min-w-0 items-center gap-2.5">
          <Download
            className={cn(
              "shrink-0 text-primary transition-transform group-hover:translate-y-0.5",
              compact ? "size-3.5" : "size-4",
            )}
            aria-hidden="true"
          />
          <span
            className={cn(
              "truncate font-mono text-foreground group-hover:text-primary",
              compact ? "text-xs" : "text-xs font-medium",
            )}
            title={asset.name}
          >
            {asset.name}
          </span>
        </span>
        <span className="shrink-0 text-xs text-muted-foreground tabular-nums">
          {formatBytes(asset.size)}
        </span>
      </a>

      {(asset.sha256 || asset.checksumFile) && (
        <ChecksumBar
          sha256={asset.sha256}
          checksumFile={asset.checksumFile}
          compact={compact}
          className="mt-2"
        />
      )}
    </div>
  );
}

function PreviousReleaseRow({
  release,
  detectedOS,
  locale,
  expanded,
  onToggle,
}: {
  release: SimplifiedRelease;
  detectedOS: ReturnType<typeof useOSDetection>;
  locale: string | undefined;
  expanded: boolean;
  onToggle: () => void;
}) {
  const { t } = useTranslation();
  const groups = useMemo(
    () => groupReleaseAssets(release.assets, detectedOS),
    [release.assets, detectedOS],
  );
  const parsedBody = useMemo(() => parseReleaseBody(release.body), [release.body]);
  const publishedDate = formatPublishedDate(release.published_at, locale);
  const showReleaseTitle =
    Boolean(release.name) &&
    release.name.trim() !== release.tag_name.trim() &&
    !release.name.trim().endsWith(release.tag_name.trim());

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card/70 transition-colors hover:border-white/15">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-4 px-4 py-3.5 text-start transition-colors hover:bg-muted/30"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
          <span className="rounded-md border border-white/10 bg-muted/60 px-2 py-0.5 font-mono text-xs font-semibold text-foreground tabular-nums">
            {release.tag_name}
          </span>
          {release.prerelease && (
            <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-amber-300">
              {t("misc.downloads.prerelease")}
            </span>
          )}
          {showReleaseTitle && (
            <span className="truncate text-sm font-medium text-foreground">{release.name}</span>
          )}
          <span className="text-xs text-muted-foreground tabular-nums">{publishedDate}</span>
        </div>

        <div className="flex shrink-0 items-center gap-3">
          <div className="hidden items-center gap-1.5 sm:flex">
            {groups.map((group) => (
              <span
                key={group.platform}
                title={t(getPlatformTitleKey(group.platform))}
                className="inline-flex size-6 items-center justify-center rounded-md border border-white/10 bg-background/60 text-muted-foreground"
              >
                <DownloadPlatformIcon platform={group.platform} className="size-3.5" />
              </span>
            ))}
          </div>
          <ChevronDown
            className={cn(
              "size-4 text-muted-foreground transition-transform duration-200",
              expanded && "rotate-180 text-foreground",
            )}
            aria-hidden="true"
          />
        </div>
      </button>

      {expanded && (
        <div className="space-y-4 border-t border-border/60 bg-background/35 px-4 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>
              {t("misc.downloads.versionPublished", {
                version: release.tag_name,
                date: publishedDate,
              })}
            </span>
            <div className="flex flex-wrap items-center gap-3">
              {parsedBody.compareUrl && (
                <a
                  href={parsedBody.compareUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-primary"
                >
                  <GitCompareArrows className="size-3.5" aria-hidden="true" />
                  <span>{t("misc.downloads.compareChanges")}</span>
                </a>
              )}
              {release.html_url && (
                <a
                  href={release.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-muted-foreground transition-colors hover:text-primary"
                >
                  <span>{t("misc.downloads.viewOnGithub")}</span>
                  <ExternalLink className="size-3" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          {parsedBody.changelogMarkdown && (
            <div className="rounded-lg border border-white/10 bg-card/60 p-3.5">
              <ReleaseNotes markdown={parsedBody.changelogMarkdown} />
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => (
              <div
                key={group.platform}
                className="flex flex-col gap-2.5 rounded-lg border border-white/10 bg-card/70 p-3"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
                  <DownloadPlatformIcon
                    platform={group.platform}
                    className="size-4 text-muted-foreground"
                  />
                  <span>{t(getPlatformTitleKey(group.platform))}</span>
                </div>

                <div className="space-y-2">
                  {group.primaryAssets.map((asset) => (
                    <AssetDownloadRow key={asset.id} asset={asset} compact />
                  ))}
                </div>

                {group.secondaryAssets.length > 0 && (
                  <div className="border-t border-border/50 pt-2">
                    <div className="mb-1.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      {t("misc.downloads.secondaryPackages")}
                    </div>
                    <div className="space-y-2">
                      {group.secondaryAssets.map((asset) => (
                        <AssetDownloadRow key={asset.id} asset={asset} compact />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function DownloadsPage() {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const detectedOS = useOSDetection();
  const [expandedReleaseIds, setExpandedReleaseIds] = useState<Set<number>>(() => new Set());
  const [showAllArchive, setShowAllArchive] = useState(false);

  const { data, error, isLoading, refetch } = useQuery(githubReleasesQueryOptions());

  const apiError =
    data && !Array.isArray(data) && "error" in data
      ? data.error
      : error instanceof Error
        ? error.message
        : error
          ? String(error)
          : null;

  const releases = Array.isArray(data) ? data : [];
  const latestRelease = releases[0] ?? null;
  const previousReleases = releases.slice(1);

  const latestGroups = useMemo(
    () => (latestRelease ? groupReleaseAssets(latestRelease.assets, detectedOS) : []),
    [latestRelease, detectedOS],
  );

  const recommended = useMemo(
    () => pickRecommendedDownload(latestGroups, detectedOS),
    [latestGroups, detectedOS],
  );

  const latestParsedBody = useMemo(
    () => (latestRelease ? parseReleaseBody(latestRelease.body) : null),
    [latestRelease],
  );

  const windowsPrimaryAsset = useMemo(
    () => latestGroups.find((g) => g.platform === "Windows")?.primaryAssets[0] ?? null,
    [latestGroups],
  );

  const macPrimaryAsset = useMemo(
    () => latestGroups.find((g) => g.platform === "macOS")?.primaryAssets[0] ?? null,
    [latestGroups],
  );

  if (isLoading) {
    return <DownloadsSkeleton />;
  }

  if (apiError) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-destructive/30 bg-card/80 p-8 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <AlertCircle className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-xl font-bold text-foreground">
              {t("misc.downloads.errorTitle")}
            </h1>
            <p className="text-sm text-muted-foreground">
              {t("misc.downloads.errorPrefix")} {apiError}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Button variant="outline" size="lg" onPress={() => void refetch()}>
              <RefreshCw className="size-4" aria-hidden="true" />
              {t("misc.downloads.retry")}
            </Button>
            <a
              href={GITHUB_RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ variant: "ghost", size: "lg" })}
            >
              <GithubIcon className="size-4" />
              {t("misc.downloads.viewOnGithub")}
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (!latestRelease) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-border/60 bg-card/80 p-10 text-center">
          <GithubIcon className="size-10 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{t("misc.downloads.noPublicReleases")}</p>
          <a
            href={GITHUB_RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonVariants({ variant: "outline", size: "lg" })}
          >
            {t("misc.downloads.viewOnGithub")}
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    );
  }

  const latestPublishedDate = formatPublishedDate(latestRelease.published_at, locale);
  const visibleArchive = showAllArchive
    ? previousReleases
    : previousReleases.slice(0, INITIAL_ARCHIVE_COUNT);

  const toggleReleaseExpanded = (releaseId: number) => {
    setExpandedReleaseIds((prev) => {
      const next = new Set(prev);
      if (next.has(releaseId)) {
        next.delete(releaseId);
      } else {
        next.add(releaseId);
      }
      return next;
    });
  };

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-6 sm:px-6">
      {/* Hero Card (Latest Release) */}
      <section className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/80 p-6 shadow-xl shadow-slate-950/30 sm:p-8">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -end-24 -top-28 size-80 rounded-full bg-primary/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -start-20 size-72 rounded-full bg-primary/6 blur-3xl"
        />

        <div className="relative z-10 flex flex-col gap-6">
          {/* Top Metadata Strip */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <img
                src="https://cdn.egdata.app/logo_simple_white_clean.png"
                alt={t("common.appName")}
                className="size-7 object-contain"
              />
              <span className="font-display text-sm font-semibold text-foreground">
                {t("misc.downloads.hero.eyebrow")}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-primary/35 bg-primary/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-primary">
                <Sparkles className="size-3" aria-hidden="true" />
                {t("misc.downloads.latestBadge")}
              </span>
              <span className="rounded-md border border-white/10 bg-background/60 px-2 py-0.5 font-mono text-xs font-medium text-foreground tabular-nums">
                {latestRelease.tag_name}
              </span>
              <span className="text-xs text-muted-foreground tabular-nums">
                {latestPublishedDate}
              </span>
            </div>

            <a
              href={GITHUB_RELEASES_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "gap-1.5 border-white/10 bg-background/50",
              })}
            >
              <GithubIcon className="size-3.5" />
              <span>{t("misc.downloads.githubLink")}</span>
              <ExternalLink className="size-3 text-muted-foreground" aria-hidden="true" />
            </a>
          </div>

          {/* Main Hero Grid */}
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_290px]">
            <div className="space-y-4">
              <div className="space-y-2">
                <h1 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
                  {t("misc.downloads.hero.heading")}
                </h1>
                <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {t("misc.downloads.hero.subtitle")}
                </p>
              </div>

              {recommended ? (
                <div className="space-y-3 pt-1">
                  <div className="flex flex-wrap items-center gap-3">
                    {recommended.platform === "Android" ? (
                      <>
                        <a
                          href={GOOGLE_PLAY_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex h-11 items-center justify-center gap-2.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                        >
                          <FaGooglePlay className="size-4" aria-hidden="true" />
                          <span>{t("misc.downloads.googlePlay.cta")}</span>
                          <ExternalLink className="size-3.5 opacity-80" aria-hidden="true" />
                        </a>

                        <a
                          href={recommended.asset.downloadUrl}
                          download
                          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/15 bg-background/60 px-4 text-xs font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-muted/70"
                        >
                          <Download className="size-3.5 text-primary" aria-hidden="true" />
                          <span>
                            {t("misc.downloads.hero.downloadApk", {
                              size: formatBytes(recommended.asset.size),
                            })}
                          </span>
                        </a>
                      </>
                    ) : (
                      <a
                        href={recommended.asset.downloadUrl}
                        download
                        className="inline-flex h-11 items-center justify-center gap-2.5 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                      >
                        <DownloadPlatformIcon platform={recommended.platform} className="size-4" />
                        <span>
                          {t("misc.downloads.hero.downloadFor", {
                            platform: t(getPlatformTitleKey(recommended.platform)),
                            size: formatBytes(recommended.asset.size),
                          })}
                        </span>
                      </a>
                    )}

                    <a
                      href="#platforms"
                      className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-white/10 bg-background/50 px-4 text-xs font-medium text-muted-foreground transition-colors hover:border-white/20 hover:text-foreground"
                    >
                      <span>{t("misc.downloads.hero.allPlatforms")}</span>
                      <ArrowDown className="size-3.5" aria-hidden="true" />
                    </a>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-mono text-foreground/85">{recommended.asset.name}</span>
                    <ChecksumBar
                      sha256={recommended.asset.sha256}
                      checksumFile={recommended.asset.checksumFile}
                      compact
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-3 pt-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <a
                      href="#platforms"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90"
                    >
                      <span>{t("misc.downloads.hero.choosePlatform")}</span>
                      <ArrowDown className="size-4" aria-hidden="true" />
                    </a>
                  </div>

                  {detectedOS.os === "iOS" && (
                    <p className="inline-flex items-center gap-2 text-xs text-muted-foreground">
                      <Smartphone className="size-3.5 text-primary" aria-hidden="true" />
                      <span>{t("misc.downloads.hero.iosNotice")}</span>
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Included Platforms Summary */}
            <div className="rounded-xl border border-white/10 bg-background/55 p-4">
              <div className="mb-3 flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <span>
                  {t("misc.downloads.hero.includedIn", { version: latestRelease.tag_name })}
                </span>
              </div>
              <ul className="space-y-2">
                {latestGroups.map((group) => {
                  const leadAsset = group.primaryAssets[0] ?? group.secondaryAssets[0];
                  if (!leadAsset) return null;
                  const isCurrent = group.platform === detectedOS.os;
                  return (
                    <li key={group.platform}>
                      <a
                        href={leadAsset.downloadUrl}
                        download
                        className={cn(
                          "group flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition-colors",
                          isCurrent
                            ? "border-primary/40 bg-primary/10 text-foreground"
                            : "border-white/10 bg-card/60 text-foreground/90 hover:border-white/20 hover:bg-card",
                        )}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <DownloadPlatformIcon
                            platform={group.platform}
                            className={cn(
                              "size-4 shrink-0",
                              isCurrent ? "text-primary" : "text-muted-foreground",
                            )}
                          />
                          <span className="truncate font-medium">
                            {t(getPlatformTitleKey(group.platform))}
                          </span>
                          <span className="rounded bg-muted/80 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                            {leadAsset.extension}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-2 text-muted-foreground tabular-nums">
                          <span>{formatBytes(leadAsset.size)}</span>
                          <Download
                            className="size-3.5 text-primary opacity-75 transition-opacity group-hover:opacity-100"
                            aria-hidden="true"
                          />
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* All Platforms Section */}
      <section id="platforms" className="scroll-mt-20 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="font-display text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              {t("misc.downloads.allPlatforms")}
            </h2>
            <span className="rounded-md border border-white/10 bg-card/80 px-2 py-0.5 font-mono text-xs text-muted-foreground tabular-nums">
              {latestRelease.tag_name}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {latestParsedBody?.compareUrl && (
              <a
                href={latestParsedBody.compareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary"
              >
                <GitCompareArrows className="size-3.5" aria-hidden="true" />
                <span>{t("misc.downloads.compareChanges")}</span>
              </a>
            )}
            {latestRelease.html_url && (
              <a
                href={latestRelease.html_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-muted-foreground transition-colors hover:text-primary"
              >
                <span>{t("misc.downloads.viewRelease")}</span>
                <ExternalLink className="size-3" aria-hidden="true" />
              </a>
            )}
          </div>
        </div>

        {latestParsedBody?.changelogMarkdown && (
          <div className="rounded-xl border border-border/60 bg-card/70 p-4 sm:p-5">
            <h3 className="mb-2 font-display text-sm font-semibold text-foreground">
              {t("misc.downloads.whatsNew", { version: latestRelease.tag_name })}
            </h3>
            <ReleaseNotes markdown={latestParsedBody.changelogMarkdown} />
          </div>
        )}

        <div
          className={cn(
            "grid grid-cols-1 gap-4",
            latestGroups.length === 2 ? "md:grid-cols-2" : "md:grid-cols-2 lg:grid-cols-3",
          )}
        >
          {latestGroups.map((group) => {
            const isPlatformRecommended = group.platform === detectedOS.os;
            const leadPrimaryId = isPlatformRecommended ? group.primaryAssets[0]?.id : undefined;

            return (
              <article
                key={group.platform}
                className={cn(
                  "flex flex-col justify-between rounded-xl border bg-card/80 p-5 transition-colors",
                  isPlatformRecommended
                    ? "border-primary/50 bg-primary/[0.04]"
                    : "border-border/60 hover:border-white/15",
                )}
              >
                <div className="space-y-4">
                  <header className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <div
                        className={cn(
                          "flex size-10 items-center justify-center rounded-lg border",
                          isPlatformRecommended
                            ? "border-primary/40 bg-primary/15 text-primary"
                            : "border-white/10 bg-muted/50 text-muted-foreground",
                        )}
                      >
                        <DownloadPlatformIcon platform={group.platform} className="size-5" />
                      </div>
                      <h3 className="font-display text-lg font-semibold text-foreground">
                        {t(getPlatformTitleKey(group.platform))}
                      </h3>
                    </div>

                    {isPlatformRecommended && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/15 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                        <CheckCircle2 className="size-3" aria-hidden="true" />
                        <span>{t("misc.downloads.recommended")}</span>
                      </span>
                    )}
                  </header>

                  <div className="space-y-3">
                    {group.platform === "Android" && (
                      <div
                        className={cn(
                          "rounded-lg border p-3.5 transition-colors",
                          isPlatformRecommended
                            ? "border-primary/40 bg-primary/8"
                            : "border-white/10 bg-background/50 hover:border-white/15",
                        )}
                      >
                        <div className="mb-2.5 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-display text-sm font-semibold text-foreground">
                              {t("misc.downloads.googlePlay.title")}
                            </span>
                            <span className="rounded border border-primary/30 bg-primary/15 px-1.5 py-0.5 text-[10px] font-medium text-primary">
                              {t("misc.downloads.googlePlay.badge")}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {t("misc.downloads.googlePlay.description")}
                          </p>
                        </div>

                        <a
                          href={GOOGLE_PLAY_URL}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex items-center justify-between gap-3 rounded-md border border-primary/30 bg-primary/15 px-3 py-2.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/50 hover:bg-primary/25"
                        >
                          <span className="flex items-center gap-2.5">
                            <FaGooglePlay
                              className="size-4 shrink-0 text-primary"
                              aria-hidden="true"
                            />
                            <span>{t("misc.downloads.googlePlay.cta")}</span>
                          </span>
                          <ExternalLink
                            className="size-3.5 shrink-0 text-primary opacity-80 transition-opacity group-hover:opacity-100"
                            aria-hidden="true"
                          />
                        </a>
                      </div>
                    )}

                    {group.primaryAssets.map((asset) => (
                      <AssetDownloadRow
                        key={asset.id}
                        asset={asset}
                        isRecommended={group.platform !== "Android" && asset.id === leadPrimaryId}
                      />
                    ))}
                  </div>
                </div>

                {group.secondaryAssets.length > 0 && (
                  <div className="mt-4 space-y-2 border-t border-border/50 pt-3.5">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {group.platform === "Android"
                        ? t("misc.downloads.androidBundleHeading")
                        : t("misc.downloads.secondaryPackages")}
                    </div>
                    {group.secondaryAssets.map((asset) => (
                      <div key={asset.id} className="space-y-1.5">
                        <AssetDownloadRow asset={asset} compact />
                        <p className="text-[11px] leading-relaxed text-muted-foreground">
                          {t(VARIANT_I18N_KEYS[asset.variantKey].description)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      {/* Unsigned Desktop Builds & SHA-256 Verification Callout */}
      <section className="rounded-xl border border-amber-500/25 bg-amber-500/[0.04] p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/15 text-amber-300">
            <ShieldCheck className="size-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="font-display text-base font-semibold text-foreground">
              {t("misc.downloads.trust.title")}
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {t("misc.downloads.trust.summary")}
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-lg border border-white/10 bg-card/70 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <DownloadPlatformIcon platform="Windows" className="size-4 text-muted-foreground" />
              <span>{t("misc.downloads.platforms.windows")}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              {t("misc.downloads.trust.windowsHint")}
            </p>
            <CommandCopySnippet
              command={`Get-FileHash .\\${windowsPrimaryAsset?.name ?? "egdata-app-setup.exe"} -Algorithm SHA256`}
            />
          </div>

          <div className="rounded-lg border border-white/10 bg-card/70 p-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
              <DownloadPlatformIcon platform="macOS" className="size-4 text-muted-foreground" />
              <span>{t("misc.downloads.platforms.macos")}</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              {t("misc.downloads.trust.macosHint")}
            </p>
            <CommandCopySnippet
              command={`shasum -a 256 ${macPrimaryAsset?.name ?? "egdata-app-macos.dmg"}`}
            />
          </div>
        </div>
      </section>

      {/* Previous Releases Archive */}
      {previousReleases.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
            <div className="flex items-center gap-2.5">
              <History className="size-5 text-muted-foreground" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold tracking-tight text-foreground">
                {t("misc.downloads.previousReleases")}
              </h2>
              <span className="rounded-full border border-white/10 bg-card/80 px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                {t("misc.downloads.archiveCount", { count: previousReleases.length })}
              </span>
            </div>
          </div>

          <div className="space-y-2.5">
            {visibleArchive.map((release) => (
              <PreviousReleaseRow
                key={release.id}
                release={release}
                detectedOS={detectedOS}
                locale={locale}
                expanded={expandedReleaseIds.has(release.id)}
                onToggle={() => toggleReleaseExpanded(release.id)}
              />
            ))}
          </div>

          {previousReleases.length > INITIAL_ARCHIVE_COUNT && (
            <div className="flex justify-center pt-1">
              <Button
                variant="outline"
                size="lg"
                onPress={() => setShowAllArchive((prev) => !prev)}
              >
                {showAllArchive
                  ? t("misc.downloads.showFewer")
                  : t("misc.downloads.showAll", { count: previousReleases.length })}
              </Button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
