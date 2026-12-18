import { useState } from "react";
import {
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Layers,
  Lock,
  PackageCheck,
  Puzzle,
} from "lucide-react";
import { Link } from "@/components/app/localized-link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import buildImageUrl from "@/lib/build-image-url";
import { getImage } from "@/lib/getImage";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { OfferDependencies, OfferDependencySummary } from "@/types/offer-dependencies";

const COLLAPSED_LIMIT = 6;
const PLACEHOLDER_IMAGE = "https://cdn.egdata.app/placeholder-1080.webp";

type GroupTone = "amber" | "sky" | "emerald" | "neutral";

const TONE_STYLES: Record<GroupTone, { iconWrap: string; countText: string }> = {
  amber: {
    iconWrap: "bg-amber-500/15 text-amber-400",
    countText: "text-amber-300",
  },
  sky: {
    iconWrap: "bg-sky-500/15 text-sky-400",
    countText: "text-sky-300",
  },
  emerald: {
    iconWrap: "bg-emerald-500/15 text-emerald-400",
    countText: "text-emerald-300",
  },
  neutral: {
    iconWrap: "bg-white/10 text-primary",
    countText: "text-muted-foreground",
  },
};

export function isInternalDependencyOffer(offer: OfferDependencySummary): boolean {
  const hasNoImages = !offer.keyImages || offer.keyImages.length === 0;
  const title = (offer.title ?? "").trim();
  const looksInternalTitle =
    /(?:dev|qa|test|staging|beta|internal)?audience$/i.test(title) ||
    /\b(?:dev|qa|staging)\s*audience\b/i.test(title) ||
    /\bstaging\b/i.test(title);
  return (offer.offerType === "OTHERS" && hasNoImages) || looksInternalTitle;
}

export function hasOfferDependencies(deps: OfferDependencies | null | undefined): boolean {
  if (!deps) return false;
  const all = [
    ...deps.prerequisites,
    ...deps.dependsOnDlcs,
    ...deps.supersededBy,
    ...deps.dependents,
    ...deps.supersedes,
  ];
  return all.some((offer) => !isInternalDependencyOffer(offer));
}

function formatOfferType(offerType: string | null): string | null {
  if (!offerType) return null;
  switch (offerType) {
    case "BASE_GAME":
      return "Base Game";
    case "DLC":
      return "DLC";
    case "ADD_ON":
      return "Add-On";
    case "EDITION":
      return "Edition";
    case "BUNDLE":
    case "DYNAMIC_BUNDLE":
      return "Bundle";
    case "DEMO":
      return "Demo";
    case "DIGITAL_EXTRA":
      return "Digital Extra";
    default:
      return offerType
        .toLowerCase()
        .split("_")
        .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ""))
        .join(" ");
  }
}

