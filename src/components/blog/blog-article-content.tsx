import { useMemo } from "react";
import { groupBlogContentSegments, type BlogContentSegment } from "@/lib/blog-content";
import type { BlogArticleGame } from "@/types/blog";
import {
  BlogClaimButtonEmbed,
  BlogEnebaCardEmbed,
  BlogOfferCardEmbed,
  BlogOfferSpotlightBundle,
  BlogPriceCalloutEmbed,
  BlogRankingBadgeEmbed,
  BlogTweetEmbed,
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

  const blocks = useMemo(() => groupBlogContentSegments(segments), [segments]);

  return (
    <div className="space-y-4">
      {blocks.map((block, index) => {
        switch (block.type) {
          case "html":
            return (
              <div
                key={`html-${index}`}
                className="blog-prose"
                dangerouslySetInnerHTML={{ __html: block.html }}
              />
            );
          case "offer-bundle":
            return (
              <BlogOfferSpotlightBundle
                key={`bundle-${block.offerId}-${index}`}
                bundle={block}
                fallbackGame={gamesByOfferId.get(block.offerId)}
              />
            );
          case "offer-card":
            return (
              <BlogOfferCardEmbed
                key={`offer-${block.offerId}-${index}`}
                offerId={block.offerId}
                namespace={block.namespace}
                fallbackGame={gamesByOfferId.get(block.offerId)}
              />
            );
          case "eneba-card":
            return (
              <BlogEnebaCardEmbed
                key={`eneba-${block.offerId}-${index}`}
                offerId={block.offerId}
                namespace={block.namespace}
                platform={block.platform}
                fallbackGame={gamesByOfferId.get(block.offerId)}
              />
            );
          case "claim-button":
            return (
              <BlogClaimButtonEmbed
                key={`claim-${block.offerId}-${index}`}
                offerId={block.offerId}
                deadline={block.deadline}
                fallbackGame={gamesByOfferId.get(block.offerId)}
              />
            );
          case "price-callout":
            return (
              <BlogPriceCalloutEmbed
                key={`price-${block.offerId}-${index}`}
                offerId={block.offerId}
                country={block.country}
                price={block.price}
                originalPrice={block.originalPrice}
                discountPercent={block.discountPercent}
                isHistoricalLow={block.isHistoricalLow}
                endDate={block.endDate}
                fallbackGame={gamesByOfferId.get(block.offerId)}
              />
            );
          case "ranking-badge":
            return (
              <BlogRankingBadgeEmbed
                key={`ranking-${block.offerId}-${block.collectionId}-${index}`}
                offerId={block.offerId}
                collectionId={block.collectionId}
                position={block.position}
                delta={block.delta}
                fallbackGame={gamesByOfferId.get(block.offerId)}
              />
            );
          case "tweet-embed":
            return (
              <BlogTweetEmbed
                key={`tweet-${block.tweetId}-${index}`}
                tweetId={block.tweetId}
                handle={block.handle}
                author={block.author}
                url={block.url}
                text={block.text}
                imageUrl={block.imageUrl}
                publishedAt={block.publishedAt}
                quoteHandle={block.quoteHandle}
                quoteAuthor={block.quoteAuthor}
                quoteText={block.quoteText}
                quoteUrl={block.quoteUrl}
                quoteImageUrl={block.quoteImageUrl}
                quotePublishedAt={block.quotePublishedAt}
                quoteIsVideo={block.quoteIsVideo}
              />
            );
        }
      })}
    </div>
  );
}
