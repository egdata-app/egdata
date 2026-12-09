import { Link } from "@/components/app/localized-link";
import type { Franchise } from "@/types/franchise";
import { useQuery } from "@tanstack/react-query";
import { offerOnlyQueryOptions } from "@/queries/offer";
import { getImage } from "@/lib/getImage";
import { useLocale } from "@/hooks/use-locale";
import { cn } from "@/lib/utils";

export const FranchiseBanner = ({ franchise }: { franchise: Franchise }) => {
  const { locale } = useLocale();

  // Try to find an offer with an image to show as background
  // we pick the first one that has a DieselStoreFrontWide or OfferImageWide
  const offerToFetchId = franchise.offers[0];

  const { data: offer } = useQuery({
    ...offerOnlyQueryOptions(offerToFetchId ?? "", locale),
    enabled: !!offerToFetchId,
  });

  const backgroundImage = offer
    ? getImage(offer.keyImages, ["DieselStoreFrontWide", "OfferImageWide"])?.url
    : null;

  return (
    <Link
      to="/{-$locale}/franchises/$id"
      params={{ id: franchise._id }}
      className="group relative flex min-h-[72px] w-full items-center overflow-hidden rounded-xl border border-border/60 bg-secondary/20 shadow-sm"
    >
      {backgroundImage && (
        <div
          className="absolute -inset-8 z-0 bg-cover bg-center transition-transform duration-500 group-hover:scale-105 blur-2xl opacity-30"
          style={{ backgroundImage: `url(${backgroundImage})` }}
        />
      )}

      {/* Overlay to ensure text readability */}
      <div
        className={cn(
          "absolute inset-0 z-10 transition-colors duration-300",
          backgroundImage
            ? "bg-black/20 group-hover:bg-black/10"
            : "bg-black/20 group-hover:bg-black/10",
        )}
      />

      <div className="relative z-20 flex flex-col justify-center px-5 py-3">
        <span className="text-lg font-bold text-left text-foreground drop-shadow-md">
          Check the {franchise.name} Franchise
        </span>
      </div>
    </Link>
  );
};
