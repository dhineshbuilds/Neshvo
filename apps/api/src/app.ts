import { Hono } from "hono";
import { cors } from "hono/cors";
import { prisma } from "./lib/prisma";
import { webhooksRouter } from "./routes/webhooks";
import { instagramRouter } from "./routes/instagram";
import { automationsRouter } from "./routes/automations";
import { workspaceRouter } from "./routes/workspace";
import { bioRouter } from "./routes/bio";

export const app = new Hono();

const frontendOrigin = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

app.use(
  "/api/*",
  cors({
    origin: frontendOrigin,
    credentials: true,
    allowMethods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowHeaders: ["Content-Type", "Authorization"],
  })
);

// Health Check
app.get("/health", (c) => {
  return c.json({ status: "ok", service: "neshvo-api", timestamp: new Date().toISOString() });
});

// Click Tracking Redirect
app.get("/r/:slug", async (c) => {
  const slug = c.req.param("slug");
  const fallbackUrl = frontendOrigin;
  if (!slug) return c.redirect(fallbackUrl, 302);

  const event = await prisma.event.findUnique({
    where: { trackingSlug: slug },
    include: { automation: true },
  });

  if (!event || !event.automation?.linkUrl) {
    return c.redirect(fallbackUrl, 302);
  }

  const userAgent = c.req.header("user-agent") || "";
  const deviceType = /iPhone|iPad|iPod|Android|Mobile/i.test(userAgent) ? "mobile" : "desktop";

  const updatePromise = prisma.event
    .update({
      where: { id: event.id },
      data: {
        linkClicks: { increment: 1 },
        firstClickedAt: event.firstClickedAt || new Date(),
        deviceType,
      },
    })
    .catch((err) => {
      console.error("[Click Tracker] Error recording click:", err);
    });

  if (process.env.VERCEL) {
    await updatePromise;
  }

  return c.redirect(event.automation.linkUrl, 302);
});

// API Routers
app.route("/api/webhooks", webhooksRouter);
app.route("/api/webhook", webhooksRouter);
app.route("/api/instagram", instagramRouter);
app.route("/api/automations", automationsRouter);
app.route("/api/bio", bioRouter);
app.route("/api", workspaceRouter);

export default app;
