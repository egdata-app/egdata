import type { ReactNode } from "react";
import {
  CloudSaveStoreIcon,
  CloudSyncIcon,
  DrmShieldIcon,
  EngineChipIcon,
  ExternalArrowIcon,
  GeForceNowOsIcon,
  InputControllerIcon,
  NetworkGlobeIcon,
  NvidiaIcon,
  PcGamingWikiIcon,
  ProtonDbIcon,
  SpecCheckIcon,
  SpecCrossIcon,
  SpecHackableIcon,
  SpecLimitedIcon,
  SteamDeckIcon,
  SteamDeckStatusBadgeIcon,
  VideoDisplayIcon,
} from "@/components/icons/compatibility";
import { Badge } from "@/components/ui/badge";
import {
  cleanPcGamingWikiList,
  extractPcGamingWikiCloudSaveItems,
  extractPcGamingWikiInputItems,
  extractPcGamingWikiNetworkItems,
  extractPcGamingWikiVideoItems,
  formatGeForceNowOsTypes,
  getGeForceNowUrl,
  getProtonDbUrl,
  getSteamStoreUrl,
  hasGeForceNowSignal,
  hasPcGamingWikiData,
  hasProtonDbSignal,
  hasSteamDeckSignal,
  normalizeProtonDbTier,
  normalizeSteamDeckCategory,
  type NormalizedPcGamingWikiValue,
  type PcGamingWikiSpecItem,
  type ProtonDbTier,
  type SteamDeckCategory,
} from "@/lib/compatibility";
import { useTranslation } from "@/lib/paraglide-react";
import { cn } from "@/lib/utils";
import type { OfferCompatibility, OfferPcGamingWiki } from "@/types/compatibility";

interface MilestoneTone {
  bar: string;
  dot: string;
  activeRing: string;
  activeText: string;
  iconBox: string;
}

const PROTONDB_TONES: Record<ProtonDbTier, MilestoneTone> = {
  borked: {
    bar: "bg-red-500/80",
    dot: "bg-red-400",
    activeRing: "ring-red-400/25",
    activeText: "text-red-300",
    iconBox: "border-red-500/25 bg-red-500/10 text-red-300",
  },
  bronze: {
    bar: "bg-orange-500/80",
    dot: "bg-orange-400",
    activeRing: "ring-orange-400/25",
    activeText: "text-orange-300",
    iconBox: "border-orange-500/25 bg-orange-600/10 text-orange-300",
  },
  silver: {
    bar: "bg-zinc-400/80",
    dot: "bg-zinc-300",
    activeRing: "ring-zinc-300/25",
    activeText: "text-zinc-200",
    iconBox: "border-zinc-400/25 bg-zinc-400/10 text-zinc-200",
  },
  gold: {
    bar: "bg-amber-400/85",
    dot: "bg-amber-400",
    activeRing: "ring-amber-400/25",
    activeText: "text-amber-300",
    iconBox: "border-amber-400/25 bg-amber-500/10 text-amber-300",
  },
  platinum: {
    bar: "bg-slate-200/85",
    dot: "bg-slate-100",
    activeRing: "ring-slate-200/25",
    activeText: "text-slate-100",
    iconBox: "border-slate-200/30 bg-slate-200/10 text-slate-100",
  },
  native: {
    bar: "bg-emerald-400/85",
    dot: "bg-emerald-400",
    activeRing: "ring-emerald-400/25",
    activeText: "text-emerald-300",
    iconBox: "border-emerald-400/25 bg-emerald-500/10 text-emerald-300",
  },
};

const STEAM_DECK_TONES: Record<SteamDeckCategory, MilestoneTone> = {
  unsupported: {
    bar: "bg-red-500/80",
    dot: "bg-red-400",
    activeRing: "ring-red-400/25",
    activeText: "text-red-300",
    iconBox: "border-red-500/25 bg-red-500/10 text-red-300",
  },
  playable: {
    bar: "bg-amber-400/85",
    dot: "bg-amber-400",
    activeRing: "ring-amber-400/25",
    activeText: "text-amber-300",
    iconBox: "border-amber-400/25 bg-amber-500/10 text-amber-300",
  },
  verified: {
    bar: "bg-emerald-400/85",
    dot: "bg-emerald-400",
    activeRing: "ring-emerald-400/25",
    activeText: "text-emerald-300",
    iconBox: "border-emerald-400/25 bg-emerald-500/10 text-emerald-300",
  },
};

const PROTONDB_STANDARD_STEPS: ProtonDbTier[] = ["borked", "bronze", "silver", "gold", "platinum"];

const PROTONDB_NATIVE_STEPS: ProtonDbTier[] = [
  "borked",
  "bronze",
  "silver",
  "gold",
  "platinum",
  "native",
];

