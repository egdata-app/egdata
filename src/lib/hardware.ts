import type {
  HardwareEntry,
  HardwareFilterPlatform,
  HardwareFilterTier,
} from "../types/hardware.ts";
import type {
  OfferRequirements,
  RequirementCpuAlternative,
  RequirementGpuAlternative,
  RequirementGraphicsApi,
  RequirementHardwareField,
  RequirementMemory,
  RequirementOs,
  RequirementStorage,
  RequirementTier,
} from "../types/offer-requirements.ts";

export type HardwareHighlightKind = "cores" | "vram" | "architecture" | "clock" | "formFactor";

export interface HardwareHighlight {
  kind: HardwareHighlightKind;
  value: string;
}

export interface HardwareSpecRow {
  id: string;
  labelKey?: string;
  fallbackLabel: string;
  value: string;
}

export type HardwareDetailTab = "offers" | "items";

export interface HardwareDetailSearch {
  tab: HardwareDetailTab;
  platform: "" | HardwareFilterPlatform;
  tier: "" | HardwareFilterTier;
  q: string;
  offerType: string;
  page: number;
  pageSize: number;
  view: "cards" | "list";
}

function asNonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function asFiniteNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

function normalizeSpecKey(key: string): string {
  return key.toLowerCase().replace(/[\s_-]+/g, "");
}

