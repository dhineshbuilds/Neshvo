import assert from "node:assert/strict";
import { test } from "node:test";
import { createSessionFetch } from "./session-fetch";

test("credential save retries once after verified session recovery, preserving its body", async () => {
  const requests: RequestInit[] = [];
  let recoveries = 0;
  const request = createSessionFetch(async () => { recoveries++; return true; }, async (_url, init) => {
    requests.push(init!);
    return new Response(null, { status: requests.length === 1 ? 401 : 200 });
  });
  const init = { method: "PUT", body: JSON.stringify({ appSecret: "test-only-secret" }) };
  assert.equal((await request("/api/instagram/app-config", init)).status, 200);
  assert.equal(recoveries, 1);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].body, requests[1].body);
});

test("failed session recovery does not resend credentials", async () => {
  let requests = 0;
  const request = createSessionFetch(async () => false, async () => {
    requests++; return new Response(null, { status: 401 });
  });
  assert.equal((await request("/api/instagram/app-config", { method: "PUT" })).status, 401);
  assert.equal(requests, 1);
});

test("repeated unauthorized responses do not loop", async () => {
  let requests = 0;
  const request = createSessionFetch(async () => true, async () => {
    requests++; return new Response(null, { status: 401 });
  });
  assert.equal((await request("/api/instagram/app-config")).status, 401);
  assert.equal(requests, 2);
});

test("server errors are not retried because a mutation may already have completed", async () => {
  const request = createSessionFetch(async () => { assert.fail("Unexpected recovery"); }, async () => new Response(null, { status: 500 }));
  assert.equal((await request("/api/instagram/app-config", { method: "PUT" })).status, 500);
});
