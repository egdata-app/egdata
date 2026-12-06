import { useContext } from "react";
import type { FeatureFlagName, FeatureFlags } from "@/lib/feature-flags";
import { FeatureFlagsContext } from "@/providers/feature-flags";

export function useFeatureFlags(): FeatureFlags {
  return useContext(FeatureFlagsContext);
}

export function useFeatureFlag(flag: FeatureFlagName): boolean {
  const flags = useContext(FeatureFlagsContext);
  return flags[flag];
}
