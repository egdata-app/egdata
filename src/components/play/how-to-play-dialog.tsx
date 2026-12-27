import {
  ArrowDownIcon,
  ArrowUpIcon,
  HelpCircleIcon,
  ImageIcon,
  SmileIcon,
  Table2Icon,
} from "lucide-react";
import { Dialog, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Separator } from "@/components/ui/separator";
import { useTranslation } from "@/lib/i18n";

interface HowToPlayDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

export function HowToPlayDialog({ isOpen, onOpenChange }: HowToPlayDialogProps) {
  const { t } = useTranslation();

  return (
    <Dialog isOpen={isOpen} onOpenChange={onOpenChange} className="sm:max-w-md">
      <DialogHeader>
        <DialogTitle className="font-display flex items-center gap-2 text-base">
          <HelpCircleIcon className="h-4 w-4 text-primary" aria-hidden="true" />
          {t("play.help.title")}
        </DialogTitle>
        <DialogDescription>{t("play.help.subtitle")}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4 text-xs leading-relaxed text-foreground/90">
        <div className="space-y-2.5">
          <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-gradient-to-b from-card to-card/60 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/15 text-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
              <Table2Icon className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h4 className="font-display text-sm font-semibold text-foreground">
                {t("play.modes.classic")}
              </h4>
              <p className="mt-0.5 text-muted-foreground">{t("play.help.classicDesc")}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-gradient-to-b from-card to-card/60 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-violet-500/30 bg-violet-500/15 text-violet-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
              <ImageIcon className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h4 className="font-display text-sm font-semibold text-foreground">
                {t("play.modes.screenshot")}
              </h4>
              <p className="mt-0.5 text-muted-foreground">{t("play.help.screenshotDesc")}</p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl border border-border/70 bg-gradient-to-b from-card to-card/60 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)]">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-amber-500/30 bg-amber-500/15 text-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
              <SmileIcon className="h-4 w-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h4 className="font-display text-sm font-semibold text-foreground">
                {t("play.modes.emoji")}
              </h4>
              <p className="mt-0.5 text-muted-foreground">{t("play.help.emojiDesc")}</p>
            </div>
          </div>
        </div>

        <Separator />

        <div className="space-y-2.5">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {t("play.help.colorsTitle")}
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex min-h-6 w-28 shrink-0 items-center justify-center rounded-md border border-emerald-500/50 bg-emerald-500/20 px-2 py-1 text-center text-[10px] font-semibold leading-tight text-emerald-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
              {t("play.legend.exact")}
            </span>
            <span className="text-muted-foreground">{t("play.help.greenDesc")}</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex min-h-6 w-28 shrink-0 items-center justify-center rounded-md border border-amber-500/50 bg-amber-500/20 px-2 py-1 text-center text-[10px] font-semibold leading-tight text-amber-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
              {t("play.legend.partial")}
            </span>
            <span className="text-muted-foreground">{t("play.help.yellowDesc")}</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex min-h-6 w-28 shrink-0 items-center justify-center gap-1 rounded-md border border-rose-500/40 bg-rose-500/15 px-2 py-1 text-center text-[10px] font-semibold leading-tight text-rose-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
              {t("play.legend.miss")}
              <span className="inline-flex shrink-0 items-center opacity-85" aria-hidden="true">
                <ArrowUpIcon className="h-2.5 w-2.5" />
                <ArrowDownIcon className="h-2.5 w-2.5" />
              </span>
            </span>
            <span className="text-muted-foreground">{t("play.help.redDesc")}</span>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
