import assert from "node:assert/strict";
import crypto from "node:crypto";
import { test } from "node:test";
import { prisma } from "./prisma";
import { processWebhookPayload, verifyWebhookSignature } from "./webhook-processor";

test("per-user signature verification accepts only the selected app secret", () => {
  const body = JSON.stringify({ object: "instagram", entry: [] });
  const sign = (secret: string) => `sha256=${crypto.createHmac("sha256", secret).update(body).digest("hex")}`;
  assert.equal(verifyWebhookSignature(body, sign("owner-secret"), ["owner-secret"], false), true);
  assert.equal(verifyWebhookSignature(body, sign("other-secret"), ["owner-secret"], false), false);
});

test("signed comment events bind account and media fallback to the webhook owner", async () => {
  const originalConnectionLookup = prisma.instagramConnection.findFirst;
  const originalAutomationLookup = prisma.automation.findFirst;
  try {
    prisma.instagramConnection.findFirst = (async (args: unknown) => {
      const query = args as { where: { userId?: string } };
      assert.equal(query.where.userId, "owner-user");
      return null;
    }) as typeof originalConnectionLookup;
    prisma.automation.findFirst = (async (args: unknown) => {
      const query = args as { where: { connection?: { userId?: string } } };
      assert.equal(query.where.connection?.userId, "owner-user");
      return null;
    }) as typeof originalAutomationLookup;

    await processWebhookPayload({
      object: "instagram",
      entry: [{
        id: "victim-account",
        time: Date.now(),
        changes: [{ field: "comments", value: {
          id: "comment-1", text: "ACCESS", from: { id: "commenter-1" }, media: { id: "media-1" },
        } }],
      }],
    }, "owner-user");
  } finally {
    prisma.instagramConnection.findFirst = originalConnectionLookup;
    prisma.automation.findFirst = originalAutomationLookup;
  }
});

test("signed DM events bind recipient fallback to the webhook owner", async () => {
  const originalConnectionLookup = prisma.instagramConnection.findFirst;
  try {
    prisma.instagramConnection.findFirst = (async (args: unknown) => {
      const query = args as { where: { userId?: string; OR?: unknown[] } };
      assert.equal(query.where.userId, "owner-user");
      assert.equal(query.where.OR?.length, 3);
      return null;
    }) as typeof originalConnectionLookup;

    await processWebhookPayload({
      object: "instagram",
      entry: [{
        id: "victim-account", time: Date.now(),
        messaging: [{ sender: { id: "sender-1" }, recipient: { id: "victim-recipient" }, timestamp: Date.now(), message: { mid: "mid-1", text: "hello" } }],
      }],
    }, "owner-user");
  } finally {
    prisma.instagramConnection.findFirst = originalConnectionLookup;
  }
});

test("global webhook processing retains the global account lookup", async () => {
  const originalConnectionLookup = prisma.instagramConnection.findFirst;
  try {
    prisma.instagramConnection.findFirst = (async (args: unknown) => {
      const query = args as { where: { userId?: string } };
      assert.equal(query.where.userId, undefined);
      return null;
    }) as typeof originalConnectionLookup;
    await processWebhookPayload({
      object: "instagram",
      entry: [{ id: "account-1", time: Date.now(), messaging: [{
        sender: { id: "sender-1" }, recipient: { id: "account-1" }, timestamp: Date.now(), message: { mid: "mid-2", text: "hello" },
      }] }],
    });
  } finally {
    prisma.instagramConnection.findFirst = originalConnectionLookup;
  }
});
