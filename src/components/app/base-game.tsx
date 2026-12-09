import { Link } from "@/components/app/localized-link";
import { useQuery } from "@tanstack/react-query";
import buildImageUrl from "@/lib/build-image-url";
import { httpClient } from "@/lib/http-client";
import { getImage } from "@/lib/getImage";
import { internalNamespaces } from "@/lib/internal-namespaces";
import { cn } from "@/lib/utils";
import type { SingleOffer } from "@/types/single-offer";

export const BaseGame: React.FC<{ offer: SingleOffer }> = ({ offer }) => {
  const shouldFetch =
    offer.offerType !== "BASE_GAME" && !internalNamespaces.includes(offer.namespace);
  const { data: game } = useQuery({
    queryKey: ["base-game", { namespace: offer.namespace }],
    queryFn: () => httpClient.v1Get<SingleOffer>(`/base-game/${offer.namespace}`).catch(() => null),
    enabled: shouldFetch,
  });

  if (!shouldFetch || !game) {
    return null;
  }

  const imageUrl =
    getImage(game.keyImages, ["DieselGameBox", "DieselGameBoxWide", "OfferImageWide"])?.url ||
    "https://cdn.egdata.app/placeholder-1080.webp";

  return (
    <Link
      className="group relative flex h-auto min-h-[72px] w-full items-center overflow-hidden rounded-xl border border-border/60 bg-muted py-3 shadow-sm"
      to="/{-$locale}/offers/$id"
      params={{ id: game.id }}
    >
      <span className="relative z-20 flex flex-col gap-0.5 px-5 font-bold text-foreground">
        <h6 className="text-xs text-foreground/80">Check the base game</h6>
        <h4 className="text-lg font-bold leading-snug">{game.title}</h4>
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
          alt={game.title}
          className="rounded-lg h-full w-full absolute object-cover z-10 opacity-40 group-hover:opacity-75 transition-opacity duration-500"
          loading="lazy"
        />
      </div>
    </Link>
  );
};
