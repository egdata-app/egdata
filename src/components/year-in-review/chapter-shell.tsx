import { type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useInView, usePrefersReducedMotion } from "./use-in-view";

export type ChapterAccent = "primary" | "emerald" | "cyan" | "amber" | "gold" | "violet" | "rose";

const ACCENT_STYLES: Record<
  ChapterAccent,
  {
    text: string;
    rule: string;
    line: string;
    glow: string;
  }
> = {
  primary: {
    text: "text-primary",
    rule: "bg-primary/50",
    line: "from-primary/60 via-primary/20 to-transparent",
    glow: "bg-primary/10",
  },
  emerald: {
    text: "text-emerald-400",
    rule: "bg-emerald-400/50",
    line: "from-emerald-400/60 via-emerald-400/20 to-transparent",
    glow: "bg-emerald-500/10",
  },
  cyan: {
    text: "text-cyan-400",
    rule: "bg-cyan-400/50",
    line: "from-cyan-400/60 via-cyan-400/20 to-transparent",
    glow: "bg-cyan-500/10",
  },
  amber: {
    text: "text-amber-400",
    rule: "bg-amber-400/50",
    line: "from-amber-400/60 via-amber-400/20 to-transparent",
    glow: "bg-amber-500/10",
  },
  gold: {
    text: "text-yellow-400",
    rule: "bg-yellow-400/50",
    line: "from-yellow-400/60 via-yellow-400/20 to-transparent",
    glow: "bg-yellow-500/10",
  },
  violet: {
    text: "text-violet-400",
    rule: "bg-violet-400/50",
    line: "from-violet-400/60 via-violet-400/20 to-transparent",
    glow: "bg-violet-500/10",
  },
  rose: {
    text: "text-rose-400",
    rule: "bg-rose-400/50",
    line: "from-rose-400/60 via-rose-400/20 to-transparent",
    glow: "bg-rose-500/10",
  },
};

export interface ChapterShellProps {
  id: string;
  chapterNumber: string;
  eyebrow: string;
  title: string;
  lead?: string;
  accent?: ChapterAccent;
  onEnterChapter?: (id: string) => void;
  headerRight?: ReactNode;
  children: ReactNode;
  className?: string;
}

export function ChapterShell({
  id,
  chapterNumber,
  eyebrow,
  title,
  lead,
  accent = "primary",
  headerRight,
  children,
  className,
}: ChapterShellProps) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const { ref: revealRef, inView } = useInView({ threshold: 0.05, once: true });

  const styles = ACCENT_STYLES[accent];

  return (
    <section
      id={id}
      ref={revealRef}
      aria-labelledby={`${id}-heading`}
      className={cn(
        "relative pt-8 pb-14 md:pt-10 md:pb-20",
        !prefersReducedMotion && "transition-transform duration-700 ease-out",
        !prefersReducedMotion && inView ? "translate-y-0" : "",
        className,
      )}
    >
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute -top-8 start-1/2 h-44 w-full max-w-4xl -translate-x-1/2 rounded-full opacity-40 blur-3xl",
          styles.glow,
        )}
      />

      <div className="relative z-10 mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div aria-hidden="true" className={cn("mb-8 h-px w-full bg-gradient-to-r", styles.line)} />

        <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-2.5">
              <span className="font-mono text-xs font-medium text-muted-foreground/75 tabular-nums">
                {chapterNumber}
              </span>
              <span aria-hidden="true" className={cn("h-px w-5", styles.rule)} />
              <span
                className={cn("text-xs font-semibold uppercase tracking-[0.12em]", styles.text)}
              >
                {eyebrow}
              </span>
            </div>

            <h2
              id={`${id}-heading`}
              className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl md:text-4xl"
            >
              {title}
            </h2>

            {lead ? (
              <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">{lead}</p>
            ) : null}
          </div>

          {headerRight ? <div className="shrink-0">{headerRight}</div> : null}
        </div>

        <div className="space-y-8">{children}</div>
      </div>
    </section>
  );
}
