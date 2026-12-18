import { createFileRoute, redirect } from "@tanstack/react-router";
import {
  canAccessYearInReview,
  isYearInReviewPublic,
  LATEST_YEAR_IN_REVIEW,
} from "@/lib/year-in-review";

export const Route = createFileRoute("/{-$locale}/year-in-review/")({
  beforeLoad: ({ context, params }) => {
    if (
      !canAccessYearInReview({
        year: LATEST_YEAR_IN_REVIEW,
        isAuthenticated: Boolean(context.session),
        isDev: import.meta.env.DEV,
      })
    ) {
      throw redirect({
        to: "/{-$locale}",
        params: { locale: params.locale },
      });
    }

    throw redirect({
      to: "/{-$locale}/year-in-review/$year",
      params: {
        locale: params.locale,
        year: String(LATEST_YEAR_IN_REVIEW),
      },
    });
  },

  headers: () => ({
    "Cache-Control": isYearInReviewPublic(LATEST_YEAR_IN_REVIEW)
      ? "public, s-maxage=300, stale-while-revalidate=3600"
      : "private, no-store",
  }),

  component: () => null,
});
