import { createFileRoute } from "@tanstack/react-router";
import { json } from "@tanstack/react-start";
import { auth } from "@/lib/auth";
import {
  DEFAULT_FEATURE_FLAGS,
  extractEpicAccountIdFromEmail,
  type FeatureFlags,
} from "@/lib/feature-flags";
import { buildRequestFeatureFlagContext, evaluateFeatureFlags } from "@/lib/feature-flags.server";
import getCountryCode from "@/lib/get-country-code";
import { DEFAULT_LOCALE } from "@/lib/supported-locales";
import { toLocale } from "@/paraglide/runtime.js";
import { getUserInformation, type Profile } from "@/queries/profiles";

const PROFILE_LOOKUP_TIMEOUT_MS = 1_500;
const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
} as const;

function parseCookiesSafe(cookieHeader: string | null): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;

  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;

    const rawName = trimmed.slice(0, eqIndex).trim();
    const rawValue = trimmed.slice(eqIndex + 1).trim();
    try {
      cookies[decodeURIComponent(rawName)] = decodeURIComponent(rawValue);
    } catch {
      cookies[rawName] = rawValue;
    }
  }

  return cookies;
}

async function fetchProfileWithTimeout(epicAccountId: string): Promise<Profile | null> {
  let timeoutId: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race<Profile | null>([
      getUserInformation(epicAccountId).catch(() => null),
      new Promise<null>((resolve) => {
        timeoutId = setTimeout(() => resolve(null), PROFILE_LOOKUP_TIMEOUT_MS);
      }),
    ]);
  } finally {
    if (timeoutId !== undefined) {
      clearTimeout(timeoutId);
    }
  }
}

export const Route = createFileRoute("/api/feature-flags")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const secFetchSite = request.headers.get("sec-fetch-site")?.toLowerCase();
        if (secFetchSite === "cross-site") {
          return json(
            { error: "Forbidden: cross-site requests are not allowed" },
            {
              status: 403,
              headers: NO_STORE_HEADERS,
            },
          );
        }

        const url = new URL(request.url);
        const cookies = parseCookiesSafe(request.headers.get("cookie"));
        const country = getCountryCode(url, cookies);
        const locale =
          toLocale(url.searchParams.get("locale")?.trim() ?? "") ??
          toLocale(cookies.PARAGLIDE_LOCALE ?? "") ??
          toLocale(cookies.user_locale ?? "") ??
          DEFAULT_LOCALE;
        const timezone = cookies.user_timezone;

        let session: Awaited<ReturnType<typeof auth.api.getSession>> = null;
        try {
          session = await auth.api.getSession({ headers: request.headers });
        } catch (error) {
          console.error(
            "Failed to load session in /api/feature-flags; continuing unauthenticated.",
            error,
          );
        }

        const epicAccountId = extractEpicAccountIdFromEmail(session?.user?.email);
        const profile = epicAccountId ? await fetchProfileWithTimeout(epicAccountId) : null;

        let flags: FeatureFlags = DEFAULT_FEATURE_FLAGS;
        try {
          flags = await evaluateFeatureFlags(
            buildRequestFeatureFlagContext({
              headers: request.headers,
              url,
              session,
              profile,
              country,
              locale,
              timezone,
            }),
          );
        } catch (error) {
          console.error(
            "Failed to evaluate feature flags in /api/feature-flags; using defaults.",
            error,
          );
          flags = DEFAULT_FEATURE_FLAGS;
        }

        return json(
          { flags },
          {
            headers: NO_STORE_HEADERS,
          },
        );
      },
    },
  },
});
