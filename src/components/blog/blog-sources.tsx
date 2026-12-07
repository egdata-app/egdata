import { ArrowUpRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useTranslation } from "@/lib/i18n";
import type { BlogArticleSource } from "@/types/blog";

function extractHostname(url: string): string | null {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}

function isSafeExternalUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export function BlogSources({ sources }: { sources: BlogArticleSource[] }) {
  const { t } = useTranslation();
  const validSources = sources.filter((source) => source.url && isSafeExternalUrl(source.url));

  if (validSources.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="blog-sources-heading"
      className="rounded-xl border border-white/10 bg-card/70 p-5 sm:p-6"
    >
      <div className="mb-4 flex items-center gap-2">
        <span className="h-3.5 w-0.5 rounded-full bg-primary" aria-hidden="true" />
        <h2
          id="blog-sources-heading"
          className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground"
        >
          {t("blog.article.sources")}
        </h2>
      </div>

      <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {validSources.map((source, index) => {
          const hostname = extractHostname(source.url);
          return (
            <li key={`${source.url}-${index}`}>
              <a
                href={source.url}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-3 rounded-lg border border-border/60 bg-background/50 px-3.5 py-2.5 transition-colors hover:border-primary/50 hover:bg-background/80"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                    {source.label || hostname || source.url}
                  </p>
                  {hostname && <p className="truncate text-xs text-muted-foreground">{hostname}</p>}
                </div>
                <HugeiconsIcon
                  icon={ArrowUpRight01Icon}
                  size={15}
                  strokeWidth={1.8}
                  className="shrink-0 text-muted-foreground transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </a>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