const STEAM_DECK_STEPS: SteamDeckCategory[] = ["unsupported", "playable", "verified"];

function CompatibilityMilestoneTrack<T extends string>({
  steps,
  activeStep,
  tone,
  getLabel,
  renderActiveNode,
}: {
  steps: readonly T[];
  activeStep: T;
  tone: MilestoneTone;
  getLabel: (step: T) => string;
  renderActiveNode?: (step: T) => ReactNode;
}) {
  const activeIndex = Math.max(0, steps.indexOf(activeStep));
  const fillPercent = steps.length > 1 ? (activeIndex / (steps.length - 1)) * 100 : 100;

  return (
    <div className="flex flex-col gap-2.5 pt-1">
      <div className="relative flex items-center justify-between px-2">
        <div className="absolute inset-x-2 top-1/2 h-1 -translate-y-1/2 rounded-full bg-white/10" />
        <div
          className={cn(
            "absolute left-2 top-1/2 h-1 -translate-y-1/2 rounded-full transition-[width] duration-300",
            tone.bar,
          )}
          style={{ width: `calc((100% - 1rem) * ${fillPercent / 100})` }}
        />

        {steps.map((step, index) => {
          const isActive = index === activeIndex;
          const isReached = index <= activeIndex;

          return (
            <div key={step} className="relative z-10 flex items-center justify-center">
              {isActive && renderActiveNode ? (
                <span
                  className={cn(
                    "inline-flex size-5 items-center justify-center rounded-full bg-card ring-4",
                    tone.activeRing,
                    tone.activeText,
                  )}
                >
                  {renderActiveNode(step)}
                </span>
              ) : (
                <span
                  className={cn(
                    "block rounded-full transition-all",
                    isActive
                      ? cn("size-3.5 ring-4", tone.dot, tone.activeRing)
                      : isReached
                        ? cn("size-2.5", tone.dot)
                        : "size-2 bg-white/20",
                  )}
                />
              )}
            </div>
          );
        })}
      </div>

      <div
        className="grid gap-1"
        style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}
      >
        {steps.map((step, index) => {
          const isActive = index === activeIndex;
          const alignClass =
            index === 0 ? "text-left" : index === steps.length - 1 ? "text-right" : "text-center";

          return (
            <span
              key={step}
              className={cn(
                "truncate text-[11px] leading-tight transition-colors",
                alignClass,
                isActive ? cn("font-semibold", tone.activeText) : "text-muted-foreground/60",
              )}
            >
              {getLabel(step)}
            </span>
          );
        })}
      </div>
    </div>
  );
}

