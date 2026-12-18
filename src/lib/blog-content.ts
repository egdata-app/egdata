export interface BlogTocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export type BlogOfferCardSegment = {
  type: "offer-card";
  offerId: string;
  namespace?: string;
};

export type BlogClaimButtonSegment = {
  type: "claim-button";
  offerId: string;
  deadline?: string;
};

export type BlogPriceCalloutSegment = {
  type: "price-callout";
  offerId: string;
  country?: string;
  price?: string;
  originalPrice?: string;
  discountPercent?: string;
  isHistoricalLow?: boolean;
  endDate?: string;
};

export type BlogRankingBadgeSegment = {
  type: "ranking-badge";
  offerId: string;
  collectionId: string;
  position: number;
  delta?: string;
};

export type BlogTweetEmbedSegment = {
  type: "tweet-embed";
  tweetId: string;
  handle?: string;
  author?: string;
  url?: string;
  text?: string;
  imageUrl?: string;
  publishedAt?: string;
  quoteHandle?: string;
  quoteAuthor?: string;
  quoteText?: string;
  quoteUrl?: string;
  quoteImageUrl?: string;
  quotePublishedAt?: string;
  quoteIsVideo?: boolean;
};

export type BlogEnebaCardSegment = {
  type: "eneba-card";
  offerId: string;
  namespace?: string;
  platform?: string;
};

export type BlogOfferEmbedSegment =
  | BlogOfferCardSegment
  | BlogClaimButtonSegment
  | BlogPriceCalloutSegment
  | BlogRankingBadgeSegment;

export type BlogEmbedSegment = BlogOfferEmbedSegment | BlogTweetEmbedSegment | BlogEnebaCardSegment;

export type BlogContentSegment =
  | {
      type: "html";
      html: string;
    }
  | BlogEmbedSegment;

export type BlogOfferBundleBlock = {
  type: "offer-bundle";
  offerId: string;
  namespace?: string;
  offerCard?: BlogOfferCardSegment;
  claimButton?: BlogClaimButtonSegment;
  priceCallout?: BlogPriceCalloutSegment;
  rankingBadges: BlogRankingBadgeSegment[];
};

export type BlogRenderBlock = BlogContentSegment | BlogOfferBundleBlock;

export interface ParseBlogContentOptions {
  isPromoted?: boolean;
}

export interface ParsedBlogContent {
  segments: BlogContentSegment[];
  toc: BlogTocItem[];
}

const EMBED_DIV_REGEX =
  /<div\b([^>]*\bdata-type=(?:"(?:offer-card|claim-button|price-callout|ranking-badge|tweet-embed|eneba-card)"|'(?:offer-card|claim-button|price-callout|ranking-badge|tweet-embed|eneba-card)')[^>]*)>\s*<\/div>/gi;

