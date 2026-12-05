import crypto from "crypto";
import { Hono } from "hono";
import { getRequestUser } from "../lib/auth";
import { prisma } from "../lib/prisma";

export const bioRouter = new Hono();

const RESERVED_USERNAMES = new Set([
  "login",
  "signup",
  "forgot-password",
  "reset-password",
  "dashboard",
  "analytics",
  "instagram",
  "leads",
  "stories",
  "account",
  "pages",
  "features",
  "pricing",
  "privacy",
  "terms",
  "cookies",
  "report",
  "explore",
  "how-it-works",
  "how-to-connect",
  "api",
  "r",
  "admin",
  "webhooks",
  "webhook",
  "health",
  "setup",
]);

const VALID_THEMES = new Set(["ice-blue", "midnight", "minimal", "custom"]);
const VALID_BLOCK_TYPES = new Set([
  "link",
  "whatsapp",
  "lead_form",
  "intent_funnel",
  "service",
  "upi",
  "heading",
]);

interface BioProfileRow {
  id: string;
  userId: string;
  username: string;
  displayName: string;
  headline: string | null;
  bio: string | null;
  avatarUrl: string | null;
  theme: string;
  bgColor: string | null;
  cardColor: string | null;
  accentColor: string | null;
  textColor: string | null;
  whatsappNumber: string | null;
  upiId: string | null;
  isPublished: boolean;
  views: number;
  createdAt: Date;
  updatedAt: Date;
}

interface BioBlockRow {
  id: string;
  profileId: string;
  type: string;
  title: string;
  subtitle: string | null;
  url: string | null;
  intentTag: string | null;
  sortOrder: number;
  isActive: boolean;
  clicks: number;
}

interface BioEnquiryRow {
  id: string;
  profileId: string;
  name: string;
  contact: string;
  intent: string | null;
  budget: string | null;
  message: string | null;
  source: string;
  createdAt: Date;
}

const enquiryHits = new Map<string, number[]>();

function isEnquiryRateLimited(ip: string): boolean {
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 8;
  const recent = (enquiryHits.get(ip) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxRequests) {
    enquiryHits.set(ip, recent);
    return true;
  }
  recent.push(now);
  enquiryHits.set(ip, recent);
  return false;
}

function sanitizeSafeUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^(https?:\/\/|mailto:|tel:)/i.test(trimmed)) {
    return trimmed.slice(0, 500);
  }
  if (/^[a-z0-9.-]+\.[a-z]{2,}/i.test(trimmed)) {
    return `https://${trimmed}`.slice(0, 500);
  }
  return null;
}

function sanitizeAvatarUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return trimmed.length <= 250_000 ? trimmed : null;
  }
  return sanitizeSafeUrl(trimmed);
}

function sanitizeHexColor(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const withHash = trimmed.startsWith("#") ? trimmed : `#${trimmed}`;
  if (/^#[0-9a-fA-F]{6}$/.test(withHash)) {
    return withHash.toUpperCase();
  }
  if (/^#[0-9a-fA-F]{3}$/.test(withHash)) {
    const [, r, g, b] = withHash;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return null;
}

function normalizePhoneDigits(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const digits = raw.replace(/\D/g, "").slice(0, 15);
  return digits.length >= 8 ? digits : null;
}

function validateUsername(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const normalized = raw.trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9_-]{2,29}$/.test(normalized)) return null;
  if (RESERVED_USERNAMES.has(normalized)) return null;
  return normalized;
}

async function getProfileByUserId(userId: string): Promise<BioProfileRow | null> {
  const rows = await prisma.$queryRaw<BioProfileRow[]>`
    SELECT * FROM "public"."BioProfile" WHERE "userId" = ${userId} LIMIT 1
  `;
  return rows[0] ?? null;
}

async function getProfileByUsername(username: string): Promise<BioProfileRow | null> {
  const rows = await prisma.$queryRaw<BioProfileRow[]>`
    SELECT * FROM "public"."BioProfile" WHERE "username" = ${username} LIMIT 1
  `;
  return rows[0] ?? null;
}

async function getBlocksForProfile(profileId: string, onlyActive = false): Promise<BioBlockRow[]> {
  if (onlyActive) {
    return prisma.$queryRaw<BioBlockRow[]>`
      SELECT "id", "profileId", "type", "title", "subtitle", "url", "intentTag", "sortOrder", "isActive", "clicks"
      FROM "public"."BioBlock"
      WHERE "profileId" = ${profileId} AND "isActive" = true
      ORDER BY "sortOrder" ASC, "createdAt" ASC
    `;
  }
  return prisma.$queryRaw<BioBlockRow[]>`
    SELECT "id", "profileId", "type", "title", "subtitle", "url", "intentTag", "sortOrder", "isActive", "clicks"
    FROM "public"."BioBlock"
    WHERE "profileId" = ${profileId}
    ORDER BY "sortOrder" ASC, "createdAt" ASC
  `;
}

