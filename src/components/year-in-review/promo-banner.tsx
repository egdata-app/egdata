import { useCallback, useSyncExternalStore } from "react";
import { ArrowRight, BarChart3, X } from "lucide-react";
import { Link } from "@/components/app/localized-link";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { isYearInReviewBannerVisible, LATEST_YEAR_IN_REVIEW } from "@/lib/year-in-review";

export interface YearInReviewPromoBannerProps {
  year?: number;
}

const BANNER_STORAGE_EVENT = "egdata:year-in-review-banner-storage";

function subscribeBannerStorage(callback: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  window.addEventListener("storage", callback);
  window.addEventListener(BANNER_STORAGE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(BANNER_STORAGE_EVENT, callback);
  };
}

export function YearInReviewPromoBanner({
  year = LATEST_YEAR_IN_REVIEW,
}: YearInReviewPromoBannerProps) {
  const { t } = useTranslation();
  const storageKey = `egdata:year-in-review-banner-dismissed:${year}`;

  const getDismissedSnapshot = useCallback(() => {
    if (typeof window === "undefined") {
      return false;
    }
    try {
      return window.localStorage.getItem(storageKey) === "1";
    } catch {
      return false;
    }
  }, [storageKey]);

  const dismissed = useSyncExternalStore(subscribeBannerStorage, getDismissedSnapshot, () => false);

  if (!isYearInReviewBannerVisible(year) || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    if (typeof window === "undefined") {
      return;
    }
    try {
      window.localStorage.setItem(storageKey, "1");
      window.dispatchEvent(new Event(BANNER_STORAGE_EVENT));
    } catch {
      // Ignore storage errors.
    }
  };

  return (
    <section
      aria-label={t("yearInReview.promoBanner.ariaLabel", { year })}
      className="relative overflow-hidden rounded-2xl border border-primary/30 bg-gradient-to-r from-card/95 via-card/90 to-primary/10 px-5 py-4 shadow-lg backdrop-blur-md sm:px-7 sm:py-5"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-12 -top-12 size-44 rounded-full bg-primary/15 blur-3xl"
      />

      <div className="relative z-10 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5 sm:items-center">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/50 text-primary">
            <BarChart3 className="size-5" aria-hidden="true" />
          </div>

          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.1em] text-primary">
                {t("yearInReview.promoBanner.eyebrow", { year })}
              </span>
            </div>
            <h2 className="font-display text-base font-bold tracking-tight text-foreground sm:text-lg">
              {t("yearInReview.promoBanner.title", { year })}
            </h2>
            <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
              {t("yearInReview.promoBanner.description", { year })}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            to="/{-$locale}/year-in-review/$year"
            params={{ year: String(year) }}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-xs font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>{t("yearInReview.promoBanner.cta", { year })}</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>

          <Button
            variant="ghost"
            size="icon"
            onPress={handleDismiss}
            aria-label={t("yearInReview.promoBanner.dismiss")}
            className="size-9 rounded-full text-muted-foreground hover:text-foreground"
          >
            <X className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </section>
  );
}
