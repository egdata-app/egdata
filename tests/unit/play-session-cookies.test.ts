import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  extractBetterAuthSessionCookieMap,
  extractSessionDataCookieValue,
  isSessionDataCookieFresh,
  mergeSetCookiesIntoSessionMap,
  resolvePlaySessionCookies,
} from "../../src/lib/play-session-cookies.ts";

function makeSessionDataCookie(expiresAt: number, innerExpiresAt?: string): string {
  const payload = {
    session: {
      session: {
        token: "tok_abc",
        expiresAt: innerExpiresAt ?? new Date(expiresAt + 60 * 60_000).toISOString(),
      },
      user: { id: "user_1" },
    },
    expiresAt,
    signature: "dummy-sig",
  };
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
}

describe("play-session-cookies", () => {
  it("skips refresh for guests with no Better Auth session token", async () => {
    let refreshCalls = 0;
    const result = await resolvePlaySessionCookies({
      cookieHeader: "EGDATA_COUNTRY=US; other=1",
      refreshSession: async () => {
        refreshCalls += 1;
        return [];
      },
    });

    assert.equal(refreshCalls, 0);
    assert.equal(result.cookieHeader, null);
    assert.deepEqual(result.setCookies, []);
  });

  it("skips refresh when session_data cookie cache is still fresh", async () => {
    const nowMs = Date.UTC(2026, 11, 31, 12, 0, 0);
    const freshData = makeSessionDataCookie(nowMs + 4 * 60_000);
    let refreshCalls = 0;

    const result = await resolvePlaySessionCookies({
      cookieHeader: `foo=bar; __Secure-better-auth.session_token=tok.sig; __Secure-better-auth.session_data=${freshData}`,
      nowMs,
      refreshSession: async () => {
        refreshCalls += 1;
        return [];
      },
    });

    assert.equal(refreshCalls, 0);
    assert.equal(
      result.cookieHeader,
      `__Secure-better-auth.session_token=tok.sig; __Secure-better-auth.session_data=${freshData}`,
    );
    assert.deepEqual(result.setCookies, []);
  });

  it("refreshes session_data when missing after 5m cookie expiry and forwards Set-Cookie", async () => {
    const nowMs = Date.UTC(2026, 11, 31, 12, 10, 0);
    const refreshedData = makeSessionDataCookie(nowMs + 5 * 60_000);
    const setCookie = `__Secure-better-auth.session_data=${refreshedData}; Max-Age=300; Path=/; Domain=.egdata.app; SameSite=Lax; Secure`;
    let refreshCalls = 0;

    const result = await resolvePlaySessionCookies({
      cookieHeader: "EGDATA_COUNTRY=ES; __Secure-better-auth.session_token=tok.sig",
      nowMs,
      refreshSession: async () => {
        refreshCalls += 1;
        return [setCookie, "unrelated_cookie=abc; Path=/"];
      },
    });

    assert.equal(refreshCalls, 1);
    assert.equal(
      result.cookieHeader,
      `__Secure-better-auth.session_token=tok.sig; __Secure-better-auth.session_data=${refreshedData}`,
    );
    assert.deepEqual(result.setCookies, [setCookie]);
  });

  it("proactively refreshes when session_data is expired or within the refresh margin", async () => {
    const nowMs = Date.UTC(2026, 11, 31, 12, 10, 0);
    const nearlyExpired = makeSessionDataCookie(nowMs + 10_000);
    const refreshedData = makeSessionDataCookie(nowMs + 5 * 60_000);
    const setCookie = `better-auth.session_data=${refreshedData}; Max-Age=300; Path=/`;

    assert.equal(isSessionDataCookieFresh(nearlyExpired, nowMs, 30_000), false);

    let refreshCalls = 0;
    const result = await resolvePlaySessionCookies({
      cookieHeader: `better-auth.session_token=tok.sig; better-auth.session_data=${nearlyExpired}`,
      nowMs,
      refreshSession: async () => {
        refreshCalls += 1;
        return [setCookie];
      },
    });

    assert.equal(refreshCalls, 1);
    assert.equal(
      result.cookieHeader,
      `better-auth.session_token=tok.sig; better-auth.session_data=${refreshedData}`,
    );
    assert.deepEqual(result.setCookies, [setCookie]);
  });

  it("handles chunked session_data cookies and replaces stale unchunked values", () => {
    const nowMs = Date.UTC(2026, 11, 31, 12, 10, 0);
    const freshData = makeSessionDataCookie(nowMs + 5 * 60_000);
    const mid = Math.floor(freshData.length / 2);
    const chunk0 = freshData.slice(0, mid);
    const chunk1 = freshData.slice(mid);

    const chunkedMap = extractBetterAuthSessionCookieMap(
      `__Secure-better-auth.session_token=tok.sig; __Secure-better-auth.session_data.1=${chunk1}; __Secure-better-auth.session_data.0=${chunk0}`,
    );
    assert.equal(extractSessionDataCookieValue(chunkedMap), freshData);
    assert.equal(isSessionDataCookieFresh(extractSessionDataCookieValue(chunkedMap), nowMs), true);

    const baseMap = extractBetterAuthSessionCookieMap(
      "__Secure-better-auth.session_token=tok.sig; __Secure-better-auth.session_data=old_expired",
    );
    const { cookies } = mergeSetCookiesIntoSessionMap(baseMap, [
      `__Secure-better-auth.session_data.0=${chunk0}; Max-Age=300; Path=/`,
      `__Secure-better-auth.session_data.1=${chunk1}; Max-Age=300; Path=/`,
    ]);
    assert.equal(cookies.has("__Secure-better-auth.session_data"), false);
    assert.equal(cookies.get("__Secure-better-auth.session_data.0"), chunk0);
    assert.equal(cookies.get("__Secure-better-auth.session_data.1"), chunk1);
  });

  it("removes deleted session cookies and falls back safely if refresh throws", async () => {
    const baseMap = extractBetterAuthSessionCookieMap(
      "better-auth.session_token=tok.sig; better-auth.session_data=stale",
    );
    const { cookies } = mergeSetCookiesIntoSessionMap(baseMap, [
      "better-auth.session_data=; Max-Age=0; Path=/",
    ]);
    assert.equal(cookies.has("better-auth.session_data"), false);
    assert.equal(cookies.get("better-auth.session_token"), "tok.sig");

    const fallback = await resolvePlaySessionCookies({
      cookieHeader: "better-auth.session_token=tok.sig",
      refreshSession: async () => {
        throw new Error("DB unreachable");
      },
    });
    assert.equal(fallback.cookieHeader, "better-auth.session_token=tok.sig");
    assert.deepEqual(fallback.setCookies, []);
  });
});
