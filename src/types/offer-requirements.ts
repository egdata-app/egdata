export type RequirementsPlatform = "windows" | "macos";

export type RequirementsState =
  | "pending"
  | "in_progress"
  | "normalized"
  | "inherited"
  | "empty"
  | "stale"
  | "failed"
  | "unknown";

export interface RequirementOs {
  raw?: string | null;
  name?: string | null;
  version?: string | null;
  architecture?: string | null;
  minBuild?: string | null;
  rawEvidence?: string | null;
}

export interface RequirementCpuAlternative {
  raw?: string | null;
  manufacturer?: string | null;
  model?: string | null;
  hardwareId?: string | null;
  clockspeedGhz?: number | null;
  cores?: number | null;
  qualifiers?: string | null;
  rawEvidence?: string | null;
}

export interface RequirementGpuAlternative {
  raw?: string | null;
  manufacturer?: string | null;
  model?: string | null;
  hardwareId?: string | null;
  vramBytes?: number | null;
  vramFormatted?: string | null;
  qualifiers?: string | null;
  rawEvidence?: string | null;
}

export interface RequirementHardwareField<
  TAlt = RequirementCpuAlternative | RequirementGpuAlternative,
> {
  alternatives?: TAlt[] | null;
  genericConstraint?: string | null;
  rawEvidence?: string | null;
}

export interface RequirementMemory {
  raw?: string | null;
  bytes?: number | null;
  formatted?: string | null;
  isUnifiedMemory?: boolean | null;
  rawEvidence?: string | null;
}

export interface RequirementStorage {
  raw?: string | null;
  bytes?: number | null;
  formatted?: string | null;
  storageType?: string | null;
  isDynamicOrExpansion?: boolean | null;
  rawEvidence?: string | null;
}

export interface RequirementGraphicsApi {
  api?: string | null;
  version?: string | null;
  featureLevel?: string | null;
  rawEvidence?: string | null;
}

export interface RequirementTier {
  os?: RequirementOs | string | null;
  cpu?: RequirementHardwareField<RequirementCpuAlternative> | string | null;
  gpu?: RequirementHardwareField<RequirementGpuAlternative> | string | null;
  ram?: RequirementMemory | string | null;
  vram?: RequirementMemory | string | null;
  storage?: RequirementStorage | string | null;
  graphicsApis?: Array<RequirementGraphicsApi | string> | string | null;
  additionalNotes?: Array<Record<string, unknown> | string> | string | null;
  notes?: Array<Record<string, unknown> | string> | string | null;
  [key: string]: unknown;
}

export interface OfferRequirementsResult {
  namespace: string;
  offerId: string;
  platform: RequirementsPlatform;
  offerType: "BASE_GAME" | "DLC";
  inherited: boolean;
  isInherited: boolean;
  parentOfferId: string | null;
  parent: {
    namespace: string | null;
    offerId: string | null;
    relationshipType: string | null;
  } | null;
  state: RequirementsState;
  sourceGeneration: number;
  observedAt: string;
  requirements: {
    minimum: RequirementTier | null;
    recommended: RequirementTier | null;
  };
}

export interface OfferRequirements {
  windows: OfferRequirementsResult | null;
  macos: OfferRequirementsResult | null;
}
