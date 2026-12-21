import { createRootRouteWithContext } from "@tanstack/react-router";
import { Link } from "@/components/app/localized-link";
import { Outlet, HeadContent, Scripts } from "@tanstack/react-router";
import { lazy, Suspense, useEffect, useMemo, type ReactNode } from "react";
import Navbar from "@/components/app/navbar";
import { queryOptions, type QueryClient } from "@tanstack/react-query";
import { CountryProvider } from "@/providers/country";
import getCountryCode from "@/lib/get-country-code";
import { parseCookieString } from "@/lib/parse-cookies";
import { SearchProvider } from "@/providers/global-search";
import { getUserInformation, type Profile } from "@/queries/profiles";
import { PreferencesProvider } from "@/providers/preferences";
import { CompareProvider } from "@/providers/compare";
import { LocaleProvider } from "@/providers/locale";
import { FeatureFlagsProvider } from "@/providers/feature-flags";
import { useFeatureFlag } from "@/hooks/use-feature-flags";
import {
  DEFAULT_FEATURE_FLAGS,
  FEATURE_FLAGS_QUERY_KEY,
  type FeatureFlags,
} from "@/lib/feature-flags";
import "@/lib/paraglide-strategy";
import i18n, { getCatalogChunkUrl } from "@/lib/i18n";
import { getLocale } from "@/paraglide/runtime.js";
import { localeFromPathname } from "@/lib/paraglide-strategy";
import { isRTL } from "@/lib/supported-locales";
import { useTranslation } from "@/lib/paraglide-react";
import { CookiesProvider } from "@/providers/cookies";
import { Base64Utils } from "@/lib/base-64";
import type { EpicToken } from "@/types/epic";
import type { auth } from "@/lib/auth";
import { authClient } from "@/lib/auth-client";
import { Toaster } from "@/components/ui/sonner";
import "@/styles.css";
import { ExtensionProvider } from "@/providers/extension";
import { VideoProvider } from "@/providers/offers-video";
import { GlobalBackground } from "@/components/app/global-background";
import { ProofOfWorkRecoveryNotice } from "@/components/app/pow-recovery-notice";
import "../registerSW";
import type { CookiesSelection } from "@/contexts/cookies";
import { captureError } from "@/lib/pulse-telemetry";
import { httpClient } from "@/lib/http-client";
import plusJakartaSansLatinUrl from "@/assets/fonts/plus-jakarta-sans/plus-jakarta-sans-latin.woff2?url";
import soraLatinUrl from "@/assets/fonts/sora/sora-latin.woff2?url";
import { DEFAULT_OG_IMAGE_URL } from "@/lib/og";

const staticAssetOrigin = /^https?:\/\//.test(plusJakartaSansLatinUrl)
  ? new URL(plusJakartaSansLatinUrl).origin
  : null;

const Devtools = import.meta.env.DEV
  ? lazy(async () => {
      const [{ TanStackDevtools }, { ReactQueryDevtoolsPanel }, { TanStackRouterDevtoolsPanel }] =
        await Promise.all([
          import("@tanstack/react-devtools"),
          import("@tanstack/react-query-devtools"),
          import("@tanstack/react-router-devtools"),
        ]);

      return {
        default: function RootDevtools() {
          return (
            <TanStackDevtools
              plugins={[
                {
                  name: "Tanstack Query",
                  render: <ReactQueryDevtoolsPanel />,
                },
                {
                  name: "Tanstack Router",
                  render: <TanStackRouterDevtoolsPanel />,
                },
              ]}
            />
          );
        },
      };
    })
  : null;

async function fetchServerWebApiKey(
  headers?: Headers | Record<string, string | string[] | undefined>,
): Promise<string | null> {
  if (!import.meta.env.SSR) return null;
  try {
    const { mintWebEphemeralTokenFromRequest } = await import("@/lib/ephemeral-key.server");
    const { token } = mintWebEphemeralTokenFromRequest(headers);
    return token;
  } catch (error) {
    console.error("Failed to mint SSR webApiKey", error);
    return null;
  }
}

