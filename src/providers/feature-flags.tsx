import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useSyncExternalStore, type ReactNode } from "react";
import { CountryContext } from "@/contexts/country";
import { LocaleContext } from "@/contexts/locale";
import { authClient } from "@/lib/auth-client";
import {
  DEFAULT_FEATURE_FLAGS,
  FEATURE_FLAGS_QUERY_KEY,
  normalizeFeatureFlags,
  type FeatureFlags,
} from "@/lib/feature-flags";

export const FeatureFlagsContext = createContext<FeatureFlags>(DEFAULT_FEATURE_FLAGS);

const emptySubscribe = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

async function fetchClientFeatureFlags(params: {
  country?: string;
  locale?: string;
}): Promise<FeatureFlags> {
  const search = new URLSearchParams();
  if (params.country) search.set("country", params.country);
  if (params.locale) search.set("locale", params.locale);
  const query = search.toString();

  const response = await fetch(query ? `/api/feature-flags?${query}` : "/api/feature-flags", {
    credentials: "same-origin",
    headers: {
      Accept: "application/json",
    },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch feature flags (HTTP ${response.status})`);
  }

  const payload = (await response.json()) as { flags?: unknown } | unknown;
  const rawFlags =
    payload && typeof payload === "object" && "flags" in payload
      ? (payload as { flags?: unknown }).flags
      : payload;

  return normalizeFeatureFlags(rawFlags);
}

export function FeatureFlagsProvider({
  initialFlags,
  children,
}: {
  initialFlags?: FeatureFlags;
  children: ReactNode;
}) {
  const queryClient = useQueryClient();
  const countryContext = useContext(CountryContext);
  const localeContext = useContext(LocaleContext);
  const isClient = useSyncExternalStore(emptySubscribe, getClientSnapshot, getServerSnapshot);

  const country = countryContext?.country;
  const locale = localeContext?.locale;

  const { data: session } = useQuery({
    queryKey: ["session"],
    queryFn: async () => {
      const { data } = await authClient.getSession();
      return data ?? null;
    },
    staleTime: 5 * 60_000,
    enabled: isClient,
  });

  const userKey = session?.user?.email ?? session?.user?.id ?? "anonymous";

  const { data: liveFlags } = useQuery({
    queryKey: [...FEATURE_FLAGS_QUERY_KEY, { userKey, country, locale }] as const,
    queryFn: () => fetchClientFeatureFlags({ country, locale }),
    enabled: isClient,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    retry: 1,
  });

  useEffect(() => {
    if (liveFlags) {
      queryClient.setQueryData(FEATURE_FLAGS_QUERY_KEY, liveFlags);
    }
  }, [liveFlags, queryClient]);

  const resolvedFlags = (isClient ? liveFlags : undefined) ?? initialFlags ?? DEFAULT_FEATURE_FLAGS;

  return (
    <FeatureFlagsContext.Provider value={resolvedFlags}>{children}</FeatureFlagsContext.Provider>
  );
}
