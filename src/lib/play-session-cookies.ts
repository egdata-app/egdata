const SESSION_TOKEN_COOKIE_NAMES = new Set([
  "better-auth.session_token",
  "__Secure-better-auth.session_token",
  "better-auth-session_token",
  "__Secure-better-auth-session_token",
]);

const SESSION_DATA_COOKIE_BASES = [
  "__Secure-better-auth.session_data",
  "better-auth.session_data",
] as const;

const SESSION_DATA_COOKIE_PATTERN = /^(?:__Secure-)?better-auth\.session_data(?:\.\d+)?$/;

export const DEFAULT_SESSION_DATA_REFRESH_MARGIN_MS = 30_000;

export function isBetterAuthSessionCookieName(name: string): boolean {
  return SESSION_TOKEN_COOKIE_NAMES.has(name) || SESSION_DATA_COOKIE_PATTERN.test(name);
}

export function extractBetterAuthSessionCookieMap(
  cookieHeader: string | null | undefined,
): Map<string, string> {
  const kept = new Map<string, string>();
  if (!cookieHeader) return kept;

  for (const part of cookieHeader.split(";")) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const eqIndex = trimmed.indexOf("=");
    if (eqIndex <= 0) continue;
    const name = trimmed.slice(0, eqIndex).trim();
    if (!isBetterAuthSessionCookieName(name) || kept.has(name)) continue;
    const value = trimmed.slice(eqIndex + 1).trim();
    kept.set(name, value);
  }

  return kept;
}

export function hasBetterAuthSessionToken(cookies: Map<string, string>): boolean {
  for (const name of SESSION_TOKEN_COOKIE_NAMES) {
    const value = cookies.get(name);
    if (value && value.trim().length > 0) {
      return true;
    }
  }
  return false;
}

export function extractSessionDataCookieValue(cookies: Map<string, string>): string | null {
  for (const base of SESSION_DATA_COOKIE_BASES) {
    const direct = cookies.get(base);
    if (direct) {
      return direct;
    }

    const prefix = `${base}.`;
    const chunks: Array<[number, string]> = [];
    for (const [name, value] of cookies.entries()) {
      if (!name.startsWith(prefix)) continue;
      const suffix = name.slice(prefix.length);
      if (!/^\d+$/.test(suffix)) continue;
      chunks.push([Number.parseInt(suffix, 10), value]);
    }
    if (chunks.length > 0) {
      chunks.sort((a, b) => a[0] - b[0]);
      return chunks.map(([, v]) => v).join("");
    }
  }

  return null;
}

function decodeCookieValue(raw: string): string {
  let value = raw.trim();
  if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) {
    value = value.slice(1, -1);
  }
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

function decodeBase64UrlToUtf8(encoded: string): string | null {
  try {
    if (typeof Buffer !== "undefined") {
      return Buffer.from(encoded, "base64url").toString("utf8");
    }
    let b64 = encoded.replace(/-/g, "+").replace(/_/g, "/");
    while (b64.length % 4) {
      b64 += "=";
    }
    return atob(b64);
  } catch {
    return null;
  }
}

/**
 * Checks whether a Better Auth compact `session_data` cookie cache payload
 * still has at least `minRemainingMs` before expiry. This is purely a
 * freshness hint so the Play proxy knows when to proactively refresh the
 * short-lived (5m) `session_data` cookie via Better Auth before forwarding
 * `X-Play-Session` to the upstream API.
 */
