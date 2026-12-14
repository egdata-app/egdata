import i18n from "@/lib/i18n";
import { type Collections, getCollection } from "@/queries/collection";
import { createFileRoute, Outlet } from "@tanstack/react-router";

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

    if (import.meta.env.SSR) {
      await queryClient.prefetchInfiniteQuery(prefetchOptions);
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
    };
  },

  head: ({ params, loaderData }) => {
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

    return {
      meta: [
        {
          title: i18n.t("collections.meta.title", { title: collection.title }),
        },
        {
          name: "description",
          content: i18n.t("collections.meta.description", { title: collection.title }),
        },
        {
          name: "og:title",
          content: i18n.t("collections.meta.title", { title: collection.title }),
        },
        {
          name: "og:description",
          content: i18n.t("collections.meta.description", { title: collection.title }),
        },
        {
          property: "twitter:title",
          content: i18n.t("collections.meta.title", { title: collection.title }),
        },
        {
          property: "twitter:description",
          content: i18n.t("collections.meta.description", { title: collection.title }),
        },
        {
          name: "og:image",
          content: `https://api.egdata.app/collections/${params.id}/${params.week}/og?direct=true&country=${loaderData.country}`,
        },
        {
          name: "og:type",
          content: "website",
        },
        {
          property: "twitter:card",
          content: "summary_large_image",
        },
        {
          property: "twitter:image",
          content: `https://api.egdata.app/collections/${params.id}/${params.week}/og?direct=true&country=${loaderData.country}`,
        },
        {
          property: "twitter:site",
          content: "@EpicGamesData",
        },
        {
          property: "twitter:creator",
          content: "@EpicGamesData",
        },
      ],
    };
  },
});

function RouteComponent() {
  return <Outlet />;
}