type SessionData = {
  session: typeof auth.$Infer.Session.session;
  user: typeof auth.$Infer.Session.user;
} | null;

const getClientSession = queryOptions<SessionData>({
  queryKey: ["session"],
  queryFn: async () => {
    const { data } = await authClient.getSession();
    return data ?? null;
  },
  staleTime: 5 * 60_000,
});

type Context = {
  queryClient: QueryClient;
  cookies?: Record<string, string>;
  epicToken?: EpicToken | null;
  country?: string;
  session?: SessionData | undefined;
  locale?: string;
  timezone?: string;
  analyticsCookies?: Record<string, string> | null;
  webApiKey?: string | null;
  featureFlags?: FeatureFlags;
};

export const Route = createRootRouteWithContext<Context>()({
  component: RootComponent,

  loader: ({ context }) => {
    return {
      country: context.country,
      locale: context.locale,
      timezone: context.timezone,
      analyticsCookies: context.analyticsCookies,
      webApiKey: context.webApiKey ?? null,
      featureFlags: context.featureFlags ?? DEFAULT_FEATURE_FLAGS,
    };
  },

  // @ts-expect-error - loader return type
  beforeLoad: async ({ context }) => {
    const { queryClient } = context;

    let url: URL;
    let cookies: Record<string, string>;
    let session: SessionData;
    let webApiKey: string | null = null;
    let requestHeaders: Headers | Record<string, string | string[] | undefined> | undefined;

    if (import.meta.env.SSR) {
      const { getCookies, getRequestHeaders, getRequestUrl } = await import("@/lib/start-server");
      const reqUrl = getRequestUrl();
      const headers = getRequestHeaders();
      requestHeaders = headers;

      url = new URL(reqUrl);
      cookies = getCookies();

      webApiKey = await fetchServerWebApiKey(headers);
      if (webApiKey) {
        httpClient.setWebApiKey(webApiKey);
      }

      // server session (headers carry auth)
      session = null;
      try {
        const { auth } = await import("@/lib/auth");
        session = await auth.api.getSession({ headers });
      } catch (error) {
        console.error(
          "Failed to load SSR session. Continuing unauthenticated (check Better Auth server configuration if unexpected).",
          error,
        );
        captureError(error, {
          source: "root.beforeLoad.session",
        });
        session = null;
      }

      queryClient.setQueryData(getClientSession.queryKey, session);
    } else {
      url = new URL(window.location.href);

      // client cookies
      const cookieHeader = typeof document?.cookie === "string" ? document.cookie : "";
      const parsedCookies = parseCookieString(cookieHeader);
      cookies = Object.fromEntries(Object.entries(parsedCookies).map(([k, v]) => [k, v || ""]));

      // client session via React Query (non-blocking when already cached)
      const cachedSession = queryClient.getQueryData(getClientSession.queryKey);
      if (cachedSession !== undefined) {
        session = cachedSession;
        void queryClient.prefetchQuery(getClientSession);
      } else {
        session = await queryClient.ensureQueryData(getClientSession);
      }
    }

    // derived values from cookies/url
    const country = getCountryCode(url, cookies);
    const locale = localeFromPathname(url.pathname) ?? getLocale();
    const timezone = cookies.user_timezone;
    let analyticsCookies: Record<string, string> | null = null;
    if (cookies.EGDATA_COOKIES_2) {
      try {
        analyticsCookies = JSON.parse(Base64Utils.decode(cookies.EGDATA_COOKIES_2));
      } catch {
        analyticsCookies = null;
      }
    }

    // warm user cache if we know the email
    let userProfile: Profile | null = null;
    if (session?.user?.email) {
      const id = session.user.email.split("@")[0];
      const userProfileQuery = {
        queryKey: ["user", { id }],
        queryFn: () => getUserInformation(id).catch(() => null),
      };

      if (import.meta.env.SSR) {
        await queryClient.prefetchQuery(userProfileQuery);
        userProfile = queryClient.getQueryData<Profile | null>(userProfileQuery.queryKey) ?? null;
      } else {
        void queryClient.prefetchQuery(userProfileQuery);
      }
    }

    let featureFlags: FeatureFlags = DEFAULT_FEATURE_FLAGS;

    if (import.meta.env.SSR) {
      try {
        const { buildRequestFeatureFlagContext, evaluateFeatureFlags } =
          await import("@/lib/feature-flags.server");
        featureFlags = await evaluateFeatureFlags(
          buildRequestFeatureFlagContext({
            headers: requestHeaders,
            url,
            session,
            profile: userProfile,
            country,
            locale,
            timezone,
          }),
        );
      } catch (error) {
        console.error("Failed to evaluate SSR feature flags; using defaults.", error);
        featureFlags = DEFAULT_FEATURE_FLAGS;
      }

      queryClient.setQueryData(FEATURE_FLAGS_QUERY_KEY, featureFlags);
    } else {
      featureFlags =
        queryClient.getQueryData<FeatureFlags>(FEATURE_FLAGS_QUERY_KEY) ?? DEFAULT_FEATURE_FLAGS;
    }

    return {
      country,
      locale,
      timezone,
      analyticsCookies,
      cookies,
      session,
      webApiKey,
      featureFlags,
    };
  },

  notFoundComponent() {
    return <NotFoundPage />;
  },

  head: () => ({
    links: [
      { rel: "preconnect", href: "https://cdn1.epicgames.com/" },
      { rel: "preconnect", href: "https://api.egdata.app/" },
      { rel: "preconnect", href: "https://cdn.egdata.app/" },
      ...(staticAssetOrigin
        ? [{ rel: "preconnect", href: staticAssetOrigin, crossOrigin: "anonymous" as const }]
        : []),
      {
        rel: "icon",
        type: "image/png",
        sizes: "32x32",
        href: "/favicon-32x32.png",
      },
      {
        rel: "icon",
        type: "image/png",
        sizes: "16x16",
        href: "/favicon-16x16.png",
      },
      {
        rel: "apple-touch-icon",
        sizes: "180x180",
        href: "/apple-touch-icon.png",
      },
      { rel: "manifest", href: "/site.webmanifest" },
      { rel: "mask-icon", href: "/safari-pinned-tab.svg", color: "#5bbad5" },
      {
        rel: "preload",
        href: plusJakartaSansLatinUrl,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
      {
        rel: "preload",
        href: soraLatinUrl,
        as: "font",
        type: "font/woff2",
        crossOrigin: "anonymous",
      },
    ],
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: i18n.t("meta.title") },
      {
        name: "description",
        content: i18n.t("meta.description"),
      },
      {
        name: "keywords",
        content: [
          "Epic Games Store",
          "EGS",
          "Epic Games Database",
          "EGS Database",
          "game prices",
          "game sales",
          "discounts",
          "player count",
          "game size",
          "system requirements",
          "release date",
          "free games",
          "upcoming releases",
          "game files",
          "file list",
          "game assets",
          "historical data",
          "price tracker",
          "EGS tracker",
          "PC games",
          "data mining",
          "Epic Games API",
          "egdata",
          "egstore",
          "eos",
        ].join(", "),
      },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@egdataapp" },
      { name: "twitter:title", content: i18n.t("meta.twitterTitle") },
      {
        name: "twitter:description",
        content: i18n.t("meta.twitterDescription"),
      },
      {
        name: "twitter:image",
        content: DEFAULT_OG_IMAGE_URL,
      },
      { name: "twitter:image:alt", content: i18n.t("meta.twitterImageAlt") },
      { property: "og:title", content: i18n.t("meta.ogTitle") },
      { property: "og:type", content: "website" },
      { property: "og:url", content: "https://egdata.app" },
      {
        property: "og:image",
        content: DEFAULT_OG_IMAGE_URL,
      },
      { property: "og:image:alt", content: i18n.t("meta.ogImageAlt") },
      {
        property: "og:description",
        content: i18n.t("meta.ogDescription"),
      },
    ],
    scripts: import.meta.env.DEV
      ? []
      : [
          {
            src: "https://analytics.egdata.app/script.js",
            async: true,
            "data-website-id": "931f85f9-f8b6-422c-882d-04864194435b",
          } as any,
          {
            src: "https://insights.egdata.app/egdata.js",
            defer: true,
            "data-site": "default",
            "data-endpoint": "https://insights.egdata.app/api/events",
          } as any,
          {
            src: "https://relay.egdata.app/relay.js",
            defer: true,
          } as any,
        ],
  }),
});