// Authenticated: Get creator's bio profile, blocks, and recent enquiries
bioRouter.get("/me", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const profile = await getProfileByUserId(userSession.id);
  if (!profile) {
    return c.json({ profile: null, blocks: [], enquiries: [] });
  }

  const [blocks, enquiries] = await Promise.all([
    getBlocksForProfile(profile.id, false),
    prisma.$queryRaw<BioEnquiryRow[]>`
      SELECT * FROM "public"."BioEnquiry"
      WHERE "profileId" = ${profile.id}
      ORDER BY "createdAt" DESC
      LIMIT 50
    `,
  ]);

  return c.json({ profile, blocks, enquiries });
});

// Authenticated: Create or update creator's bio profile
bioRouter.put("/profile", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  try {
    const body = (await c.req.json()) as Record<string, unknown>;
    const username = validateUsername(body.username);
    if (!username) {
      return c.json(
        {
          error:
            "Username must be 3–30 lowercase letters, numbers, hyphens, or underscores (and not a reserved route).",
        },
        400
      );
    }

    const displayName = typeof body.displayName === "string" ? body.displayName.trim().slice(0, 80) : "";
    if (!displayName) {
      return c.json({ error: "Display name is required." }, 400);
    }

    const existingOwn = await getProfileByUserId(userSession.id);
    const existingByUsername = await getProfileByUsername(username);
    if (existingByUsername && existingByUsername.userId !== userSession.id) {
      return c.json({ error: "That username is already taken. Try another one." }, 409);
    }

    const headline = typeof body.headline === "string" ? body.headline.trim().slice(0, 120) || null : null;
    const bio = typeof body.bio === "string" ? body.bio.trim().slice(0, 500) || null : null;
    const avatarUrl = sanitizeAvatarUrl(body.avatarUrl);
    const theme = typeof body.theme === "string" && VALID_THEMES.has(body.theme) ? body.theme : "ice-blue";
    const bgColor = sanitizeHexColor(body.bgColor);
    const cardColor = sanitizeHexColor(body.cardColor);
    const accentColor = sanitizeHexColor(body.accentColor);
    const textColor = sanitizeHexColor(body.textColor);
    const whatsappNumber = normalizePhoneDigits(body.whatsappNumber);
    const upiId = typeof body.upiId === "string" ? body.upiId.trim().slice(0, 80) || null : null;
    const isPublished = typeof body.isPublished === "boolean" ? body.isPublished : true;

    const id = existingOwn?.id || `bio_${crypto.randomBytes(10).toString("hex")}`;

    await prisma.$executeRaw`
      INSERT INTO "public"."BioProfile"
        ("id", "userId", "username", "displayName", "headline", "bio", "avatarUrl", "theme", "bgColor", "cardColor", "accentColor", "textColor", "whatsappNumber", "upiId", "isPublished", "views", "createdAt", "updatedAt")
      VALUES
        (${id}, ${userSession.id}, ${username}, ${displayName}, ${headline}, ${bio}, ${avatarUrl}, ${theme}, ${bgColor}, ${cardColor}, ${accentColor}, ${textColor}, ${whatsappNumber}, ${upiId}, ${isPublished}, 0, NOW(), NOW())
      ON CONFLICT ("userId")
      DO UPDATE SET
        "username" = EXCLUDED."username",
        "displayName" = EXCLUDED."displayName",
        "headline" = EXCLUDED."headline",
        "bio" = EXCLUDED."bio",
        "avatarUrl" = EXCLUDED."avatarUrl",
        "theme" = EXCLUDED."theme",
        "bgColor" = EXCLUDED."bgColor",
        "cardColor" = EXCLUDED."cardColor",
        "accentColor" = EXCLUDED."accentColor",
        "textColor" = EXCLUDED."textColor",
        "whatsappNumber" = EXCLUDED."whatsappNumber",
        "upiId" = EXCLUDED."upiId",
        "isPublished" = EXCLUDED."isPublished",
        "updatedAt" = NOW()
    `;

    const updated = await getProfileByUserId(userSession.id);
    return c.json({ profile: updated });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to save bio profile";
    return c.json({ error: message }, 500);
  }
});

