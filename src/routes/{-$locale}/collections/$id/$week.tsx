import i18n from "@/lib/i18n";
import { type Collections, getCollection } from "@/queries/collection";
import { createFileRoute, Outlet } from "@tanstack/react-router";
import {
  buildOgImageMetaTags,
  DEFAULT_OG_IMAGE_URL,
  resolveOgImage,
  type OgImageMeta,
} from "@/lib/og";

export const Route = createFileRoute("/{-$locale}/collections/$id/$week")({
  component: RouteComponent,

  loader: async ({ params, context }) => {
    const { id, week } = params;
    const { queryClient, country } = context;

    const queryKey = [
      "collection",
      {
        id,
        country,
        limit: 20,
        week,
      },
    ] as const;

    const prefetchOptions = {
      queryKey,
      queryFn: ({ pageParam }: { pageParam: string | undefined }) =>
        getCollection({
          slug: id,
          limit: 20,
          cursor: pageParam,
          country: country ?? "US",
          week,
        }).catch(() => null),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: (lastPage: Collections | null) =>
        lastPage?.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
    };

    let ogImage: OgImageMeta | null = null;

    if (import.meta.env.SSR) {
      const [, ogResult] = await Promise.allSettled([
        queryClient.prefetchInfiniteQuery(prefetchOptions),
        resolveOgImage({
          kind: "collection",
          id,
          week,
          country: country ?? "US",
          locale: context.locale,
        }),
      ]);
      ogImage = ogResult.status === "fulfilled" ? ogResult.value : null;
    } else {
      void queryClient.prefetchInfiniteQuery(prefetchOptions);
    }

    const collectionPages = queryClient.getQueryData<{
      pages: Array<Collections | null>;
    }>(queryKey);
    const firstPage = collectionPages?.pages?.[0];

    return {
      collectionMeta: collectionPages ? (firstPage ? { title: firstPage.title } : null) : undefined,
      country,
      ogImage,
    };
  },

  head: ({ loaderData }) => {
    if (!loaderData || loaderData.collectionMeta === undefined) {
      return {};
    }

    const collection = loaderData.collectionMeta;

    if (!collection) {
      return {
        meta: [
          {
            title: i18n.t("collections.errors.notFound"),
          },
          {
            name: "description",
            content: i18n.t("collections.errors.notFound"),
          },
        ],
      };
    }

    const title = i18n.t("collections.meta.title", { title: collection.title });
    const description = i18n.t("collections.meta.description", { title: collection.title });

    return {
      meta: [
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
        {
          name: "twitter:site",
          content: "@EpicGamesData",
        },
        {
          name: "twitter:creator",
          content: "@EpicGamesData",
        },
        ...buildOgImageMetaTags(loaderData.ogImage, DEFAULT_OG_IMAGE_URL, title),
      ],
    };
  },
});

function RouteComponent() {
  return <Outlet />;
}