function DependencyOfferRow({
  offer,
  isInternal,
}: {
  offer: OfferDependencySummary;
  isInternal: boolean;
}) {
  const { t } = useTranslation();
  const imageUrl =
    getImage(offer.keyImages, [
      "OfferImageWide",
      "DieselGameBoxWide",
      "DieselGameBox",
      "OfferImageTall",
      "Thumbnail",
    ])?.url || PLACEHOLDER_IMAGE;
  const offerTypeLabel = formatOfferType(offer.offerType);

  return (
    <Link
      to="/{-$locale}/offers/$id"
      params={{ id: offer.id }}
      className={cn(
        "group flex items-center gap-3 rounded-lg p-2 -mx-2 transition-colors duration-150 hover:bg-white/[0.06]",
        isInternal && "opacity-70 hover:opacity-100",
      )}
    >
      <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-md bg-muted">
        <img
          src={buildImageUrl(imageUrl, 280)}
          alt={offer.title ?? offer.id}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-2">
          <span className="line-clamp-2 text-sm font-medium leading-snug text-foreground transition-colors group-hover:text-primary">
            {offer.title ?? offer.id}
          </span>
          <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground opacity-0 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary group-hover:opacity-100" />
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
          {offerTypeLabel && <span>{offerTypeLabel}</span>}
          {isInternal && (
            <span className="text-muted-foreground/80">
              · {t("offerDetail.dependencies.internalBadge")}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

interface DependencyGroupConfig {
  key: string;
  tone: GroupTone;
  icon: React.ReactNode;
  title: string;
  description: string;
  offers: OfferDependencySummary[];
}

function DependencyGroup({ group, isWide }: { group: DependencyGroupConfig; isWide: boolean }) {
  const { t } = useTranslation();
  const [expanded, setExpanded] = useState(false);

  if (group.offers.length === 0) return null;

  const tone = TONE_STYLES[group.tone];
  const canCollapse = group.offers.length > COLLAPSED_LIMIT;
  const visibleOffers =
    canCollapse && !expanded ? group.offers.slice(0, COLLAPSED_LIMIT) : group.offers;

  const gridClass = isWide
    ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
    : group.offers.length === 1
      ? "grid-cols-1"
      : "grid-cols-1 sm:grid-cols-2";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-md",
            tone.iconWrap,
          )}
        >
          {group.icon}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <h4 className="text-sm font-semibold text-foreground">{group.title}</h4>
            <span className={cn("text-xs font-medium tabular-nums", tone.countText)}>
              {group.offers.length}
            </span>
          </div>
          <p className="text-xs text-muted-foreground">{group.description}</p>
        </div>
      </div>

      <div className={cn("grid gap-x-6 gap-y-1.5", gridClass)}>
        {visibleOffers.map((offer) => (
          <DependencyOfferRow
            key={offer.id}
            offer={offer}
            isInternal={isInternalDependencyOffer(offer)}
          />
        ))}
      </div>

      {canCollapse && (
        <div className="flex justify-start">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setExpanded((prev) => !prev)}
            className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
          >
            {expanded ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" />
                <span>{t("offerDetail.dependencies.showLess")}</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" />
                <span>{t("offerDetail.dependencies.showAll", { count: group.offers.length })}</span>
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

export function OfferDependenciesCard({ dependencies }: { dependencies: OfferDependencies }) {
  const { t } = useTranslation();
  const [showInternal, setShowInternal] = useState(false);

  if (!hasOfferDependencies(dependencies)) {
    return null;
  }

  const rawGroups: DependencyGroupConfig[] = [
    {
      key: "prerequisites",
      tone: "amber",
      icon: <Lock className="h-4 w-4" />,
      title: t("offerDetail.dependencies.prerequisites.title"),
      description: t("offerDetail.dependencies.prerequisites.description"),
      offers: dependencies.prerequisites,
    },
    {
      key: "dependsOnDlcs",
      tone: "amber",
      icon: <Puzzle className="h-4 w-4" />,
      title: t("offerDetail.dependencies.dependsOnDlcs.title"),
      description: t("offerDetail.dependencies.dependsOnDlcs.description"),
      offers: dependencies.dependsOnDlcs,
    },
    {
      key: "supersededBy",
      tone: "sky",
      icon: <Layers className="h-4 w-4" />,
      title: t("offerDetail.dependencies.supersededBy.title"),
      description: t("offerDetail.dependencies.supersededBy.description"),
      offers: dependencies.supersededBy,
    },
    {
      key: "supersedes",
      tone: "emerald",
      icon: <PackageCheck className="h-4 w-4" />,
      title: t("offerDetail.dependencies.supersedes.title"),
      description: t("offerDetail.dependencies.supersedes.description"),
      offers: dependencies.supersedes,
    },
    {
      key: "dependents",
      tone: "neutral",
      icon: <Puzzle className="h-4 w-4" />,
      title: t("offerDetail.dependencies.dependents.title"),
      description: t("offerDetail.dependencies.dependents.description"),
      offers: dependencies.dependents,
    },
  ];

  const hiddenInternalCount = rawGroups.reduce(
    (sum, g) => sum + g.offers.filter(isInternalDependencyOffer).length,
    0,
  );

  const visibleGroups = rawGroups
    .map((group) => ({
      ...group,
      offers: showInternal
        ? group.offers
        : group.offers.filter((offer) => !isInternalDependencyOffer(offer)),
    }))
    .filter((group) => group.offers.length > 0);

  const compactGroups = visibleGroups.filter((g) => g.offers.length <= 2);
  const wideGroups = visibleGroups.filter((g) => g.offers.length > 2);

  const hasHeaderMeta =
    dependencies.partialItemPrerequisiteCheck ||
    dependencies.allowPurchaseForPartialOwned ||
    hiddenInternalCount > 0;

  return (
    <div className="flex flex-col gap-5">
      {hasHeaderMeta && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
          <div className="flex flex-wrap items-center gap-2">
            {dependencies.partialItemPrerequisiteCheck && (
              <Badge
                variant="secondary"
                title={t("offerDetail.dependencies.flags.partialPrerequisiteCheckTooltip")}
                className="text-[11px] font-normal text-muted-foreground"
              >
                {t("offerDetail.dependencies.flags.partialPrerequisiteCheck")}
              </Badge>
            )}
            {dependencies.allowPurchaseForPartialOwned && (
              <Badge
                variant="secondary"
                title={t("offerDetail.dependencies.flags.allowPartialOwnedTooltip")}
                className="text-[11px] font-normal text-muted-foreground"
              >
                {t("offerDetail.dependencies.flags.allowPartialOwned")}
              </Badge>
            )}
          </div>

          {hiddenInternalCount > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowInternal((prev) => !prev)}
              className="h-7 gap-1.5 px-2 text-xs text-muted-foreground hover:text-foreground"
            >
              {showInternal ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>{t("offerDetail.dependencies.hideInternal")}</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>
                    {t("offerDetail.dependencies.showInternal", { count: hiddenInternalCount })}
                  </span>
                </>
              )}
            </Button>
          )}
        </div>
      )}

      {compactGroups.length > 0 && (
        <div
          className={cn(
            "grid gap-6",
            compactGroups.length > 1 ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-1",
          )}
        >
          {compactGroups.map((group) => (
            <DependencyGroup key={group.key} group={group} isWide={false} />
          ))}
        </div>
      )}

      {wideGroups.map((group, idx) => (
        <div
          key={group.key}
          className={cn((compactGroups.length > 0 || idx > 0) && "border-t border-white/10 pt-5")}
        >
          <DependencyGroup group={group} isWide={true} />
        </div>
      ))}
    </div>
  );
}
