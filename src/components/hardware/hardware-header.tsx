import { useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CircuitBoard,
  Copy,
  Cpu,
  ExternalLink,
  Gauge,
  ShieldQuestion,
} from "lucide-react";
import { Link } from "@/components/app/localized-link";
import { Badge } from "@/components/ui/badge";
import {
  extractGraphicsApiBadges,
  extractHardwareSpecRows,
  getHardwareBrandTheme,
  getHardwareDisplayName,
  partitionHardwareSpecRows,
} from "@/lib/hardware";
import { useTranslation } from "@/lib/paraglide-react";
import { cn } from "@/lib/utils";
import type { HardwareEntry, HardwareKind } from "@/types/hardware";

function isKnownKind(kind: string | undefined): kind is HardwareKind {
  return kind === "cpu" || kind === "gpu" || kind === "soc";
}

function formatSourceHost(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, "");
  } catch {
    return rawUrl;
  }
}

export function HardwareHeader({ hardware }: { hardware: HardwareEntry }) {
  const { t, i18n } = useTranslation();
  const [copiedId, setCopiedId] = useState(false);
  const [aliasesOpen, setAliasesOpen] = useState(false);
  const [rationaleOpen, setRationaleOpen] = useState(false);

  const displayName = getHardwareDisplayName(hardware);
  const { headline, secondary } = partitionHardwareSpecRows(hardware);
  const allSpecRows = extractHardwareSpecRows(hardware);
  const graphicsApis = extractGraphicsApiBadges(hardware);
  const estimates = hardware.performanceEstimates ?? [];
  const kind = hardware.kind?.toLowerCase();
  const Icon = kind === "cpu" || kind === "soc" ? Cpu : CircuitBoard;
  const brandTheme = getHardwareBrandTheme(hardware.manufacturer);

  const kindLabel =
    kind === "cpu"
      ? t("hardware.kinds.cpu")
      : kind === "gpu"
        ? t("hardware.kinds.gpu")
        : kind === "soc"
          ? t("hardware.kinds.soc")
          : t("hardware.kinds.other");

  const kindPluralLabel =
    kind === "cpu"
      ? t("hardware.directory.cpus")
      : kind === "gpu"
        ? t("hardware.directory.gpus")
        : kind === "soc"
          ? t("hardware.directory.socs")
          : t("hardware.directory.title");

  const isVerified = hardware.verificationStatus?.toLowerCase() === "verified";
  const formFactorRow = allSpecRows.find((row) => row.id === "formFactor");

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(hardware.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts
    }
  };

  return (
    <div className="space-y-3">
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link to="/{-$locale}/hardware" className="transition-colors hover:text-foreground">
          {t("hardware.directory.title")}
        </Link>
        {isKnownKind(kind) && (
          <>
            <ChevronRight className="size-3.5 text-muted-foreground/60" aria-hidden="true" />
            <Link
              to="/{-$locale}/hardware"
              search={{ kind }}
              className="transition-colors hover:text-foreground"
            >
              {kindPluralLabel}
            </Link>
          </>
        )}
        {hardware.manufacturer && (
          <>
            <ChevronRight className="size-3.5 text-muted-foreground/60" aria-hidden="true" />
            <Link
              to="/{-$locale}/hardware"
              search={{
                ...(isKnownKind(kind) ? { kind } : {}),
                manufacturer: hardware.manufacturer,
              }}
              className="transition-colors hover:text-foreground"
            >
              {hardware.manufacturer}
            </Link>
          </>
        )}
        <ChevronRight className="size-3.5 text-muted-foreground/60" aria-hidden="true" />
        <span className="truncate font-medium text-foreground">{displayName}</span>
      </nav>

      <section className="rounded-xl border border-white/10 bg-card/80 p-5 shadow-sm md:p-6">
        <div className="flex flex-col gap-5">
          {/* Top identity row */}
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div className="flex min-w-0 items-start gap-4">
              <div
                className={cn(
                  "flex size-14 shrink-0 items-center justify-center rounded-xl border sm:size-16",
                  brandTheme.iconBoxClass,
                )}
              >
                <Icon className="size-7 sm:size-8" aria-hidden="true" />
              </div>
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary" className={cn("border", brandTheme.badgeClass)}>
                    {kindLabel}
                  </Badge>
                  {hardware.manufacturer && (
                    <Link
                      to="/{-$locale}/hardware"
                      search={{
                        ...(isKnownKind(kind) ? { kind } : {}),
                        manufacturer: hardware.manufacturer,
                      }}
                      className="inline-flex items-center rounded-full border border-white/15 bg-background/50 px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:border-primary/60 hover:text-primary"
                    >
                      {hardware.manufacturer}
                    </Link>
                  )}
                  {formFactorRow && (
                    <Badge variant="outline" className="border-white/15 bg-background/50">
                      {formFactorRow.value}
                    </Badge>
                  )}
                  {isVerified ? (
                    <Badge
                      variant="outline"
                      className="border-emerald-400/25 bg-emerald-500/10 text-emerald-300"
                    >
                      <CheckCircle2 className="size-3" aria-hidden="true" />
                      {t("hardware.verification.verified")}
                    </Badge>
                  ) : (
                    <Badge
                      variant="outline"
                      title={t("hardware.verification.unverifiedTooltip")}
                      className="border-white/10 bg-background/40 text-muted-foreground"
                    >
                      <ShieldQuestion className="size-3" aria-hidden="true" />
                      {t("hardware.verification.unverified")}
                    </Badge>
                  )}
                </div>

                <h1 className="font-display text-2xl font-bold tracking-tight text-foreground md:text-4xl">
                  {displayName}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2 self-start">
              <button
                type="button"
                onClick={handleCopyId}
                title={t("hardware.copyId")}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/10 bg-background/60 px-2.5 py-1 font-mono text-xs text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="max-w-44 truncate">{hardware.id}</span>
                {copiedId ? (
                  <Check className="size-3.5 text-emerald-400" aria-hidden="true" />
                ) : (
                  <Copy className="size-3.5" aria-hidden="true" />
                )}
                <span className="sr-only">
                  {copiedId ? t("hardware.copiedId") : t("hardware.copyId")}
                </span>
              </button>
            </div>
          </div>

          {/* Performance Estimates Strip */}
          {estimates.length > 0 && (
            <div className="space-y-2.5 border-t border-border/60 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Gauge className="size-3.5 text-primary" aria-hidden="true" />
                  {t("hardware.performance.title")}
                </span>
                {estimates.some((est) => Boolean(est.rationale) || est.sourceUrls.length > 0) && (
                  <button
                    type="button"
                    onClick={() => setRationaleOpen((prev) => !prev)}
                    className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {rationaleOpen
                      ? t("hardware.performance.hideDetails")
                      : t("hardware.performance.showDetails")}
                    {rationaleOpen ? (
                      <ChevronUp className="size-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="size-3.5" aria-hidden="true" />
                    )}
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {estimates.map((est) => {
                  const platformLabel =
                    est.platform === "macos"
                      ? t("offerDetail.requirements.macos")
                      : t("offerDetail.requirements.windows");
                  const componentLabel =
                    est.component === "cpu" ? t("hardware.kinds.cpu") : t("hardware.kinds.gpu");
                  const pointRounded = Math.round(est.point);
                  const lowerRounded = Math.round(est.lower);
                  const upperRounded = Math.round(est.upper);
                  return (
                    <div
                      key={`${est.component}-${est.platform}-${est.methodVersion}`}
                      className="flex flex-col gap-2 rounded-lg border border-white/10 bg-background/50 px-3.5 py-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                          {componentLabel} · {platformLabel}
                        </span>
                        <span className="rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                          {t("hardware.performance.estimated")}
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="font-display text-2xl font-bold text-foreground tabular-nums">
                          {pointRounded}
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">
                          {t("hardware.performance.range", {
                            lower: lowerRounded,
                            upper: upperRounded,
                          })}
                        </span>
                      </div>
                      {rationaleOpen && (est.rationale || est.sourceUrls.length > 0) && (
                        <div className="space-y-1.5 border-t border-border/50 pt-2 text-xs text-muted-foreground">
                          {est.rationale && <p className="leading-relaxed">{est.rationale}</p>}
                          {est.sourceUrls.length > 0 && (
                            <div className="flex flex-wrap gap-2">
                              {est.sourceUrls.slice(0, 3).map((url) => (
                                <a
                                  key={url}
                                  href={url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] text-primary hover:underline"
                                >
                                  <span>{formatSourceHost(url)}</span>
                                  <ExternalLink className="size-2.5" aria-hidden="true" />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Specs hierarchy */}
          {(headline.length > 0 || secondary.length > 0 || graphicsApis.length > 0) && (
            <div className="space-y-3 border-t border-border/60 pt-4">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t("hardware.specsTitle")}
              </h2>

              {headline.length > 0 && (
                <div
                  className={cn(
                    "grid gap-3",
                    headline.length === 1 && "grid-cols-1 sm:grid-cols-2",
                    headline.length === 2 && "grid-cols-2",
                    headline.length === 3 && "grid-cols-2 sm:grid-cols-3",
                    headline.length >= 4 && "grid-cols-2 lg:grid-cols-4",
                  )}
                >
                  {headline.map((row) => {
                    const label =
                      row.labelKey && i18n.exists(row.labelKey)
                        ? t(row.labelKey)
                        : row.fallbackLabel;
                    return (
                      <div
                        key={row.id}
                        className="flex flex-col gap-1 rounded-lg border border-white/10 bg-background/50 px-3.5 py-2.5"
                      >
                        <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                          {label}
                        </span>
                        <span className="text-sm font-semibold text-foreground tabular-nums">
                          {row.value}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {(secondary.length > 0 || graphicsApis.length > 0) && (
                <div className="flex flex-wrap items-center gap-2 pt-0.5">
                  {secondary.map((row) => {
                    const label =
                      row.labelKey && i18n.exists(row.labelKey)
                        ? t(row.labelKey)
                        : row.fallbackLabel;
                    return (
                      <span
                        key={row.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-background/40 px-2.5 py-1 text-xs"
                      >
                        <span className="text-muted-foreground">{label}:</span>
                        <span className="font-medium text-foreground tabular-nums">
                          {row.value}
                        </span>
                      </span>
                    );
                  })}
                  {graphicsApis.map((api) => (
                    <span
                      key={api}
                      className="inline-flex items-center rounded-lg border border-primary/20 bg-primary/5 px-2.5 py-1 text-xs font-medium text-foreground/90"
                    >
                      {api}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Collapsible aliases */}
          {hardware.aliases.length > 0 && (
            <div className="border-t border-border/60 pt-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAliasesOpen((prev) => !prev)}
                  aria-expanded={aliasesOpen}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/10 bg-background/40 px-2.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <span>{t("hardware.aliasesCount", { count: hardware.aliases.length })}</span>
                  {aliasesOpen ? (
                    <ChevronUp className="size-3.5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="size-3.5" aria-hidden="true" />
                  )}
                </button>
                {aliasesOpen && (
                  <div className="flex flex-wrap gap-1.5">
                    {hardware.aliases.map((alias) => (
                      <span
                        key={alias}
                        className="inline-flex items-center rounded-full border border-white/10 bg-background/40 px-2.5 py-0.5 text-xs text-muted-foreground"
                      >
                        {alias}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
