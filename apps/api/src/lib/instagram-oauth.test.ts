import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { exchangeCodeForShortLivedToken, getInstagramAuthorizeUrl, getInstagramAccountDetails } from "./instagram";

const originalFetch = globalThis.fetch;
const originalSecret = process.env.NEXTAUTH_SECRET;

const unifiedCredentials = { appId: "12345678", appSecret: "test-secret", isUnifiedLogin: true };

test("Unified Login finds an assigned account without a Page or scope target IDs", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/assigned_instagram_accounts")) {
      return Response.json({ data: [{ id: "ig-42", username: "creator", profile_picture_url: "https://example.com/avatar.jpg" }] });
    }
    if (url.pathname.endsWith("/debug_token")) {
      return Response.json({ data: { granular_scopes: [{ scope: "instagram_basic" }] } });
    }
    return Response.json({ data: [] });
  };
  const account = await getInstagramAccountDetails("unified-token", unifiedCredentials);
  assert.equal(account.id, "ig-42");
  assert.equal(account.username, "creator");
  assert.equal(account.profilePic, "https://example.com/avatar.jpg");
});

test("Page-linked discovery still works when assigned accounts are unavailable", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/me/accounts")) {
      return Response.json({ data: [{ instagram_business_account: { id: "ig-page", username: "page_creator" } }] });
    }
    return Response.json({ error: { message: "Unsupported edge" } }, { status: 400 });
  };
  const account = await getInstagramAccountDetails("unified-token", unifiedCredentials);
  assert.equal(account.id, "ig-page");
});

test("No accessible account produces reconnection guidance instead of scope diagnostics", async () => {
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.pathname.endsWith("/debug_token")) {
      return Response.json({ data: { granular_scopes: [{ scope: "instagram_basic" }] } });
    }
    return Response.json({ data: [] });
  };
  await assert.rejects(getInstagramAccountDetails("unified-token", unifiedCredentials), (error: Error) => {
    assert.match(error.message, /Click Connect Instagram again/);
    assert.doesNotMatch(error.message, /debug_token|target_ids/);
    return true;
  });
});

afterEach(() => {
  globalThis.fetch = originalFetch;
  if (originalSecret === undefined) delete process.env.NEXTAUTH_SECRET;
  else process.env.NEXTAUTH_SECRET = originalSecret;
});

test("Unified Login authorization requests a code from Facebook", () => {
  process.env.NEXTAUTH_SECRET = "test-only-oauth-state-secret";
  const url = new URL(getInstagramAuthorizeUrl("user-1", "https://example.com/api/instagram/callback", "12345678", "87654321"));
  assert.equal(url.hostname, "www.facebook.com");
  assert.equal(url.searchParams.get("config_id"), "87654321");
  assert.equal(url.searchParams.get("response_type"), "code");
  assert.equal(url.searchParams.get("override_default_response_type"), "true");
});

test("Unified Login exchanges its code only with Facebook", async () => {
  const requests: string[] = [];
  globalThis.fetch = async (input) => {
    requests.push(String(input));
    return Response.json({ access_token: "facebook-token" });
  };
  const token = await exchangeCodeForShortLivedToken("code", "https://example.com/callback", {
    appId: "12345678",
    appSecret: "test-secret",
  }, true);
  assert.equal(token.accessToken, "facebook-token");
  assert.equal(requests.length, 1);
  assert.equal(new URL(requests[0]).hostname, "graph.facebook.com");
});

test("Instagram Login exchanges its code only with Instagram", async () => {
  const requests: string[] = [];
  globalThis.fetch = async (input) => {
    requests.push(String(input));
    return Response.json({ access_token: "instagram-token", user_id: 42 });
  };
  const token = await exchangeCodeForShortLivedToken("code", "https://example.com/callback", {
    appId: "12345678",
    appSecret: "test-secret",
  });
  assert.deepEqual(token, { accessToken: "instagram-token", userId: "42" });
  assert.deepEqual(requests, ["https://api.instagram.com/oauth/access_token"]);
});
