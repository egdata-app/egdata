import type { DetectedOS } from "@/hooks/use-os-detection";
import type { SimplifiedReleaseAsset } from "@/queries/github-releases";

export type DownloadPlatform = "Windows" | "macOS" | "Android" | "Linux" | "Other";

export type AssetVariantKey =
  | "windowsSetupExe"
  | "windowsMsi"
  | "windowsExe"
  | "macAppleSilicon"
  | "macIntel"
  | "macUniversal"
  | "androidApk"
  | "androidAab"
  | "linuxAppImage"
  | "linuxDeb"
  | "linuxRpm"
  | "linuxGeneric"
  | "generic";

export interface ChecksumSidecar {
  name: string;
  downloadUrl: string;
  size: number;
}

export interface ClassifiedAsset {
  id: number;
  name: string;
  downloadUrl: string;
  size: number;
  platform: DownloadPlatform;
  variantKey: AssetVariantKey;
  extension: string;
  isSecondary: boolean;
  priority: number;
  sha256: string | null;
  checksumFile: ChecksumSidecar | null;
}

export interface PlatformDownloadGroup {
  platform: DownloadPlatform;
  primaryAssets: ClassifiedAsset[];
  secondaryAssets: ClassifiedAsset[];
}

export interface ParsedReleaseBody {
  changelogMarkdown: string;
  compareUrl: string | null;
  hasTrustNotice: boolean;
}

const CHECKSUM_EXTENSIONS = [".sha256sum", ".sha256", ".sha512", ".md5"] as const;

const CANONICAL_PLATFORM_ORDER: readonly DownloadPlatform[] = [
  "Windows",
  "macOS",
  "Android",
  "Linux",
  "Other",
];

function getChecksumTargetName(fileName: string): string | null {
  const lower = fileName.toLowerCase();
  for (const suffix of CHECKSUM_EXTENSIONS) {
    if (lower.endsWith(suffix) && fileName.length > suffix.length) {
      return fileName.slice(0, fileName.length - suffix.length);
    }
  }
  return null;
}

function getFileExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf(".");
  if (dotIndex <= 0 || dotIndex === fileName.length - 1) {
    return "FILE";
  }
  return fileName.slice(dotIndex + 1).toUpperCase();
}

function extractSha256Digest(digest: string | null | undefined): string | null {
  if (!digest) return null;
  const trimmed = digest.trim();
  if (trimmed.toLowerCase().startsWith("sha256:")) {
    const hex = trimmed.slice(7).trim();
    return hex.length > 0 ? hex : null;
  }
  return null;
}

interface AssetClassification {
  platform: DownloadPlatform;
  variantKey: AssetVariantKey;
  extension: string;
  isSecondary: boolean;
  priority: number;
}

export function classifyAssetName(assetName: string): AssetClassification {
  const lower = assetName.toLowerCase();

  // Android (check before Linux/generic so .apk/.aab never leak into Other)
  if (lower.endsWith(".apk")) {
    return {
      platform: "Android",
      variantKey: "androidApk",
      extension: "APK",
      isSecondary: false,
      priority: 10,
    };
  }
  if (lower.endsWith(".aab")) {
    return {
      platform: "Android",
      variantKey: "androidAab",
      extension: "AAB",
      isSecondary: true,
      priority: 50,
    };
  }

  // Windows
  if (lower.endsWith(".msi")) {
    return {
      platform: "Windows",
      variantKey: "windowsMsi",
      extension: "MSI",
      isSecondary: false,
      priority: 10,
    };
  }
  if (lower.endsWith(".exe")) {
    const isSetup =
      lower.endsWith("-setup.exe") || lower.includes("setup") || lower.includes("installer");
    return {
      platform: "Windows",
      variantKey: isSetup ? "windowsSetupExe" : "windowsExe",
      extension: "EXE",
      isSecondary: false,
      priority: isSetup ? 15 : 20,
    };
  }

  // macOS
  if (lower.includes("mac") || lower.includes("darwin") || lower.endsWith(".dmg")) {
    const extension = lower.endsWith(".dmg") ? "DMG" : getFileExtension(assetName);
    if (lower.includes("arm64") || lower.includes("aarch64")) {
      return {
        platform: "macOS",
        variantKey: "macAppleSilicon",
        extension,
        isSecondary: false,
        priority: 15,
      };
    }
    if (lower.includes("intel") || lower.includes("x64") || lower.includes("x86_64")) {
      return {
        platform: "macOS",
        variantKey: "macIntel",
        extension,
        isSecondary: false,
        priority: 20,
      };
    }
    return {
      platform: "macOS",
      variantKey: "macUniversal",
      extension,
      isSecondary: false,
      priority: 10,
    };
  }

  // Linux
  if (lower.endsWith(".appimage")) {
    return {
      platform: "Linux",
      variantKey: "linuxAppImage",
      extension: "AppImage",
      isSecondary: false,
      priority: 10,
    };
  }
  if (lower.endsWith(".deb")) {
    return {
      platform: "Linux",
      variantKey: "linuxDeb",
      extension: "DEB",
      isSecondary: false,
      priority: 15,
    };
  }
  if (lower.endsWith(".rpm")) {
    return {
      platform: "Linux",
      variantKey: "linuxRpm",
      extension: "RPM",
      isSecondary: false,
      priority: 20,
    };
  }
  if (lower.includes("linux")) {
    return {
      platform: "Linux",
      variantKey: "linuxGeneric",
      extension: getFileExtension(assetName),
      isSecondary: false,
      priority: 25,
    };
  }

  return {
    platform: "Other",
    variantKey: "generic",
    extension: getFileExtension(assetName),
    isSecondary: false,
    priority: 99,
  };
}

