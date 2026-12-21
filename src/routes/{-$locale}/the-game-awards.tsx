import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useEffect, useRef, useMemo } from "react";
import {
  getGameAwardsData,
  YOUTUBE_VIDEO_ID,
  type GameAwardsSection as GameAwardsSectionProps,
} from "@/queries/game-awards";
import { OfferCard } from "@/components/app/offer-card";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown, X, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useTranslation } from "@/lib/paraglide-react";
import i18n from "@/lib/i18n";
import {
  buildOgImageMetaTags,
  DEFAULT_OG_IMAGE_URL,
  resolveOgImage,
  type OgImageMeta,
} from "@/lib/og";

export const Route = createFileRoute("/{-$locale}/the-game-awards")({
  component: GameAwardsPage,

  loader: async ({ context }) => {
    if (import.meta.env.SSR) {
      return {
        ogImage: await resolveOgImage({
          kind: "game-awards",
          country: context.country ?? "US",
          locale: context.locale,
        }),
      };
    }

    void context.queryClient.prefetchQuery({
      queryKey: ["game-awards"],
      queryFn: () => getGameAwardsData().catch(() => []),
    });

    return {
      ogImage: null as OgImageMeta | null,
    };
  },

  head: (ctx) => {
    const title = i18n.t("misc.gameAwards.meta.title");
    const description = i18n.t("misc.gameAwards.meta.description");

    return {
      meta: [
        {
          title,
        },
        {
          name: "description",
          content: description,
        },
        {
          property: "og:title",
          content: title,
        },
        {
          property: "og:description",
          content: description,
        },
        {
          property: "og:type",
          content: "website",
        },
        {
          name: "twitter:card",
          content: "summary_large_image",
        },
        {
          name: "twitter:title",
          content: title,
        },
        {
          name: "twitter:description",
          content: description,
        },
        ...buildOgImageMetaTags(ctx.loaderData?.ogImage, DEFAULT_OG_IMAGE_URL, title),
      ],
    };
  },
});