// Authenticated: Add a block to creator's bio profile
bioRouter.post("/blocks", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const profile = await getProfileByUserId(userSession.id);
  if (!profile) {
    return c.json({ error: "Save your profile username first." }, 400);
  }

  try {
    const body = (await c.req.json()) as Record<string, unknown>;
    const type = typeof body.type === "string" && VALID_BLOCK_TYPES.has(body.type) ? body.type : "link";
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 100) : "";
    if (!title) return c.json({ error: "Block title is required." }, 400);

    const subtitle = typeof body.subtitle === "string" ? body.subtitle.trim().slice(0, 160) || null : null;
    const url = type === "link" || type === "service" ? sanitizeSafeUrl(body.url) : null;
    if (type === "link" && !url) {
      return c.json({ error: "Enter a valid http:// or https:// URL for this link." }, 400);
    }

    const intentTag = typeof body.intentTag === "string" ? body.intentTag.trim().slice(0, 40) || null : null;

    const maxRows = await prisma.$queryRaw<Array<{ maxOrder: number | null }>>`
      SELECT MAX("sortOrder")::int AS "maxOrder" FROM "public"."BioBlock" WHERE "profileId" = ${profile.id}
    `;
    const nextOrder = (maxRows[0]?.maxOrder ?? -1) + 1;
    const id = `blk_${crypto.randomBytes(10).toString("hex")}`;

    await prisma.$executeRaw`
      INSERT INTO "public"."BioBlock"
        ("id", "profileId", "type", "title", "subtitle", "url", "intentTag", "sortOrder", "isActive", "clicks", "createdAt", "updatedAt")
      VALUES
        (${id}, ${profile.id}, ${type}, ${title}, ${subtitle}, ${url}, ${intentTag}, ${nextOrder}, true, 0, NOW(), NOW())
    `;

    const blocks = await getBlocksForProfile(profile.id, false);
    return c.json({ blocks }, 201);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to add block";
    return c.json({ error: message }, 500);
  }
});

// Authenticated: Update or toggle or reorder a block
bioRouter.patch("/blocks/:id", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const profile = await getProfileByUserId(userSession.id);
  if (!profile) return c.json({ error: "Profile not found" }, 404);

  const blockId = c.req.param("id");
  const blocks = await getBlocksForProfile(profile.id, false);
  const index = blocks.findIndex((b) => b.id === blockId);
  if (index === -1) return c.json({ error: "Block not found" }, 404);

  const body = (await c.req.json()) as Record<string, unknown>;
  const current = blocks[index];

  if (body.direction === "up" && index > 0) {
    const prev = blocks[index - 1];
    await prisma.$executeRaw`UPDATE "public"."BioBlock" SET "sortOrder" = ${prev.sortOrder}, "updatedAt" = NOW() WHERE "id" = ${current.id}`;
    await prisma.$executeRaw`UPDATE "public"."BioBlock" SET "sortOrder" = ${current.sortOrder}, "updatedAt" = NOW() WHERE "id" = ${prev.id}`;
  } else if (body.direction === "down" && index < blocks.length - 1) {
    const next = blocks[index + 1];
    await prisma.$executeRaw`UPDATE "public"."BioBlock" SET "sortOrder" = ${next.sortOrder}, "updatedAt" = NOW() WHERE "id" = ${current.id}`;
    await prisma.$executeRaw`UPDATE "public"."BioBlock" SET "sortOrder" = ${current.sortOrder}, "updatedAt" = NOW() WHERE "id" = ${next.id}`;
  } else {
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 100) || current.title : current.title;
    const subtitle =
      body.subtitle === null
        ? null
        : typeof body.subtitle === "string"
        ? body.subtitle.trim().slice(0, 160) || null
        : current.subtitle;
    const url =
      body.url === undefined
        ? current.url
        : current.type === "link" || current.type === "service"
        ? sanitizeSafeUrl(body.url)
        : current.url;
    const isActive = typeof body.isActive === "boolean" ? body.isActive : current.isActive;

    await prisma.$executeRaw`
      UPDATE "public"."BioBlock"
      SET "title" = ${title}, "subtitle" = ${subtitle}, "url" = ${url}, "isActive" = ${isActive}, "updatedAt" = NOW()
      WHERE "id" = ${current.id} AND "profileId" = ${profile.id}
    `;
  }

  const updatedBlocks = await getBlocksForProfile(profile.id, false);
  return c.json({ blocks: updatedBlocks });
});