export function isSessionDataCookieFresh(
  rawValue: string | null | undefined,
  nowMs: number = Date.now(),
  minRemainingMs: number = DEFAULT_SESSION_DATA_REFRESH_MARGIN_MS,
): boolean {
  if (!rawValue) return false;
  const decodedValue = decodeCookieValue(rawValue);
  const jsonText = decodeBase64UrlToUtf8(decodedValue);
  if (!jsonText) return false;

  try {
    const envelope = JSON.parse(jsonText) as {
      expiresAt?: unknown;
      session?: {
        session?: {
          expiresAt?: unknown;
        };
      };
    };

    if (typeof envelope.expiresAt !== "number" || !Number.isFinite(envelope.expiresAt)) {
      return false;
    }
    if (envelope.expiresAt <= nowMs + minRemainingMs) {
      return false;
    }

    const innerExpiresAt = envelope.session?.session?.expiresAt;
    if (innerExpiresAt !== undefined && innerExpiresAt !== null) {
      const innerMs =
        typeof innerExpiresAt === "number"
          ? innerExpiresAt
          : typeof innerExpiresAt === "string"
            ? Date.parse(innerExpiresAt)
            : Number.NaN;
      if (!Number.isFinite(innerMs) || innerMs <= nowMs + minRemainingMs) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

function isSetCookieDeletion(value: string, attributes: string[]): boolean {
  if (value.length === 0) {
    return true;
  }
  for (const attr of attributes) {
    const eqIndex = attr.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = attr.slice(0, eqIndex).trim().toLowerCase();
    const attrValue = attr.slice(eqIndex + 1).trim();
    if (key === "max-age") {
      const maxAge = Number.parseInt(attrValue, 10);
      if (Number.isFinite(maxAge) && maxAge <= 0) {
        return true;
      }
    } else if (key === "expires") {
      const expiresMs = Date.parse(attrValue);
      if (Number.isFinite(expiresMs) && expiresMs <= 0) {
        return true;
      }
    }
  }
  return false;
}

export function mergeSetCookiesIntoSessionMap(
  baseCookies: Map<string, string>,
  setCookieHeaders: readonly string[],
): { cookies: Map<string, string>; forwardedSetCookies: string[] } {
  const merged = new Map(baseCookies);
  const forwardedSetCookies: string[] = [];
  const parsed: Array<{ name: string; value: string; isDeletion: boolean }> = [];
  let hasFreshSessionData = false;

  for (const header of setCookieHeaders) {
    const segments = header.split(";").map((segment) => segment.trim());
    const first = segments[0];
    if (!first) continue;
    const eqIndex = first.indexOf("=");
    if (eqIndex <= 0) continue;
    const name = first.slice(0, eqIndex).trim();
    if (!isBetterAuthSessionCookieName(name)) continue;

    forwardedSetCookies.push(header);
    const value = first.slice(eqIndex + 1).trim();
    const isDeletion = isSetCookieDeletion(value, segments.slice(1));
    if (!isDeletion && SESSION_DATA_COOKIE_PATTERN.test(name)) {
      hasFreshSessionData = true;
    }
    parsed.push({ name, value, isDeletion });
  }

  if (hasFreshSessionData) {
    for (const existingName of Array.from(merged.keys())) {
      if (SESSION_DATA_COOKIE_PATTERN.test(existingName)) {
        merged.delete(existingName);
      }
    }
  }

  for (const entry of parsed) {
    if (entry.isDeletion) {
      merged.delete(entry.name);
    } else {
      merged.set(entry.name, entry.value);
    }
  }

  return { cookies: merged, forwardedSetCookies };
}

export function formatCookieMap(cookies: Map<string, string>): string | null {
  if (cookies.size === 0) {
    return null;
  }
  return Array.from(cookies.entries())
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
}

export interface ResolvedPlaySessionCookies {
  cookieHeader: string | null;
  setCookies: string[];
}

export async function resolvePlaySessionCookies({
  cookieHeader,
  refreshSession,
  nowMs = Date.now(),
  minRemainingMs = DEFAULT_SESSION_DATA_REFRESH_MARGIN_MS,
}: {
  cookieHeader: string | null | undefined;
  refreshSession: () => Promise<readonly string[]>;
  nowMs?: number;
  minRemainingMs?: number;
}): Promise<ResolvedPlaySessionCookies> {
  const sessionMap = extractBetterAuthSessionCookieMap(cookieHeader);
  if (!hasBetterAuthSessionToken(sessionMap)) {
    return {
      cookieHeader: formatCookieMap(sessionMap),
      setCookies: [],
    };
  }

  const sessionDataValue = extractSessionDataCookieValue(sessionMap);
  if (isSessionDataCookieFresh(sessionDataValue, nowMs, minRemainingMs)) {
    return {
      cookieHeader: formatCookieMap(sessionMap),
      setCookies: [],
    };
  }

  try {
    const refreshedSetCookies = await refreshSession();
    const { cookies, forwardedSetCookies } = mergeSetCookiesIntoSessionMap(
      sessionMap,
      refreshedSetCookies,
    );
    return {
      cookieHeader: formatCookieMap(cookies),
      setCookies: forwardedSetCookies,
    };
  } catch (error) {
    console.warn("[play-proxy] failed to refresh Better Auth session cookie cache", error);
    return {
      cookieHeader: formatCookieMap(sessionMap),
      setCookies: [],
    };
  }
}
