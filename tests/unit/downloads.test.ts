import assert from "node:assert/strict";
import test from "node:test";
import { detectOSFromNavigator, type DetectedOS } from "../../src/hooks/use-os-detection.ts";
import {
  formatBytes,
  groupReleaseAssets,
  parseReleaseBody,
  pickRecommendedDownload,
  truncateSha256,
} from "../../src/lib/downloads.ts";
import type { SimplifiedReleaseAsset } from "../../src/queries/github-releases.ts";

function makeAsset(
  overrides: Partial<SimplifiedReleaseAsset> & { name: string },
): SimplifiedReleaseAsset {
  return {
    id: overrides.id ?? 1,
    name: overrides.name,
    download_url:
      overrides.download_url ??
      `https://github.com/egdata-app/egdata-flutter/releases/download/v1.4.1/${overrides.name}`,
    size: overrides.size ?? 1024,
    digest: overrides.digest ?? null,
  };
}

test("detectOSFromNavigator identifies Windows, macOS, Android, iOS, Linux, and Other accurately", () => {
  assert.deepEqual(
    detectOSFromNavigator({
      userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
      platform: "Win32",
      userAgentData: { platform: "Windows", architecture: "x86" },
    }),
    { os: "Windows", arch: "Other" },
  );

  assert.deepEqual(
    detectOSFromNavigator({
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      platform: "MacIntel",
      userAgentData: { platform: "macOS", architecture: "arm" },
    }),
    { os: "macOS", arch: "Apple Silicon" },
  );

  assert.deepEqual(
    detectOSFromNavigator({
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)",
      platform: "MacIntel",
      userAgentData: { platform: "macOS", architecture: "x86" },
    }),
    { os: "macOS", arch: "Intel" },
  );

  assert.deepEqual(
    detectOSFromNavigator({
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Version/18.0 Safari/605.1.15",
      platform: "MacIntel",
    }),
    { os: "macOS", arch: "Other" },
  );

  // Android must NOT be misclassified as Linux even when UA/platform contain Linux
  assert.deepEqual(
    detectOSFromNavigator({
      userAgent: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36",
      platform: "Linux armv8l",
    }),
    { os: "Android", arch: "Other" },
  );

  assert.deepEqual(
    detectOSFromNavigator({
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)",
      platform: "iPhone",
      maxTouchPoints: 5,
    }),
    { os: "iOS", arch: "Other" },
  );

  // iPadOS reports MacIntel with maxTouchPoints > 1
  assert.deepEqual(
    detectOSFromNavigator({
      userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15",
      platform: "MacIntel",
      maxTouchPoints: 5,
    }),
    { os: "iOS", arch: "Other" },
  );

  assert.deepEqual(
    detectOSFromNavigator({
      userAgent: "Mozilla/5.0 (X11; Ubuntu; Linux x86_64; rv:131.0)",
      platform: "Linux x86_64",
    }),
    { os: "Linux", arch: "Other" },
  );

  assert.deepEqual(
    detectOSFromNavigator({
      userAgent: "CustomBot/1.0",
      platform: "",
    }),
    { os: "Other", arch: "Other" },
  );
});

