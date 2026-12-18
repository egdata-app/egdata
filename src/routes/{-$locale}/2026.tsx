import { createFileRoute, redirect } from "@tanstack/react-router";
import { canAccessYearInReview, isYearInReviewPublic } from "@/lib/year-in-review";

export const Route = createFileRoute("/{-$locale}/2026")({
  beforeLoad: ({ context, params }) => {
    if (
      !canAccessYearInReview({
        year: 2026,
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
        year: "2026",
      },
    });
  },

  headers: () => ({
    "Cache-Control": isYearInReviewPublic(2026)
      ? "public, s-maxage=300, stale-while-revalidate=3600"
      : "private, no-store",
  }),

  component: () => null,
});
