import { useEffect, useRef, useState } from "react";
import { Check, Copy, FileCheck2 } from "lucide-react";
import { toast } from "sonner";
import { type ChecksumSidecar, truncateSha256 } from "@/lib/downloads";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

interface ChecksumBarProps {
  sha256: string | null;
  checksumFile: ChecksumSidecar | null;
  compact?: boolean;
  className?: string;
}

export function ChecksumBar({
  sha256,
  checksumFile,
  compact = false,
  className,
}: ChecksumBarProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  if (!sha256 && !checksumFile) {
    return null;
  }

  const handleCopy = async () => {
    if (!sha256) return;
    try {
      await navigator.clipboard.writeText(sha256);
      setCopied(true);
      toast.success(t("misc.downloads.checksum.copiedToast"));
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error(t("misc.downloads.checksum.copyFailedToast"));
    }
  };

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] text-muted-foreground",
        compact ? "text-[11px]" : "text-xs",
        className,
      )}
    >
      {sha256 && (
        <div className="inline-flex items-center gap-1.5">
          <span className="font-medium uppercase tracking-wider text-muted-foreground/80">
            {t("misc.downloads.checksum.label")}
          </span>
          <code
            title={sha256}
            className="rounded border border-white/10 bg-background/60 px-1.5 py-0.5 font-mono text-[11px] text-foreground/85 tabular-nums"
          >
            {truncateSha256(sha256, compact ? 6 : 8, compact ? 4 : 6)}
          </code>
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label={t("misc.downloads.checksum.copyAria")}
            className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            {copied ? (
              <>
                <Check className="size-3 text-emerald-400" aria-hidden="true" />
                <span className="text-emerald-400">{t("misc.downloads.checksum.copied")}</span>
              </>
            ) : (
              <Copy className="size-3" aria-hidden="true" />
            )}
          </button>
        </div>
      )}

      {checksumFile && (
        <a
          href={checksumFile.downloadUrl}
          download
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <FileCheck2 className="size-3 text-primary/80" aria-hidden="true" />
          <span>{t("misc.downloads.checksum.downloadFile")}</span>
        </a>
      )}
    </div>
  );
}