test("groupReleaseAssets classifies v1.4.1 assets, pairs .sha256 sidecars, and separates .aab", () => {
  const v141Assets: SimplifiedReleaseAsset[] = [
    makeAsset({
      id: 1,
      name: "egdata-app-1.4.1-android.aab",
      size: 66468312,
      digest: "sha256:fd0e91edd1296d2e36d2a54e61bd01e8008961ae4ba0afc5f88b9098242388cf",
    }),
    makeAsset({
      id: 2,
      name: "egdata-app-1.4.1-android.apk",
      size: 31894851,
      digest: "sha256:af7a2ba611b03f5de4cb485982d34f2d02bd388cfb262af24a934d062d29b43b",
    }),
    makeAsset({
      id: 3,
      name: "egdata-app-1.4.1-macos.dmg",
      size: 232370562,
      digest: "sha256:f0bf2077bd0ae269ba61c1fe5bf39dbe0c25e92340b5e1baae63cb84f29d0565",
    }),
    makeAsset({
      id: 4,
      name: "egdata-app-1.4.1-macos.dmg.sha256",
      size: 93,
      digest: "sha256:0c75bff39dd877abd080a57994b61159ca5d9500534fa56df3a178d4830bccd6",
    }),
    makeAsset({
      id: 5,
      name: "egdata-app-1.4.1-setup.exe",
      size: 108728296,
      digest: "sha256:0e23136af6af823c22a9a51e248a2c924ef39986ce2ed3ca2c86aed7a59f573e",
    }),
    makeAsset({
      id: 6,
      name: "egdata-app-1.4.1-setup.exe.sha256",
      size: 94,
      digest: "sha256:e4e8332e3b65380a3acd50c65bc8f3ff5fc1931ae8c23fc7e4b94a553090af76",
    }),
  ];

  const groups = groupReleaseAssets(v141Assets, { os: "Android", arch: "Other" });

  // Detected OS (Android) comes first, then canonical Windows -> macOS, and NO Other group
  assert.deepEqual(
    groups.map((g) => g.platform),
    ["Android", "Windows", "macOS"],
  );

  const android = groups[0];
  assert.equal(android.primaryAssets.length, 1);
  assert.equal(android.primaryAssets[0].name, "egdata-app-1.4.1-android.apk");
  assert.equal(android.primaryAssets[0].variantKey, "androidApk");
  assert.equal(
    android.primaryAssets[0].sha256,
    "af7a2ba611b03f5de4cb485982d34f2d02bd388cfb262af24a934d062d29b43b",
  );
  assert.equal(android.secondaryAssets.length, 1);
  assert.equal(android.secondaryAssets[0].name, "egdata-app-1.4.1-android.aab");
  assert.equal(android.secondaryAssets[0].variantKey, "androidAab");

  const windows = groups[1];
  assert.equal(windows.primaryAssets.length, 1);
  assert.equal(windows.primaryAssets[0].variantKey, "windowsSetupExe");
  assert.equal(
    windows.primaryAssets[0].sha256,
    "0e23136af6af823c22a9a51e248a2c924ef39986ce2ed3ca2c86aed7a59f573e",
  );
  assert.equal(windows.primaryAssets[0].checksumFile?.name, "egdata-app-1.4.1-setup.exe.sha256");

  const macos = groups[2];
  assert.equal(macos.primaryAssets.length, 1);
  assert.equal(macos.primaryAssets[0].variantKey, "macUniversal");
  assert.equal(macos.primaryAssets[0].checksumFile?.name, "egdata-app-1.4.1-macos.dmg.sha256");
});

test("groupReleaseAssets prioritizes Windows .msi over .exe, Linux formats, and macOS architecture", () => {
  const mixedAssets: SimplifiedReleaseAsset[] = [
    makeAsset({ id: 1, name: "egdata-app-setup.exe" }),
    makeAsset({ id: 2, name: "egdata-app.msi" }),
    makeAsset({ id: 3, name: "egdata-app-x86_64.rpm" }),
    makeAsset({ id: 4, name: "egdata-app-amd64.deb" }),
    makeAsset({ id: 5, name: "egdata-app-x86_64.AppImage" }),
    makeAsset({ id: 6, name: "egdata-app-macos-intel.dmg" }),
    makeAsset({ id: 7, name: "egdata-app-macos-arm64.dmg" }),
    makeAsset({ id: 8, name: "egdata-app-macos.dmg" }),
  ];

  const macArmDetected: DetectedOS = { os: "macOS", arch: "Apple Silicon" };
  const groups = groupReleaseAssets(mixedAssets, macArmDetected);
  assert.deepEqual(
    groups.map((g) => g.platform),
    ["macOS", "Windows", "Linux"],
  );

  assert.deepEqual(
    groups[0].primaryAssets.map((a) => a.variantKey),
    ["macAppleSilicon", "macUniversal", "macIntel"],
  );
  assert.deepEqual(
    groups[1].primaryAssets.map((a) => a.variantKey),
    ["windowsMsi", "windowsSetupExe"],
  );
  assert.deepEqual(
    groups[2].primaryAssets.map((a) => a.variantKey),
    ["linuxAppImage", "linuxDeb", "linuxRpm"],
  );
});

