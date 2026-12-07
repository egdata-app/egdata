import { Link04Icon, Share08Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { toast } from "sonner";
import { useTranslation } from "@/lib/i18n";
import { canonicalUrl } from "@/lib/seo";

export function BlogShareBar({ slug, title }: { slug: string; title: string }) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  const shareUrl = canonicalUrl(`/blog/${encodeURIComponent(slug)}`);
  const xIntentUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(title)}&url=${encodeURIComponent(shareUrl)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success(t("blog.actions.linkCopied"));
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("blog.actions.copyFailed"));
    }
  };

  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-card/80 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <HugeiconsIcon
          icon={copied ? Tick02Icon : Link04Icon}
          size={14}
          strokeWidth={1.9}
          className={copied ? "text-emerald-400" : undefined}
          aria-hidden="true"
        />
        <span>{copied ? t("blog.actions.copied") : t("blog.actions.copyLink")}</span>
      </button>

      <a
        href={xIntentUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 rounded-lg border border-border/70 bg-card/80 px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:border-primary/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <HugeiconsIcon icon={Share08Icon} size={14} strokeWidth={1.9} aria-hidden="true" />
        <span>{t("blog.actions.share")}</span>
      </a>
    </div>
  );
}