// Authenticated: Delete a block
bioRouter.delete("/blocks/:id", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const profile = await getProfileByUserId(userSession.id);
  if (!profile) return c.json({ error: "Profile not found" }, 404);

  const blockId = c.req.param("id");
  await prisma.$executeRaw`
    DELETE FROM "public"."BioBlock" WHERE "id" = ${blockId} AND "profileId" = ${profile.id}
  `;

  const updatedBlocks = await getBlocksForProfile(profile.id, false);
  return c.json({ blocks: updatedBlocks });
});

// Public: Fetch published bio profile & active blocks (increments view counter)
bioRouter.get("/public/:username", async (c) => {
  const username = validateUsername(c.req.param("username"));
  if (!username) return c.json({ error: "Profile not found" }, 404);

  const profile = await getProfileByUsername(username);
  if (!profile || !profile.isPublished) {
    return c.json({ error: "Profile not found" }, 404);
  }

  const viewPromise = prisma.$executeRaw`
    UPDATE "public"."BioProfile" SET "views" = "views" + 1 WHERE "id" = ${profile.id}
  `.catch(() => {});

  if (process.env.VERCEL) {
    await viewPromise;
  }

  const blocks = await getBlocksForProfile(profile.id, true);

  return c.json({
    profile: {
      username: profile.username,
      displayName: profile.displayName,
      headline: profile.headline,
      bio: profile.bio,
      avatarUrl: profile.avatarUrl,
      theme: profile.theme,
      whatsappNumber: profile.whatsappNumber,
      upiId: profile.upiId,
    },
    blocks,
  });
});

// Public: Track click on a bio block
bioRouter.post("/public/:username/click/:blockId", async (c) => {
  const username = validateUsername(c.req.param("username"));
  const blockId = c.req.param("blockId");
  if (!username || !blockId) return c.json({ error: "Not found" }, 404);

  const profile = await getProfileByUsername(username);
  if (!profile || !profile.isPublished) return c.json({ error: "Not found" }, 404);

  await prisma.$executeRaw`
    UPDATE "public"."BioBlock"
    SET "clicks" = "clicks" + 1
    WHERE "id" = ${blockId} AND "profileId" = ${profile.id} AND "isActive" = true
  `;

  return c.json({ ok: true });
});

// Public: Submit Smart Conversion Funnel or Lead Form enquiry
bioRouter.post("/public/:username/enquiry", async (c) => {
  const ip =
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ||
    c.req.header("x-real-ip") ||
    "unknown";
  if (isEnquiryRateLimited(ip)) {
    return c.json({ error: "Too many enquiries sent. Please wait a minute and try again." }, 429);
  }

  const username = validateUsername(c.req.param("username"));
  if (!username) return c.json({ error: "Profile not found" }, 404);

  const profile = await getProfileByUsername(username);
  if (!profile || !profile.isPublished) return c.json({ error: "Profile not found" }, 404);

  try {
    const body = (await c.req.json()) as Record<string, unknown>;
    const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
    const contact = typeof body.contact === "string" ? body.contact.trim().slice(0, 120) : "";
    const intent = typeof body.intent === "string" ? body.intent.trim().slice(0, 80) || null : null;
    const budget = typeof body.budget === "string" ? body.budget.trim().slice(0, 60) || null : null;
    const message = typeof body.message === "string" ? body.message.trim().slice(0, 600) || null : null;
    const source = body.source === "smart_funnel" ? "smart_funnel" : "bio_form";

    if (!name || !contact) {
      return c.json({ error: "Please enter your name and email or WhatsApp number." }, 400);
    }

    const id = `enq_${crypto.randomBytes(10).toString("hex")}`;
    await prisma.$executeRaw`
      INSERT INTO "public"."BioEnquiry"
        ("id", "profileId", "name", "contact", "intent", "budget", "message", "source", "createdAt")
      VALUES
        (${id}, ${profile.id}, ${name}, ${contact}, ${intent}, ${budget}, ${message}, ${source}, NOW())
    `;

    let whatsappUrl: string | null = null;
    if (profile.whatsappNumber) {
      const parts = [
        `Hi ${profile.displayName}, I'm ${name}.`,
        intent ? `Looking for: ${intent}` : null,
        budget ? `Budget: ${budget}` : null,
        message ? `Details: ${message}` : null,
      ].filter(Boolean);
      whatsappUrl = `https://wa.me/${profile.whatsappNumber}?text=${encodeURIComponent(parts.join("\n"))}`;
    }

    return c.json({ success: true, whatsappUrl }, 201);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to submit enquiry";
    return c.json({ error: message }, 500);
  }
});
