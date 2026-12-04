import { CheckCircle2, CircuitBoard, Cpu, ShieldQuestion } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { extractHardwareSpecRows, getHardwareDisplayName } from "@/lib/hardware";
import { useTranslation } from "@/lib/paraglide-react";
import type { HardwareEntry } from "@/types/hardware";

export function HardwareHeader({ hardware }: { hardware: HardwareEntry }) {
  const { t, i18n } = useTranslation();
  const displayName = getHardwareDisplayName(hardware);
  const specRows = extractHardwareSpecRows(hardware);
  const kind = hardware.kind?.toLowerCase();
  const Icon = kind === "cpu" ? Cpu : CircuitBoard;
  const kindLabel =
    kind === "cpu"
      ? t("hardware.kinds.cpu")
      : kind === "gpu"
        ? t("hardware.kinds.gpu")
        : t("hardware.kinds.other");

  const isVerified = hardware.verificationStatus?.toLowerCase() === "verified";
  const formFactorRow = specRows.find((row) => row.id === "formFactor");

  return (
    <section className="rounded-xl border border-white/10 bg-card/80 p-5 shadow-sm md:p-6">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex size-14 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-background/60 text-primary sm:size-16">
              <Icon className="size-7 sm:size-8" aria-hidden="true" />
            </div>
            <div className="min-w-0 space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="secondary"
                  className="border border-primary/25 bg-primary/10 text-primary"
                >
                  {kindLabel}
                </Badge>
                {hardware.manufacturer && (
                  <Badge variant="outline" className="border-white/15 bg-background/50">
                    {hardware.manufacturer}
                  </Badge>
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

              <div>
                <span className="inline-flex items-center rounded-md border border-white/10 bg-background/60 px-2.5 py-1 font-mono text-xs text-muted-foreground">
                  {hardware.id}
                </span>
              </div>
            </div>
          </div>
        </div>

        {specRows.length > 0 && (
          <div className="space-y-3 border-t border-border/60 pt-5">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("hardware.specsTitle")}
            </h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {specRows.map((row) => {
                const label =
                  row.labelKey && i18n.exists(row.labelKey) ? t(row.labelKey) : row.fallbackLabel;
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
          </div>
        )}

        {hardware.aliases.length > 0 && (
          <div className="space-y-2 border-t border-border/60 pt-4">
            <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {t("hardware.aliasesTitle")}
            </span>
            <div className="flex flex-wrap gap-2">
              {hardware.aliases.map((alias) => (
                <span
                  key={alias}
                  className="inline-flex items-center rounded-full border border-white/10 bg-background/40 px-2.5 py-0.5 text-xs text-muted-foreground"
                >
                  {alias}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
