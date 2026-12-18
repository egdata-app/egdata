import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { YearInReviewPage } from "@/components/year-in-review/year-in-review-page";
import { getYearInReviewSnapshot } from "@/data/year-in-review";
import { serializeJsonLd } from "@/lib/blog-json-ld";
import i18n from "@/lib/i18n";
import { canonicalUrl, createCanonicalLink, createSeoMeta } from "@/lib/seo";
import {
  canAccessYearInReview,
  isYearInReviewPublic,
  parseSupportedYear,
  YEAR_IN_REVIEW_RELEASE_SCHEDULE,
} from "@/lib/year-in-review";

export const Route = createFileRoute("/{-$locale}/year-in-review/$year")({
  beforeLoad: ({ context, params }) => {
    const year = parseSupportedYear(params.year);
    if (!year) {
      throw notFound();
    }

    const isPublic = isYearInReviewPublic(year);
    if (
      !canAccessYearInReview({
        year,
        isAuthenticated: Boolean(context.session),
        isDev: import.meta.env.DEV,
      })
    ) {
      throw redirect({
        to: "/{-$locale}",
        params: { locale: params.locale },
      });
    }

    return {
      year,
      isPublic,
    };
  },

  loader: ({ context }) => {
    const snapshot = getYearInReviewSnapshot(context.year);

    return {
      snapshot,
      year: context.year,
      isPublic: context.isPublic,
      locale: context.locale,
    };
  },

  headers: ({ loaderData }) => ({
    "Cache-Control": loaderData?.isPublic
      ? "public, s-maxage=300, stale-while-revalidate=3600"
      : "private, no-store",
  }),

  head: ({ loaderData }) => {
    if (!loaderData) {
      return {};
    }

    const { year, isPublic, snapshot } = loaderData;
    const path = `/year-in-review/${year}`;
    const title = i18n.t("yearInReview.meta.title", { year });
    const description = i18n.t("yearInReview.meta.description", { year });

    const meta = createSeoMeta({
      title,
      description,
      path,
      type: "article",
    });

    if (!isPublic) {
      return {
        meta: [...meta, { name: "robots", content: "noindex, nofollow" }],
      };
    }

    const jsonLd = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: title,
      description,
      url: canonicalUrl(path),
      datePublished: YEAR_IN_REVIEW_RELEASE_SCHEDULE[year].publicAt,
      dateModified: snapshot.generatedAt,
      publisher: {
        "@type": "Organization",
        name: "egdata.app",
        url: canonicalUrl("/"),
      },
    };

    return {
      meta,
      links: [createCanonicalLink(path)],
      scripts: [
        {
          type: "application/ld+json",
          children: serializeJsonLd(jsonLd),
        },
      ],
    };
  },

  component: YearInReviewRouteComponent,
});

function YearInReviewRouteComponent() {
  const { snapshot, isPublic } = Route.useLoaderData();
  return <YearInReviewPage snapshot={snapshot} isPublic={isPublic} />;
}
