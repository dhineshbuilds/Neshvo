import { Hono } from "hono";
import { getRequestUser } from "../lib/auth";
import { prisma } from "../lib/prisma";
import { decryptToken, encryptToken } from "../lib/crypto";
import {
  getInstagramAuthorizeUrl,
  verifySignedOAuthState,
  exchangeCodeForShortLivedToken,
  exchangeForLongLivedToken,
  getInstagramAccountDetails,
  subscribeToWebhooks,
  getAccountMedia,
} from "../lib/instagram";
import {
  deleteMetaAppConfig,
  getMaskedMetaAppConfig,
  getMetaAppConfigForUser,
  rotateVerifyToken,
  upsertMetaAppConfig,
} from "../lib/meta-app-config";

export const instagramRouter = new Hono();

import type { Context } from "hono";

function resolveAppOrigin(c: Context): string {
  const forwardedHost = c.req.header("x-forwarded-host");
  const forwardedProto = c.req.header("x-forwarded-proto") || "https";
  if (forwardedHost && !forwardedHost.includes("localhost")) {
    return `${forwardedProto}://${forwardedHost}`.replace(/\/+$/, "");
  }
  const host = c.req.header("host");
  if (host && !host.includes("localhost")) {
    return `https://${host}`.replace(/\/+$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`.replace(/\/+$/, "");
  }
  return (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000").replace(/\/+$/, "");
}

function buildAppEndpoints(c: Context, userId: string) {
  const appUrl = resolveAppOrigin(c);
  return {
    redirectUri: `${appUrl}/api/instagram/callback`,
    webhookUrl: `${appUrl}/api/webhooks/instagram/${userId}`,
  };
}

instagramRouter.get("/app-config", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  try {
    const config = await getMaskedMetaAppConfig(userSession.id);
    const endpoints = buildAppEndpoints(c, userSession.id);
    return c.json({ ...config, ...endpoints });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load Meta app configuration";
    return c.json({ error: message }, 500);
  }
});

instagramRouter.put("/app-config", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  try {
    const body = (await c.req.json()) as { appId?: unknown; appSecret?: unknown; configId?: unknown };
    const appId = typeof body.appId === "string" ? body.appId : "";
    const appSecret = typeof body.appSecret === "string" ? body.appSecret : undefined;
    const configId = typeof body.configId === "string" ? body.configId : undefined;

    const saved = await upsertMetaAppConfig(userSession.id, { appId, appSecret, configId });
    const endpoints = buildAppEndpoints(c, userSession.id);
    return c.json({ ...saved, ...endpoints });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save Meta app configuration";
    return c.json({ error: message }, 400);
  }
});

instagramRouter.post("/app-config/rotate-token", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  try {
    const verifyToken = await rotateVerifyToken(userSession.id);
    return c.json({ verifyToken });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to rotate verify token";
    return c.json({ error: message }, 400);
  }
});

instagramRouter.delete("/app-config", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  try {
    await deleteMetaAppConfig(userSession.id);
    const config = await getMaskedMetaAppConfig(userSession.id);
    const endpoints = buildAppEndpoints(c, userSession.id);
    return c.json({ ...config, ...endpoints });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to remove Meta app configuration";
    return c.json({ error: message }, 500);
  }
});

instagramRouter.get("/auth", async (c) => {
  const appUrl = resolveAppOrigin(c);
  const wantsJson =
    c.req.query("format") === "json" ||
    c.req.header("accept")?.includes("application/json");

  const userSession = await getRequestUser(c);
  if (!userSession?.id) {
    if (wantsJson) return c.json({ error: "Unauthorized" }, 401);
    return c.redirect(`${appUrl}/login?callbackUrl=/instagram`);
  }

  const redirectUri = `${appUrl}/api/instagram/callback`;
  try {
    const userMetaConfig = await getMetaAppConfigForUser(userSession.id);
    const url = getInstagramAuthorizeUrl(
      userSession.id,
      redirectUri,
      userMetaConfig?.appId,
      userMetaConfig?.configId
    );
    if (wantsJson) return c.json({ url });
    return c.redirect(url, 302);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to generate auth URL";
    if (wantsJson) return c.json({ error: message }, 500);
    return c.redirect(`${appUrl}/instagram?error=${encodeURIComponent(message)}`, 302);
  }
});

instagramRouter.get("/callback", async (c) => {
  const rawCode = c.req.query("code");
  const code = rawCode ? rawCode.replace(/#_.*$/, "").trim() : null;
  const state = c.req.query("state");
  const error = c.req.query("error");
  const errorDescription = c.req.query("error_description");
  const appUrl = resolveAppOrigin(c);

  if (error) {
    return c.redirect(`${appUrl}/instagram?error=${encodeURIComponent(errorDescription || error)}`);
  }
  if (!code) {
    return c.redirect(`${appUrl}/instagram?error=${encodeURIComponent("Missing authorization code")}`);
  }

  const userId = state ? verifySignedOAuthState(state) : null;
  if (!userId) {
    return c.redirect(
      `${appUrl}/instagram?error=${encodeURIComponent(
        "This connection link is invalid or has expired. Please start the connection again."
      )}`
    );
  }

  const owner = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!owner) {
    return c.redirect(
      `${appUrl}/login?error=${encodeURIComponent("Please log in before connecting your Instagram account.")}`
    );
  }

  const redirectUri = `${appUrl}/api/instagram/callback`;
  try {
    const userMetaConfig = await getMetaAppConfigForUser(userId);
    const credentials = userMetaConfig
      ? {
          appId: userMetaConfig.appId,
          appSecret: userMetaConfig.appSecret,
          isUnifiedLogin: Boolean(userMetaConfig.configId),
        }
      : undefined;
    const shortLived = await exchangeCodeForShortLivedToken(
      code,
      redirectUri,
      credentials,
      Boolean(userMetaConfig ? userMetaConfig.configId : process.env.INSTAGRAM_CONFIG_ID)
    );
    const longLived = await exchangeForLongLivedToken(shortLived.accessToken, credentials, Boolean(credentials?.isUnifiedLogin));
    const accountDetails = await getInstagramAccountDetails(longLived.accessToken, credentials);

    const encryptedToken = encryptToken(longLived.accessToken);
    const tokenExpiresAt = longLived.expiresIn ? new Date(Date.now() + longLived.expiresIn * 1000) : null;

    await prisma.instagramConnection.upsert({
      where: { igUserId: accountDetails.id },
      update: {
        userId,
        username: accountDetails.username,
        avatar: accountDetails.profilePic ?? null,
        accessToken: encryptedToken,
        tokenExpiresAt,
        status: "active",
      },
      create: {
        userId,
        igUserId: accountDetails.id,
        username: accountDetails.username,
        avatar: accountDetails.profilePic ?? null,
        accessToken: encryptedToken,
        tokenExpiresAt,
        status: "active",
      },
    });

    const subscribed = await subscribeToWebhooks(longLived.accessToken, accountDetails.id, userMetaConfig).catch((err) => {
      console.warn("Webhook subscription warning:", err);
      return false;
    });

    if (!subscribed) {
      return c.redirect(`${appUrl}/instagram?error=${encodeURIComponent("Instagram connected, but comment notifications could not be enabled. Check your Meta app webhook permissions and reconnect.")}`);
    }

    return c.redirect(`${appUrl}/instagram?connected=true`);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to connect Instagram account";
    return c.redirect(`${appUrl}/instagram?error=${encodeURIComponent(message)}`);
  }
});

instagramRouter.get("/connection", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const connection = await prisma.instagramConnection.findFirst({
    where: { userId: userSession.id, status: "active" },
    select: { id: true, username: true, avatar: true, status: true },
  });

  return c.json({ connection: connection || null });
});

instagramRouter.post("/disconnect", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  try {
    await prisma.instagramConnection.deleteMany({ where: { userId: userSession.id } });
    return c.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to disconnect Instagram account";
    return c.json({ error: message }, 500);
  }
});

instagramRouter.get("/media", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const connection = await prisma.instagramConnection.findFirst({
    where: { userId: userSession.id, status: "active" },
  });
  if (!connection) return c.json({ error: "No active Instagram connection" }, 404);

  try {
    const accessToken = decryptToken(connection.accessToken);
    const media = await getAccountMedia(accessToken, 30, connection.igUserId);
    return c.json({ media });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to fetch Instagram media";
    return c.json({ error: message }, 500);
  }
});

instagramRouter.post("/mock-connect", async (c) => {
  if (process.env.NODE_ENV === "production") {
    return c.json({ error: "Not found" }, 404);
  }

  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const mockIgUserId = `ig_neshvo_mock_${userSession.id}`;
  const encryptedToken = encryptToken("mock_long_lived_token_" + Date.now());
  const tokenExpiresAt = new Date(Date.now() + 60 * 24 * 3600 * 1000);

  const connection = await prisma.instagramConnection.upsert({
    where: { igUserId: mockIgUserId },
    update: {
      userId: userSession.id,
      username: "dhineshbuilds",
      avatar: "/avatars/owner.png",
      accessToken: encryptedToken,
      tokenExpiresAt,
      status: "active",
    },
    create: {
      userId: userSession.id,
      igUserId: mockIgUserId,
      username: "dhineshbuilds",
      avatar: "/avatars/owner.png",
      accessToken: encryptedToken,
      tokenExpiresAt,
      status: "active",
    },
  });

  return c.json({
    success: true,
    connection: {
      id: connection.id,
      username: connection.username,
      avatar: connection.avatar,
      status: connection.status,
      tokenExpiresAt: connection.tokenExpiresAt,
    },
  });
});
