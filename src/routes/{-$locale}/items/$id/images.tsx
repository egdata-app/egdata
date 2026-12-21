import { generateItemMeta, pickItemMeta } from "@/lib/generate-item-meta";
import { resolveOgImage } from "@/lib/og";
import { httpClient } from "@/lib/http-client";
import type { SingleItem } from "@/types/single-item";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useTranslation } from "@/lib/paraglide-react";
import i18n from "@/lib/i18n";
import { parseKeyImage } from "@/utils/parse-key-image";

export const Route = createFileRoute("/{-$locale}/items/$id/images")({
  component: () => {
    const { t } = useTranslation();
    const { id } = Route.useParams();
    const { data: item } = useQuery({
      queryKey: ["item", { id }],
      queryFn: () => httpClient.v1Get<SingleItem>(`/items/${id}`),
    });

    if (!item) {
      return null;
    }

    return (
      <div className="flex flex-col items-start justify-start h-full gap-4 w-full">
        <h2 className="text-xl font-bold">{t("items.images.title")}</h2>
        <div className=" mt-2">
          <div className="flex flex-row items-start justify-start flex-wrap gap-2">
            {item.keyImages.map(parseKeyImage).map((media) => (
              <div key={media.md5} className="flex flex-col gap-2 items-start justify-start w-1/3">
                <img
                  src={media.mediaType === "image" ? media.imageUrl : media.coverUrl}
                  alt={item.title}
                  className="rounded-lg h-auto  object-cover"
                />
                <span className="text-sm text-muted-foreground w-full text-center">
                  {media.type}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  },

  loader: async ({ context, params }) => {
    const { id } = params;
    const { country, locale, queryClient } = context;
    const itemQuery = {
      queryKey: ["item", { id }] as const,
      queryFn: () => httpClient.v1Get<SingleItem>(`/items/${id}`).catch(() => null),
    };

    if (import.meta.env.SSR) {
      const [item, ogImage] = await Promise.all([
        queryClient.ensureQueryData(itemQuery).catch(() => null),
        resolveOgImage({
          kind: "item",
          id,
          country: country ?? "US",
          locale,
          section: "Images",
        }),
      ]);
      return {
        itemMeta: pickItemMeta(item),
        ogImage,
      };
    }

    const cachedItem = queryClient.getQueryData<SingleItem | null>(itemQuery.queryKey);
    return {
      itemMeta: cachedItem === undefined ? undefined : pickItemMeta(cachedItem),
      ogImage: null,
    };
  },

  head: (ctx) => {
    if (!ctx.loaderData || ctx.loaderData.itemMeta === undefined) {
      return {
        meta: [],
      };
    }

    if (!ctx.loaderData.itemMeta) {
      return {
        meta: [
          {
            title: i18n.t("items.notFound"),
            description: i18n.t("items.notFound"),
          },
        ],
      };
    }

    return {
      meta: generateItemMeta(
        ctx.loaderData.itemMeta,
        i18n.t("items.images.title"),
        ctx.loaderData?.ogImage,
      ),
    };
  },
});