export function OfferCompatibilityCard({ compatibility }: { compatibility: OfferCompatibility }) {
  const { t } = useTranslation();

  const gfn = hasGeForceNowSignal(compatibility.geforceNow) ? compatibility.geforceNow : null;
  const protondb = hasProtonDbSignal(compatibility.protondb) ? compatibility.protondb : null;
  const steamDeck = hasSteamDeckSignal(compatibility.steamDeck) ? compatibility.steamDeck : null;

  const protonTier = protondb ? normalizeProtonDbTier(protondb.tier) : null;
  const protonTrendingTier = protondb ? normalizeProtonDbTier(protondb.trendingTier) : null;
  const steamDeckCategory = steamDeck ? normalizeSteamDeckCategory(steamDeck) : null;

  const visibleCount =
    Number(Boolean(gfn)) + Number(Boolean(protonTier)) + Number(Boolean(steamDeckCategory));
  if (visibleCount === 0) return null;

  const gfnOsTypes = gfn ? formatGeForceNowOsTypes(gfn.osTypes) : [];
  const gfnUrl = gfn ? getGeForceNowUrl(gfn) : null;
  const protonUrl = getProtonDbUrl(compatibility.steamAppId);
  const steamUrl = getSteamStoreUrl(compatibility.steamAppId);

  const protonSteps = protonTier === "native" ? PROTONDB_NATIVE_STEPS : PROTONDB_STANDARD_STEPS;

  const itemSpacingClass = cn(
    "flex flex-col justify-between gap-4",
    visibleCount === 2 && "py-5 first:pt-0 last:pb-0 md:py-0 md:px-6 md:first:pl-0 md:last:pr-0",
    visibleCount >= 3 && "py-5 first:pt-0 last:pb-0 lg:py-0 lg:px-6 lg:first:pl-0 lg:last:pr-0",
  );

  return (
    <div
      className={cn(
        "grid grid-cols-1 divide-y divide-white/10",
        visibleCount === 2 && "md:grid-cols-2 md:divide-x md:divide-y-0",
        visibleCount >= 3 && "lg:grid-cols-3 lg:divide-x lg:divide-y-0",
      )}
    >
      {gfn && (
        <div className={itemSpacingClass}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="inline-flex size-8 items-center justify-center rounded-lg border border-lime-400/25 bg-lime-500/10 text-lime-300">
                <NvidiaIcon className="size-4" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-foreground">
                  {t("offerDetail.compatibility.geforceNow.title")}
                </span>
                <span className="text-xs font-medium text-lime-300">
                  {t("offerDetail.compatibility.geforceNow.available")}
                </span>
              </div>
            </div>
            {gfnUrl && (
              <a
                href={gfnUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-lime-300"
              >
                <span>{t("offerDetail.compatibility.geforceNow.openLink")}</span>
                <ExternalArrowIcon />
              </a>
            )}
          </div>

          {gfnOsTypes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {gfnOsTypes.map((os) => (
                <span
                  key={os}
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-background/50 px-2.5 py-1 text-xs font-medium text-muted-foreground"
                >
                  <GeForceNowOsIcon osLabel={os} />
                  <span>{os}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {protondb && protonTier && (
        <div className={itemSpacingClass}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-lg border",
                  PROTONDB_TONES[protonTier].iconBox,
                )}
              >
                <ProtonDbIcon className="size-4" />
              </span>
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-foreground">
                  {t("offerDetail.compatibility.protondb.title")}
                </span>
                <div className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground tabular-nums">
                  {typeof protondb.total === "number" && protondb.total > 0 && (
                    <span>
                      {t("offerDetail.compatibility.protondb.reports", { count: protondb.total })}
                    </span>
                  )}
                  {protonTrendingTier && protonTrendingTier !== protonTier && (
                    <span>
                      {t("offerDetail.compatibility.protondb.trending")}:{" "}
                      <span className="font-medium text-foreground">
                        {t(`offerDetail.compatibility.protondb.tiers.${protonTrendingTier}`)}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>
            {protonUrl && (
              <a
                href={protonUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                <span>{t("offerDetail.compatibility.protondb.openLink")}</span>
                <ExternalArrowIcon />
              </a>
            )}
          </div>

          <CompatibilityMilestoneTrack
            steps={protonSteps}
            activeStep={protonTier}
            tone={PROTONDB_TONES[protonTier]}
            getLabel={(tier) => t(`offerDetail.compatibility.protondb.tiers.${tier}`)}
          />
        </div>
      )}

      {steamDeck && steamDeckCategory && (
        <div className={itemSpacingClass}>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-lg border",
                  STEAM_DECK_TONES[steamDeckCategory].iconBox,
                )}
              >
                <SteamDeckIcon className="size-4" />
              </span>
              <span className="text-sm font-semibold text-foreground">
                {t("offerDetail.compatibility.steamDeck.title")}
              </span>
            </div>
            {steamUrl && (
              <a
                href={steamUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                <span>{t("offerDetail.compatibility.steamDeck.openLink")}</span>
                <ExternalArrowIcon />
              </a>
            )}
          </div>

          <CompatibilityMilestoneTrack
            steps={STEAM_DECK_STEPS}
            activeStep={steamDeckCategory}
            tone={STEAM_DECK_TONES[steamDeckCategory]}
            getLabel={(category) => t(`offerDetail.compatibility.steamDeck.categories.${category}`)}
            renderActiveNode={(category) => (
              <SteamDeckStatusBadgeIcon category={category} className="size-4" />
            )}
          />
        </div>
      )}
    </div>
  );
}

function PcGamingWikiSpecPill({
  label,
  value,
  leadingIcon,
}: {
  label: string;
  value: NormalizedPcGamingWikiValue;
  leadingIcon?: ReactNode;
}) {
  const { t } = useTranslation();

  switch (value.status) {
    case "supported":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-400/20 bg-emerald-500/10 px-2.5 py-1 text-xs font-medium text-emerald-200">
          {leadingIcon}
          <SpecCheckIcon className="text-emerald-400" />
          <span>{label}</span>
        </span>
      );
    case "unsupported":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-background/40 px-2.5 py-1 text-xs font-medium text-muted-foreground">
          {leadingIcon}
          <SpecCrossIcon className="text-red-400/80" />
          <span>{label}</span>
        </span>
      );
    case "limited":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/25 bg-amber-500/10 px-2.5 py-1 text-xs font-medium text-amber-200">
          {leadingIcon}
          <SpecLimitedIcon className="text-amber-400" />
          <span>{label}</span>
          <span className="text-[11px] text-amber-300/80">
            ({t("offerDetail.compatibility.pcgamingwiki.statuses.limited")})
          </span>
        </span>
      );
    case "hackable":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/25 bg-sky-500/10 px-2.5 py-1 text-xs font-medium text-sky-200">
          {leadingIcon}
          <SpecHackableIcon className="text-sky-400" />
          <span>{label}</span>
          <span className="text-[11px] text-sky-300/80">
            ({t("offerDetail.compatibility.pcgamingwiki.statuses.hackable")})
          </span>
        </span>
      );
    case "value":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-background/60 px-2.5 py-1 text-xs font-medium text-foreground">
          {leadingIcon}
          <span className="text-muted-foreground">{label}:</span>
          <span className="tabular-nums">{value.displayValue ?? value.raw}</span>
        </span>
      );
  }
}

function PcGamingWikiSpecGroup({
  title,
  icon,
  items,
  labelPrefix,
}: {
  title: string;
  icon: ReactNode;
  items: PcGamingWikiSpecItem[];
  labelPrefix: string;
}) {
  const { t } = useTranslation();

  if (items.length === 0) return null;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
        {icon}
        <span>{title}</span>
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => (
          <PcGamingWikiSpecPill
            key={item.key}
            label={t(`${labelPrefix}.${item.key}`)}
            value={item.value}
          />
        ))}
      </div>
    </div>
  );
}

