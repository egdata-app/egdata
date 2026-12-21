import { buildOgImageMetaTags, DEFAULT_OG_IMAGE_URL, type OgImageMeta } from "./og";

export type SandboxMetaInput = {
  _id: string;
  displayName?: string | null;
  name?: string | null;
  updated?: string | null;
};

export type SandboxMetaOfferInput = {
  title?: string | null;
};

export type SandboxMetaSummary = SandboxMetaInput & {
  offerTitle?: string | null;
};

export function pickSandboxMeta(
  sandbox: SandboxMetaInput | null | undefined,
  offer: SandboxMetaOfferInput | null | undefined,
  overrideTitle?: string | null,
): SandboxMetaSummary | null {
  if (!sandbox) return null;
  return {
    _id: sandbox._id,
    displayName: sandbox.displayName ?? null,
    name: sandbox.name ?? null,
    updated: sandbox.updated ?? null,
    offerTitle: overrideTitle ?? offer?.title ?? null,
  };
}

export const generateSandboxMeta = (
  sandbox: SandboxMetaInput | SandboxMetaSummary,
  offer?: SandboxMetaOfferInput | null,
  section?: string,
  ogImage?: OgImageMeta | null,
): Array<React.JSX.IntrinsicElements["meta"]> => {
  const summaryOfferTitle = "offerTitle" in sandbox ? sandbox.offerTitle : undefined;
  const name =
    offer?.title ?? summaryOfferTitle ?? sandbox?.displayName ?? (sandbox?.name as string);
  const title = `${name}${section ? ` - ${section}` : ""} | Sandbox`;
  const description = section
    ? `Explore ${name} Sandbox ${section.toLowerCase()}`
    : `Explore ${name} in this sandbox.`;

  return [
    {
      title,
    },
    {
      name: "description",
      content: description,
    },
    {
      property: "og:title",
      content: title,
    },
    {
      property: "og:description",
      content: description,
    },
    ...buildOgImageMetaTags(ogImage, DEFAULT_OG_IMAGE_URL, title),
    {
      property: "og:type",
      content: "website",
    },
    {
      name: "twitter:card",
      content: "summary_large_image",
    },
    {
      name: "twitter:title",
      content: title,
    },
    {
      name: "twitter:description",
      content: description,
    },
  ];
};
