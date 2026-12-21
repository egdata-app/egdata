import { getImage } from "./get-image";
import { buildOgImageMetaTags, DEFAULT_OG_IMAGE_URL, type OgImageMeta } from "./og";
import type { SingleItem } from "@/types/single-item";

export type ItemMetaSummary = Pick<SingleItem, "id" | "title" | "keyImages">;

export function pickItemMeta(item: SingleItem | null | undefined): ItemMetaSummary | null {
  if (!item) return null;
  const img = getImage(item.keyImages, ["DieselGameBoxWide", "DieselGameBox"]);
  return {
    id: item.id,
    title: item.title,
    keyImages: img ? [img] : [],
  };
}

export const generateItemMeta = (
  item: Pick<SingleItem, "title" | "keyImages">,
  section?: string,
  ogImage?: OgImageMeta | null,
): Array<React.JSX.IntrinsicElements["meta"]> => {
  const title = `${item?.title}${section ? ` - ${section}` : ""} | Item`;
  const description = section
    ? `Explore ${item?.title} item ${section.toLowerCase()}.`
    : `Explore ${item?.title} information.`;
  const fallbackUrl =
    getImage(item.keyImages, ["DieselGameBoxWide", "DieselGameBox"])?.url ?? DEFAULT_OG_IMAGE_URL;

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
    ...buildOgImageMetaTags(ogImage, fallbackUrl, title),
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
