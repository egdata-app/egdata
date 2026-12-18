import assert from "node:assert/strict";
import test from "node:test";
import {
  buildBlogArticleJsonLd,
  buildBlogIndexJsonLd,
  countBlogWords,
  getSchemaTypeForArticle,
  serializeJsonLd,
} from "../../src/lib/blog-json-ld.ts";
import type { BlogArticle, BlogArticleSummary } from "../../src/types/blog.ts";

function makeArticle(overrides: Partial<BlogArticle> = {}): BlogArticle {
  return {
    _id: "art-1",
    slug: "overcooked-90-percent-off",
    title: "Overcooked Hits 90% Off on Epic Games Store",
    summary: "Overcooked drops to its lowest price on the Epic Games Store.",
    content:
      "<h2>Deal Breakdown</h2><p>Overcooked is now <strong>90% off</strong> for a limited time.</p>" +
      '<div data-type="offer-card" data-offer-id="offer-overcooked"></div>',
    coverImage: "https://cdn1.epicgames.com/overcooked-wide.jpg",
    articleType: "deals",
    tags: ["deals", "co-op"],
    games: [
      { offerId: "offer-overcooked", namespace: "ns-oc", title: "Overcooked" },
      { offerId: "offer-overcooked", namespace: "ns-oc", title: "Overcooked" },
    ],
    sources: [
      { label: "Epic Games Store", url: "https://store.epicgames.com/p/overcooked" },
      { label: "Invalid", url: "javascript:alert(1)" },
    ],
    readingTimeMinutes: 3,
    status: "published",
    date: "2026-12-06T12:00:00.000Z",
    publishedAt: "2026-12-06T14:00:00.000Z",
    version: 1,
    createdAt: "2026-12-06T11:00:00.000Z",
    updatedAt: "2026-12-06T15:00:00.000Z",
    ...overrides,
  };
}

test("getSchemaTypeForArticle maps news to NewsArticle and forces BlogPosting for promoted articles", () => {
  assert.equal(getSchemaTypeForArticle("news"), "NewsArticle");
  assert.equal(getSchemaTypeForArticle("news", true), "BlogPosting");
  assert.equal(getSchemaTypeForArticle("deals"), "BlogPosting");
  assert.equal(getSchemaTypeForArticle("free-games"), "BlogPosting");
  assert.equal(getSchemaTypeForArticle("rankings"), "BlogPosting");
});

test("countBlogWords strips HTML tags and embed divs", () => {
  const html =
    '<h2>Heading One</h2><p>Hello &amp; welcome to <strong>EGDATA</strong>.</p><div data-type="offer-card" data-offer-id="abc"></div>';
  assert.equal(countBlogWords(html), 6);
  assert.equal(countBlogWords(""), 0);
});

test("buildBlogArticleJsonLd outputs BlogPosting + BreadcrumbList graph with games and citations", () => {
  const graph = buildBlogArticleJsonLd(makeArticle(), {
    categoryLabel: "Deals",
    blogLabel: "Blog",
    locale: "en-US",
  });

  assert.equal(graph["@context"], "https://schema.org");
  assert.equal(graph["@graph"].length, 2);

  const [posting, breadcrumb] = graph["@graph"];
  assert.equal(posting["@type"], "BlogPosting");
  assert.equal(posting.headline, "Overcooked Hits 90% Off on Epic Games Store");
  assert.equal(posting.articleSection, "Deals");
  assert.equal(posting.timeRequired, "PT3M");
  assert.equal(posting.inLanguage, "en-US");
  assert.equal(posting.isAccessibleForFree, true);
  assert.equal(posting.wordCount, 11);
  assert.deepEqual(posting.keywords, ["deals", "co-op"]);
  assert.deepEqual(posting.about, [
    {
      "@type": "VideoGame",
      name: "Overcooked",
      url: "https://egdata.app/offers/offer-overcooked",
    },
  ]);
  assert.deepEqual(posting.citation, ["https://store.epicgames.com/p/overcooked"]);

  assert.equal(breadcrumb["@type"], "BreadcrumbList");
  assert.equal(breadcrumb.itemListElement.length, 4);
  assert.equal(breadcrumb.itemListElement[2]?.name, "Deals");
  assert.equal(
    breadcrumb.itemListElement[3]?.item,
    "https://egdata.app/blog/overcooked-90-percent-off",
  );
});

test("buildBlogArticleJsonLd uses NewsArticle for news posts and falls back to default image", () => {
  const graph = buildBlogArticleJsonLd(
    makeArticle({ articleType: "news", coverImage: "", games: [], sources: [] }),
    { categoryLabel: "News" },
  );

  const posting = graph["@graph"][0];
  assert.equal(posting["@type"], "NewsArticle");
  assert.deepEqual(posting.image, ["https://cdn.egdata.app/placeholder-1080.webp"]);
  assert.equal("about" in posting, false);
  assert.equal("citation" in posting, false);
});

test("buildBlogIndexJsonLd outputs Blog, BreadcrumbList, and ItemList graph", () => {
  const summary: BlogArticleSummary = {
    ...makeArticle(),
  };
  delete (summary as Partial<BlogArticle>).content;

  const graph = buildBlogIndexJsonLd([summary], {
    title: "Deals - EGDATA Blog | egdata.app",
    description: "Browse Deals articles on egdata.app.",
    blogLabel: "Blog",
    locale: "en-US",
    articleType: "deals",
    categoryLabel: "Deals",
    categoryLabelResolver: () => "Deals",
  });

  assert.equal(graph["@context"], "https://schema.org");
  assert.equal(graph["@graph"].length, 3);

  const [blog, breadcrumb, itemList] = graph["@graph"];
  assert.equal(blog["@type"], "Blog");
  assert.equal(blog.url, "https://egdata.app/blog?articleType=deals");
  assert.equal((blog.blogPost as unknown[]).length, 1);

  assert.equal(breadcrumb["@type"], "BreadcrumbList");
  assert.equal((breadcrumb.itemListElement as unknown[]).length, 3);

  assert.equal(itemList["@type"], "ItemList");
  assert.equal(itemList.numberOfItems, 1);
});

test("serializeJsonLd escapes HTML-sensitive characters safely", () => {
  const raw = serializeJsonLd({ title: "</script><script>alert(&1)</script>" });
  assert.equal(raw.includes("<"), false);
  assert.equal(raw.includes(">"), false);
  assert.equal(raw.includes("&"), false);
});

test("buildBlogArticleJsonLd and buildBlogIndexJsonLd force BlogPosting and attach sponsor for promoted articles", () => {
  const promotedNews = makeArticle({
    articleType: "news",
    isPromoted: true,
    promotion: {
      kind: "sponsored",
      partner: "Eneba",
      disclosure: null,
    },
  });

  const articleGraph = buildBlogArticleJsonLd(promotedNews, { categoryLabel: "News" });
  const posting = articleGraph["@graph"][0];
  assert.equal(posting["@type"], "BlogPosting");
  assert.deepEqual((posting as { sponsor?: unknown }).sponsor, {
    "@type": "Organization",
    name: "Eneba",
  });

  const summary: BlogArticleSummary = { ...promotedNews };
  delete (summary as Partial<BlogArticle>).content;
  const indexGraph = buildBlogIndexJsonLd([summary], {
    title: "Blog",
    description: "Desc",
  });
  const blogNode = indexGraph["@graph"][0] as { blogPost?: Array<{ "@type": string }> };
  assert.equal(blogNode.blogPost?.[0]?.["@type"], "BlogPosting");
});