function humanizeKey(key: string): string {
  const spaced = key
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!spaced) return key;
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function capitalizeWord(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

function joinManufacturerAndName(manufacturer: string | null | undefined, label: string): string {
  const cleanLabel = label.trim();
  const cleanMfg = manufacturer?.trim();
  if (!cleanMfg) return cleanLabel;
  if (cleanLabel.toLowerCase().startsWith(cleanMfg.toLowerCase())) {
    return cleanLabel;
  }
  return `${cleanMfg} ${cleanLabel}`;
}

export function formatHardwareIdFallback(id: string): string {
  const stripped = id.replace(/^hw_[a-z0-9]+_/i, "");
  const formatted = stripped.replace(/[-_]+/g, " ").replace(/\s+/g, " ").trim();
  return formatted || id;
}

export function getHardwareDisplayName(
  entry: Pick<HardwareEntry, "manufacturer" | "model" | "name" | "id">,
): string {
  const model = asNonEmptyString(entry.model);
  if (model) {
    return joinManufacturerAndName(entry.manufacturer, model);
  }
  const name = asNonEmptyString(entry.name);
  if (name) {
    return joinManufacturerAndName(entry.manufacturer, name);
  }
  return formatHardwareIdFallback(entry.id);
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const rounded = value >= 10 || Number.isInteger(value) ? value.toFixed(1) : value.toFixed(2);
  return `${Number(rounded)} ${units[unitIndex]}`;
}

function formatGhz(value: unknown): string | null {
  const num = asFiniteNumber(value);
  if (num !== null && num > 0) {
    return `${num} GHz`;
  }
  const str = asNonEmptyString(value);
  if (!str) return null;
  return /ghz/i.test(str) ? str : `${str} GHz`;
}

function normalizeFormFactor(value: unknown): string | null {
  const str = asNonEmptyString(value);
  if (!str || str.toLowerCase() === "unknown") return null;
  return capitalizeWord(str.toLowerCase());
}

function buildNormalizedSpecMap(
  specs: Record<string, unknown> | null | undefined,
): Map<string, unknown> {
  const map = new Map<string, unknown>();
  if (!specs || typeof specs !== "object") return map;
  for (const [key, value] of Object.entries(specs)) {
    const normalized = normalizeSpecKey(key);
    if (!map.has(normalized) || map.get(normalized) === null || map.get(normalized) === undefined) {
      map.set(normalized, value);
    }
  }
  return map;
}

function firstSpecValue(map: Map<string, unknown>, keys: string[]): unknown {
  for (const key of keys) {
    const value = map.get(key);
    if (value !== undefined && value !== null && value !== "") {
      return value;
    }
  }
  return undefined;
}

function getAppleSiliconConfig(entry: HardwareEntry): {
  cores: number | null;
  gpuCores: number | null;
} {
  const specsConfig =
    entry.specs &&
    typeof entry.specs.appleSiliconConfig === "object" &&
    entry.specs.appleSiliconConfig
      ? (entry.specs.appleSiliconConfig as Record<string, unknown>)
      : null;
  const variantConfig = entry.variant?.appleSiliconConfig ?? null;

  const cores = asFiniteNumber(specsConfig?.cores ?? variantConfig?.cores);
  const gpuCores = asFiniteNumber(specsConfig?.gpuCores ?? variantConfig?.gpuCores);
  return { cores, gpuCores };
}

function resolveVramText(entry: HardwareEntry, map: Map<string, unknown>): string | null {
  const specFormatted = asNonEmptyString(map.get("vramformatted"));
  if (specFormatted) return specFormatted;
  const variantFormatted = asNonEmptyString(entry.variant?.vramFormatted);
  if (variantFormatted) return variantFormatted;

  const specBytes = asFiniteNumber(map.get("vrambytes"));
  if (specBytes !== null && specBytes > 0) return formatBytes(specBytes);

  const variantBytes = asFiniteNumber(entry.variant?.vramBytes);
  if (variantBytes !== null && variantBytes > 0) return formatBytes(variantBytes);

  const vramGb = asFiniteNumber(map.get("vramgb"));
  if (vramGb !== null && vramGb > 0) return `${vramGb} GB`;

  return null;
}

export function extractHardwareHighlights(entry: HardwareEntry): HardwareHighlight[] {
  const map = buildNormalizedSpecMap(entry.specs);
  const appleConfig = getAppleSiliconConfig(entry);
  const highlights: HardwareHighlight[] = [];

  const cores = asFiniteNumber(firstSpecValue(map, ["cores", "cpucores"])) ?? appleConfig.cores;
  const threads = asFiniteNumber(firstSpecValue(map, ["threads", "cputhreads"]));
  if (cores !== null && cores > 0) {
    if (threads !== null && threads > 0) {
      highlights.push({ kind: "cores", value: `${cores}C / ${threads}T` });
    } else {
      highlights.push({ kind: "cores", value: `${cores} cores` });
    }
  }

  const vram = resolveVramText(entry, map);
  if (vram) {
    highlights.push({
      kind: "vram",
      value: /vram/i.test(vram) ? vram : `${vram} VRAM`,
    });
  }

  const architecture = asNonEmptyString(
    firstSpecValue(map, ["architecture", "cpuarchitecture", "gpuarchitecture"]),
  );
  if (architecture) {
    highlights.push({ kind: "architecture", value: architecture });
  }

  const formFactor =
    normalizeFormFactor(map.get("formfactor")) ?? normalizeFormFactor(entry.variant?.formFactor);
  if (formFactor) {
    highlights.push({ kind: "formFactor", value: formFactor });
  }

  if (!cores && !vram) {
    const baseClockNum = asFiniteNumber(
      firstSpecValue(map, ["baseclockghz", "baseclock", "basefrequency"]),
    );
    const boostClockNum = asFiniteNumber(
      firstSpecValue(map, ["maxboostclockghz", "boostclockghz", "maxturbofrequency", "boostclock"]),
    );
    if (baseClockNum !== null && boostClockNum !== null && boostClockNum > baseClockNum) {
      highlights.push({ kind: "clock", value: `${baseClockNum}–${boostClockNum} GHz` });
    } else {
      const singleClock =
        formatGhz(firstSpecValue(map, ["baseclockghz", "baseclock", "basefrequency"])) ??
        formatGhz(
          firstSpecValue(map, [
            "maxboostclockghz",
            "boostclockghz",
            "maxturbofrequency",
            "boostclock",
          ]),
        );
      if (singleClock) {
        highlights.push({ kind: "clock", value: singleClock });
      }
    }
  }

  return highlights;
}

const HANDLED_SPEC_KEYS = new Set([
  "architecture",
  "cpuarchitecture",
  "gpuarchitecture",
  "cores",
  "cpucores",
  "threads",
  "cputhreads",
  "baseclockghz",
  "baseclock",
  "basefrequency",
  "maxboostclockghz",
  "boostclockghz",
  "maxturbofrequency",
  "boostclock",
  "vrambytes",
  "vramformatted",
  "vramgb",
  "memorytype",
  "memorysupport",
  "memorybuswidthbits",
  "socket",
  "formfactor",
  "launchyear",
  "releaseyear",
  "integratedgraphics",
  "integratedgpu",
  "interface",
  "gpuchip",
  "applesiliconconfig",
]);

function formatExtraSpecValue(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (!trimmed || trimmed.toLowerCase() === "unknown") return null;
    return trimmed;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : null;
  }
  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }
  if (Array.isArray(value)) {
    const parts = value.map(formatExtraSpecValue).filter((v): v is string => Boolean(v));
    return parts.length > 0 ? parts.join(", ") : null;
  }
  return null;
}

