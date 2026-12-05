import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { exchangeCodeForShortLivedToken, getInstagramAuthorizeUrl } from "./instagram";

const originalFetch = globalThis.fetch;
const originalSecret = process.env.NEXTAUTH_SECRET;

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
