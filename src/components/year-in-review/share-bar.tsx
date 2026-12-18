import { useState } from "react";
import { Link04Icon, Share08Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useTranslation } from "@/lib/i18n";
import { canonicalUrl } from "@/lib/seo";

export interface YearInReviewShareBarProps {
  year: number;
  title: string;
}

export function YearInReviewShareBar({ year, title }: YearInReviewShareBarProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const shareUrl = canonicalUrl(`/year-in-review/${year}`);
  const xIntentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`;
  const redditIntentUrl = `https://www.reddit.com/submit?url=${encodeURIComponent(shareUrl)}&title=${encodeURIComponent(title)}`;
  const blueskyIntentUrl = `https://bsky.app/intent/compose?text=${encodeURIComponent(`${title} ${shareUrl}`)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success(t("yearInReview.share.linkCopied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("yearInReview.share.copyFailed"));
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <Button
        variant="outline"
        size="lg"
        onPress={handleCopy}
        className="h-9 gap-2 rounded-xl border-border/70 bg-card/80 px-3.5 text-xs font-medium text-foreground hover:border-primary/50"
      >
        <HugeiconsIcon
          icon={copied ? Tick02Icon : Link04Icon}
          size={15}
          strokeWidth={1.9}
          className={copied ? "text-emerald-400" : undefined}
          aria-hidden="true"
        />
        <span>{copied ? t("yearInReview.share.copied") : t("yearInReview.share.copyLink")}</span>
      </Button>

      <a
        href={xIntentUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-border/70 bg-card/80 px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <HugeiconsIcon icon={Share08Icon} size={15} strokeWidth={1.9} aria-hidden="true" />
        <span>{t("yearInReview.share.shareOnX")}</span>
      </a>

      <a
        href={redditIntentUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-border/70 bg-card/80 px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <HugeiconsIcon icon={Share08Icon} size={15} strokeWidth={1.9} aria-hidden="true" />
        <span>{t("yearInReview.share.shareOnReddit")}</span>
      </a>

      <a
        href={blueskyIntentUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex h-9 items-center gap-2 rounded-xl border border-border/70 bg-card/80 px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <HugeiconsIcon icon={Share08Icon} size={15} strokeWidth={1.9} aria-hidden="true" />
        <span>{t("yearInReview.share.shareOnBluesky")}</span>
      </a>
    </div>
  );
}
