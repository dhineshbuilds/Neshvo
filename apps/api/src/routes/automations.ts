import { Hono } from "hono";
import { z } from "zod";
import { getRequestUser } from "../lib/auth";
import { prisma } from "../lib/prisma";
import { normalizeAutomationKeywords } from "../lib/automation-keywords";

const createAutomationSchema = z.object({
  connectionId: z.string().min(1),
  name: z.string().optional(),
  mediaId: z.string().nullable().optional(),
  mediaThumbnail: z.string().nullable().optional(),
  mediaCaption: z.string().nullable().optional(),
  keywords: z.array(z.string()).default(["ACCESS"]).transform(normalizeAutomationKeywords),
  matchMode: z.enum(["contains", "exact", "any_comment"]).default("contains"),
  dmText: z.string().min(1, "DM text is required").max(1000, "Max 1000 characters"),
  dmVariantB: z.string().max(1000).optional().nullable(),
  captureEmail: z.boolean().default(false),
  linkUrl: z.string().url("Must be a valid URL").optional().nullable().or(z.literal("")),
  linkLabel: z.string().max(40).optional().nullable().or(z.literal("")),
  publicReply: z.string().max(300).optional().nullable().or(z.literal("")),
  listenOnStories: z.boolean().default(false),
  storyDmText: z.string().max(1000).optional().nullable().or(z.literal("")),
  replyToReelShares: z.boolean().default(false),
  reelShareDmText: z.string().max(1000).optional().nullable().or(z.literal("")),
  isActive: z.boolean().default(true),
});

const updateAutomationSchema = z.object({
  name: z.string().optional(),
  mediaId: z.string().nullable().optional(),
  mediaThumbnail: z.string().nullable().optional(),
  mediaCaption: z.string().nullable().optional(),
  keywords: z.array(z.string()).transform(normalizeAutomationKeywords).optional(),
  matchMode: z.enum(["contains", "exact", "any_comment"]).optional(),
  dmText: z.string().min(1).max(1000).optional(),
  dmVariantB: z.string().max(1000).optional().nullable(),
  captureEmail: z.boolean().optional(),
  linkUrl: z.string().url().optional().nullable().or(z.literal("")),
  linkLabel: z.string().max(40).optional().nullable(),
  publicReply: z.string().max(300).optional().nullable(),
  listenOnStories: z.boolean().optional(),
  storyDmText: z.string().max(1000).optional().nullable(),
  replyToReelShares: z.boolean().optional(),
  reelShareDmText: z.string().max(1000).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const automationsRouter = new Hono();

automationsRouter.get("/", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const connections = await prisma.instagramConnection.findMany({
    where: { userId: userSession.id },
    select: { id: true },
  });

  const automations = await prisma.automation.findMany({
    where: { connectionId: { in: connections.map((conn) => conn.id) } },
    include: { _count: { select: { events: true } } },
    orderBy: { createdAt: "desc" },
  });

  return c.json({ automations });
});

automationsRouter.post("/", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const body = (await c.req.json()) as unknown;
  const parseResult = createAutomationSchema.safeParse(body);
  if (!parseResult.success) {
    return c.json({ error: "Validation failed", details: parseResult.error.format() }, 400);
  }

  const data = parseResult.data;
  const connection = await prisma.instagramConnection.findFirst({
    where: { id: data.connectionId, userId: userSession.id },
  });
  if (!connection) {
    return c.json({ error: "Forbidden: connection does not belong to user" }, 403);
  }

  const automation = await prisma.automation.create({
    data: {
      connectionId: data.connectionId,
      name: data.name || "Automation",
      mediaId: data.mediaId || null,
      mediaThumbnail: data.mediaThumbnail || null,
      mediaCaption: data.mediaCaption || null,
      keywords: data.keywords,
      matchMode: data.matchMode,
      dmText: data.dmText,
      dmVariantB: data.dmVariantB || null,
      captureEmail: data.captureEmail,
      linkUrl: data.linkUrl || null,
      linkLabel: data.linkLabel || null,
      publicReply: data.publicReply || null,
      listenOnStories: data.listenOnStories,
      storyDmText: data.storyDmText || null,
      replyToReelShares: data.replyToReelShares,
      reelShareDmText: data.reelShareDmText || null,
      isActive: data.isActive,
    },
  });

  return c.json({ automation }, 201);
});

automationsRouter.get("/:id", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const id = c.req.param("id");
  if (id === "new") return c.json({ automation: null });

  const automation = await prisma.automation.findUnique({
    where: { id },
    include: { connection: true, _count: { select: { events: true } } },
  });

  if (!automation || automation.connection.userId !== userSession.id) {
    return c.json({ error: "Not found" }, 404);
  }

  return c.json({ automation });
});

automationsRouter.patch("/:id", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const id = c.req.param("id");
  const automation = await prisma.automation.findUnique({
    where: { id },
    include: { connection: true },
  });

  if (!automation || automation.connection.userId !== userSession.id) {
    return c.json({ error: "Automation not found" }, 404);
  }

  const body = (await c.req.json()) as unknown;
  const parseResult = updateAutomationSchema.safeParse(body);
  if (!parseResult.success) {
    return c.json({ error: "Validation failed", details: parseResult.error.format() }, 400);
  }

  const updated = await prisma.automation.update({
    where: { id },
    data: parseResult.data,
  });

  return c.json({ automation: updated });
});

automationsRouter.delete("/:id", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const id = c.req.param("id");
  const automation = await prisma.automation.findUnique({
    where: { id },
    include: { connection: true },
  });

  if (!automation || automation.connection.userId !== userSession.id) {
    return c.json({ error: "Automation not found" }, 404);
  }

  await prisma.automation.delete({ where: { id } });
  return c.json({ success: true });
});
