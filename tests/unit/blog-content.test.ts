import assert from "node:assert/strict";
import test from "node:test";
import {
  getBlogDisplayDate,
  groupBlogContentSegments,
  parseBlogContent,
  sanitizeBlogHtml,
} from "../../src/lib/blog-content.ts";
import {
  BLOG_ARTICLE_TYPES,
  isBlogArticleType,
  isPromotedBlogArticle,
} from "../../src/types/blog.ts";

test("parseBlogContent splits HTML and all 4 Story Engine embed blocks in order", () => {
  const html = [
    "<h2>This Week's Free Game</h2>",
    "<p>Epic Games Store is giving away <strong>Alan Wake 2</strong>.</p>",
    '<div data-type="offer-card" data-offer-id="offer-1" data-namespace="ns-1"></div>',
    '<div data-type="claim-button" data-offer-id="offer-1" data-deadline="2026-12-10T16:00:00.000Z"></div>',
    "<h3>Price Breakdown</h3>",
    '<div data-type="price-callout" data-offer-id="offer-2" data-country="US" data-price="$19.99" data-original-price="$59.99" data-discount-percent="67" data-historical-low="true" data-end-date="2026-12-20T00:00:00.000Z"></div>',
    '<div data-type="ranking-badge" data-offer-id="offer-2" data-collection-id="top-sellers" data-position="3" data-delta="+5"></div>',
    "<p>Closing summary paragraph.</p>",
  ].join("\n");

  const parsed = parseBlogContent(html);

  assert.deepEqual(parsed.toc, [
    { id: "this-weeks-free-game", text: "This Week's Free Game", level: 2 },
    { id: "price-breakdown", text: "Price Breakdown", level: 3 },
  ]);

  assert.equal(parsed.segments.length, 7);
  assert.equal(parsed.segments[0]?.type, "html");
  assert.ok(
    parsed.segments[0]?.type === "html" &&
      parsed.segments[0].html.includes('<h2 id="this-weeks-free-game">This Week\'s Free Game</h2>'),
  );

  assert.deepEqual(parsed.segments[1], {
    type: "offer-card",
    offerId: "offer-1",
    namespace: "ns-1",
  });

  assert.deepEqual(parsed.segments[2], {
    type: "claim-button",
    offerId: "offer-1",
    deadline: "2026-12-10T16:00:00.000Z",
  });

  assert.equal(parsed.segments[3]?.type, "html");
  assert.ok(
    parsed.segments[3]?.type === "html" &&
      parsed.segments[3].html.includes('<h3 id="price-breakdown">Price Breakdown</h3>'),
  );

  assert.deepEqual(parsed.segments[4], {
    type: "price-callout",
    offerId: "offer-2",
    country: "US",
    price: "$19.99",
    originalPrice: "$59.99",
    discountPercent: "67",
    isHistoricalLow: true,
    endDate: "2026-12-20T00:00:00.000Z",
  });

  assert.deepEqual(parsed.segments[5], {
    type: "ranking-badge",
    offerId: "offer-2",
    collectionId: "top-sellers",
    position: 3,
    delta: "+5",
  });

  assert.deepEqual(parsed.segments[6], {
    type: "html",
    html: "<p>Closing summary paragraph.</p>",
  });
});

test("parseBlogContent deduplicates repeated heading ids and preserves explicit ids", () => {
  const html = [
    "<h2>Highlights</h2>",
    "<p>First</p>",
    "<h2>Highlights</h2>",
    '<h3 id="custom-anchor">Custom</h3>',
    "<h4>Ignored in TOC</h4>",
  ].join("\n");

  const parsed = parseBlogContent(html);

  assert.deepEqual(parsed.toc, [
    { id: "highlights", text: "Highlights", level: 2 },
    { id: "highlights-2", text: "Highlights", level: 2 },
    { id: "custom-anchor", text: "Custom", level: 3 },
  ]);
  assert.equal(parsed.segments.length, 1);
  assert.ok(
    parsed.segments[0]?.type === "html" &&
      parsed.segments[0].html.includes('id="highlights"') &&
      parsed.segments[0].html.includes('id="highlights-2"') &&
      parsed.segments[0].html.includes('id="custom-anchor"'),
  );
});

