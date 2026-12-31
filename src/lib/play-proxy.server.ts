import { mintWebEphemeralTokenFromRequest } from "@/lib/ephemeral-key.server";
import { resolvePlaySessionCookies } from "@/lib/play-session-cookies";

function resolveUpstreamBaseUrl(): string {
  const raw = process.env.API_ENDPOINT ?? process.env.VITE_API_ENDPOINT ?? "https://api.egdata.app";
  return raw.replace(/\/+$/, "");
}

function readSetCookieHeaders(headers: Headers | null | undefined): string[] {
  if (!headers) return [];
  const withGetSetCookie = headers as Headers & { getSetCookie?: () => string[] };
  if (typeof withGetSetCookie.getSetCookie === "function") {
    return withGetSetCookie.getSetCookie();
  }
  const combined = headers.get("set-cookie");
  return combined ? [combined] : [];
}

async function refreshBetterAuthSessionCookies(requestHeaders: Headers): Promise<string[]> {
  const { auth } = await import("@/lib/auth");
  const result = await auth.api.getSession({
    headers: requestHeaders,
    query: { disableCookieCache: true },
    returnHeaders: true,
  });
  return readSetCookieHeaders(result.headers);
}

function buildAuthHeaders(requestHeaders: Headers, sessionCookies?: string | null): Headers {
  const headers = new Headers();
  const apiKey = process.env.V1_API_KEY || process.env.VITE_V1_API_KEY || "";

  if (apiKey) {
    headers.set("X-API-Key", apiKey);
  } else if (process.env.V1_WORKER_TOKEN || process.env.ORIGIN_AUTH_TOKEN) {
    const workerToken = process.env.V1_WORKER_TOKEN || process.env.ORIGIN_AUTH_TOKEN || "";
    const originToken = process.env.ORIGIN_AUTH_TOKEN || process.env.V1_WORKER_TOKEN || "";
    headers.set("x-egdata-worker-token", workerToken);
    headers.set("x-egdata-origin-token", originToken);
    headers.set("x-egdata-key-id", process.env.WEB_SSR_KEY_ID || "key_egdata_web_ssr");
    headers.set("x-egdata-key-tier", "enterprise");
    headers.set("x-egdata-key-project", process.env.WEB_PROJECT_ID || "prj_egdata_web");
    headers.set("x-egdata-authenticated", "1");
  } else {
    const minted = mintWebEphemeralTokenFromRequest(requestHeaders);
    if (minted.token) {
      headers.set("X-API-Key", minted.token);
    }
  }

  if (sessionCookies) {
    headers.set("X-Play-Session", sessionCookies);
  }

  const accept = requestHeaders.get("accept");
  if (accept) {
    headers.set("Accept", accept);
  }

  return headers;
}

export async function forwardPlayRequest(
  request: Request,
  upstreamPath: string,
  options?: { cacheControl?: string; includeSession?: boolean },
): Promise<Response> {
  const url = new URL(request.url);
  const baseUrl = resolveUpstreamBaseUrl();
  const targetUrl = `${baseUrl}/v1/play${upstreamPath}${url.search}`;
  const method = request.method.toUpperCase();
  const includeSession = options?.includeSession ?? true;

  const session = includeSession
    ? await resolvePlaySessionCookies({
        cookieHeader: request.headers.get("cookie"),
        refreshSession: () => refreshBetterAuthSessionCookies(request.headers),
      })
    : { cookieHeader: null, setCookies: [] };

  const headers = buildAuthHeaders(request.headers, session.cookieHeader);

  let body: string | undefined;
  if (method === "POST") {
    headers.set("Content-Type", "application/json");
    body = await request.text();
  }

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers,
      body,
    });
    const text = await upstream.text();
    const contentType = upstream.headers.get("content-type") ?? "application/json; charset=utf-8";
    const responseHeaders = new Headers({
      "Content-Type": contentType,
      "Cache-Control": options?.cacheControl ?? "private, no-store",
    });
    for (const cookie of session.setCookies) {
      responseHeaders.append("Set-Cookie", cookie);
    }
    return new Response(text, {
      status: upstream.status,
      headers: responseHeaders,
    });
  } catch {
    return new Response(
      JSON.stringify({
        code: "PLAY_UPSTREAM_UNAVAILABLE",
        detail: "Could not reach the EGDATA Play API. Please try again in a moment.",
      }),
      {
        status: 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "private, no-store",
        },
      },
    );
  }
}

export async function forwardPlayImageRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const baseUrl = resolveUpstreamBaseUrl();
  const targetUrl = `${baseUrl}/v1/play/image${url.search}`;
  const headers = buildAuthHeaders(request.headers, null);

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method.toUpperCase() === "HEAD" ? "HEAD" : "GET",
      headers,
    });

    if (!upstream.ok) {
      const text = await upstream.text();
      const contentType = upstream.headers.get("content-type") ?? "application/json; charset=utf-8";
      return new Response(text, {
        status: upstream.status,
        headers: {
          "Content-Type": contentType,
          "Cache-Control": "private, no-store",
        },
      });
    }

    const body = request.method.toUpperCase() === "HEAD" ? null : await upstream.arrayBuffer();
    return new Response(body, {
      status: upstream.status,
      headers: {
        "Content-Type": upstream.headers.get("content-type") ?? "image/webp",
        "Content-Disposition":
          upstream.headers.get("content-disposition") ?? 'inline; filename="artwork.webp"',
        "Cache-Control": "public, max-age=86400, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response(
      JSON.stringify({
        code: "PLAY_UPSTREAM_UNAVAILABLE",
        detail: "Could not load the EGDATA Play artwork image.",
      }),
      {
        status: 502,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "private, no-store",
        },
      },
    );
  }
}