function GameAwardsPage() {
  const { t } = useTranslation();
  const { data: sections = [], isPending } = useQuery({
    queryKey: ["game-awards"],
    queryFn: () => getGameAwardsData(),
  });

  const videoContainerRef = useRef<HTMLDivElement>(null);
  const [isMiniPlayer, setIsMiniPlayer] = useState(false);
  const [miniPlayerDismissed, setMiniPlayerDismissed] = useState(false);

  // Sort sections with announcements first
  const sortedSections = useMemo(() => {
    return [...sections].sort((a, b) => {
      const aIsAnnouncement = a.title.toLowerCase().includes("announcement");
      const bIsAnnouncement = b.title.toLowerCase().includes("announcement");
      if (aIsAnnouncement && !bIsAnnouncement) return -1;
      if (!aIsAnnouncement && bIsAnnouncement) return 1;
      return 0;
    });
  }, [sections]);

  // Initialize expanded sections - first section expanded by default
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (sortedSections.length > 0 && expandedSections.size === 0) {
      setExpandedSections(new Set([sortedSections[0].title]));
    }
  }, [sortedSections, expandedSections.size]);

  const toggleSection = (title: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(title)) {
        next.delete(title);
      } else {
        next.add(title);
      }
      return next;
    });
  };

  // Mini-player visibility based on scroll
  useEffect(() => {
    if (!YOUTUBE_VIDEO_ID) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!miniPlayerDismissed) {
          setIsMiniPlayer(!entry.isIntersecting);
        }
      },
      { threshold: 0.1 },
    );

    if (videoContainerRef.current) {
      observer.observe(videoContainerRef.current);
    }

    return () => observer.disconnect();
  }, [miniPlayerDismissed]);

  const handleDismissMiniPlayer = () => {
    setMiniPlayerDismissed(true);
    setIsMiniPlayer(false);
  };

  const handleExpandMiniPlayer = () => {
    // Scroll back to the video
    videoContainerRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 py-6 px-4 sm:px-6 lg:px-8">
      {/* Header Section */}
      <header className="text-center space-y-4">
        <img
          src="https://cdn.egdata.app/images/logo-tga-gold.svg"
          alt={t("misc.gameAwards.logoAlt")}
          className="h-16 sm:h-20 md:h-24 mx-auto"
        />
        <p className="text-muted-foreground max-w-2xl mx-auto">{t("misc.gameAwards.subtitle")}</p>
      </header>

      {/* YouTube Embed Section - Single Instance */}
      {YOUTUBE_VIDEO_ID && (
        <>
          {/* Placeholder to maintain layout when mini-player is active */}
          <section className="w-full aspect-video" ref={videoContainerRef}>
            <div
              className={cn(
                isMiniPlayer && !miniPlayerDismissed
                  ? "fixed bottom-4 right-4 z-50 w-[500px] aspect-video rounded-lg overflow-hidden shadow-2xl border border-white/20 bg-black"
                  : "relative w-full aspect-video rounded-xl overflow-hidden bg-black/50 border border-white/10 shadow-2xl",
              )}
            >
              <iframe
                className="absolute inset-0 w-full h-full"
                src={`https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?rel=0&enablejsapi=1`}
                title={t("misc.gameAwards.videoTitle")}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
              />

              {/* Mini-player controls */}
              {isMiniPlayer && !miniPlayerDismissed && (
                <div className="absolute top-2 right-2 flex gap-1 z-10">
                  <button
                    type="button"
                    onClick={handleExpandMiniPlayer}
                    className="p-1.5 bg-black/70 hover:bg-black rounded-full transition-colors"
                    aria-label={t("misc.gameAwards.expandPlayer")}
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-foreground" />
                  </button>
                  <button
                    type="button"
                    onClick={handleDismissMiniPlayer}
                    className="p-1.5 bg-black/70 hover:bg-black rounded-full transition-colors"
                    aria-label={t("misc.gameAwards.closeMiniPlayer")}
                  >
                    <X className="w-3.5 h-3.5 text-foreground" />
                  </button>
                </div>
              )}
            </div>
          </section>
        </>
      )}

      {/* Loading State */}
      {isPending && (
        <div className="space-y-8">
          {[1, 2].map((i) => (
            <section key={i} className="space-y-4">
              <Skeleton className="h-8 w-48" />
              <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {[1, 2, 3, 4].map((j) => (
                  <Card key={j} className="animate-pulse">
                    <div className="aspect-[3/4] bg-white/5 rounded-t-lg" />
                    <CardContent className="p-4 space-y-2 h-44">
                      <div className="h-5 bg-white/5 rounded w-3/4" />
                      <div className="h-4 bg-white/5 rounded w-1/2" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!isPending && sections.length === 0 && (
        <Card className="p-12 text-center">
          <div className="text-5xl mb-4">🎯</div>
          <h3 className="text-xl font-semibold mb-2">{t("misc.gameAwards.noGamesTitle")}</h3>
          <p className="text-muted-foreground">{t("misc.gameAwards.noGamesBody")}</p>
        </Card>
      )}

      {/* Sections */}
      {!isPending && sections.length > 0 && (
        <div className="space-y-6">
          {sortedSections.map((section) => (
            <GameAwardsSection
              key={section.title}
              section={section}
              isExpanded={expandedSections.has(section.title)}
              onToggle={() => toggleSection(section.title)}
            />
          ))}
        </div>
      )}
    </main>
  );
}

function GameAwardsSection({
  section,
  isExpanded,
  onToggle,
}: {
  section: GameAwardsSectionProps;
  isExpanded: boolean;
  onToggle: () => void;
}) {
  if (section.offers.length === 0) return null;

  return (
    <Collapsible isExpanded={isExpanded} onExpandedChange={onToggle}>
      <CollapsibleTrigger className="w-full">
        <div className="flex items-center justify-between gap-4 p-4 rounded-lg bg-card/50 hover:bg-card/80 transition-colors cursor-pointer">
          <div className="flex items-center gap-4">
            <h2 className="text-2xl font-bold">{section.title}</h2>
            <Badge variant="outline" className="text-sm">
              {section.offers.length}
            </Badge>
          </div>
          <ChevronDown
            className={cn(
              "w-6 h-6 text-muted-foreground transition-transform duration-200",
              isExpanded && "rotate-180",
            )}
          />
        </div>
      </CollapsibleTrigger>
      <CollapsibleContent className="pt-6">
        <div className="grid gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {section.offers.map((offer) => (
            <OfferCard key={offer.id} offer={offer} size="md" />
          ))}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
