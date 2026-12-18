import { z } from "zod";

export const YEAR_IN_REVIEW_COLLECTION_SLUGS = [
  "top-sellers",
  "most-played",
  "top-wishlisted",
  "top-new-releases",
] as const;

export const YearInReviewCollectionSlugSchema = z.enum(YEAR_IN_REVIEW_COLLECTION_SLUGS);
export type YearInReviewCollectionSlug = z.infer<typeof YearInReviewCollectionSlugSchema>;

export const ReviewOfferRefSchema = z.object({
  offerId: z.string().min(1),
  namespace: z.string().optional(),
  fallbackTitle: z.string().min(1),
  fallbackImage: z.string().nullable().optional(),
  sellerName: z.string().nullable().optional(),
});
export type ReviewOfferRef = z.infer<typeof ReviewOfferRefSchema>;

export const GiveawayHighlightCategorySchema = z.enum([
  "highest-value",
  "most-repeated",
  "mobile",
  "holiday-mystery",
]);
export type GiveawayHighlightCategory = z.infer<typeof GiveawayHighlightCategorySchema>;

export const GiveawayPlatformSchema = z.enum(["pc", "android", "ios", "mobile"]);
export type GiveawayPlatform = z.infer<typeof GiveawayPlatformSchema>;

export const DiscountBucketSchema = z.enum(["1-25", "26-50", "51-75", "76-95+"]);
export type DiscountBucket = z.infer<typeof DiscountBucketSchema>;

export const ChartCollectionModeSchema = z.enum(["year-snapshots", "lifetime-and-2026"]);
export type ChartCollectionMode = z.infer<typeof ChartCollectionModeSchema>;

export const TechTransitionActionSchema = z.enum(["added", "removed"]);
export type TechTransitionAction = z.infer<typeof TechTransitionActionSchema>;

