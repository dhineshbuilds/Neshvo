import assert from "node:assert/strict";
import crypto from "node:crypto";
import { test } from "node:test";
import { normalizeAutomationKeywords } from "./automation-keywords";
import { buildInstagramActionUrl } from "./instagram";
import { testKeywordMatch } from "./webhook-processor";

test("pasted quoted keyword lists match individual reel comments", () => {
  const keywords = normalizeAutomationKeywords(['"mygyan","mygyan","mygyan"']);
  assert.deepEqual(keywords, ["mygyan"]);
  assert.equal(testKeywordMatch("mygyan", keywords, "exact"), true);
  assert.equal(testKeywordMatch("unrelated", keywords, "exact"), false);
});

test("Unified Login actions use Facebook Graph and the actual Instagram account", () => {
  for (const edge of ["messages", "subscribed_apps", "replies"]) {
    const url = new URL(buildInstagramActionUrl("12345", edge, "token", {configId: "config", appSecret: "personal-secret"}));
    assert.equal(url.hostname, "graph.facebook.com");
    assert.equal(url.pathname, `/v21.0/12345/${edge}`);
    assert.equal(url.searchParams.get("appsecret_proof"), crypto.createHmac("sha256", "personal-secret").update("token").digest("hex"));
  }
});

test("Instagram Login continues to use Instagram Graph", () => {
  const url = new URL(buildInstagramActionUrl("12345", "messages", "token", {configId: null}));
  assert.equal(url.hostname, "graph.instagram.com");
  assert.equal(url.pathname, "/v21.0/12345/messages");
});