test("sanitizeBlogHtml strips dangerous tags, inline event handlers, and javascript urls", () => {
  const dirty =
    '<p onclick="alert(1)">Safe <strong>text</strong></p>' +
    "<script>window.pwned = true;</script>" +
    '<iframe src="https://evil.example"></iframe>' +
    '<a href="javascript:alert(1)" rel="noopener">Bad link</a>' +
    '<a href="https://egdata.app/offers/123" rel="noopener noreferrer" target="_blank">Good link</a>';

  const clean = sanitizeBlogHtml(dirty);

  assert.equal(clean.includes("<script"), false);
  assert.equal(clean.includes("<iframe"), false);
  assert.equal(clean.includes("onclick"), false);
  assert.equal(clean.includes("javascript:"), false);
  assert.equal(clean.includes("<strong>text</strong>"), true);
  assert.equal(clean.includes('href="https://egdata.app/offers/123"'), true);
});

test("parseBlogContent skips malformed embed blocks safely", () => {
  const html = [
    '<div data-type="offer-card"></div>',
    '<div data-type="ranking-badge" data-offer-id="offer-1" data-collection-id="top-sellers" data-position="0"></div>',
    "<p>Still rendered</p>",
  ].join("\n");

  const parsed = parseBlogContent(html);

  assert.deepEqual(parsed.segments, [{ type: "html", html: "<p>Still rendered</p>" }]);
});

test("getBlogDisplayDate prefers publishedAt, then date, then createdAt", () => {
  assert.equal(
    getBlogDisplayDate({
      publishedAt: "2026-12-06T12:00:00.000Z",
      date: "2026-12-05T00:00:00.000Z",
      createdAt: "2026-12-04T00:00:00.000Z",
    }),
    "2026-12-06T12:00:00.000Z",
  );
  assert.equal(
    getBlogDisplayDate({
      publishedAt: null,
      date: "2026-12-05T00:00:00.000Z",
      createdAt: "2026-12-04T00:00:00.000Z",
    }),
    "2026-12-05T00:00:00.000Z",
  );
  assert.equal(
    getBlogDisplayDate({
      publishedAt: null,
      date: null,
      createdAt: "2026-12-04T00:00:00.000Z",
    }),
    "2026-12-04T00:00:00.000Z",
  );
  assert.equal(getBlogDisplayDate({}), null);
});

test("isBlogArticleType validates all 7 schema article types", () => {
  assert.equal(BLOG_ARTICLE_TYPES.length, 7);
  for (const type of BLOG_ARTICLE_TYPES) {
    assert.equal(isBlogArticleType(type), true);
  }
  assert.equal(isBlogArticleType("unknown"), false);
  assert.equal(isBlogArticleType(null), false);
  assert.equal(isBlogArticleType(123), false);
});

test("groupBlogContentSegments merges consecutive embeds for the same offerId into one bundle", () => {
  const html = [
    "<p>Intro</p>",
    '<div data-type="offer-card" data-offer-id="overcooked" data-namespace="ns-oc"></div>',
    '<div data-type="price-callout" data-offer-id="overcooked" data-country="US" data-price="$1.69" data-original-price="$16.99" data-discount-percent="90"></div>',
    '<div data-type="ranking-badge" data-offer-id="overcooked" data-collection-id="top-sellers" data-position="41" data-delta="+23"></div>',
    '<div data-type="offer-card" data-offer-id="other-game"></div>',
    "<p>Between</p>",
    '<div data-type="ranking-badge" data-offer-id="overcooked" data-collection-id="most-played" data-position="12"></div>',
  ].join("\n");

  const { segments } = parseBlogContent(html);
  const blocks = groupBlogContentSegments(segments);

  assert.equal(blocks.length, 5);
  assert.equal(blocks[0]?.type, "html");
  assert.equal(blocks[1]?.type, "offer-bundle");
  if (blocks[1]?.type === "offer-bundle") {
    assert.equal(blocks[1].offerId, "overcooked");
    assert.equal(blocks[1].namespace, "ns-oc");
    assert.ok(blocks[1].offerCard);
    assert.equal(blocks[1].priceCallout?.price, "$1.69");
    assert.equal(blocks[1].rankingBadges.length, 1);
    assert.equal(blocks[1].rankingBadges[0]?.position, 41);
  }
  assert.equal(blocks[2]?.type, "offer-card");
  assert.equal(blocks[3]?.type, "html");
  assert.equal(blocks[4]?.type, "ranking-badge");
});

