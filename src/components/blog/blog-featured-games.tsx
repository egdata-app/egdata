import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useQuery } from "@tanstack/react-query";
import { Image } from "@/components/app/image";
import { Link } from "@/components/app/localized-link";
import { useCountry } from "@/hooks/use-country";
import { useLocale } from "@/hooks/use-locale";
import { calculatePrice } from "@/lib/calculate-price";
import { getEffectivePrice } from "@/lib/effective-price";
import { getImage } from "@/lib/get-image";
import { useTranslation } from "@/lib/i18n";
import { isPlaceholderPrice, isPlaceholderPriceAmount } from "@/lib/placeholder-price";
import { cn } from "@/lib/utils";
import { offerOnlyQueryOptions, offerPriceStatsQueryOptions } from "@/queries/offer";
import type { BlogArticleGame } from "@/types/blog";
import { CatalogOfferGlyph } from "./blog-icons";

function formatCompactPrice(amount: number, currency: string, locale?: string): string {
  try {
    return new Intl.NumberFormat(locale || "en-US", {
      style: "currency",
      currency: currency || "USD",
    }).format(calculatePrice(amount, currency));
  } catch {
    return `${calculatePrice(amount, currency).toFixed(2)} ${currency}`;
  }
}

function FeaturedGameRow({ game }: { game: BlogArticleGame }) {
  const { t } = useTranslation();
  const { locale } = useLocale();
  const { country } = useCountry();
  const { data: offer } = useQuery(offerOnlyQueryOptions(game.offerId, locale));
  const { data: priceStats } = useQuery(offerPriceStatsQueryOptions(game.offerId, country));

  const coverUrl = offer
    ? getImage(offer.keyImages, [
        "Thumbnail",
        "OfferImageWide",
        "DieselStoreFrontWide",
        "DieselGameBoxWide",
        "OfferImageTall",
      ])?.url
    : undefined;

  const effectivePrice = getEffectivePrice(priceStats?.current);
  const hasPlaceholderPrice = isPlaceholderPrice(offer, effectivePrice);
  const isPendingPlaceholderCheck = offer === undefined && isPlaceholderPriceAmount(effectivePrice);
  const currentPrice =
    hasPlaceholderPrice || isPendingPlaceholderCheck ? undefined : effectivePrice?.price;
  const isFree = currentPrice?.discountPrice === 0;
  const hasDiscount =
    currentPrice &&
    currentPrice.originalPrice > 0 &&
    currentPrice.discountPrice < currentPrice.originalPrice;
  const discountPct = hasDiscount
    ? Math.round(
        ((currentPrice.originalPrice - currentPrice.discountPrice) / currentPrice.originalPrice) *
          100,
      )
    : 0;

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
              style={{ height: "100%", aspectRatio: "auto" }}
              className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-muted-foreground/60">
              <CatalogOfferGlyph className="h-4 w-4" />
            </div>
          )}
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
            {offer?.title ?? game.title}
          </p>
          <div className="mt-0.5 flex items-center gap-1.5 tabular-nums">
            {hasPlaceholderPrice ? (
              <span className="text-xs font-medium text-muted-foreground">
                {t("components.offerCard.comingSoon")}
              </span>
            ) : currentPrice ? (
              <>
                {hasDiscount && (
                  <span className="rounded bg-primary/20 px-1 py-px text-[0.625rem] font-bold text-primary">
                    -{discountPct}%
                  </span>
                )}
                {isFree ? (
                  <span className="text-xs font-semibold text-emerald-300">{t("common.free")}</span>
                ) : (
                  <span className="text-xs font-medium text-muted-foreground">
                    {formatCompactPrice(
                      currentPrice.discountPrice,
                      currentPrice.currencyCode,
                      locale,
                    )}
                  </span>
                )}
              </>
            ) : offer?.seller?.name ? (
              <p className="truncate text-xs text-muted-foreground">{offer.seller.name}</p>
            ) : (
              <p className="truncate font-mono text-[0.65rem] text-muted-foreground/80">
                {game.namespace}
              </p>
            )}
          </div>
        </div>

        <HugeiconsIcon
          icon={ArrowUpRight01Icon}
          size={15}
          strokeWidth={1.8}
          className="shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
          aria-hidden="true"
        />
      </Link>
    </li>
  );
}

export function BlogFeaturedGames({
  games,
  className,
}: {
  games: BlogArticleGame[];
  className?: string;
}) {
  const { t } = useTranslation();

  if (games.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="blog-featured-games-heading"
      className={cn(
        "flex min-h-0 flex-col rounded-xl border border-white/10 bg-card/75 p-4 backdrop-blur-sm",
        className,
      )}
    >
      <div className="mb-3 flex shrink-0 items-center justify-between gap-2">
        <h2
          id="blog-featured-games-heading"
          className="flex items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground"
        >
          <span className="h-3 w-0.5 rounded-full bg-primary" aria-hidden="true" />
          <span>{t("blog.article.featuredGames")}</span>
        </h2>
        <span className="text-xs font-medium text-muted-foreground tabular-nums">
          {games.length}
        </span>
      </div>
      <ul className="min-h-0 space-y-1 overflow-y-auto pr-1 [color-scheme:dark] [scrollbar-width:thin] [scrollbar-color:var(--color-border)_transparent]">
        {games.map((game) => (
          <FeaturedGameRow key={`${game.offerId}-${game.namespace}`} game={game} />
        ))}
      </ul>
    </section>
  );
}
