import { useMemo } from "react";
import { useQueries } from "@tanstack/react-query";
import { ArrowUpRight, CircuitBoard, Cpu } from "lucide-react";
import { Link } from "@/components/app/localized-link";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  extractHardwareHighlights,
  extractOfferHardwareIds,
  formatBytes,
  formatRequirementOs,
  getHardwareAlternativeDisplayName,
  hasTierFieldValue,
  parseRequirementGraphicsApis,
  parseRequirementMemory,
  parseRequirementNotes,
  parseRequirementStorage,
  type HardwareHighlight,
} from "@/lib/hardware";
import { useTranslation } from "@/lib/paraglide-react";
import { hardwareDetailQueryOptions } from "@/queries/hardware";
import type { HardwareEntry } from "@/types/hardware";
import type {
  OfferRequirements,
  OfferRequirementsResult,
  RequirementCpuAlternative,
  RequirementGpuAlternative,
  RequirementHardwareField,
  RequirementTier,
} from "@/types/offer-requirements";

const FIELD_ORDER = [
  "os",
  "cpu",
  "processor",
  "gpu",
  "graphics",
  "ram",
  "memory",
  "vram",
  "storage",
  "disk",
  "graphicsApis",
  "directx",
  "network",
  "soundCard",
  "additionalNotes",
  "notes",
  "additional",
];

function humanizeField(key: string): string {
  const spaced = key.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function formatRequirementValue(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    return value
      .map((item) => formatRequirementValue(item))
      .filter(Boolean)
      .join(", ");
  }
  if (typeof value === "object") {
    const record = value as Record<string, unknown>;

    for (const preferred of ["name", "rawEvidence", "text", "value", "label"]) {
      const candidate = record[preferred];
      if (typeof candidate === "string" && candidate.trim()) return candidate;
      if (typeof candidate === "number") return String(candidate);
    }

    return Object.values(record)
      .map((item) => formatRequirementValue(item))
      .filter(Boolean)
      .join(", ");
  }
  return "";
}

function orderedFields(result: OfferRequirementsResult): string[] {
  const minimum = result.requirements.minimum;
  const recommended = result.requirements.recommended;
  const keys = new Set([...Object.keys(minimum ?? {}), ...Object.keys(recommended ?? {})]);

  return [...keys]
    .filter((key) => hasTierFieldValue(minimum, key) || hasTierFieldValue(recommended, key))
    .sort((a, b) => {
      const indexA = FIELD_ORDER.indexOf(a);
      const indexB = FIELD_ORDER.indexOf(b);

      if (indexA !== -1 && indexB !== -1) return indexA - indexB;
      if (indexA !== -1) return -1;
      if (indexB !== -1) return 1;
      return a.localeCompare(b);
    });
}

function buildAlternativeHighlights(
  alt: RequirementCpuAlternative | RequirementGpuAlternative,
  resolved: HardwareEntry | undefined,
): HardwareHighlight[] {
  const highlights = resolved ? extractHardwareHighlights(resolved) : [];
  const hasKind = (kind: HardwareHighlight["kind"]) => highlights.some((h) => h.kind === kind);

  const cpuAlt = alt as RequirementCpuAlternative;
  if (!hasKind("cores") && typeof cpuAlt.cores === "number" && cpuAlt.cores > 0) {
    highlights.push({ kind: "cores", value: `${cpuAlt.cores} cores` });
  }
  if (
    !hasKind("clock") &&
    !hasKind("cores") &&
    typeof cpuAlt.clockspeedGhz === "number" &&
    cpuAlt.clockspeedGhz > 0
  ) {
    highlights.push({ kind: "clock", value: `${cpuAlt.clockspeedGhz} GHz` });
  }

  const gpuAlt = alt as RequirementGpuAlternative;
  if (!hasKind("vram")) {
    const altVram =
      gpuAlt.vramFormatted?.trim() ||
      (typeof gpuAlt.vramBytes === "number" && gpuAlt.vramBytes > 0
        ? formatBytes(gpuAlt.vramBytes)
        : "");
    if (altVram) {
      highlights.push({
        kind: "vram",
        value: /vram/i.test(altVram) ? altVram : `${altVram} VRAM`,
      });
    }
  }

  return highlights;
}