export const YearInReviewSnapshotSchema = z.object({
  year: z.number().int().min(2020),
  generatedAt: z.string().min(1),
  coverageStartDate: z.string().min(1),
  coverageEndDate: z.string().min(1),
  isFinal: z.boolean(),
  hero: z.object({
    newReleases: z.number().int().nonnegative(),
    newCreations: z.number().int().nonnegative(),
    totalGiveaways: z.number().int().nonnegative(),
    pcGiveaways: z.number().int().nonnegative(),
    mobileGiveaways: z.number().int().nonnegative(),
    giveawayValueByRegion: z.record(
      z.string(),
      z.object({
        amount: z.number().nonnegative(),
        currencyCode: z.string().min(1),
      }),
    ),
    priceChangesTracked: z.number().int().nonnegative(),
    verifiedBuildsIndexed: z.number().int().nonnegative(),
  }),
  freeGames: z.object({
    totalSlots: z.number().int().nonnegative(),
    uniqueOffers: z.number().int().nonnegative(),
    repeatedSlots: z.number().int().nonnegative(),
    pcSlots: z.number().int().nonnegative(),
    mobileSlots: z.number().int().nonnegative(),
    androidSlots: z.number().int().nonnegative(),
    iosSlots: z.number().int().nonnegative(),
    byMonth: z.array(
      z.object({
        month: z.number().int().min(1).max(12),
        pc: z.number().int().nonnegative(),
        mobile: z.number().int().nonnegative(),
        valueUsd: z.number().nonnegative(),
      }),
    ),
    topSellers: z.array(
      z.object({
        sellerId: z.string(),
        name: z.string().min(1),
        count: z.number().int().nonnegative(),
      }),
    ),
    highlights: z.array(
      ReviewOfferRefSchema.extend({
        category: GiveawayHighlightCategorySchema,
        valueUsd: z.number().nonnegative().optional(),
        repeatCount: z.number().int().positive().optional(),
        startDate: z.string().optional(),
      }),
    ),
    allGiveaways: z.array(
      ReviewOfferRefSchema.extend({
        startDate: z.string().min(1),
        endDate: z.string().min(1),
        platform: GiveawayPlatformSchema,
        isRepeat: z.boolean(),
        originalPriceUsd: z.number().nonnegative(),
      }),
    ),
  }),
  releases: z.object({
    total2026: z.number().int().nonnegative(),
    total2025: z.number().int().nonnegative(),
    yoyChangePct: z.number(),
    totalCreations2026: z.number().int().nonnegative(),
    peakMonth: z.object({
      month: z.number().int().min(1).max(12),
      count: z.number().int().nonnegative(),
    }),
    byMonth: z.array(
      z.object({
        month: z.number().int().min(1).max(12),
        releases2026: z.number().int().nonnegative(),
        releases2025: z.number().int().nonnegative(),
        creations2026: z.number().int().nonnegative(),
      }),
    ),
    byOfferType: z.array(
      z.object({
        offerType: z.string().min(1),
        count: z.number().int().nonnegative(),
      }),
    ),
    topGenres: z.array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        count: z.number().int().nonnegative(),
      }),
    ),
    milestones: z.array(
      z.object({
        date: z.string().min(1),
        titleKey: z.string().min(1),
        descriptionKey: z.string().min(1),
      }),
    ),
  }),
  discounts: z.object({
    totalDiscountSnapshots: z.number().int().nonnegative(),
    uniqueDiscountedOffers: z.number().int().nonnegative(),
    newHistoricalLowsCount: z.number().int().nonnegative(),
    averageDiscountPct: z.number().nonnegative(),
    medianDiscountPct: z.number().nonnegative(),
    distribution: z.array(
      z.object({
        bucket: DiscountBucketSchema,
        count: z.number().int().nonnegative(),
      }),
    ),
    majorSales: z.array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1),
        startDate: z.string().min(1),
        endDate: z.string().min(1),
        offerCount: z.number().int().nonnegative(),
        avgDiscountPct: z.number().nonnegative(),
      }),
    ),
    notableLows: z.array(
      ReviewOfferRefSchema.extend({
        discountPct: z.number().min(1).max(100),
        lowestPriceUsd: z.number().nonnegative(),
        originalPriceUsd: z.number().nonnegative(),
        recordedAt: z.string().min(1),
      }),
    ),
  }),
  charts: z.object({
    snapshotCoverage: z.object({
      startDate: z.string().nullable(),
      endDate: z.string().nullable(),
      snapshotCount: z.number().int().nonnegative(),
    }),
    collections: z.record(
      YearInReviewCollectionSlugSchema,
      z.object({
        mode: ChartCollectionModeSchema,
        items: z.array(
          ReviewOfferRefSchema.extend({
            weeksInTop10: z.number().int().nonnegative(),
            weeksAtNumber1: z.number().int().nonnegative(),
            bestRank: z.number().int().positive(),
          }),
        ),
      }),
    ),
  }),
  tech: z.object({
    totalVerifiedBuilds: z.number().int().nonnegative(),
    distinctAppsUpdated: z.number().int().nonnegative(),
    byMonth: z.array(
      z.object({
        month: z.number().int().min(1).max(12),
        builds: z.number().int().nonnegative(),
      }),
    ),
    mostUpdatedOffers: z.array(
      ReviewOfferRefSchema.extend({
        appName: z.string().min(1),
        buildCount: z.number().int().nonnegative(),
      }),
    ),
    largestBuilds: z.array(
      ReviewOfferRefSchema.extend({
        appName: z.string().min(1),
        installedSizeBytes: z.number().nonnegative(),
        downloadSizeBytes: z.number().nonnegative(),
      }),
    ),
    engines: z.array(
      z.object({
        name: z.string().min(1),
        section: z.string().min(1),
        appCount: z.number().int().nonnegative(),
        sharePct: z.number().nonnegative(),
      }),
    ),
    antiCheat: z.array(
      z.object({
        name: z.string().min(1),
        section: z.string().min(1),
        appCount: z.number().int().nonnegative(),
      }),
    ),
    drm: z.array(
      z.object({
        name: z.string().min(1),
        section: z.string().min(1),
        appCount: z.number().int().nonnegative(),
      }),
    ),
    upscalingAndSdks: z.array(
      z.object({
        name: z.string().min(1),
        section: z.string().min(1),
        appCount: z.number().int().nonnegative(),
      }),
    ),
    notableTransitions: z.array(
      ReviewOfferRefSchema.extend({
        appName: z.string().min(1),
        date: z.string().min(1),
        section: z.string().min(1),
        technology: z.string().min(1),
        action: TechTransitionActionSchema,
      }),
    ),
  }),
});

export type YearInReviewSnapshot = z.infer<typeof YearInReviewSnapshotSchema>;