test("isPromotedBlogArticle detects isPromoted flag and promotion metadata", () => {
  assert.equal(isPromotedBlogArticle({}), false);
  assert.equal(isPromotedBlogArticle({ isPromoted: false, promotion: null }), false);
  assert.equal(isPromotedBlogArticle({ isPromoted: true, promotion: null }), true);
  assert.equal(
    isPromotedBlogArticle({
      isPromoted: false,
      promotion: { kind: "affiliate", partner: "Eneba", disclosure: null },
    }),
    true,
  );
  assert.equal(isPromotedBlogArticle(null), false);
});

test("parseBlogContent always marks eneba.com and ene.ba links with sponsored noopener noreferrer", () => {
  const html = [
    '<p><a href="https://www.eneba.com/game-key?af_id=egdata">Eneba deal</a></p>',
    '<p><a href="https://ene.ba/holiday-sale" rel="nofollow NOOPENER noreferrer">Short link</a></p>',
    '<p><a href="https://store.epicgames.com/p/alan-wake-2">Epic Store</a></p>',
  ].join("\n");

  const parsed = parseBlogContent(html);
  assert.equal(parsed.segments.length, 1);
  const rendered = parsed.segments[0]?.type === "html" ? parsed.segments[0].html : "";

  assert.equal(
    rendered.includes(
      '<a href="https://www.eneba.com/game-key?af_id=egdata" rel="sponsored noopener noreferrer">',
    ),
    true,
  );
  assert.equal(
    rendered.includes(
      '<a href="https://ene.ba/holiday-sale" rel="nofollow noopener noreferrer sponsored">',
    ),
    true,
  );
  assert.equal(
    rendered.includes('<a href="https://store.epicgames.com/p/alan-wake-2">Epic Store</a>'),
    true,
  );
});

test("parseBlogContent marks external links as sponsored when isPromoted is true but spares egdata.app", () => {
  const html = [
    '<p><a href="https://partner.example.com/promo" rel="noopener">Partner</a></p>',
    '<p><a href="https://egdata.app/offers/123">Internal absolute</a></p>',
    '<p><a href="https://cdn.egdata.app/file.json">Subdomain</a></p>',
    '<p><a href="/offers/456">Relative</a></p>',
  ].join("\n");

  const parsed = parseBlogContent(html, { isPromoted: true });
  const rendered = parsed.segments[0]?.type === "html" ? parsed.segments[0].html : "";

  assert.equal(
    rendered.includes(
      '<a href="https://partner.example.com/promo" rel="noopener sponsored noreferrer">',
    ),
    true,
  );
  assert.equal(
    rendered.includes('<a href="https://egdata.app/offers/123">Internal absolute</a>'),
    true,
  );
  assert.equal(rendered.includes('<a href="https://cdn.egdata.app/file.json">Subdomain</a>'), true);
  assert.equal(rendered.includes('<a href="/offers/456">Relative</a>'), true);
});

test("parseBlogContent parses eneba-card embeds and keeps them ungrouped from offer-bundle", () => {
  const html = [
    '<div data-type="offer-card" data-offer-id="offer-eneba" data-namespace="ns-eneba"></div>',
    '<div data-type="eneba-card" data-offer-id="offer-eneba" data-namespace="ns-eneba" data-platform="epic"></div>',
    '<div data-type="eneba-card" data-offer-id="offer-other" data-platform=" Steam "></div>',
    '<div data-type="eneba-card"></div>',
  ].join("\n");

  const parsed = parseBlogContent(html);

  assert.equal(parsed.segments.length, 3);
  assert.deepEqual(parsed.segments[0], {
    type: "offer-card",
    offerId: "offer-eneba",
    namespace: "ns-eneba",
  });
  assert.deepEqual(parsed.segments[1], {
    type: "eneba-card",
    offerId: "offer-eneba",
    namespace: "ns-eneba",
    platform: "epic",
  });
  assert.deepEqual(parsed.segments[2], {
    type: "eneba-card",
    offerId: "offer-other",
    namespace: undefined,
    platform: "steam",
  });

  const blocks = groupBlogContentSegments(parsed.segments);
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0]?.type, "offer-card");
  assert.equal(blocks[1]?.type, "eneba-card");
  assert.equal(blocks[2]?.type, "eneba-card");
});