export function extractHardwareSpecRows(entry: HardwareEntry): HardwareSpecRow[] {
  const map = buildNormalizedSpecMap(entry.specs);
  const appleConfig = getAppleSiliconConfig(entry);
  const rows: HardwareSpecRow[] = [];

  const pushRow = (id: string, labelKey: string, fallbackLabel: string, value: string | null) => {
    if (value) {
      rows.push({ id, labelKey, fallbackLabel, value });
    }
  };

  pushRow(
    "architecture",
    "hardware.specs.architecture",
    "Architecture",
    asNonEmptyString(firstSpecValue(map, ["architecture", "cpuarchitecture", "gpuarchitecture"])),
  );

  const cores = asFiniteNumber(firstSpecValue(map, ["cores", "cpucores"])) ?? appleConfig.cores;
  pushRow("cores", "hardware.specs.cores", "Cores", cores !== null ? String(cores) : null);

  const threads = asFiniteNumber(firstSpecValue(map, ["threads", "cputhreads"]));
  pushRow(
    "threads",
    "hardware.specs.threads",
    "Threads",
    threads !== null ? String(threads) : null,
  );

  if (appleConfig.gpuCores !== null) {
    pushRow(
      "appleSiliconGpuCores",
      "hardware.specs.appleSiliconGpuCores",
      "GPU Cores",
      String(appleConfig.gpuCores),
    );
  }

  pushRow(
    "baseClock",
    "hardware.specs.baseClock",
    "Base Clock",
    formatGhz(firstSpecValue(map, ["baseclockghz", "baseclock", "basefrequency"])),
  );

  pushRow(
    "boostClock",
    "hardware.specs.boostClock",
    "Boost Clock",
    formatGhz(
      firstSpecValue(map, ["maxboostclockghz", "boostclockghz", "maxturbofrequency", "boostclock"]),
    ),
  );

  pushRow("vram", "hardware.specs.vram", "VRAM", resolveVramText(entry, map));

  pushRow(
    "memoryType",
    "hardware.specs.memoryType",
    "Memory Type",
    asNonEmptyString(firstSpecValue(map, ["memorytype", "memorysupport"])),
  );

  const busBits = asFiniteNumber(map.get("memorybuswidthbits"));
  pushRow(
    "memoryBus",
    "hardware.specs.memoryBus",
    "Memory Bus",
    busBits !== null && busBits > 0 ? `${busBits}-bit` : null,
  );

  pushRow("socket", "hardware.specs.socket", "Socket", asNonEmptyString(map.get("socket")));

  pushRow(
    "interface",
    "hardware.specs.interface",
    "Interface",
    asNonEmptyString(map.get("interface")),
  );

  pushRow("gpuChip", "hardware.specs.gpuChip", "GPU Chip", asNonEmptyString(map.get("gpuchip")));

  pushRow(
    "integratedGraphics",
    "hardware.specs.integratedGraphics",
    "Integrated Graphics",
    asNonEmptyString(firstSpecValue(map, ["integratedgraphics", "integratedgpu"])),
  );

  const formFactor =
    normalizeFormFactor(map.get("formfactor")) ?? normalizeFormFactor(entry.variant?.formFactor);
  pushRow("formFactor", "hardware.specs.formFactor", "Form Factor", formFactor);

  const launchYear = asFiniteNumber(firstSpecValue(map, ["launchyear", "releaseyear"]));
  pushRow(
    "launchYear",
    "hardware.specs.launchYear",
    "Release Year",
    launchYear !== null && launchYear > 0 ? String(launchYear) : null,
  );

  if (entry.specs && typeof entry.specs === "object") {
    for (const [rawKey, rawValue] of Object.entries(entry.specs)) {
      const normalized = normalizeSpecKey(rawKey);
      if (HANDLED_SPEC_KEYS.has(normalized)) continue;
      const formatted = formatExtraSpecValue(rawValue);
      if (!formatted) continue;
      rows.push({
        id: `extra-${normalized}`,
        fallbackLabel: humanizeKey(rawKey),
        value: formatted,
      });
    }
  }

  return rows;
}

