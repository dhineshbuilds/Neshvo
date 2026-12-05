import crypto from "crypto";
import { Hono } from "hono";
import { prisma } from "../lib/prisma";
import { parseMetaSignedRequest } from "../lib/meta-signed-request";
import { getMetaAppConfigForUser } from "../lib/meta-app-config";
import {
  verifyWebhookSignature,
  processWebhookPayload,
  type WebhookPayload,
} from "../lib/webhook-processor";

export const webhooksRouter = new Hono();

function safeTokenEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

// Per-user Instagram Webhook Verification Handshake
webhooksRouter.get("/instagram/:userId", async (c) => {
  const userId = c.req.param("userId");
  const mode = c.req.query("hub.mode");
  const token = c.req.query("hub.verify_token");
  const challenge = c.req.query("hub.challenge");

  const config = await getMetaAppConfigForUser(userId);
  if (mode === "subscribe" && token && config?.verifyToken && safeTokenEquals(token, config.verifyToken) && challenge) {
    return c.text(challenge, 200);
  }
  return c.json({ error: "Forbidden" }, 403);
});

// Per-user Instagram Webhook Event Receiver
webhooksRouter.post("/instagram/:userId", async (c) => {
  try {
    const userId = c.req.param("userId");
    const rawBody = await c.req.text();
    const signature = c.req.header("x-hub-signature-256") ?? null;
    const config = await getMetaAppConfigForUser(userId);
    if (!config?.appSecret || !verifyWebhookSignature(rawBody, signature, [config.appSecret], false)) {
      console.warn("[Instagram webhook] Rejected signature", { userId, hasConfig: Boolean(config?.appSecret), hasSignature: Boolean(signature) });
      return c.json({ received: true }, 200);
    }

    let payload: WebhookPayload;
    try {
      payload = JSON.parse(rawBody) as WebhookPayload;
    } catch {
      return c.json({ received: true }, 200);
    }

    if (process.env.VERCEL) {
      await processWebhookPayload(payload, userId).catch((err) => {
        console.error("[Webhook Vercel] Error processing payload:", err);
      });
    } else {
      setImmediate(() => {
        Promise.resolve()
          .then(() => processWebhookPayload(payload, userId))
          .catch((err) => {
            console.error("[Webhook Background] Error processing payload:", err);
          });
      });
    }

    return c.json({ received: true }, 200);
  } catch (err) {
    console.error("[Webhook Inbound] Unexpected error:", err);
    return c.json({ received: true }, 200);
  }
});

// Instagram Webhook Verification Handshake
webhooksRouter.get("/instagram", (c) => {
  const mode = c.req.query("hub.mode");
  const token = c.req.query("hub.verify_token");
  const challenge = c.req.query("hub.challenge");
  const expectedToken = process.env.VERIFY_TOKEN;

  if (mode === "subscribe" && token === expectedToken && challenge) {
    return c.text(challenge, 200);
  }
  return c.json({ error: "Forbidden" }, 403);
});

// Instagram Webhook Event Receiver
webhooksRouter.post("/instagram", async (c) => {
  try {
    const rawBody = await c.req.text();
    const signature = c.req.header("x-hub-signature-256") ?? null;

    if (!verifyWebhookSignature(rawBody, signature)) {
      return c.json({ received: true }, 200);
    }

    let payload: WebhookPayload;
    try {
      payload = JSON.parse(rawBody) as WebhookPayload;
    } catch {
      return c.json({ received: true }, 200);
    }

    // Long-running Node process: safely dispatch async without serverless freeze
    if (process.env.VERCEL) {
      await processWebhookPayload(payload).catch((err) => {
        console.error("[Webhook Vercel] Error processing payload:", err);
      });
    } else {
      setImmediate(() => {
        Promise.resolve()
          .then(() => processWebhookPayload(payload))
          .catch((err) => {
            console.error("[Webhook Background] Error processing payload:", err);
          });
      });
    }

    return c.json({ received: true }, 200);
  } catch (err) {
    console.error("[Webhook Inbound] Unexpected error:", err);
    return c.json({ received: true }, 200);
  }
});

// WhatsApp Webhook Verification
webhooksRouter.get("/whatsapp", (c) => {
  const mode = c.req.query("hub.mode");
  const token = c.req.query("hub.verify_token");
  const challenge = c.req.query("hub.challenge");
  if (mode === "subscribe" && token === process.env.VERIFY_TOKEN && challenge) {
    return c.text(challenge, 200);
  }
  return c.json({ error: "Forbidden" }, 403);
});

// WhatsApp Webhook Receiver
webhooksRouter.post("/whatsapp", async (c) => {
  try {
    const rawBody = await c.req.text();
    const signature = c.req.header("x-hub-signature-256") ?? null;
    const appSecret = process.env.INSTAGRAM_APP_SECRET || process.env.META_APP_SECRET;

    if (appSecret) {
      if (!signature || !signature.startsWith("sha256=")) {
        return c.json({ received: true }, 200);
      }
      const expected = crypto.createHmac("sha256", appSecret).update(rawBody, "utf8").digest("hex");
      const provided = signature.substring("sha256=".length);
      try {
        if (!crypto.timingSafeEqual(Buffer.from(provided, "hex"), Buffer.from(expected, "hex"))) {
          return c.json({ received: true }, 200);
        }
      } catch {
        return c.json({ received: true }, 200);
      }
    }

    return c.json({ received: true }, 200);
  } catch {
    return c.json({ received: true }, 200);
  }
});

// Meta Data Deletion Callback
webhooksRouter.post("/meta-compliance/data-deletion", async (c) => {
  let signedRequest: string | null = null;
  const contentType = c.req.header("content-type") || "";

  if (contentType.includes("application/x-www-form-urlencoded")) {
    const body = await c.req.parseBody();
    if (typeof body.signed_request === "string") {
      signedRequest = body.signed_request;
    }
  } else {
    try {
      const json = (await c.req.json()) as { signed_request?: string };
      signedRequest = json.signed_request || null;
    } catch {
      // ignore
    }
  }

  if (!signedRequest) {
    return c.json({ error: "Missing signed_request" }, 400);
  }

  const payload = parseMetaSignedRequest(signedRequest);
  if (!payload || !payload.user_id) {
    return c.json({ error: "Invalid signature" }, 400);
  }

  const igUserId = String(payload.user_id);
  const confirmationCode = `del_${Date.now()}_${igUserId.slice(-6)}`;

  await prisma.instagramConnection.deleteMany({ where: { igUserId } });

  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  return c.json({
    url: `${appUrl}/deletion-status?code=${confirmationCode}`,
    confirmation_code: confirmationCode,
  });
});

// Meta Deauthorize Callback
webhooksRouter.post("/meta-compliance/deauthorize", async (c) => {
  let signedRequest: string | null = null;
  const contentType = c.req.header("content-type") || "";

  if (contentType.includes("application/x-www-form-urlencoded")) {
    const body = await c.req.parseBody();
    if (typeof body.signed_request === "string") {
      signedRequest = body.signed_request;
    }
  } else {
    try {
      const json = (await c.req.json()) as { signed_request?: string };
      signedRequest = json.signed_request || null;
    } catch {
      // ignore
    }
  }

  if (!signedRequest) {
    return c.json({ error: "Missing signed_request" }, 400);
  }

  const payload = parseMetaSignedRequest(signedRequest);
  if (!payload || !payload.user_id) {
    return c.json({ error: "Invalid signature" }, 400);
  }

  await prisma.instagramConnection.updateMany({
    where: { igUserId: String(payload.user_id) },
    data: { status: "disconnected" },
  });

  return c.json({ success: true });
});