const ATTR_REGEX = /([a-z0-9-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;

const DANGEROUS_TAG_BLOCK_REGEX =
  /<(script|style|iframe|object|embed|noscript|template|svg|math|form|input|textarea|button)\b[^>]*>[\s\S]*?<\/\1>/gi;

const DANGEROUS_SELF_CLOSING_TAG_REGEX =
  /<\/?(script|style|iframe|object|embed|noscript|template|svg|math|form|input|textarea|button|meta|link|base)\b[^>]*\/?>/gi;

const INLINE_EVENT_ATTR_REGEX = /\s+on[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

const UNSAFE_URL_ATTR_REGEX =
  /\s+(href|src|xlink:href)\s*=\s*(?:"\s*(?:javascript|vbscript|data:text\/html)[^"]*"|'\s*(?:javascript|vbscript|data:text\/html)[^']*')/gi;

const HEADING_REGEX = /<h([23])\b([^>]*)>([\s\S]*?)<\/h\1>/gi;

const ANCHOR_OPEN_TAG_REGEX = /<a\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;

const HREF_ATTR_REGEX = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i;

const REL_ATTR_REGEX = /\brel\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i;

const SPONSORED_REL_TOKENS = ["sponsored", "noopener", "noreferrer"] as const;

function decodeBasicHtmlEntities(value: string): string {
  return value
    .replaceAll("&amp;", "&")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&#10;", "\n")
    .replaceAll("&#x0a;", "\n")
    .replaceAll("&#x0A;", "\n")
    .replaceAll("&#13;", "");
}

function stripTags(html: string): string {
  return decodeBasicHtmlEntities(html.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

function slugifyHeading(text: string): string {
  const base = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");

  return base || "section";
}

function parseAttributes(attrString: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  ATTR_REGEX.lastIndex = 0;

  for (const match of attrString.matchAll(ATTR_REGEX)) {
    const key = match[1]?.toLowerCase();
    const rawValue = match[2] ?? match[3] ?? "";
    if (key) {
      attrs[key] = decodeBasicHtmlEntities(rawValue);
    }
  }

  return attrs;
}

function isHostOrSubdomain(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

function shouldMarkLinkAsSponsored(rawHref: string, isPromoted: boolean): boolean {
  const decoded = decodeBasicHtmlEntities(rawHref).trim();
  if (!decoded) {
    return false;
  }

  let parsed: URL;
  try {
    parsed = new URL(decoded);
  } catch {
    return false;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return false;
  }

  const hostname = parsed.hostname.replace(/\.+$/, "").toLowerCase();
  if (!hostname) {
    return false;
  }

  if (isHostOrSubdomain(hostname, "eneba.com") || isHostOrSubdomain(hostname, "ene.ba")) {
    return true;
  }

  if (isPromoted && !isHostOrSubdomain(hostname, "egdata.app")) {
    return true;
  }

  return false;
}

function mergeRelAttribute(existingRel: string | undefined): string {
  const tokens: string[] = [];
  const seen = new Set<string>();

  for (const rawToken of (existingRel ?? "").split(/\s+/)) {
    const token = rawToken.trim();
    if (!token) continue;
    const normalized = token.toLowerCase();
    if (!seen.has(normalized)) {
      seen.add(normalized);
      tokens.push(normalized);
    }
  }

  for (const required of SPONSORED_REL_TOKENS) {
    if (!seen.has(required)) {
      seen.add(required);
      tokens.push(required);
    }
  }

  return tokens.join(" ");
}

function annotateSponsoredLinks(html: string, options?: ParseBlogContentOptions): string {
  const isPromoted = Boolean(options?.isPromoted);

  return html.replace(ANCHOR_OPEN_TAG_REGEX, (fullMatch, rawAttrs: string) => {
    const hrefMatch = rawAttrs.match(HREF_ATTR_REGEX);
    const hrefValue = hrefMatch?.[1] ?? hrefMatch?.[2] ?? hrefMatch?.[3] ?? "";
    if (!shouldMarkLinkAsSponsored(hrefValue, isPromoted)) {
      return fullMatch;
    }

    const relMatch = rawAttrs.match(REL_ATTR_REGEX);
    if (relMatch) {
      const existingRel = relMatch[1] ?? relMatch[2] ?? relMatch[3] ?? "";
      const mergedRel = mergeRelAttribute(decodeBasicHtmlEntities(existingRel));
      const updatedAttrs = rawAttrs.replace(REL_ATTR_REGEX, `rel="${mergedRel}"`);
      return `<a${updatedAttrs}>`;
    }

    const trimmedEnd = rawAttrs.trimEnd();
    const selfClosing = trimmedEnd.endsWith("/");
    const baseAttrs = (selfClosing ? trimmedEnd.slice(0, -1) : rawAttrs).trimEnd();
    const suffix = selfClosing ? " /" : "";
    return `<a${baseAttrs} rel="${SPONSORED_REL_TOKENS.join(" ")}"${suffix}>`;
  });
}

/**
 * Defense-in-depth sanitizer for normalized blog HTML.
 * Content is already produced by `normalizeRichTextContent` on the backend,
 * but we still strip dangerous elements, inline handlers, and unsafe protocols.
 */
export function sanitizeBlogHtml(html: string, options?: ParseBlogContentOptions): string {
  const cleaned = html
    .replace(DANGEROUS_TAG_BLOCK_REGEX, "")
    .replace(DANGEROUS_SELF_CLOSING_TAG_REGEX, "")
    .replace(INLINE_EVENT_ATTR_REGEX, "")
    .replace(UNSAFE_URL_ATTR_REGEX, "");

  return annotateSponsoredLinks(cleaned, options);
}

function parseEmbedSegment(attrs: Record<string, string>): BlogContentSegment | null {
  const dataType = attrs["data-type"];

  if (dataType === "tweet-embed") {
    const tweetId = attrs["data-tweet-id"]?.trim();
    if (!tweetId) {
      return null;
    }
    const rawQuoteVideo = attrs["data-quote-is-video"]?.trim().toLowerCase();
    return {
      type: "tweet-embed",
      tweetId,
      handle: attrs["data-handle"]?.trim() || undefined,
      author: attrs["data-author"]?.trim() || undefined,
      url: attrs["data-url"]?.trim() || undefined,
      text: attrs["data-text"]?.trim() || undefined,
      imageUrl: attrs["data-image-url"]?.trim() || undefined,
      publishedAt: attrs["data-published-at"]?.trim() || undefined,
      quoteHandle: attrs["data-quote-handle"]?.trim() || undefined,
      quoteAuthor: attrs["data-quote-author"]?.trim() || undefined,
      quoteText: attrs["data-quote-text"]?.trim() || undefined,
      quoteUrl: attrs["data-quote-url"]?.trim() || undefined,
      quoteImageUrl: attrs["data-quote-image-url"]?.trim() || undefined,
      quotePublishedAt: attrs["data-quote-published-at"]?.trim() || undefined,
      quoteIsVideo: rawQuoteVideo === "true" || rawQuoteVideo === "1",
    };
  }

  const offerId = attrs["data-offer-id"]?.trim();

  if (!offerId) {
    return null;
  }

  switch (dataType) {
    case "offer-card":
      return {
        type: "offer-card",
        offerId,
        namespace: attrs["data-namespace"]?.trim() || undefined,
      };
    case "eneba-card": {
      const platform = attrs["data-platform"]?.trim().toLowerCase() || undefined;
      return {
        type: "eneba-card",
        offerId,
        namespace: attrs["data-namespace"]?.trim() || undefined,
        platform,
      };
    }
    case "claim-button":
      return {
        type: "claim-button",
        offerId,
        deadline: attrs["data-deadline"]?.trim() || undefined,
      };
    case "price-callout": {
      const rawLow = attrs["data-historical-low"]?.trim().toLowerCase();
      return {
        type: "price-callout",
        offerId,
        country: attrs["data-country"]?.trim() || undefined,
        price: attrs["data-price"]?.trim() || undefined,
        originalPrice: attrs["data-original-price"]?.trim() || undefined,
        discountPercent: attrs["data-discount-percent"]?.trim() || undefined,
        isHistoricalLow: rawLow === "true" || rawLow === "1",
        endDate: attrs["data-end-date"]?.trim() || undefined,
      };
    }
    case "ranking-badge": {
      const collectionId = attrs["data-collection-id"]?.trim();
      const parsedPosition = Number.parseInt(attrs["data-position"] ?? "", 10);
      if (!collectionId || !Number.isFinite(parsedPosition) || parsedPosition <= 0) {
        return null;
      }
      return {
        type: "ranking-badge",
        offerId,
        collectionId,
        position: parsedPosition,
        delta: attrs["data-delta"]?.trim() || undefined,
      };
    }
    default:
      return null;
  }
}

function injectHeadingIds(html: string, toc: BlogTocItem[], seenIds: Map<string, number>): string {
  return html.replace(
    HEADING_REGEX,
    (fullMatch, levelRaw: string, attrs: string, innerHtml: string) => {
      const text = stripTags(innerHtml);
      if (!text) {
        return fullMatch;
      }

      const existingIdMatch = attrs.match(/\bid\s*=\s*(?:"([^"]+)"|'([^']+)')/i);
      const baseId = (existingIdMatch?.[1] ?? existingIdMatch?.[2] ?? slugifyHeading(text)).trim();
      const count = seenIds.get(baseId) ?? 0;
      seenIds.set(baseId, count + 1);
      const uniqueId = count === 0 ? baseId : `${baseId}-${count + 1}`;
      const level = levelRaw === "3" ? 3 : 2;

      toc.push({ id: uniqueId, text, level });

      if (existingIdMatch) {
        return `<h${levelRaw}${attrs}>${innerHtml}</h${levelRaw}>`;
      }

      return `<h${levelRaw}${attrs} id="${uniqueId}">${innerHtml}</h${levelRaw}>`;
    },
  );
}

/**
 * Splits normalized blog HTML into sanitized HTML chunks and structured
 * interactive embed blocks (`offer-card`, `claim-button`, `price-callout`, `ranking-badge`),
 * while building a deterministic table of contents from `<h2>` and `<h3>` headings.
 */
export function parseBlogContent(
  content: string,
  options?: ParseBlogContentOptions,
): ParsedBlogContent {
  if (!content || !content.trim()) {
    return { segments: [], toc: [] };
  }

  const segments: BlogContentSegment[] = [];
  const toc: BlogTocItem[] = [];
  const seenIds = new Map<string, number>();

  let lastIndex = 0;
  EMBED_DIV_REGEX.lastIndex = 0;

  for (const match of content.matchAll(EMBED_DIV_REGEX)) {
    const matchIndex = match.index ?? 0;

    if (matchIndex > lastIndex) {
      const rawChunk = content.slice(lastIndex, matchIndex).trim();
      if (rawChunk) {
        const cleanChunk = injectHeadingIds(sanitizeBlogHtml(rawChunk, options), toc, seenIds);
        if (cleanChunk.trim()) {
          segments.push({ type: "html", html: cleanChunk });
        }
      }
    }

    const attrs = parseAttributes(match[1] ?? "");
    const embed = parseEmbedSegment(attrs);
    if (embed) {
      segments.push(embed);
    }

    lastIndex = matchIndex + match[0].length;
  }

  if (lastIndex < content.length) {
    const tail = content.slice(lastIndex).trim();
    if (tail) {
      const cleanTail = injectHeadingIds(sanitizeBlogHtml(tail, options), toc, seenIds);
      if (cleanTail.trim()) {
        segments.push({ type: "html", html: cleanTail });
      }
    }
  }

  return { segments, toc };
}

/**
 * Merges consecutive embed segments targeting the same `offerId` into a single
 * unified `offer-bundle` block so back-to-back `<OfferCard />`, `<PriceCallout />`,
 * `<RankingBadge />`, and `<ClaimButton />` tags render as one cohesive spotlight card
 * without repeating the game title, artwork, or discount badge.
 */
export function groupBlogContentSegments(segments: BlogContentSegment[]): BlogRenderBlock[] {
  const blocks: BlogRenderBlock[] = [];
  let index = 0;

  while (index < segments.length) {
    const current = segments[index];
    if (!current) {
      index += 1;
      continue;
    }

    if (
      current.type === "html" ||
      current.type === "tweet-embed" ||
      current.type === "eneba-card"
    ) {
      blocks.push(current);
      index += 1;
      continue;
    }

    const run: BlogOfferEmbedSegment[] = [current];
    let nextIndex = index + 1;

    while (nextIndex < segments.length) {
      const candidate = segments[nextIndex];
      if (
        !candidate ||
        candidate.type === "html" ||
        candidate.type === "tweet-embed" ||
        candidate.type === "eneba-card" ||
        candidate.offerId !== current.offerId
      ) {
        break;
      }
      run.push(candidate);
      nextIndex += 1;
    }

    if (run.length === 1) {
      blocks.push(current);
    } else {
      const bundle: BlogOfferBundleBlock = {
        type: "offer-bundle",
        offerId: current.offerId,
        rankingBadges: [],
      };

      for (const item of run) {
        switch (item.type) {
          case "offer-card":
            bundle.offerCard = item;
            if (item.namespace) {
              bundle.namespace = item.namespace;
            }
            break;
          case "claim-button":
            bundle.claimButton = item;
            break;
          case "price-callout":
            bundle.priceCallout = item;
            break;
          case "ranking-badge":
            bundle.rankingBadges.push(item);
            break;
        }
      }

      blocks.push(bundle);
    }

    index = nextIndex;
  }

  return blocks;
}

export function getBlogDisplayDate(article: {
  publishedAt?: string | null;
  date?: string | null;
  createdAt?: string | null;
}): string | null {
  return article.publishedAt ?? article.date ?? article.createdAt ?? null;
}
