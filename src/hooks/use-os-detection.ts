import { useEffect, useState } from "react";

export type OS = "Windows" | "macOS" | "Android" | "iOS" | "Linux" | "Other";
export type Arch = "Apple Silicon" | "Intel" | "Other";

export type DetectedOS = {
  os: OS;
  arch: Arch;
};

export interface NavigatorLike {
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  userAgentData?: {
    platform?: string;
    architecture?: string;
  };
}

/**
 * Pure OS and CPU-architecture detection from navigator-like fields.
 * Checks Android before Linux and iOS/iPadOS before macOS to avoid false matches.
 */
export function detectOSFromNavigator(nav: NavigatorLike): DetectedOS {
  const userAgent = (nav.userAgent ?? "").toLowerCase();
  const platform = nav.userAgentData?.platform || nav.platform || "";
  const lowerPlatform = platform.toLowerCase();

  let currentOs: OS = "Other";
  if (lowerPlatform.includes("android") || userAgent.includes("android")) {
    currentOs = "Android";
  } else if (
    /iphone|ipad|ipod/.test(userAgent) ||
    /iphone|ipad|ipod/.test(lowerPlatform) ||
    (lowerPlatform.includes("mac") && (nav.maxTouchPoints ?? 0) > 1)
  ) {
    currentOs = "iOS";
  } else if (
    lowerPlatform.startsWith("win") ||
    userAgent.includes("windows") ||
    userAgent.includes("win32") ||
    userAgent.includes("win64")
  ) {
    currentOs = "Windows";
  } else if (
    lowerPlatform.startsWith("mac") ||
    userAgent.includes("mac os") ||
    userAgent.includes("macintosh")
  ) {
    currentOs = "macOS";
  } else if (lowerPlatform.startsWith("linux") || userAgent.includes("linux")) {
    currentOs = "Linux";
  }

  let currentArch: Arch = "Other";
  if (currentOs === "macOS") {
    const architecture = nav.userAgentData?.architecture?.toLowerCase();
    if (architecture === "arm") {
      currentArch = "Apple Silicon";
    } else if (architecture === "x86") {
      currentArch = "Intel";
    }
  }

  return { os: currentOs, arch: currentArch };
}

export function useOSDetection(): DetectedOS {
  const [detected, setDetected] = useState<DetectedOS>({
    os: "Other",
    arch: "Other",
  });

  useEffect(() => {
    const nav = window.navigator as Navigator & {
      userAgentData?: {
        platform?: string;
        architecture?: string;
      };
    };

    setDetected(
      detectOSFromNavigator({
        userAgent: nav.userAgent,
        platform: nav.platform,
        maxTouchPoints: nav.maxTouchPoints,
        userAgentData: nav.userAgentData,
      }),
    );
  }, []);

  return detected;
}