function getEffectivePriority(asset: ClassifiedAsset, detectedOS: DetectedOS): number {
  if (asset.platform === "macOS" && detectedOS.os === "macOS") {
    if (detectedOS.arch === "Apple Silicon" && asset.variantKey === "macAppleSilicon") {
      return 5;
    }
    if (detectedOS.arch === "Intel" && asset.variantKey === "macIntel") {
      return 5;
    }
  }
  return asset.priority;
}

export function groupReleaseAssets(
  assets: readonly SimplifiedReleaseAsset[],
  detectedOS: DetectedOS,
): PlatformDownloadGroup[] {
  const sidecarsByTarget = new Map<string, ChecksumSidecar>();
  const binaryAssets: SimplifiedReleaseAsset[] = [];

  for (const asset of assets) {
    const targetName = getChecksumTargetName(asset.name);
    if (targetName) {
      sidecarsByTarget.set(targetName.toLowerCase(), {
        name: asset.name,
        downloadUrl: asset.download_url,
        size: asset.size,
      });
      continue;
    }
    binaryAssets.push(asset);
  }

  const groupsByPlatform = new Map<DownloadPlatform, PlatformDownloadGroup>();

  for (const asset of binaryAssets) {
    const classification = classifyAssetName(asset.name);
    const classified: ClassifiedAsset = {
      id: asset.id,
      name: asset.name,
      downloadUrl: asset.download_url,
      size: asset.size,
      platform: classification.platform,
      variantKey: classification.variantKey,
      extension: classification.extension,
      isSecondary: classification.isSecondary,
      priority: classification.priority,
      sha256: extractSha256Digest(asset.digest),
      checksumFile: sidecarsByTarget.get(asset.name.toLowerCase()) ?? null,
    };

    let group = groupsByPlatform.get(classification.platform);
    if (!group) {
      group = {
        platform: classification.platform,
        primaryAssets: [],
        secondaryAssets: [],
      };
      groupsByPlatform.set(classification.platform, group);
    }

    if (classified.isSecondary) {
      group.secondaryAssets.push(classified);
    } else {
      group.primaryAssets.push(classified);
    }
  }

  for (const group of groupsByPlatform.values()) {
    group.primaryAssets.sort((a, b) => {
      const diff = getEffectivePriority(a, detectedOS) - getEffectivePriority(b, detectedOS);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
    group.secondaryAssets.sort((a, b) => {
      const diff = getEffectivePriority(a, detectedOS) - getEffectivePriority(b, detectedOS);
      return diff !== 0 ? diff : a.name.localeCompare(b.name);
    });
  }

  return Array.from(groupsByPlatform.values()).sort((a, b) => {
    const aMatches = a.platform === detectedOS.os;
    const bMatches = b.platform === detectedOS.os;
    if (aMatches && !bMatches) return -1;
    if (!aMatches && bMatches) return 1;
    return (
      CANONICAL_PLATFORM_ORDER.indexOf(a.platform) - CANONICAL_PLATFORM_ORDER.indexOf(b.platform)
    );
  });
}

export function pickRecommendedDownload(
  groups: readonly PlatformDownloadGroup[],
  detectedOS: DetectedOS,
): { platform: DownloadPlatform; asset: ClassifiedAsset } | null {
  if (detectedOS.os === "Other" || detectedOS.os === "iOS") {
    return null;
  }

  const matchingGroup = groups.find((group) => group.platform === detectedOS.os);
  if (!matchingGroup || matchingGroup.primaryAssets.length === 0) {
    return null;
  }

  return {
    platform: matchingGroup.platform,
    asset: matchingGroup.primaryAssets[0],
  };
}

const COMPARE_URL_LINE_RE = /^(?:\*\*)?Full Changelog(?:\*\*)?:\s*(https:\/\/github\.com\/\S+)/i;
const TRUST_NOTICE_HEADING_RE = /^##\s+Desktop package trust notice\b/i;

export function parseReleaseBody(body: string): ParsedReleaseBody {
  const normalized = (body ?? "").replace(/\r\n/g, "\n");
  const lines = normalized.split("\n");

  let compareUrl: string | null = null;
  let hasTrustNotice = false;
  let skippingTrustSection = false;
  const keptLines: string[] = [];

  for (const line of lines) {
    const compareMatch = line.trim().match(COMPARE_URL_LINE_RE);
    if (compareMatch) {
      compareUrl = compareMatch[1];
      skippingTrustSection = false;
      continue;
    }

    if (TRUST_NOTICE_HEADING_RE.test(line.trim())) {
      hasTrustNotice = true;
      skippingTrustSection = true;
      continue;
    }

    if (skippingTrustSection) {
      if (/^##\s+/.test(line.trim())) {
        skippingTrustSection = false;
      } else {
        continue;
      }
    }

    keptLines.push(line);
  }

  const changelogMarkdown = keptLines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  return {
    changelogMarkdown,
    compareUrl,
    hasTrustNotice,
  };
}

export function formatBytes(bytes: number, decimals = 1): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"] as const;
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1);
  if (i === 0) return `${bytes} Bytes`;
  const dm = decimals < 0 ? 0 : decimals;
  return `${Number.parseFloat((bytes / k ** i).toFixed(dm))} ${sizes[i]}`;
}

export function truncateSha256(hash: string, head = 8, tail = 6): string {
  const trimmed = hash.trim();
  if (trimmed.length <= head + tail + 1) return trimmed;
  return `${trimmed.slice(0, head)}…${trimmed.slice(-tail)}`;
}
