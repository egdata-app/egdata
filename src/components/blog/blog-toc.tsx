import { useEffect, useState } from "react";
import type { BlogTocItem } from "@/lib/blog-content";
import { useTranslation } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const ACTIVE_HEADING_OFFSET_PX = 120;

export function BlogToc({ items, className }: { items: BlogTocItem[]; className?: string }) {
  const { t } = useTranslation();
  const [activeId, setActiveId] = useState<string | null>(items[0]?.id ?? null);

  useEffect(() => {
    if (items.length === 0 || typeof window === "undefined") {
      return;
    }

    let rafId: number | null = null;

    const updateActiveHeading = () => {
      rafId = null;
      const elements = items
        .map((item) => document.getElementById(item.id))
        .filter((el): el is HTMLElement => el !== null);

      if (elements.length === 0) {
        return;
      }

      let currentId = elements[0]?.id ?? null;

      for (const el of elements) {
        if (el.getBoundingClientRect().top <= ACTIVE_HEADING_OFFSET_PX) {
          currentId = el.id;
        } else {
          break;
        }
      }

      setActiveId((prev) => (prev === currentId ? prev : currentId));
    };

    const scheduleUpdate = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateActiveHeading);
      }
    };

    updateActiveHeading();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    return () => {
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
  }, [items]);

  if (items.length < 2) {
    return null;
  }

  return (
    <nav
      aria-label={t("blog.article.onThisPage")}
      className={cn(
        "flex min-h-0 flex-col rounded-xl border border-white/10 bg-card/75 p-4 backdrop-blur-sm",
        className,
      )}
    >
      <div className="mb-3 flex shrink-0 items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground">
        <span className="h-3 w-0.5 rounded-full bg-primary" aria-hidden="true" />
        <span>{t("blog.article.onThisPage")}</span>
      </div>
      <ul className="min-h-0 space-y-1 overflow-y-auto border-l border-border/70 pr-1 [color-scheme:dark] [scrollbar-width:thin] [scrollbar-color:var(--color-border)_transparent]">
        {items.map((item) => {
          const isActive = activeId === item.id;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                onClick={() => setActiveId(item.id)}
                className={cn(
                  "-ml-px block border-l-2 py-1 text-xs leading-snug transition-colors",
                  item.level === 3 ? "pl-5" : "pl-3",
                  isActive
                    ? "border-primary font-medium text-foreground"
                    : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                )}
              >
                {item.text}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
