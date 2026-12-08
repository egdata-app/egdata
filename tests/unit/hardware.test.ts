import assert from "node:assert/strict";
import test from "node:test";
import {
  cleanHardwareDetailSearch,
  cleanHardwareListSearch,
  extractGraphicsApiBadges,
  extractHardwareHighlights,
  extractHardwareSpecRows,
  extractOfferHardwareIds,
  formatBytes,
  formatHardwareIdFallback,
  formatRequirementOs,
  getHardwareAlternativeDisplayName,
  getHardwareDisplayName,
  hasTierFieldValue,
  parseRequirementGraphicsApis,
  parseRequirementMemory,
  parseRequirementNotes,
  parseRequirementStorage,
  partitionHardwareSpecRows,
  updateHardwareDetailSearch,
  updateHardwareListSearch,
  validateHardwareDetailSearch,
  validateHardwareListSearch,
} from "../../src/lib/hardware.ts";
import type { HardwareEntry } from "../../src/types/hardware.ts";
import type { OfferRequirements } from "../../src/types/offer-requirements.ts";

function makeHardware(overrides: Partial<HardwareEntry> = {}): HardwareEntry {
  return {
    id: "hw_gpu_1070",
    kind: "gpu",
    name: "1070",
    normalizedName: "1070",
    aliases: ["1070", "gtx 1070"],
    manufacturer: "NVIDIA",
    model: "GeForce GTX 1070",
    variant: {
      formFactor: "unknown",
      vramBytes: null,
      vramFormatted: null,
      appleSiliconConfig: { cores: null, gpuCores: null },
    },
    verificationStatus: "unverified",
    specs: null,
    createdAt: "2026-10-03T04:30:11.439Z",
    updatedAt: "2026-10-04T04:15:54.019Z",
    ...overrides,
  };
}

test("getHardwareDisplayName deduplicates manufacturer prefix and falls back cleanly", () => {
  assert.equal(
    getHardwareDisplayName(makeHardware({ manufacturer: "NVIDIA", model: "GeForce GTX 1070" })),
    "NVIDIA GeForce GTX 1070",
  );
  assert.equal(
    getHardwareDisplayName(
      makeHardware({ manufacturer: "AMD", model: "AMD Ryzen 7 3700X", name: "3700X" }),
    ),
    "AMD Ryzen 7 3700X",
  );
  assert.equal(
    getHardwareDisplayName(makeHardware({ manufacturer: "Intel", model: null, name: "Core i5" })),
    "Intel Core i5",
  );
  assert.equal(
    getHardwareDisplayName(
      makeHardware({
        id: "hw_gpu_geforce-gtx-680",
        manufacturer: null,
        model: null,
        name: null,
      }),
    ),
    "geforce gtx 680",
  );
  assert.equal(formatHardwareIdFallback("hw_cpu_core-i5-2400s"), "core i5 2400s");
});

test("formatBytes formats binary sizes cleanly", () => {
  assert.equal(formatBytes(0), "");
  assert.equal(formatBytes(536870912), "512 MB");
  assert.equal(formatBytes(2147483648), "2 GB");
  assert.equal(formatBytes(8589934592), "8 GB");
  assert.equal(formatBytes(1610612736), "1.5 GB");
});

test("extractHardwareHighlights and extractHardwareSpecRows handle heterogeneous production specs", () => {
  const gpu = makeHardware({
    specs: {
      architecture: "Pascal",
      memory_type: "GDDR5",
      memory_bus_width_bits: 256,
      formFactor: "desktop",
      vramBytes: 8589934592,
      vramFormatted: "8 GB",
      appleSiliconConfig: null,
    },
  });

  assert.deepEqual(extractHardwareHighlights(gpu), [
    { kind: "vram", value: "8 GB VRAM" },
    { kind: "architecture", value: "Pascal" },
    { kind: "formFactor", value: "Desktop" },
  ]);

  const gpuRows = extractHardwareSpecRows(gpu);
  assert.deepEqual(
    gpuRows.map((row) => [row.id, row.value]),
    [
      ["architecture", "Pascal"],
      ["vram", "8 GB"],
      ["memoryType", "GDDR5"],
      ["memoryBus", "256-bit"],
      ["formFactor", "Desktop"],
    ],
  );

  const cpu = makeHardware({
    id: "hw_cpu_3700x",
    kind: "cpu",
    manufacturer: "AMD",
    model: "Ryzen 7 3700X",
    specs: {
      "CPU architecture": "Zen 2",
      "CPU cores": 8,
      cpu_threads: 16,
      "Base frequency": 3.6,
      max_boost_clock_ghz: 4.4,
      socket: "AM4",
      formFactor: "unknown",
      release_year: 2019,
      "Integrated GPU": "None",
    },
  });

  assert.deepEqual(extractHardwareHighlights(cpu), [
    { kind: "cores", value: "8C / 16T" },
    { kind: "architecture", value: "Zen 2" },
  ]);

  const cpuRows = extractHardwareSpecRows(cpu);
  assert.deepEqual(
    cpuRows.map((row) => [row.id, row.value]),
    [
      ["architecture", "Zen 2"],
      ["cores", "8"],
      ["threads", "16"],
      ["baseClock", "3.6 GHz"],
      ["boostClock", "4.4 GHz"],
      ["socket", "AM4"],
      ["integratedGraphics", "None"],
      ["launchYear", "2019"],
    ],
  );
});

