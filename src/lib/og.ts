import { createIsomorphicFn } from "@tanstack/react-start";

export const DEFAULT_OG_IMAGE_URL = "https://cdn.egdata.app/placeholder-1080.webp";

export type OgCardKind =
  | "offer"
  | "sandbox"
  | "item"
  | "freebies"
  | "collection"
  | "sale"
  | "game-awards"
  | "franchise"
  | "tag"
  | "generic";

export type OgResolveInput = {
  kind: OgCardKind;
  id?: string;
  week?: string;
  country?: string;
  locale?: string;
  section?: string;
  title?: string;
  subtitle?: string;
  badge?: string;
  footerLabel?: string;
  footerValue?: string;
  logoUrl?: string;
  waitMs?: number;
};

export type OgImageMeta = {
  url: string;
  contentType: string;
  width: number;
  height: number;
};

/**
 * Resolves a content-addressed OG image URL from the internal `egdata-og` service
 * during SSR only. Client navigations return `null` without making a network request.
 */
export const resolveOgImage = createIsomorphicFn()
  .server(async (input: OgResolveInput): Promise<OgImageMeta | null> => {
    const { resolveOgImageServer } = await import("./og.server.ts");
    return resolveOgImageServer(input);
  })
  .client(async (_input: OgResolveInput): Promise<OgImageMeta | null> => null);

/**
 * Builds spec-compliant OpenGraph (`property="og:image*"`) and Twitter
 * (`name="twitter:image*"`) meta tags for a resolved `egdata-og` image or fallback.
 */
export function buildOgImageMetaTags(
  ogImage: OgImageMeta | null | undefined,
  fallbackUrl: string = DEFAULT_OG_IMAGE_URL,
  alt?: string,
): Array<React.JSX.IntrinsicElements["meta"]> {
  const url = ogImage?.url || fallbackUrl || DEFAULT_OG_IMAGE_URL;
  const tags: Array<React.JSX.IntrinsicElements["meta"]> = [
    {
      property: "og:image",
      content: url,
    },
  ];

  if (ogImage?.contentType) {
    tags.push({
      property: "og:image:type",
      content: ogImage.contentType,
    });
  }
  if (ogImage?.width) {
    tags.push({
      property: "og:image:width",
      content: String(ogImage.width),
    });
  }
  if (ogImage?.height) {
    tags.push({
      property: "og:image:height",
      content: String(ogImage.height),
    });
  }
  if (alt) {
    tags.push({
      property: "og:image:alt",
      content: alt,
    });
  }

  tags.push({
    name: "twitter:image",
    content: url,
  });

  if (alt) {
    tags.push({
      name: "twitter:image:alt",
      content: alt,
    });
  }

  return tags;
}
