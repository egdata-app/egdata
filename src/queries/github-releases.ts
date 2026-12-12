import { createServerFn } from "@tanstack/react-start";
import { captureError } from "@/lib/pulse-telemetry";

export interface Release {
  url: string;
  assets_url: string;
  upload_url: string;
  html_url: string;
  id: number;
  author: Author;
  node_id: string;
  tag_name: string;
  target_commitish: string;
  name: string;
  draft: boolean;
  immutable: boolean;
  prerelease: boolean;
  created_at: string;
  published_at: string;
  assets: Asset[];
  tarball_url: string;
  zipball_url: string;
  body: string;
  mentions_count?: number;
}

export interface Author {
  login: string;
  id: number;
  node_id: string;
  avatar_url: string;
  gravatar_id: string;
  url: string;
  html_url: string;
  followers_url: string;
  following_url: string;
  gists_url: string;
  starred_url: string;
  subscriptions_url: string;
  organizations_url: string;
  repos_url: string;
  events_url: string;
  received_events_url: string;
  type: string;
  user_view_type: string;
  site_admin: boolean;
}

export interface Asset {
  url: string;
  id: number;
  node_id: string;
  name: string;
  label: string;
  uploader: Uploader;
  content_type: string;
  state: string;
  size: number;
  digest: string;
  download_count: number;
  created_at: string;
  updated_at: string;
  browser_download_url: string;
}

export interface Uploader {
  login: string;
  id: number;
  node_id: string;
  avatar_url: string;
  gravatar_id: string;
  url: string;
  html_url: string;
  followers_url: string;
  following_url: string;
  gists_url: string;
  starred_url: string;
  subscriptions_url: string;
  organizations_url: string;
  repos_url: string;
  events_url: string;
  received_events_url: string;
  type: string;
  user_view_type: string;
  site_admin: boolean;
}

export interface SimplifiedReleaseAsset {
  id: number;
  name: string;
  download_url: string;
  size: number;
  digest: string | null;
}

export interface SimplifiedRelease {
  id: number;
  tag_name: string;
  name: string;
  published_at: string;
  html_url: string;
  prerelease: boolean;
  body: string;
  assets: SimplifiedReleaseAsset[];
}

export type GithubReleasesResponse = SimplifiedRelease[] | { error: string };

export const GITHUB_RELEASES_REPO = "egdata-app/egdata-flutter";
export const GITHUB_RELEASES_URL = `https://github.com/${GITHUB_RELEASES_REPO}/releases`;

/**
 * 1 hour
 */
const CACHE_TTL = 1000 * 60 * 60;
let cachedReleases: {
  timestamp: number;
  releases: SimplifiedRelease[];
} | null = null;

export const getGithubReleases = createServerFn({ method: "GET" }).handler(
  async (): Promise<GithubReleasesResponse> => {
    const apiUrl = `https://api.github.com/repos/${GITHUB_RELEASES_REPO}/releases`;

    if (cachedReleases && Date.now() - cachedReleases.timestamp < CACHE_TTL) {
      return cachedReleases.releases;
    }

    try {
      const response = await fetch(apiUrl, {
        headers: {
          Accept: "application/vnd.github+json",
          "User-Agent": "egdata.app",
        },
      });

      if (!response.ok) {
        if (response.status === 404) {
          return { error: "Repository not found. Please check the URL." };
        }
        const errorData = (await response.json().catch(() => null)) as { message?: string } | null;
        return { error: `GitHub API error: ${errorData?.message ?? response.statusText}` };
      }

      const releases = (await response.json()) as Release[];

      const simplifiedReleases: SimplifiedRelease[] = releases
        .filter((release) => !release.draft)
        .map((release) => ({
          id: release.id,
          tag_name: release.tag_name,
          name: release.name,
          published_at: release.published_at,
          html_url: release.html_url,
          prerelease: release.prerelease,
          body: release.body ?? "",
          assets: release.assets.map((asset) => ({
            id: asset.id,
            name: asset.name,
            download_url: asset.browser_download_url,
            size: asset.size,
            digest: asset.digest ?? null,
          })),
        }));

      cachedReleases = {
        timestamp: Date.now(),
        releases: simplifiedReleases,
      };

      return simplifiedReleases;
    } catch (error) {
      console.error("Failed to fetch from GitHub API:", error);
      captureError(error, {
        source: "github-releases.fetch",
      });
      return { error: "An internal server error occurred." };
    }
  },
);

export const githubReleasesQueryOptions = () => ({
  queryKey: ["githubReleases"] as const,
  queryFn: () => getGithubReleases(),
  staleTime: 1000 * 60 * 15,
});
