import { createContext, type ReactNode } from "react";
import { DEFAULT_FEATURE_FLAGS, type FeatureFlags } from "@/lib/feature-flags";

export const FeatureFlagsContext = createContext<FeatureFlags>(DEFAULT_FEATURE_FLAGS);

export function FeatureFlagsProvider({
  initialFlags,
  children,
}: {
  initialFlags?: FeatureFlags;
  children: ReactNode;
}) {
  return (
    <FeatureFlagsContext.Provider value={initialFlags ?? DEFAULT_FEATURE_FLAGS}>
      {children}
    </FeatureFlagsContext.Provider>
  );
}
