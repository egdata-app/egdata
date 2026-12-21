import type { SingleOffer } from "@/types/single-offer";
import { buildOgImageMetaTags, DEFAULT_OG_IMAGE_URL, type OgImageMeta } from "./og";

export type OfferMetaSummary = Pick<SingleOffer, "id" | "title" | "lastModifiedDate">;

export function pickOfferMeta(offer: SingleOffer | null | undefined): OfferMetaSummary | null {
  if (!offer) return null;
  return {
    id: offer.id,
    title: offer.title,
    lastModifiedDate: offer.lastModifiedDate,
  };
}

export const generateOfferMeta = (
  offer: OfferMetaSummary,
  section?: string,
  _country?: string,
  ogImage?: OgImageMeta | null,
): Array<React.JSX.IntrinsicElements["meta"]> => {
  const title = `${offer?.title}${section ? ` - ${section}` : ""} | egdata.app`;
  const description = section
    ? `Explore ${offer?.title} ${section.toLowerCase()}.`
    : `Explore detailed information about ${offer?.title}. Discover the current and historical price, achievements, reviews and more.`;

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