test("pickRecommendedDownload picks primary platform binary and returns null for iOS and Other", () => {
  const assets: SimplifiedReleaseAsset[] = [
    makeAsset({ id: 1, name: "egdata-app-1.4.1-android.aab" }),
    makeAsset({ id: 2, name: "egdata-app-1.4.1-android.apk" }),
    makeAsset({ id: 3, name: "egdata-app-1.4.1-macos.dmg" }),
    makeAsset({ id: 4, name: "egdata-app-1.4.1-setup.exe" }),
  ];

  const winGroups = groupReleaseAssets(assets, { os: "Windows", arch: "Other" });
  assert.equal(
    pickRecommendedDownload(winGroups, { os: "Windows", arch: "Other" })?.asset.name,
    "egdata-app-1.4.1-setup.exe",
  );

  const macGroups = groupReleaseAssets(assets, { os: "macOS", arch: "Other" });
  assert.equal(
    pickRecommendedDownload(macGroups, { os: "macOS", arch: "Other" })?.asset.name,
    "egdata-app-1.4.1-macos.dmg",
  );

  const androidGroups = groupReleaseAssets(assets, { os: "Android", arch: "Other" });
  assert.equal(
    pickRecommendedDownload(androidGroups, { os: "Android", arch: "Other" })?.asset.name,
    "egdata-app-1.4.1-android.apk",
  );

  assert.equal(pickRecommendedDownload(winGroups, { os: "iOS", arch: "Other" }), null);
  assert.equal(pickRecommendedDownload(winGroups, { os: "Other", arch: "Other" }), null);
});

test("parseReleaseBody strips trust notice boilerplate and extracts compareUrl", () => {
  const v141Body = `## Desktop package trust notice

The Windows and macOS desktop packages are unsigned community builds. Operating-system reputation warnings are expected. Verify each desktop download against its accompanying SHA-256 checksum before running it.

On macOS, use Finder's **Open** confirmation for the downloaded application if Gatekeeper identifies it as an unsigned application.


**Full Changelog**: https://github.com/egdata-app/egdata-flutter/compare/v1.4.0...v1.4.1`;

  const parsedV141 = parseReleaseBody(v141Body);
  assert.equal(parsedV141.hasTrustNotice, true);
  assert.equal(
    parsedV141.compareUrl,
    "https://github.com/egdata-app/egdata-flutter/compare/v1.4.0...v1.4.1",
  );
  assert.equal(parsedV141.changelogMarkdown, "");

  const v137Body = `## Changes

- Support manifest discovery for the new Epic Games Launcher.
- Preserve independent game and add-on manifests.

## Downloads

This desktop release includes the Windows x64 installer and universal macOS DMG.

## Desktop package trust notice

The Windows and macOS desktop packages are unsigned community builds.`;

  const parsedV137 = parseReleaseBody(v137Body);
  assert.equal(parsedV137.hasTrustNotice, true);
  assert.equal(parsedV137.compareUrl, null);
  assert.match(parsedV137.changelogMarkdown, /^## Changes/);
  assert.match(parsedV137.changelogMarkdown, /## Downloads/);
  assert.doesNotMatch(parsedV137.changelogMarkdown, /Desktop package trust notice/);
});

test("formatBytes and truncateSha256 format values consistently", () => {
  assert.equal(formatBytes(0), "0 Bytes");
  assert.equal(formatBytes(94), "94 Bytes");
  assert.equal(formatBytes(108728296), "103.7 MB");
  assert.equal(formatBytes(232370562), "221.6 MB");

  assert.equal(
    truncateSha256("0e23136af6af823c22a9a51e248a2c924ef39986ce2ed3ca2c86aed7a59f573e"),
    "0e23136a…9f573e",
  );
  assert.equal(truncateSha256("short"), "short");
});
