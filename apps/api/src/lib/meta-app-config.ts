import crypto from "crypto";
import { prisma } from "./prisma";
import { decryptToken, encryptToken } from "./crypto";

export interface ResolvedMetaAppCredentials {
  appId: string;
  appSecret: string;
  configId: string | null;
  verifyToken: string;
  source: "user" | "env";
}

export interface MaskedMetaAppConfig {
  configured: boolean;
  appId: string | null;
  configId: string | null;
  maskedSecret: string | null;
  verifyToken: string;
  source: "user" | "env" | "none";
  updatedAt: string | null;
}

interface MetaAppConfigRow {
  id: string;
  userId: string;
  appId: string;
  appSecret: string;
  configId: string | null;
  verifyToken: string;
  updatedAt: Date;
}

function defaultVerifyTokenForUser(userId: string): string {
  const key = process.env.TOKEN_ENCRYPTION_KEY || process.env.NEXTAUTH_SECRET || "neshvo-verify-seed";
  const digest = crypto.createHmac("sha256", key).update(`ig-verify:${userId}`).digest("hex");
  return `neshvo_${digest.slice(0, 24)}`;
}

function maskSecret(secret: string): string {
  const trimmed = secret.trim();
  if (trimmed.length <= 4) return "••••";
  return `••••••••${trimmed.slice(-4)}`;
}

async function findRowByUserId(userId: string): Promise<MetaAppConfigRow | null> {
  const rows = await prisma.$queryRaw<MetaAppConfigRow[]>`
    SELECT "id", "userId", "appId", "appSecret", "configId", "verifyToken", "updatedAt"
    FROM "public"."MetaAppConfig"
    WHERE "userId" = ${userId}
    LIMIT 1
  `;
  return rows[0] ?? null;
}

export async function getMetaAppConfigForUser(userId: string): Promise<ResolvedMetaAppCredentials | null> {
  const row = await findRowByUserId(userId);
  if (row) {
    try {
      const appSecret = decryptToken(row.appSecret);
      if (row.appId && appSecret) {
        return {
          appId: row.appId,
          appSecret,
          configId: row.configId || null,
          verifyToken: row.verifyToken,
          source: "user",
        };
      }
    } catch {
      // Fall through to env fallback if decryption fails
    }
  }

  const envAppId = process.env.INSTAGRAM_CLIENT_ID || process.env.INSTAGRAM_APP_ID;
  const envAppSecret = process.env.INSTAGRAM_CLIENT_SECRET || process.env.INSTAGRAM_APP_SECRET || process.env.META_APP_SECRET;
  if (envAppId && envAppSecret) {
    return {
      appId: envAppId,
      appSecret: envAppSecret,
      configId: process.env.INSTAGRAM_CONFIG_ID || null,
      verifyToken: process.env.VERIFY_TOKEN || defaultVerifyTokenForUser(userId),
      source: "env",
    };
  }

  return null;
}

export async function getMaskedMetaAppConfig(userId: string): Promise<MaskedMetaAppConfig> {
  const row = await findRowByUserId(userId);
  if (row) {
    let maskedSecret: string | null = "••••••••";
    try {
      maskedSecret = maskSecret(decryptToken(row.appSecret));
    } catch {
      maskedSecret = "••••••••";
    }
    return {
      configured: true,
      appId: row.appId,
      configId: row.configId || null,
      maskedSecret,
      verifyToken: row.verifyToken,
      source: "user",
      updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : null,
    };
  }

  const envAppId = process.env.INSTAGRAM_CLIENT_ID || process.env.INSTAGRAM_APP_ID;
  const envAppSecret = process.env.INSTAGRAM_CLIENT_SECRET || process.env.INSTAGRAM_APP_SECRET || process.env.META_APP_SECRET;
  if (envAppId && envAppSecret) {
    return {
      configured: true,
      appId: envAppId,
      configId: process.env.INSTAGRAM_CONFIG_ID || null,
      maskedSecret: maskSecret(envAppSecret),
      verifyToken: process.env.VERIFY_TOKEN || defaultVerifyTokenForUser(userId),
      source: "env",
      updatedAt: null,
    };
  }

  return {
    configured: false,
    appId: null,
    configId: null,
    maskedSecret: null,
    verifyToken: defaultVerifyTokenForUser(userId),
    source: "none",
    updatedAt: null,
  };
}

export async function upsertMetaAppConfig(
  userId: string,
  input: { appId: string; appSecret?: string; configId?: string | null }
): Promise<MaskedMetaAppConfig> {
  const cleanAppId = input.appId.trim();
  if (!/^\d{8,32}$/.test(cleanAppId)) {
    throw new Error("Instagram App ID must be an 8 to 32 digit number from Meta Developers.");
  }

  const cleanConfigId = input.configId?.trim() || null;
  if (cleanConfigId && !/^\d{8,32}$/.test(cleanConfigId)) {
    throw new Error("Unified Login Configuration ID must be an 8 to 32 digit number.");
  }

  const existing = await findRowByUserId(userId);
  const cleanSecret = input.appSecret?.trim() || "";

  let encryptedSecret: string;
  if (cleanSecret) {
    if (cleanSecret.length < 16 || cleanSecret.length > 128) {
      throw new Error("Instagram App Secret looks invalid (expected 16 to 128 characters).");
    }
    encryptedSecret = encryptToken(cleanSecret);
  } else if (existing?.appSecret) {
    encryptedSecret = existing.appSecret;
  } else {
    throw new Error("Instagram App Secret is required.");
  }

  const verifyToken = existing?.verifyToken || defaultVerifyTokenForUser(userId);
  const id = existing?.id || `meta_${crypto.randomBytes(12).toString("hex")}`;

  await prisma.$executeRaw`
    INSERT INTO "public"."MetaAppConfig" ("id", "userId", "appId", "appSecret", "configId", "verifyToken", "createdAt", "updatedAt")
    VALUES (${id}, ${userId}, ${cleanAppId}, ${encryptedSecret}, ${cleanConfigId}, ${verifyToken}, NOW(), NOW())
    ON CONFLICT ("userId")
    DO UPDATE SET
      "appId" = EXCLUDED."appId",
      "appSecret" = EXCLUDED."appSecret",
      "configId" = EXCLUDED."configId",
      "updatedAt" = NOW()
  `;

  return getMaskedMetaAppConfig(userId);
}

export async function deleteMetaAppConfig(userId: string): Promise<void> {
  await prisma.$executeRaw`
    DELETE FROM "public"."MetaAppConfig"
    WHERE "userId" = ${userId}
  `;
}

export async function rotateVerifyToken(userId: string): Promise<string> {
  const existing = await findRowByUserId(userId);
  if (!existing) {
    throw new Error("Save your App ID and App Secret first.");
  }
  const nextToken = `neshvo_${crypto.randomBytes(16).toString("hex")}`;
  await prisma.$executeRaw`
    UPDATE "public"."MetaAppConfig"
    SET "verifyToken" = ${nextToken}, "updatedAt" = NOW()
    WHERE "userId" = ${userId}
  `;
  return nextToken;
}
