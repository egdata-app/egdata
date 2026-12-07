import { ViewIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTranslation } from "@/lib/i18n";
import type { BlogArticleStatus } from "@/types/blog";

export function BlogPreviewBanner({
  status,
  version,
}: {
  status: BlogArticleStatus;
  version: number;
}) {
  const { t } = useTranslation();

  return (
    <div
      role="status"
      className="flex flex-col gap-2 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-amber-100 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="flex items-start gap-2.5 sm:items-center">
        <HugeiconsIcon
          icon={ViewIcon}
          size={18}
          strokeWidth={1.8}
          className="mt-0.5 shrink-0 text-amber-300 sm:mt-0"
          aria-hidden="true"
        />
        <div className="space-y-0.5">
          <p className="text-sm font-semibold text-amber-200">{t("blog.preview.bannerTitle")}</p>
          <p className="text-xs text-amber-100/80">{t("blog.preview.bannerDescription")}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 text-xs font-semibold tabular-nums">
        <span className="rounded-full border border-amber-400/30 bg-amber-500/20 px-2.5 py-0.5 uppercase tracking-wide text-amber-200">
          {t(`blog.status.${status}`)}
        </span>
        <span className="rounded-full border border-white/10 bg-background/60 px-2.5 py-0.5 text-amber-100/80">
          v{version}
        </span>
      </div>
    </div>
  );
}
