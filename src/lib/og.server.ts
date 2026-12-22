import type { OgImageMeta, OgResolveInput } from "./og";
import { getRequestHeaders } from "./start-server";

const SOCIAL_BOT_UA_RE =
  /Twitterbot|Discordbot|Slackbot|Slack-ImgProxy|TelegramBot|WhatsApp|facebookexternalhit|Facebot|LinkedInBot|Bluesky|Cardyb|Mastodon|Applebot|CFNetwork|MicrosoftPreview|SkypeUriPreview|Pinterest|Embedly|vkShare|redditbot|OAI-SearchBot|ChatGPT-User|MetaInspector/i;

type OgResolveApiResponse = {
  url?: unknown;
  contentType?: unknown;
  width?: unknown;
  height?: unknown;
};

function isSocialCrawlerRequest(): boolean {
  try {
    const ua = getRequestHeaders().get("user-agent") ?? "";
    return SOCIAL_BOT_UA_RE.test(ua);
  } catch {
    return false;
  }
}

export async function resolveOgImageServer(input: OgResolveInput): Promise<OgImageMeta | null> {
  const endpoint = process.env.OG_ENDPOINT?.trim().replace(/\/+$/, "");
  if (!endpoint) {
    return null;
  }

  const isBot = isSocialCrawlerRequest();
  const waitMs = input.waitMs ?? (isBot ? 2000 : 50);
  const timeoutMs = isBot ? Math.max(waitMs + 500, 2500) : Math.max(waitMs + 250, 350);

  const headers: Record<string, string> = {
    "content-type": "application/json",
  };
  const authToken = process.env.OG_AUTH_TOKEN?.trim();
  if (authToken) {
    headers["x-egdata-og-token"] = authToken;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${endpoint}/v1/resolve`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        ...input,
        waitMs,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const data = (await response.json()) as OgResolveApiResponse;
    if (typeof data.url !== "string" || !data.url) {
      return null;
    }

    return {
      url: data.url,
      contentType: typeof data.contentType === "string" ? data.contentType : "image/jpeg",
      width: typeof data.width === "number" ? data.width : 1200,
      height: typeof data.height === "number" ? data.height : 630,
    };
  } catch {
    // Graceful fallback: never fail SSR if egdata-og is unreachable or times out.
    return null;
  } finally {
    clearTimeout(timer);
  }
}