export function extractOfferHardwareIds(
  requirements: OfferRequirements | null | undefined,
): string[] {
  if (!requirements) return [];
  const seen = new Set<string>();

  for (const platformResult of [requirements.windows, requirements.macos]) {
    if (!platformResult?.requirements) continue;
    for (const tier of [
      platformResult.requirements.minimum,
      platformResult.requirements.recommended,
    ]) {
      if (!tier) continue;
      for (const key of ["cpu", "gpu"] as const) {
        const field = tier[key];
        if (!field || typeof field !== "object") continue;
        const alternatives = (field as RequirementHardwareField).alternatives;
        if (!Array.isArray(alternatives)) continue;
        for (const alt of alternatives) {
          const hardwareId = asNonEmptyString(alt?.hardwareId);
          if (hardwareId) {
            seen.add(hardwareId);
          }
        }
      }
    }
  }

  return [...seen];
}

export function getHardwareAlternativeDisplayName(
  alt: RequirementCpuAlternative | RequirementGpuAlternative,
  resolved?: HardwareEntry | null,
): string {
  if (resolved) {
    return getHardwareDisplayName(resolved);
  }
  const model = asNonEmptyString(alt.model);
  if (model) {
    return joinManufacturerAndName(alt.manufacturer, model);
  }
  const raw = asNonEmptyString(alt.raw) ?? asNonEmptyString(alt.rawEvidence);
  if (raw) return raw;
  const hardwareId = asNonEmptyString(alt.hardwareId);
  return hardwareId ? formatHardwareIdFallback(hardwareId) : "";
}

export function formatRequirementOs(value: unknown): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "string") return value.trim();
  if (typeof value !== "object") return String(value);

  const os = value as RequirementOs;
  const name = asNonEmptyString(os.name);
  const version = asNonEmptyString(os.version);
  const architecture = asNonEmptyString(os.architecture);
  const minBuild = asNonEmptyString(os.minBuild);
  const raw = asNonEmptyString(os.raw) ?? asNonEmptyString(os.rawEvidence);

  if (name && version) {
    const parts = [`${name} ${version}`];
    if (architecture) parts.push(`(${architecture})`);
    if (minBuild) parts.push(`(Build ${minBuild})`);
    return parts.join(" ");
  }

  if (raw) return raw;
  if (name) {
    return architecture ? `${name} (${architecture})` : name;
  }
  return "";
}

export function parseRequirementMemory(
  value: unknown,
): { text: string; isUnifiedMemory: boolean } | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? { text: trimmed, isUnifiedMemory: false } : null;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0
      ? { text: String(value), isUnifiedMemory: false }
      : null;
  }
  if (typeof value !== "object") return null;

  const mem = value as RequirementMemory;
  const formatted = asNonEmptyString(mem.formatted);
  const bytes = asFiniteNumber(mem.bytes);
  const raw = asNonEmptyString(mem.raw) ?? asNonEmptyString(mem.rawEvidence);

  const text = formatted ?? (bytes !== null && bytes > 0 ? formatBytes(bytes) : null) ?? raw ?? "";
  if (!text) return null;

  return {
    text,
    isUnifiedMemory: Boolean(mem.isUnifiedMemory),
  };
}

export function parseRequirementStorage(
  value: unknown,
): { text: string; storageType: string | null; isDynamicOrExpansion: boolean } | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? { text: trimmed, storageType: null, isDynamicOrExpansion: false } : null;
  }
  if (typeof value === "number") {
    return Number.isFinite(value) && value > 0
      ? { text: String(value), storageType: null, isDynamicOrExpansion: false }
      : null;
  }
  if (typeof value !== "object") return null;

  const storage = value as RequirementStorage;
  const formatted = asNonEmptyString(storage.formatted);
  const bytes = asFiniteNumber(storage.bytes);
  const raw = asNonEmptyString(storage.raw) ?? asNonEmptyString(storage.rawEvidence);
  const rawType = asNonEmptyString(storage.storageType);
  const storageType = rawType && rawType.toLowerCase() !== "any" ? rawType : null;

  const text = formatted ?? (bytes !== null && bytes > 0 ? formatBytes(bytes) : null) ?? raw ?? "";
  if (!text) return null;

  return {
    text,
    storageType,
    isDynamicOrExpansion: Boolean(storage.isDynamicOrExpansion),
  };
}

export function parseRequirementGraphicsApis(value: unknown): string[] {
  if (value === null || value === undefined) return [];
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }
  if (!Array.isArray(value)) return [];

  const result: string[] = [];
  for (const item of value) {
    if (typeof item === "string") {
      const trimmed = item.trim();
      if (trimmed) result.push(trimmed);
      continue;
    }
    if (item && typeof item === "object") {
      const entry = item as RequirementGraphicsApi;
      const api = asNonEmptyString(entry.api);
      const version = asNonEmptyString(entry.version);
      const featureLevel = asNonEmptyString(entry.featureLevel);
      const rawEvidence = asNonEmptyString(entry.rawEvidence);
      if (api) {
        let label = version ? `${api} ${version}` : api;
        if (featureLevel) {
          label += ` (${featureLevel})`;
        }
        result.push(label);
      } else if (rawEvidence) {
        result.push(rawEvidence);
      }
    }
  }
  return result;
}