export function OfferPcGamingWikiCard({ pcgamingwiki }: { pcgamingwiki: OfferPcGamingWiki }) {
  const { t } = useTranslation();

  if (!hasPcGamingWikiData(pcgamingwiki)) return null;

  const drm = cleanPcGamingWikiList(pcgamingwiki.drm);
  const engines = cleanPcGamingWikiList(pcgamingwiki.engines);
  const cloudSaves = extractPcGamingWikiCloudSaveItems(pcgamingwiki.cloudSaves);
  const videoItems = extractPcGamingWikiVideoItems(pcgamingwiki.video);
  const inputItems = extractPcGamingWikiInputItems(pcgamingwiki.input);
  const networkItems = extractPcGamingWikiNetworkItems(pcgamingwiki.network);

  const hasMetadata = drm.length > 0 || engines.length > 0 || cloudSaves.length > 0;
  const hasSpecGroups = videoItems.length > 0 || inputItems.length > 0 || networkItems.length > 0;

  return (
    <div className="flex flex-col gap-5">
      {hasMetadata && (
        <div
          className={cn(
            "flex flex-wrap gap-x-8 gap-y-4",
            hasSpecGroups && "border-b border-white/10 pb-5",
          )}
        >
          {drm.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <DrmShieldIcon />
                {t("offerDetail.compatibility.pcgamingwiki.drm")}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {drm.map((entry) => (
                  <Badge
                    key={entry}
                    variant="secondary"
                    className="border border-white/10 bg-background/50 text-xs text-foreground"
                  >
                    {entry}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {engines.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <EngineChipIcon />
                {t("offerDetail.compatibility.pcgamingwiki.engine")}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {engines.map((entry) => (
                  <Badge
                    key={entry}
                    variant="secondary"
                    className="border border-white/10 bg-background/50 text-xs text-foreground"
                  >
                    {entry}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {cloudSaves.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <CloudSyncIcon />
                {t("offerDetail.compatibility.pcgamingwiki.cloudSaves")}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {cloudSaves.map((item) => (
                  <PcGamingWikiSpecPill
                    key={item.key}
                    label={t(`offerDetail.compatibility.pcgamingwiki.cloudSaveFields.${item.key}`)}
                    value={item.value}
                    leadingIcon={<CloudSaveStoreIcon storeKey={item.key} />}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {hasSpecGroups && (
        <div className="flex flex-col gap-5">
          <PcGamingWikiSpecGroup
            title={t("offerDetail.compatibility.pcgamingwiki.sections.video")}
            icon={<VideoDisplayIcon className="text-primary/80" />}
            items={videoItems}
            labelPrefix="offerDetail.compatibility.pcgamingwiki.video"
          />
          <PcGamingWikiSpecGroup
            title={t("offerDetail.compatibility.pcgamingwiki.sections.input")}
            icon={<InputControllerIcon className="text-primary/80" />}
            items={inputItems}
            labelPrefix="offerDetail.compatibility.pcgamingwiki.input"
          />
          <PcGamingWikiSpecGroup
            title={t("offerDetail.compatibility.pcgamingwiki.sections.network")}
            icon={<NetworkGlobeIcon className="text-primary/80" />}
            items={networkItems}
            labelPrefix="offerDetail.compatibility.pcgamingwiki.network"
          />
        </div>
      )}

      {pcgamingwiki.pageUrl && (
        <div className="flex items-center justify-end border-t border-white/10 pt-3">
          <a
            href={pcgamingwiki.pageUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            <PcGamingWikiIcon className="size-3.5 text-sky-400" />
            <span>{t("offerDetail.compatibility.pcgamingwiki.attribution")}</span>
            <ExternalArrowIcon />
          </a>
        </div>
      )}
    </div>
  );
}