test("extractOfferHardwareIds deduplicates across platforms, tiers, and CPU/GPU alternatives", () => {
  const requirements: OfferRequirements = {
    windows: {
      namespace: "ns",
      offerId: "offer-1",
      platform: "windows",
      offerType: "BASE_GAME",
      inherited: false,
      isInherited: false,
      parentOfferId: null,
      parent: null,
      state: "normalized",
      sourceGeneration: 1,
      observedAt: "2026-10-02T00:00:00.000Z",
      requirements: {
        minimum: {
          cpu: {
            alternatives: [{ hardwareId: "hw_cpu_i5-7400" }, { hardwareId: "hw_cpu_ryzen-3-1200" }],
          },
          gpu: {
            alternatives: [{ hardwareId: "hw_gpu_1070" }],
          },
        },
        recommended: {
          cpu: { alternatives: [{ hardwareId: "hw_cpu_i5-7400" }] },
          gpu: { alternatives: [{ hardwareId: "hw_gpu_2060" }] },
        },
      },
    },
    macos: {
      namespace: "ns",
      offerId: "offer-1",
      platform: "macos",
      offerType: "BASE_GAME",
      inherited: false,
      isInherited: false,
      parentOfferId: null,
      parent: null,
      state: "normalized",
      sourceGeneration: 1,
      observedAt: "2026-10-02T00:00:00.000Z",
      requirements: {
        minimum: {
          cpu: { alternatives: [{ hardwareId: "hw_cpu_apple-m1" }] },
          gpu: { alternatives: [{ hardwareId: "hw_gpu_1070" }, { hardwareId: "" }] },
        },
        recommended: null,
      },
    },
  };

  assert.deepEqual(extractOfferHardwareIds(requirements), [
    "hw_cpu_i5-7400",
    "hw_cpu_ryzen-3-1200",
    "hw_gpu_1070",
    "hw_gpu_2060",
    "hw_cpu_apple-m1",
  ]);
});

test("requirement field formatters and hasTierFieldValue handle structured and empty values", () => {
  assert.equal(
    formatRequirementOs({
      raw: "Win 7, 8, 10",
      name: "Windows",
      version: null,
      architecture: null,
      minBuild: null,
    }),
    "Win 7, 8, 10",
  );
  assert.equal(
    formatRequirementOs({
      raw: "Windows 10 64-bit",
      name: "Windows",
      version: "10",
      architecture: "64-bit",
      minBuild: "1909",
    }),
    "Windows 10 (64-bit) (Build 1909)",
  );

  assert.deepEqual(parseRequirementMemory({ bytes: 8589934592, isUnifiedMemory: true }), {
    text: "8 GB",
    isUnifiedMemory: true,
  });
  assert.equal(parseRequirementMemory({ raw: null, bytes: null, formatted: null }), null);

  assert.deepEqual(
    parseRequirementStorage({
      formatted: "30 GB",
      storageType: "Any",
      isDynamicOrExpansion: false,
    }),
    {
      text: "30 GB",
      storageType: null,
      isDynamicOrExpansion: false,
    },
  );
  assert.deepEqual(
    parseRequirementStorage({ formatted: "70 GB", storageType: "SSD", isDynamicOrExpansion: true }),
    {
      text: "70 GB",
      storageType: "SSD",
      isDynamicOrExpansion: true,
    },
  );

  assert.deepEqual(
    parseRequirementGraphicsApis([
      { api: "DirectX", version: "12", featureLevel: "12_0" },
      { rawEvidence: "Vulkan 1.3" },
    ]),
    ["DirectX 12 (12_0)", "Vulkan 1.3"],
  );

  assert.deepEqual(
    parseRequirementNotes(["Requires SSD", { text: "Internet connection required" }, "  "]),
    ["Requires SSD", "Internet connection required"],
  );

  const emptyTier = {
    os: { raw: "Windows 10", name: "Windows", version: "10" },
    vram: { raw: null, bytes: null, formatted: null, rawEvidence: null },
    storage: { raw: null, bytes: null, formatted: null, rawEvidence: null },
    graphicsApis: [],
    additionalNotes: [],
    cpu: { alternatives: [], genericConstraint: null, rawEvidence: null },
  };
  assert.equal(hasTierFieldValue(emptyTier, "os"), true);
  assert.equal(hasTierFieldValue(emptyTier, "vram"), false);
  assert.equal(hasTierFieldValue(emptyTier, "storage"), false);
  assert.equal(hasTierFieldValue(emptyTier, "graphicsApis"), false);
  assert.equal(hasTierFieldValue(emptyTier, "additionalNotes"), false);
  assert.equal(hasTierFieldValue(emptyTier, "cpu"), false);

  assert.equal(
    getHardwareAlternativeDisplayName(
      { manufacturer: "NVIDIA", model: "GeForce GTX 970", raw: "GTX 970" },
      null,
    ),
    "NVIDIA GeForce GTX 970",
  );
});