export function parseRequirementNotes(value: unknown): string[] {
  if (value === null || value === undefined) return [];
  if (typeof value === "string") {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }
  if (!Array.isArray(value)) return [];

  const notes: string[] = [];
  for (const item of value) {
    if (typeof item === "string") {
      const trimmed = item.trim();
      if (trimmed) notes.push(trimmed);
      continue;
    }
    if (item && typeof item === "object") {
      const record = item as Record<string, unknown>;
      for (const candidateKey of ["text", "note", "raw", "rawEvidence", "name", "value"]) {
        const candidate = asNonEmptyString(record[candidateKey]);
        if (candidate) {
          notes.push(candidate);
          break;
        }
      }
    }
  }
  return notes;
}

function isStructuredHardwareFieldEmpty(field: RequirementHardwareField): boolean {
  const hasAlternatives = Array.isArray(field.alternatives) && field.alternatives.length > 0;
  const hasConstraint = Boolean(asNonEmptyString(field.genericConstraint));
  const hasEvidence = Boolean(asNonEmptyString(field.rawEvidence));
  return !hasAlternatives && !hasConstraint && !hasEvidence;
}

export function hasTierFieldValue(tier: RequirementTier | null | undefined, key: string): boolean {
  if (!tier || typeof tier !== "object") return false;
  const value = tier[key];
  if (value === null || value === undefined) return false;

  if (key === "os") return formatRequirementOs(value).length > 0;
  if (key === "ram" || key === "memory" || key === "vram") {
    return parseRequirementMemory(value) !== null;
  }
  if (key === "storage" || key === "disk") {
    return parseRequirementStorage(value) !== null;
  }
  if (key === "graphicsApis") {
    return parseRequirementGraphicsApis(value).length > 0;
  }
  if (key === "additionalNotes" || key === "notes") {
    return parseRequirementNotes(value).length > 0;
  }
  if (key === "cpu" || key === "gpu") {
    if (typeof value === "string") return value.trim().length > 0;
    if (typeof value === "object") {
      return !isStructuredHardwareFieldEmpty(value as RequirementHardwareField);
    }
  }

  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number" || typeof value === "boolean") return true;
  if (Array.isArray(value)) return value.some((item) => Boolean(item));
  if (typeof value === "object") {
    return Object.values(value as Record<string, unknown>).some(
      (item) => item !== null && item !== undefined && item !== "",
    );
  }
  return false;
}

export function validateHardwareDetailSearch(raw: Record<string, unknown>): HardwareDetailSearch {
  const tab: HardwareDetailTab = raw.tab === "items" ? "items" : "offers";
  const platform: "" | HardwareFilterPlatform =
    raw.platform === "windows" || raw.platform === "macos" ? raw.platform : "";
  const tier: "" | HardwareFilterTier =
    raw.tier === "minimum" || raw.tier === "recommended" ? raw.tier : "";
  const q = typeof raw.q === "string" ? raw.q.slice(0, 200) : "";
  const offerType =
    typeof raw.offerType === "string" && /^[A-Za-z_]+$/.test(raw.offerType.trim())
      ? raw.offerType.trim()
      : "";
  const pageNum = Number(raw.page);
  const pageSizeNum = Number(raw.pageSize);

  return {
    tab,
    platform,
    tier,
    q,
    offerType,
    page: Number.isSafeInteger(pageNum) && pageNum > 0 ? pageNum : 1,
    pageSize: [20, 40, 60].includes(pageSizeNum) ? pageSizeNum : 20,
    view: raw.view === "list" ? "list" : "cards",
  };
}

export function updateHardwareDetailSearch(
  current: HardwareDetailSearch,
  patch: Partial<HardwareDetailSearch>,
): HardwareDetailSearch {
  const shouldResetPage =
    patch.tab !== undefined ||
    patch.platform !== undefined ||
    patch.tier !== undefined ||
    patch.q !== undefined ||
    patch.offerType !== undefined ||
    patch.pageSize !== undefined;

  return validateHardwareDetailSearch({
    ...current,
    ...patch,
    ...(shouldResetPage ? { page: 1 } : {}),
  });
}
