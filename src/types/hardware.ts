export type HardwareKind = "cpu" | "gpu" | "soc";

export interface HardwareAppleSiliconConfig {
  chip?: string | null;
  cores?: number | null;
  gpuCores?: number | null;
}

export interface HardwareVariant {
  formFactor?: string | null;
  vramBytes?: number | null;
  vramFormatted?: string | null;
  appleSiliconConfig?: HardwareAppleSiliconConfig | null;
}

export type HardwareSpecs = Record<string, unknown>;
export type HardwareResearchedSpecs = Record<string, unknown>;

export type HardwareFilterPlatform = "windows" | "macos";
export type HardwareFilterTier = "minimum" | "recommended";
export type HardwareCompatibilityMode = "playable" | "strict" | "borderline" | "exact";
export type HardwareOffersSort = "releaseDate" | "lastModifiedDate" | "creationDate";

export interface HardwarePerformanceEstimate {
  component: "cpu" | "gpu";
  platform: HardwareFilterPlatform;
  methodVersion: string;
  label: string;
  point: number;
  lower: number;
  upper: number;
  rationale: string | null;
  sourceUrls: string[];
  observedAt: string | null;
}

export interface HardwareCompatibilityMeta {
  platform: HardwareFilterPlatform | null;
  tier: HardwareFilterTier | null;
  mode: HardwareCompatibilityMode;
  includeGeneric: boolean;
  hasScore: boolean;
}

export interface HardwareEntry {
  id: string;
  kind: string | null;
  name: string | null;
  normalizedName: string | null;
  aliases: string[];
  manufacturer: string | null;
  model: string | null;
  variant: HardwareVariant | null;
  verificationStatus: string | null;
  specs: HardwareSpecs | null;
  researchedSpecs?: HardwareResearchedSpecs | null;
  performanceEstimates?: HardwarePerformanceEstimate[];
  createdAt: string | null;
  updatedAt: string | null;
}