test("hardware detail URL search validation and updates reset/retain pagination correctly", () => {
  assert.deepEqual(
    validateHardwareDetailSearch({
      tab: "invalid",
      platform: "linux",
      tier: "ultra",
      mode: "invalid",
      includeGeneric: "false",
      sort: "bogus",
      page: -2,
      pageSize: 99,
      view: "grid",
      offerType: "BAD&PARAM",
      q: {},
    }),
    {
      tab: "offers",
      platform: "",
      tier: "",
      mode: "playable",
      includeGeneric: false,
      sort: "releaseDate",
      q: "",
      offerType: "",
      page: 1,
      pageSize: 20,
      view: "cards",
    },
  );

  const current = validateHardwareDetailSearch({
    tab: "offers",
    platform: "windows",
    tier: "minimum",
    mode: "strict",
    includeGeneric: true,
    sort: "creationDate",
    page: 3,
    pageSize: 40,
    view: "cards",
    q: "cyber",
    offerType: "BASE_GAME",
  });

  assert.equal(updateHardwareDetailSearch(current, { view: "list" }).page, 3);
  assert.equal(updateHardwareDetailSearch(current, { platform: "macos" }).page, 1);
  assert.equal(updateHardwareDetailSearch(current, { tier: "recommended" }).page, 1);
  assert.equal(updateHardwareDetailSearch(current, { mode: "borderline" }).page, 1);
  assert.equal(updateHardwareDetailSearch(current, { includeGeneric: false }).page, 1);
  assert.equal(updateHardwareDetailSearch(current, { sort: "lastModifiedDate" }).page, 1);
  assert.equal(updateHardwareDetailSearch(current, { tab: "items" }).page, 1);
  assert.equal(updateHardwareDetailSearch(current, { q: "witcher" }).page, 1);
  assert.equal(updateHardwareDetailSearch(current, { offerType: "DLC" }).page, 1);
  assert.equal(updateHardwareDetailSearch(current, { pageSize: 60 }).page, 1);

  assert.deepEqual(cleanHardwareDetailSearch(validateHardwareDetailSearch({})), {});
  assert.deepEqual(
    cleanHardwareDetailSearch(
      validateHardwareDetailSearch({
        mode: "strict",
        includeGeneric: false,
        sort: "creationDate",
        platform: "macos",
      }),
    ),
    {
      mode: "strict",
      includeGeneric: false,
      sort: "creationDate",
      platform: "macos",
    },
  );
});

test("partitionHardwareSpecRows, extractGraphicsApiBadges, and hardware list search helpers", () => {
  const gpu = makeHardware({
    specs: {
      architecture: "RDNA 2",
      vramGb: 8,
      memoryType: "GDDR6",
      memoryBusWidthBits: 128,
      formFactor: "desktop",
      computeUnits: 32,
      streamProcessors: 2048,
    },
    researchedSpecs: {
      graphicsFeatures: {
        value: ["DirectX:12", "DirectX-feature-level:12_2", "Vulkan:1.3", "OpenGL:4.6"],
      },
    },
  });

  const { headline, secondary } = partitionHardwareSpecRows(gpu);
  assert.deepEqual(
    headline.map((row) => row.id),
    ["vram", "memoryType", "architecture", "memoryBus"],
  );
  assert.deepEqual(
    secondary.map((row) => row.id),
    ["extra-computeunits", "extra-streamprocessors"],
  );
  assert.deepEqual(extractGraphicsApiBadges(gpu), [
    "DirectX 12",
    "DX Feature Level 12_2",
    "Vulkan 1.3",
    "OpenGL 4.6",
  ]);

  const listDefaults = validateHardwareListSearch({});
  assert.deepEqual(listDefaults, {
    kind: "",
    manufacturer: "",
    q: "",
    page: 1,
    pageSize: 24,
  });
  assert.deepEqual(cleanHardwareListSearch(listDefaults), {});

  const listFiltered = updateHardwareListSearch(
    validateHardwareListSearch({ page: 4 }),
    { kind: "soc", manufacturer: "Apple", q: "M2" },
  );
  assert.equal(listFiltered.page, 1);
  assert.deepEqual(cleanHardwareListSearch(listFiltered), {
    kind: "soc",
    manufacturer: "Apple",
    q: "M2",
  });
});