function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <div className="w-full h-full flex flex-col items-start justify-center">
      <h2>{t("notFound.title")}</h2>
    </div>
  );
}

function FooterBlogLink() {
  const { t } = useTranslation();
  const blogEnabled = useFeatureFlag("blog");

  if (!blogEnabled) return null;

  return (
    <Link
      to="/{-$locale}/blog"
      className="block text-muted-foreground hover:text-primary transition-colors"
    >
      {t("footer.blog")}
    </Link>
  );
}

function RootComponent() {
  return (
    <RootDocument>
      <VideoProvider>
        <GlobalBackground />
        <Outlet />
      </VideoProvider>
    </RootDocument>
  );
}

function RootDocument({ children }: Readonly<{ children: ReactNode }>) {
  const { country, locale, timezone, analyticsCookies, webApiKey, featureFlags } =
    Route.useLoaderData() as Context;
  const resolvedFeatureFlags = featureFlags ?? DEFAULT_FEATURE_FLAGS;
  const { t } = useTranslation();
  const dir = isRTL(locale ?? "en-US") ? "rtl" : "ltr";

  // Start the catalog download with the document instead of after the entry
  // chunk runs; the client entry then hydrates without waiting a round trip.
  const catalogChunkUrl = useMemo(() => {
    const url = getCatalogChunkUrl(locale ?? getLocale());

    if (url) return url;
    if (typeof document === "undefined") return undefined;

    // Hydration: mirror the tag rendered by the server so React sees the same head.
    return (
      document.querySelector<HTMLLinkElement>("link[data-i18n-catalog]")?.getAttribute("href") ??
      undefined
    );
  }, [locale]);

  // Hydrate webApiKey synchronously on initial client render
  if (webApiKey && !httpClient.getWebApiKey()) {
    httpClient.setWebApiKey(webApiKey);
  }

  useEffect(() => {
    if (webApiKey) {
      httpClient.setWebApiKey(webApiKey);
    }
    // Proactive refresh before 30m token expiration
    const refreshInterval = setInterval(
      () => {
        void httpClient.refreshWebApiKey();
      },
      25 * 60 * 1000,
    );
    return () => clearInterval(refreshInterval);
  }, [webApiKey]);
  // EGData is dark-only. The palette lives in `:root` (see styles.css); the
  // `dark` class keeps the React Aria/shadcn components' `dark:` variants on.
  return (
    <html lang={locale ?? "en"} dir={dir} className="dark">
      <head>
        {catalogChunkUrl ? (
          <link
            rel="modulepreload"
            href={catalogChunkUrl}
            crossOrigin="anonymous"
            data-i18n-catalog=""
          />
        ) : null}
        <HeadContent />
      </head>
      <body className="antialiased">
        <GlobalBackground />
        <div className="relative z-[1] overflow-x-clip">
          <LocaleProvider initialLocale={locale} initialTimezone={timezone}>
            <CountryProvider defaultCountry={country || "US"}>
              <FeatureFlagsProvider initialFlags={resolvedFeatureFlags}>
                <CompareProvider>
                  <SearchProvider>
                    <Navbar />
                    <div className="md:container mx-auto pt-6">
                      <PreferencesProvider>
                        <CookiesProvider
                          initialSelection={analyticsCookies as unknown as CookiesSelection}
                        >
                          <ExtensionProvider>{children}</ExtensionProvider>
                        </CookiesProvider>
                      </PreferencesProvider>
                    </div>
                    <Toaster />
                    <ProofOfWorkRecoveryNotice />
                    <footer className="mt-12 border-t border-border/40">
                      <div
                        className="h-px w-full"
                        style={{
                          background:
                            "linear-gradient(to right, transparent, hsl(199 100% 50% / 0.28), transparent)",
                        }}
                      />
                      <div className="py-8 px-4 md:px-6">
                        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-6 max-w-5xl mx-auto">
                          <div className="space-y-2">
                            <Link to="/{-$locale}" className="flex items-center gap-2">
                              <img
                                src="https://cdn.egdata.app/logo_simple_white_clean.png"
                                alt={t("footer.logoAlt")}
                                width={28}
                                height={28}
                              />
                              <span className="text-base font-display font-bold tracking-tight text-foreground">
                                {t("common.appName")}
                              </span>
                            </Link>
                            <p className="text-xs text-muted-foreground max-w-sm leading-relaxed">
                              {t("footer.disclaimer")}
                            </p>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-10 gap-y-3 text-sm">
                            <div className="space-y-2">
                              <h4 className="text-xs uppercase tracking-wider text-muted-foreground/70 font-display">
                                {t("footer.legal")}
                              </h4>
                              <Link
                                to="/{-$locale}/privacy"
                                className="block text-muted-foreground hover:text-primary transition-colors"
                              >
                                {t("footer.privacyPolicy")}
                              </Link>
                              <Link
                                to="/{-$locale}/notifications"
                                className="block text-muted-foreground hover:text-primary transition-colors"
                              >
                                {t("footer.notifications")}
                              </Link>
                            </div>
                            <div className="space-y-2">
                              <h4 className="text-xs uppercase tracking-wider text-muted-foreground/70 font-display">
                                {t("footer.resources")}
                              </h4>
                              <a
                                href="https://devs.egdata.app"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex w-fit items-center gap-2 text-muted-foreground hover:text-primary transition-colors"
                              >
                                <span>{t("footer.developerPortal")}</span>
                                <span className="rounded-full border border-primary/30 bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                                  {t("footer.newBadge")}
                                </span>
                              </a>
                              <FooterBlogLink />
                              <Link
                                to="/{-$locale}/changelog"
                                className="block text-muted-foreground hover:text-primary transition-colors"
                              >
                                {t("footer.changelog")}
                              </Link>
                            </div>
                            <div className="space-y-2">
                              <h4 className="text-xs uppercase tracking-wider text-muted-foreground/70 font-display">
                                {t("footer.community")}
                              </h4>
                              <a
                                href="https://flagpedia.net"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block text-muted-foreground hover:text-primary transition-colors"
                              >
                                {t("footer.flagsByFlagpedia")}
                              </a>
                              <span className="flex items-center gap-1 text-muted-foreground">
                                {t("footer.madeIn")}{" "}
                                <img
                                  src="https://flagcdn.com/16x12/eu.webp"
                                  alt="EU Flag"
                                  className="inline"
                                />
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </footer>
                  </SearchProvider>
                </CompareProvider>
              </FeatureFlagsProvider>
            </CountryProvider>
          </LocaleProvider>
        </div>

        {Devtools ? (
          <Suspense fallback={null}>
            <Devtools />
          </Suspense>
        ) : null}
        <Scripts />
      </body>
    </html>
  );
}
