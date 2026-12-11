import { Link } from "@/components/app/localized-link";
import { useLocale } from "@/hooks/use-locale";
import { getImage } from "@/lib/getImage";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { offerOnlyQueryOptions } from "@/queries/offer";
import type { Franchise } from "@/types/franchise";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Layers } from "lucide-react";

export const FranchiseBanner = ({ franchise }: { franchise: Franchise }) => {
  const { locale } = useLocale();
  const { t } = useTranslation();

  // Try to find an offer with an image to show as background
  // we pick the first one that has a DieselStoreFrontWide or OfferImageWide
  const offerToFetchId = franchise.offers[0];

  const { data: offer } = useQuery({
    ...offerOnlyQueryOptions(offerToFetchId ?? "", locale),
    enabled: !!offerToFetchId,
  });

  const matchedImage = offer
    ? getImage(offer.keyImages, ["DieselStoreFrontWide", "OfferImageWide"])
    : null;
  const backgroundImage =
    matchedImage && matchedImage.type !== "placeholder" ? matchedImage.url : null;

  return (
    <Link
      to="/{-$locale}/franchises/$id"
      params={{ id: franchise._id }}
      className="group relative flex min-h-[76px] w-full items-center justify-between gap-4 overflow-hidden rounded-xl border border-border/60 bg-secondary/20 px-5 py-3.5 shadow-sm transition-colors duration-200 hover:border-primary/50"
    >
      {backgroundImage && (
        <div
          className="absolute -inset-8 z-0 bg-cover bg-center opacity-30 blur-2xl transition-transform duration-500 group-hover:scale-105"
          style={{ backgroundImage: `url(${backgroundImage})` }}
        />
      )}

      {/* Overlay to ensure text readability */}
      <div
        className={cn(
          "absolute inset-0 z-10 transition-colors duration-300",
          backgroundImage
            ? "bg-black/30 group-hover:bg-black/20"
            : "bg-black/20 group-hover:bg-black/10",
        )}
      />

      <div className="relative z-20 flex min-w-0 flex-col justify-center gap-0.5 text-left">
        <span className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold uppercase tracking-wider text-primary">
          <Layers className="size-3" />
          {t("franchises.banner.eyebrow")}
        </span>
        <span className="font-display truncate text-base font-bold text-foreground drop-shadow-md sm:text-lg">
          {t("franchises.banner.title", { name: franchise.name })}
        </span>
        {franchise.offers.length > 0 && (
          <span className="text-xs text-muted-foreground tabular-nums">
            {t("franchises.banner.offersCount", { count: franchise.offers.length })}
          </span>
        )}
      </div>

      <ChevronRight className="relative z-20 size-5 shrink-0 text-muted-foreground transition-[transform,color] duration-200 group-hover:translate-x-0.5 group-hover:text-foreground" />
    </Link>
  );
};
