import { HelpCircleIcon } from "lucide-react";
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
        <DialogTitle className="flex items-center gap-2 text-base">
          <HelpCircleIcon className="h-4 w-4 text-primary" />
          {t("play.help.title")}
        </DialogTitle>
        <DialogDescription>{t("play.help.subtitle")}</DialogDescription>
      </DialogHeader>

      <div className="space-y-4 text-xs leading-relaxed text-foreground/90">
        <div>
          <h4 className="font-semibold text-sm">{t("play.modes.classic")}</h4>
          <p className="text-muted-foreground mt-0.5">{t("play.help.classicDesc")}</p>
        </div>
        <div>
          <h4 className="font-semibold text-sm">{t("play.modes.screenshot")}</h4>
          <p className="text-muted-foreground mt-0.5">{t("play.help.screenshotDesc")}</p>
        </div>
        <div>
          <h4 className="font-semibold text-sm">{t("play.modes.emoji")}</h4>
          <p className="text-muted-foreground mt-0.5">{t("play.help.emojiDesc")}</p>
        </div>

        <Separator />

        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {t("play.help.colorsTitle")}
          </div>
          <div className="flex items-center gap-2">
            <span className="h-4 w-4 rounded border border-emerald-500/50 bg-emerald-500/25 shrink-0" />
            <span>{t("play.help.greenDesc")}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-4 w-4 rounded border border-amber-500/50 bg-amber-500/25 shrink-0" />
            <span>{t("play.help.yellowDesc")}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-4 w-4 rounded border border-rose-500/40 bg-rose-500/20 shrink-0" />
            <span>{t("play.help.redDesc")}</span>
          </div>
        </div>
      </div>
    </Dialog>
  );
}
