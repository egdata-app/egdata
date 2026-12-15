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

const PROTONDB_TIER_STYLES: Record<ProtonDbTier, string> = {
  native: "border-emerald-400/30 bg-emerald-500/15 text-emerald-300",
  platinum: "border-slate-200/40 bg-slate-200/15 text-slate-100",
  gold: "border-amber-400/35 bg-amber-500/15 text-amber-300",
  silver: "border-zinc-400/35 bg-zinc-400/15 text-zinc-200",
  bronze: "border-orange-500/35 bg-orange-600/15 text-orange-300",
  borked: "border-red-500/35 bg-red-500/15 text-red-300",
};

const STEAM_DECK_CATEGORY_STYLES: Record<SteamDeckCategory, string> = {
  verified: "border-emerald-400/30 bg-emerald-500/15 text-emerald-300",
  playable: "border-amber-400/30 bg-amber-500/15 text-amber-300",
  unsupported: "border-red-500/30 bg-red-500/15 text-red-300",
};

const PROTONDB_ICON_STYLES: Record<ProtonDbTier, string> = {
  native: "border-emerald-400/25 bg-emerald-500/10 text-emerald-300",
  platinum: "border-slate-200/30 bg-slate-200/10 text-slate-100",
  gold: "border-amber-400/25 bg-amber-500/10 text-amber-300",
  silver: "border-zinc-400/25 bg-zinc-400/10 text-zinc-200",
  bronze: "border-orange-500/25 bg-orange-600/10 text-orange-300",
  borked: "border-red-500/25 bg-red-500/10 text-red-300",
};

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

  return (
    <div
      className={cn(
        "grid gap-4 grid-cols-1",
        visibleCount === 2 && "sm:grid-cols-2",
        visibleCount >= 3 && "sm:grid-cols-2 lg:grid-cols-3",
      )}
    >
      {gfn && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-background/50 p-4 transition-colors hover:border-lime-400/30">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-8 items-center justify-center rounded-lg border border-lime-400/25 bg-lime-500/10 text-lime-300">
                  <NvidiaIcon className="size-4" />
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {t("offerDetail.compatibility.geforceNow.title")}
                </span>
              </div>
              <Badge
                variant="outline"
                className="border-lime-400/30 bg-lime-500/15 text-xs font-semibold text-lime-300"
              >
                {t("offerDetail.compatibility.geforceNow.available")}
              </Badge>
            </div>
            {gfnOsTypes.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {gfnOsTypes.map((os) => (
                  <span
                    key={os}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-card/70 px-2 py-0.5 text-[11px] font-medium text-muted-foreground"
                  >
                    <GeForceNowOsIcon osLabel={os} />
                    <span>{os}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
          {gfnUrl && (
            <a
              href={gfnUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-lime-300"
            >
              <span>{t("offerDetail.compatibility.geforceNow.openLink")}</span>
              <ExternalArrowIcon />
            </a>
          )}
        </div>
      )}

      {protondb && protonTier && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-background/50 p-4 transition-colors hover:border-white/20">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={cn(
                    "inline-flex size-8 items-center justify-center rounded-lg border",
                    PROTONDB_ICON_STYLES[protonTier],
                  )}
                >
                  <ProtonDbIcon className="size-4" />
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {t("offerDetail.compatibility.protondb.title")}
                </span>
              </div>
              <Badge
                variant="outline"
                className={cn("text-xs font-semibold capitalize", PROTONDB_TIER_STYLES[protonTier])}
              >
                {t(`offerDetail.compatibility.protondb.tiers.${protonTier}`)}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground tabular-nums">
              {typeof protondb.total === "number" && protondb.total > 0 && (
                <span>
                  {t("offerDetail.compatibility.protondb.reports", { count: protondb.total })}
                </span>
              )}
              {protonTrendingTier && protonTrendingTier !== protonTier && (
                <span className="inline-flex items-center gap-1">
                  <span>{t("offerDetail.compatibility.protondb.trending")}:</span>
                  <span className="font-medium text-foreground">
                    {t(`offerDetail.compatibility.protondb.tiers.${protonTrendingTier}`)}
                  </span>
                </span>
              )}
            </div>
          </div>
          {protonUrl && (
            <a
              href={protonUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              <span>{t("offerDetail.compatibility.protondb.openLink")}</span>
              <ExternalArrowIcon />
            </a>
          )}
        </div>
      )}

      {steamDeck && steamDeckCategory && (
        <div className="flex flex-col justify-between gap-3 rounded-xl border border-white/10 bg-background/50 p-4 transition-colors hover:border-white/20">
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex size-8 items-center justify-center rounded-lg border border-sky-400/25 bg-sky-500/10 text-sky-300">
                  <SteamDeckIcon className="size-4" />
                </span>
                <span className="text-sm font-semibold text-foreground">
                  {t("offerDetail.compatibility.steamDeck.title")}
                </span>
              </div>
              <Badge
                variant="outline"
                className={cn(
                  "inline-flex items-center gap-1 text-xs font-semibold",
                  STEAM_DECK_CATEGORY_STYLES[steamDeckCategory],
                )}
              >
                <SteamDeckStatusBadgeIcon category={steamDeckCategory} />
                <span>
                  {t(`offerDetail.compatibility.steamDeck.categories.${steamDeckCategory}`)}
                </span>
              </Badge>
            </div>
          </div>
          {steamUrl && (
            <a
              href={steamUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-fit items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              <span>{t("offerDetail.compatibility.steamDeck.openLink")}</span>
              <ExternalArrowIcon />
            </a>
          )}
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

  return (
    <div className="flex flex-col gap-5">
      {hasMetadata && (
        <div className="flex flex-wrap gap-6 rounded-xl border border-white/10 bg-background/40 p-4">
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
                    className="border border-white/10 bg-card/80 text-xs text-foreground"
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
                    className="border border-white/10 bg-card/80 text-xs text-foreground"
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
