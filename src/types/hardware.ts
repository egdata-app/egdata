export interface HardwareAppleSiliconConfig {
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
  createdAt: string | null;
  updatedAt: string | null;
}

export type HardwareFilterPlatform = "windows" | "macos";
export type HardwareFilterTier = "minimum" | "recommended";
