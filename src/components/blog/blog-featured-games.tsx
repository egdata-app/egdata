import { useQuery } from "@tanstack/react-query";
import { ArrowUpRightIcon, Gamepad2Icon } from "lucide-react";
import { Image } from "@/components/app/image";
import { Link } from "@/components/app/localized-link";
import { useLocale } from "@/hooks/use-locale";
import { getImage } from "@/lib/get-image";
import { useTranslation } from "@/lib/i18n";
import { offerOnlyQueryOptions } from "@/queries/offer";
import type { BlogArticleGame } from "@/types/blog";

function FeaturedGameRow({ game }: { game: BlogArticleGame }) {
  const { locale } = useLocale();
  const { data: offer } = useQuery(offerOnlyQueryOptions(game.offerId, locale));

  const coverUrl = offer
    ? getImage(offer.keyImages, [
        "Thumbnail",
        "OfferImageWide",
        "DieselStoreFrontWide",
        "DieselGameBoxWide",
        "OfferImageTall",
      ])?.url
    : undefined;

  return (
    <li>
      <Link
        to="/{-$locale}/offers/$id"
        params={{ id: game.offerId }}
        className="group flex items-center gap-3 rounded-lg border border-transparent p-2 transition-colors hover:border-white/10 hover:bg-background/60"
      >
        <div className="relative h-11 w-16 shrink-0 overflow-hidden rounded-md border border-white/10 bg-muted/40">
          {coverUrl ? (
            <Image
              src={coverUrl}
              alt={offer?.title ?? game.title}
              width={160}
              height={110}
              quality="low"
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground/60">
              <Gamepad2Icon className="h-4 w-4" aria-hidden="true" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
            {offer?.title ?? game.title}
          </p>
          {offer?.seller?.name ? (
            <p className="truncate text-xs text-muted-foreground">{offer.seller.name}</p>
          ) : (
            <p className="truncate font-mono text-[0.65rem] text-muted-foreground/80">
              {game.namespace}
            </p>
          )}
        </div>

        <ArrowUpRightIcon
          className="h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}

export function BlogFeaturedGames({ games }: { games: BlogArticleGame[] }) {
  const { t } = useTranslation();

  if (games.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="blog-featured-games-heading"
      className="rounded-xl border border-white/10 bg-card/70 p-4 backdrop-blur-sm"
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2
          id="blog-featured-games-heading"
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground"
        >
          <Gamepad2Icon className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>{t("blog.article.featuredGames")}</span>
        </h2>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {games.length}
        </span>
      </div>
      <ul className="space-y-1">
        {games.map((game) => (
          <FeaturedGameRow key={`${game.offerId}-${game.namespace}`} game={game} />
        ))}
      </ul>
    </section>
  );
}
