import { useMemo } from "react";
import type { BlogContentSegment } from "@/lib/blog-content";
import type { BlogArticleGame } from "@/types/blog";
import {
  BlogClaimButtonEmbed,
  BlogOfferCardEmbed,
  BlogPriceCalloutEmbed,
  BlogRankingBadgeEmbed,
} from "./blog-embeds";

export function BlogArticleContent({
  segments,
  games,
}: {
  segments: BlogContentSegment[];
  games: BlogArticleGame[];
}) {
  const gamesByOfferId = useMemo(() => {
    const map = new Map<string, BlogArticleGame>();
    for (const game of games) {
      if (game.offerId && !map.has(game.offerId)) {
        map.set(game.offerId, game);
      }
    }
    return map;
  }, [games]);

  return (
    <div className="space-y-4">
      {segments.map((segment, index) => {
        switch (segment.type) {
          case "html":
            return (
              <div
                key={`html-${index}`}
                className="blog-prose"
                dangerouslySetInnerHTML={{ __html: segment.html }}
              />
            );
          case "offer-card":
            return (
              <BlogOfferCardEmbed
                key={`offer-${segment.offerId}-${index}`}
                offerId={segment.offerId}
                namespace={segment.namespace}
                fallbackGame={gamesByOfferId.get(segment.offerId)}
              />
            );
          case "claim-button":
            return (
              <BlogClaimButtonEmbed
                key={`claim-${segment.offerId}-${index}`}
                offerId={segment.offerId}
                deadline={segment.deadline}
                fallbackGame={gamesByOfferId.get(segment.offerId)}
              />
            );
          case "price-callout":
            return (
              <BlogPriceCalloutEmbed
                key={`price-${segment.offerId}-${index}`}
                offerId={segment.offerId}
                country={segment.country}
                price={segment.price}
                originalPrice={segment.originalPrice}
                discountPercent={segment.discountPercent}
                isHistoricalLow={segment.isHistoricalLow}
                endDate={segment.endDate}
                fallbackGame={gamesByOfferId.get(segment.offerId)}
              />
            );
          case "ranking-badge":
            return (
              <BlogRankingBadgeEmbed
                key={`ranking-${segment.offerId}-${segment.collectionId}-${index}`}
                offerId={segment.offerId}
                collectionId={segment.collectionId}
                position={segment.position}
                delta={segment.delta}
                fallbackGame={gamesByOfferId.get(segment.offerId)}
              />
            );
        }
      })}
    </div>
  );
}
