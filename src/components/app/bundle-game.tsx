import { Link } from "@/components/app/localized-link";
import { useQuery } from "@tanstack/react-query";
import { useCountry } from "@/hooks/use-country";
import buildImageUrl from "@/lib/build-image-url";
import { getImage } from "@/lib/getImage";
import { httpClient } from "@/lib/http-client";
import { internalNamespaces } from "@/lib/internal-namespaces";
import { cn } from "@/lib/utils";
import type { SingleOffer } from "@/types/single-offer";

export const OfferInBundle: React.FC<{ offer: SingleOffer }> = ({ offer }) => {
  const { country } = useCountry();
  const shouldFetch =
    offer.offerType !== "BUNDLE" &&
    offer.offerType !== "DYNAMIC_BUNDLE" &&
    !internalNamespaces.includes(offer.namespace);
  const { data: bundles } = useQuery({
    queryKey: [
      "in-bundles",
      {
        id: offer.id,
        country,
      },
    ],
    queryFn: () =>
      httpClient.v1Get<SingleOffer[]>(`/offers/${offer.id}/in-bundle`, {
        params: {
          country,
        },
      }),
    enabled: shouldFetch,
  });

  if (!shouldFetch || !bundles || bundles?.length === 0) {
    return null;
  }

  const bundle = bundles[0];

  const imageUrl =
    getImage(bundle.keyImages, ["DieselGameBox", "DieselGameBoxWide", "OfferImageWide"])?.url ||
    "https://cdn.egdata.app/placeholder-1080.webp";

  return (
    <Link
      className="group relative flex h-auto min-h-[72px] w-full items-center overflow-hidden rounded-xl border border-border/60 bg-muted py-3 shadow-sm"
      to="/{-$locale}/offers/$id"
      params={{ id: bundle.id }}
    >
      <span className="relative z-20 flex flex-col gap-0.5 px-5 font-bold text-foreground">
        <h6 className="text-xs text-foreground/80">This offer is part of</h6>
        <h4 className="text-lg font-bold leading-snug">{bundle.title}</h4>
      </span>
      <span
        className={cn(
          "absolute inset-0 z-[11]",
          "from-gray-700/20 to-gray-700/20 backdrop-blur-sm",
          "group-hover:backdrop-blur-none transition-all duration-700",
          "bg-gradient-to-r group-hover:from-gray-700/30 group-hover:from-40% group-hover:to-transparent",
        )}
      />
      <div className="absolute inset-0">
        <img
          style={{
            objectFit: "cover",
          }}
          src={buildImageUrl(imageUrl, 500)}
          alt={bundle.title}
          className="rounded-lg h-full w-full absolute object-cover z-10 opacity-40 group-hover:opacity-75 transition-opacity duration-500"
          loading="lazy"
        />
      </div>
    </Link>
  );
};