function HardwareAlternativesCell({
  fieldKey,
  value,
  hardwareMap,
}: {
  fieldKey: "cpu" | "gpu";
  value: unknown;
  hardwareMap: Map<string, HardwareEntry>;
}) {
  const { t } = useTranslation();

  if (typeof value === "string") {
    return <span>{value.trim() || t("offerDetail.common.na")}</span>;
  }

  if (!value || typeof value !== "object") {
    const formatted = formatRequirementValue(value);
    return <span>{formatted || t("offerDetail.common.na")}</span>;
  }

  const field = value as RequirementHardwareField<
    RequirementCpuAlternative | RequirementGpuAlternative
  >;
  const alternatives = Array.isArray(field.alternatives) ? field.alternatives : [];

  if (alternatives.length === 0) {
    const fallback = field.genericConstraint?.trim() || field.rawEvidence?.trim();
    return <span>{fallback || t("offerDetail.common.na")}</span>;
  }

  const Icon = fieldKey === "cpu" ? Cpu : CircuitBoard;

  return (
    <div className="flex flex-col gap-2">
      {alternatives.map((alt, index) => {
        const hardwareId = alt.hardwareId?.trim() || null;
        const resolved = hardwareId ? hardwareMap.get(hardwareId) : undefined;
        const displayName = getHardwareAlternativeDisplayName(alt, resolved);
        const highlights = buildAlternativeHighlights(alt, resolved);
        const qualifier = alt.qualifiers?.trim();

        return (
          <div key={`${hardwareId ?? displayName}-${index}`} className="flex flex-col gap-1">
            {index > 0 && (
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground/70">
                {t("offerDetail.requirements.orAlternative")}
              </span>
            )}
            <div className="flex flex-wrap items-center gap-1.5">
              {hardwareId ? (
                <Link
                  to="/{-$locale}/hardware/$id"
                  params={{ id: hardwareId }}
                  title={t("offerDetail.requirements.viewHardwareDetails")}
                  className="inline-flex items-center gap-1 font-medium text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
                >
                  <Icon className="size-3.5 shrink-0 text-primary/80" aria-hidden="true" />
                  <span>{displayName}</span>
                  <ArrowUpRight className="size-3 shrink-0 opacity-70" aria-hidden="true" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-foreground">
                  <Icon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span>{displayName}</span>
                </span>
              )}
              {qualifier && <span className="text-xs text-muted-foreground">{qualifier}</span>}
            </div>
            {highlights.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {highlights.map((highlight) => (
                  <span
                    key={`${highlight.kind}-${highlight.value}`}
                    className="inline-flex items-center rounded-md border border-white/10 bg-background/60 px-1.5 py-0.5 text-[11px] text-muted-foreground tabular-nums"
                  >
                    {highlight.value}
                  </span>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function RequirementCellContent({
  field,
  tier,
  hardwareMap,
}: {
  field: string;
  tier: RequirementTier | null;
  hardwareMap: Map<string, HardwareEntry>;
}) {
  const { t } = useTranslation();
  const value = tier?.[field];

  if (!hasTierFieldValue(tier, field)) {
    return <span className="text-muted-foreground">{t("offerDetail.common.na")}</span>;
  }

  if (field === "cpu" || field === "gpu") {
    return <HardwareAlternativesCell fieldKey={field} value={value} hardwareMap={hardwareMap} />;
  }

  if (field === "os") {
    const formatted = formatRequirementOs(value);
    return <span>{formatted || t("offerDetail.common.na")}</span>;
  }

  if (field === "ram" || field === "memory" || field === "vram") {
    const parsed = parseRequirementMemory(value);
    if (!parsed) {
      return <span className="text-muted-foreground">{t("offerDetail.common.na")}</span>;
    }
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="tabular-nums">{parsed.text}</span>
        {parsed.isUnifiedMemory && (
          <Badge variant="outline" className="border-white/15 bg-background/60 text-[11px]">
            {t("offerDetail.requirements.unifiedMemory")}
          </Badge>
        )}
      </div>
    );
  }

  if (field === "storage" || field === "disk") {
    const parsed = parseRequirementStorage(value);
    if (!parsed) {
      return <span className="text-muted-foreground">{t("offerDetail.common.na")}</span>;
    }
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="tabular-nums">{parsed.text}</span>
        {parsed.storageType && (
          <Badge variant="outline" className="border-white/15 bg-background/60 text-[11px]">
            {parsed.storageType}
          </Badge>
        )}
        {parsed.isDynamicOrExpansion && (
          <Badge variant="outline" className="border-white/15 bg-background/60 text-[11px]">
            {t("offerDetail.requirements.dynamicStorage")}
          </Badge>
        )}
      </div>
    );
  }

  if (field === "graphicsApis") {
    const apis = parseRequirementGraphicsApis(value);
    if (apis.length === 0) {
      return <span className="text-muted-foreground">{t("offerDetail.common.na")}</span>;
    }
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {apis.map((api) => (
          <Badge
            key={api}
            variant="secondary"
            className="border border-white/10 bg-background/70 text-[11px] text-foreground"
          >
            {api}
          </Badge>
        ))}
      </div>
    );
  }

  if (field === "additionalNotes" || field === "notes") {
    const notes = parseRequirementNotes(value);
    if (notes.length === 0) {
      return <span className="text-muted-foreground">{t("offerDetail.common.na")}</span>;
    }
    if (notes.length === 1) {
      return <p className="text-sm text-muted-foreground">{notes[0]}</p>;
    }
    return (
      <ul className="list-disc space-y-1 pl-4 text-sm text-muted-foreground">
        {notes.map((note, idx) => (
          <li key={`${idx}-${note.slice(0, 24)}`}>{note}</li>
        ))}
      </ul>
    );
  }

  const formatted = formatRequirementValue(value);
  return <span>{formatted || t("offerDetail.common.na")}</span>;
}

function PlatformRequirements({
  result,
  hardwareMap,
}: {
  result: OfferRequirementsResult;
  hardwareMap: Map<string, HardwareEntry>;
}) {
  const { t, i18n } = useTranslation();
  const fields = orderedFields(result);

  if (fields.length === 0) return null;

  const fieldLabel = (key: string) => {
    const translationKey = `offerDetail.requirements.fields.${key}`;
    return i18n.exists(translationKey) ? t(translationKey) : humanizeField(key);
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-base font-bold">
          {result.platform === "windows"
            ? t("offerDetail.requirements.windows")
            : t("offerDetail.requirements.macos")}
        </span>
        {result.isInherited && (
          <span className="text-xs text-muted-foreground">
            {result.parentOfferId ? (
              <Link
                to="/{-$locale}/offers/$id"
                params={{ id: result.parentOfferId }}
                className="underline decoration-dotted underline-offset-4 hover:text-primary"
              >
                {t("offerDetail.requirements.inheritedFromBaseGame")}
              </Link>
            ) : (
              t("offerDetail.requirements.inheritedFromBaseGame")
            )}
          </span>
        )}
        {result.state === "stale" && (
          <span className="text-xs text-muted-foreground">
            ({t("offerDetail.requirements.staleNotice")})
          </span>
        )}
      </div>
      <div className="overflow-hidden rounded-lg border border-white/10 bg-card/60">
        <Table>
          <TableHeader>
            <TableRow className="border-border/50">
              <TableHead className="w-[130px] md:w-[190px]" />
              <TableHead className="border-l border-l-border/40">
                {t("offerDetail.requirements.minimum")}
              </TableHead>
              <TableHead className="border-l border-l-border/40">
                {t("offerDetail.requirements.recommended")}
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {fields.map((field) => (
              <TableRow key={field} className="border-border/30 align-top">
                <TableCell className="font-medium text-muted-foreground">
                  {fieldLabel(field)}
                </TableCell>
                <TableCell className="border-l border-l-border/40">
                  <RequirementCellContent
                    field={field}
                    tier={result.requirements.minimum}
                    hardwareMap={hardwareMap}
                  />
                </TableCell>
                <TableCell className="border-l border-l-border/40">
                  <RequirementCellContent
                    field={field}
                    tier={result.requirements.recommended}
                    hardwareMap={hardwareMap}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

export function hasOfferRequirements(requirements: OfferRequirements | null | undefined): boolean {
  if (!requirements) return false;

  return [requirements.windows, requirements.macos].some((result) => {
    if (!result?.requirements) return false;
    const minimum = result.requirements.minimum;
    const recommended = result.requirements.recommended;
    const keys = new Set([...Object.keys(minimum ?? {}), ...Object.keys(recommended ?? {})]);
    return [...keys].some(
      (key) => hasTierFieldValue(minimum, key) || hasTierFieldValue(recommended, key),
    );
  });
}

export function OfferRequirementsCard({ requirements }: { requirements: OfferRequirements }) {
  const platforms = useMemo(
    () =>
      [requirements.windows, requirements.macos].filter(
        (result): result is OfferRequirementsResult => {
          if (!result?.requirements) return false;
          return orderedFields(result).length > 0;
        },
      ),
    [requirements],
  );

  const hardwareIds = useMemo(() => extractOfferHardwareIds(requirements), [requirements]);

  const hardwareQueries = useQueries({
    queries: hardwareIds.map((hardwareId) => ({
      ...hardwareDetailQueryOptions(hardwareId),
      retry: false,
    })),
  });

  const hardwareMap = useMemo(() => {
    const map = new Map<string, HardwareEntry>();
    for (let i = 0; i < hardwareIds.length; i += 1) {
      const entry = hardwareQueries[i]?.data;
      if (entry) {
        map.set(hardwareIds[i], entry);
      }
    }
    return map;
  }, [hardwareIds, hardwareQueries]);

  if (platforms.length === 0) return null;

  return (
    <div className="flex flex-col gap-6">
      {platforms.map((result) => (
        <PlatformRequirements key={result.platform} result={result} hardwareMap={hardwareMap} />
      ))}
    </div>
  );
}
