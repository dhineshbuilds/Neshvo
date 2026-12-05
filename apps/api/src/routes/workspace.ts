import crypto from "crypto";
import { Hono } from "hono";
import { getRequestUser } from "../lib/auth";
import { prisma } from "../lib/prisma";
import { sendPrivateReply, refreshExpiringTokens } from "../lib/instagram";

export const workspaceRouter = new Hono();

workspaceRouter.get("/dashboard", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  const connections = await prisma.instagramConnection.findMany({
    where: { userId: userSession.id },
    select: { id: true, username: true, avatar: true, status: true, tokenExpiresAt: true },
  });
  const connectionIds = connections.map((conn) => conn.id);

  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const hourlyReplyLimit = Math.max(1, Number(process.env.HOURLY_REPLY_LIMIT) || 60);
  const activeConnectionId = connections[0]?.id;

  const [
    totalComments,
    totalMatched,
    totalSent,
    totalFailed,
    leadsToday,
    totalClicks,
    avgSpeedResult,
    repliesLastHour,
  ] = await Promise.all([
    prisma.event.count({ where: { connectionId: { in: connectionIds } } }),
    prisma.event.count({ where: { connectionId: { in: connectionIds }, matchStatus: "matched" } }),
    prisma.event.count({ where: { connectionId: { in: connectionIds }, status: "sent" } }),
    prisma.event.count({ where: { connectionId: { in: connectionIds }, status: "failed" } }),
    prisma.event.count({
      where: { connectionId: { in: connectionIds }, status: "sent", createdAt: { gte: startOfToday } },
    }),
    prisma.event.aggregate({ where: { connectionId: { in: connectionIds } }, _sum: { linkClicks: true } }),
    prisma.event.aggregate({
      where: { connectionId: { in: connectionIds }, status: "sent", responseTimeMs: { not: null } },
      _avg: { responseTimeMs: true },
    }),
    activeConnectionId
      ? prisma.event.count({
          where: { connectionId: activeConnectionId, status: "sent", createdAt: { gte: oneHourAgo } },
        })
      : Promise.resolve(0),
  ]);

  const linkClicks = totalClicks._sum.linkClicks || 0;
  const avgResponseTimeMs = Math.round(avgSpeedResult._avg.responseTimeMs || 1850);
  const deliveryRate = totalMatched > 0 ? Math.round((totalSent / totalMatched) * 100) : 100;
  const clickRate = totalSent > 0 ? Math.round((linkClicks / totalSent) * 100) : 0;
  const hourlyPercent = Math.min(100, Math.round((repliesLastHour / hourlyReplyLimit) * 100));

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
  sevenDaysAgo.setHours(0, 0, 0, 0);

  const recentEvents = await prisma.event.findMany({
    where: { connectionId: { in: connectionIds }, createdAt: { gte: sevenDaysAgo } },
    select: { createdAt: true, status: true, linkClicks: true },
  });

  const daysMap: Record<
    string,
    { date: string; comments: number; sent: number; clicks: number; failed: number }
  > = {};

  for (let i = 0; i < 7; i++) {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const label = d.toLocaleDateString("en-US", { weekday: "short" });
    const key = d.toISOString().split("T")[0];
    daysMap[key] = { date: label, comments: 0, sent: 0, clicks: 0, failed: 0 };
  }

  for (const ev of recentEvents) {
    const key = ev.createdAt.toISOString().split("T")[0];
    if (daysMap[key]) {
      daysMap[key].comments += 1;
      if (ev.status === "sent") daysMap[key].sent += 1;
      if (ev.status === "failed") daysMap[key].failed += 1;
      daysMap[key].clicks += ev.linkClicks || 0;
    }
  }

  const activity = await prisma.event.findMany({
    where: { connectionId: { in: connectionIds } },
    include: {
      automation: {
        select: {
          id: true,
          name: true,
          keywords: true,
          mediaId: true,
          mediaThumbnail: true,
          mediaCaption: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  return c.json({
    metrics: {
      totalComments,
      totalMatched,
      totalSent,
      totalFailed,
      leadsToday,
      linkClicks,
      deliveryRate,
      clickRate,
      avgResponseTimeMs,
    },
    hourlyUsage: {
      used: repliesLastHour,
      limit: hourlyReplyLimit,
      remaining: Math.max(0, hourlyReplyLimit - repliesLastHour),
      percent: hourlyPercent,
    },
    chartData: Object.values(daysMap),
    activity,
    connections,
  });
});

workspaceRouter.get("/leads", async (c) => {
  try {
    const userSession = await getRequestUser(c);
    if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

    const connections = await prisma.instagramConnection.findMany({
      where: { userId: userSession.id },
      select: { id: true },
    });
    const connectionIds = connections.map((conn) => conn.id);

    const [events, totalLeads] = await Promise.all([
      prisma.event.findMany({
        where: { connectionId: { in: connectionIds }, capturedEmail: { not: null } },
        orderBy: { createdAt: "desc" },
        take: 100,
        select: {
          id: true,
          commenterUsername: true,
          capturedEmail: true,
          createdAt: true,
          automation: { select: { id: true, name: true } },
        },
      }),
      prisma.event.count({
        where: { connectionId: { in: connectionIds }, capturedEmail: { not: null } },
      }),
    ]);

    return c.json({
      total: totalLeads,
      leads: events.map((ev) => ({
        id: ev.id,
        email: ev.capturedEmail,
        username: ev.commenterUsername,
        source: ev.automation?.name || "Direct Message / Lead Magnet",
        capturedAt: ev.createdAt,
      })),
    });
  } catch (error) {
    console.error("[Leads API Error]:", error);
    return c.json({ error: "Failed to load leads" }, 500);
  }
});

workspaceRouter.get("/stories", async (c) => {
  try {
    const userSession = await getRequestUser(c);
    if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

    const connections = await prisma.instagramConnection.findMany({
      where: { userId: userSession.id },
      select: { id: true },
    });
    const connectionIds = connections.map((conn) => conn.id);

    const [storyAutomations, storyEvents] = await Promise.all([
      prisma.automation.findMany({
        where: { connectionId: { in: connectionIds }, listenOnStories: true },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.event.findMany({
        where: {
          connectionId: { in: connectionIds },
          OR: [
            { commentText: { contains: "Story" } },
            { commentText: { contains: "Tagged you" } },
            { matchedKeyword: "story" },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: {
          id: true,
          commenterUsername: true,
          commentText: true,
          status: true,
          createdAt: true,
          automationId: true,
        },
      }),
    ]);

    const totalSent = storyEvents.filter((e) => e.status === "sent").length;

    return c.json({
      automations: storyAutomations.map((a) => {
        const eventsForThis = storyEvents.filter((e) => e.automationId === a.id);
        return {
          id: a.id,
          name: a.name,
          mediaId: a.mediaId,
          mediaThumbnail: a.mediaThumbnail,
          mediaCaption: a.mediaCaption,
          storyDmText: a.storyDmText || a.dmText,
          linkUrl: a.linkUrl,
          linkLabel: a.linkLabel,
          isActive: a.isActive,
          createdAt: a.createdAt,
          dmsSentCount: eventsForThis.filter((e) => e.status === "sent").length,
          recentEvents: eventsForThis.slice(0, 5),
        };
      }),
      stats: {
        totalRules: storyAutomations.length,
        activeRules: storyAutomations.filter((a) => a.isActive).length,
        totalDmsSent: totalSent,
      },
      recentTriggers: storyEvents,
    });
  } catch (error) {
    console.error("[Story API Error]:", error);
    return c.json({ error: "Failed to load stories data" }, 500);
  }
});

workspaceRouter.get("/stories/status", async (c) => {
  try {
    const userSession = await getRequestUser(c);
    if (!userSession?.id) return c.json({ hasStoryActive: false });

    const connections = await prisma.instagramConnection.findMany({
      where: { userId: userSession.id },
      select: { id: true },
    });

    const storyAutomation = await prisma.automation.findFirst({
      where: {
        connectionId: { in: connections.map((conn) => conn.id) },
        listenOnStories: true,
        isActive: true,
      },
    });

    return c.json({
      hasStoryActive: Boolean(storyAutomation),
      automationId: storyAutomation?.id || null,
      storyDmText: storyAutomation?.storyDmText || null,
    });
  } catch {
    return c.json({ hasStoryActive: false });
  }
});

workspaceRouter.get("/user", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ user: null });

  const user = await prisma.user.findUnique({
    where: { id: userSession.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      createdAt: true,
      connections: {
        select: {
          id: true,
          igUserId: true,
          username: true,
          avatar: true,
          status: true,
          tokenExpiresAt: true,
          createdAt: true,
        },
      },
    },
  });

  return c.json({ user: user || null });
});

workspaceRouter.delete("/user", async (c) => {
  const userSession = await getRequestUser(c);
  if (!userSession?.id) return c.json({ error: "Unauthorized" }, 401);

  try {
    await prisma.user.delete({ where: { id: userSession.id } });
    return c.json({ success: true });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to delete account";
    return c.json({ error: message }, 500);
  }
});

workspaceRouter.get("/geo", (c) => {
  const country =
    c.req.header("x-vercel-ip-country") ||
    c.req.header("cf-ipcountry") ||
    c.req.header("x-country-code") ||
    c.req.header("cloudfront-viewer-country") ||
    c.req.header("x-appengine-country") ||
    "";

  const isIndia = country.toUpperCase() === "IN";
  return c.json({
    country: country.toUpperCase(),
    isIndia,
    currency: isIndia ? "INR" : "USD",
  });
});

workspaceRouter.get("/cron/retry", async (c) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) return c.json({ error: "Cron secret is not configured" }, 503);

  const header = c.req.header("authorization");
  const expected = `Bearer ${secret}`;
  if (
    !header ||
    header.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(header), Buffer.from(expected))
  ) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const tokenRefreshResult = await refreshExpiringTokens();

  const failedEvents = await prisma.event.findMany({
    where: {
      status: "failed",
      retryCount: { lt: 3 },
      automation: { isActive: true },
      NOT: [
        { error: { contains: "invalid token", mode: "insensitive" } },
        { error: { contains: "too old", mode: "insensitive" } },
        { error: { contains: "personal account", mode: "insensitive" } },
      ],
    },
    include: { automation: { include: { connection: true } } },
    take: 20,
  });

  let retriedSuccess = 0;
  let retriedFail = 0;

  for (const ev of failedEvents) {
    if (!ev.automation || !ev.automation.connection) continue;
    try {
      const { messageId } = await sendPrivateReply({
        connectionId: ev.automation.connection.id,
        commentId: ev.commentId,
        text: ev.automation.dmText,
        linkUrl: ev.automation.linkUrl,
        linkLabel: ev.automation.linkLabel,
      });

      await prisma.event.update({
        where: { id: ev.id },
        data: { status: "sent", apiResponseId: messageId, error: null },
      });
      retriedSuccess++;
    } catch (err: unknown) {
      await prisma.event.update({
        where: { id: ev.id },
        data: {
          retryCount: { increment: 1 },
          error: err instanceof Error ? err.message : "Retry failed",
        },
      });
      retriedFail++;
    }
  }

  return c.json({
    success: true,
    tokenRefresh: tokenRefreshResult,
    retriedSuccess,
    retriedFail,
  });
});
