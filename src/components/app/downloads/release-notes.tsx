import Markdown from "react-markdown";
import { cn } from "@/lib/utils";

export function ReleaseNotes({ markdown, className }: { markdown: string; className?: string }) {
  if (!markdown.trim()) {
    return null;
  }

  return (
    <div className={cn("text-sm leading-relaxed text-muted-foreground", className)}>
      <Markdown
        components={{
          h1: ({ children }) => (
            <h3 className="mt-3 mb-1.5 font-display text-sm font-semibold text-foreground first:mt-0">
              {children}
            </h3>
          ),
          h2: ({ children }) => (
            <h3 className="mt-3 mb-1.5 font-display text-sm font-semibold text-foreground first:mt-0">
              {children}
            </h3>
          ),
          h3: ({ children }) => (
            <h4 className="mt-2.5 mb-1 font-display text-xs font-semibold uppercase tracking-wide text-foreground/90 first:mt-0">
              {children}
            </h4>
          ),
          p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
          ul: ({ children }) => (
            <ul className="mb-2 list-disc space-y-1 pl-5 last:mb-0">{children}</ul>
          ),
          ol: ({ children }) => (
            <ol className="mb-2 list-decimal space-y-1 pl-5 last:mb-0">{children}</ol>
          ),
          li: ({ children }) => <li className="marker:text-primary/70">{children}</li>,
          strong: ({ children }) => (
            <strong className="font-semibold text-foreground">{children}</strong>
          ),
          code: ({ children }) => (
            <code className="rounded border border-white/10 bg-background/70 px-1.5 py-0.5 font-mono text-xs text-primary/90">
              {children}
            </code>
          ),
          a: ({ href, children }) => (
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary underline decoration-primary/40 underline-offset-2 transition-colors hover:text-primary/80 hover:decoration-primary"
            >
              {children}
            </a>
          ),
        }}
      >
        {markdown}
      </Markdown>
    </div>
  );
}
