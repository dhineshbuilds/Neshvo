import fs from "fs";
import path from "path";

// Load root monorepo .env so only one .env file is needed
const rootEnvPath = path.resolve(process.cwd(), "../../.env");
if (fs.existsSync(rootEnvPath)) {
  for (const line of fs.readFileSync(rootEnvPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, "");
    if (!process.env[key]) process.env[key] = val;
  }
}

/** @type {import('next').NextConfig} */
const apiUrl = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
const useExternalApiProxy =
  !process.env.VERCEL &&
  Boolean(
    process.env.API_URL ||
      process.env.NEXT_PUBLIC_API_URL ||
      process.env.NODE_ENV === "development"
  );

const nextConfig = {
  transpilePackages: ["@neshvo/api", "@neshvo/db"],
  env: {
    NEXT_PUBLIC_NEON_AUTH_URL: process.env.NEXT_PUBLIC_NEON_AUTH_URL,
    NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  async rewrites() {
    if (!useExternalApiProxy) return [];
    return [
      { source: "/api/webhooks/:path*", destination: `${apiUrl}/api/webhooks/:path*` },
      { source: "/api/webhook/:path*", destination: `${apiUrl}/api/webhook/:path*` },
      { source: "/webhooks", destination: `${apiUrl}/api/webhooks/instagram` },
      { source: "/webhook", destination: `${apiUrl}/api/webhooks/instagram` },
      { source: "/api/instagram/:path*", destination: `${apiUrl}/api/instagram/:path*` },
      { source: "/api/automations", destination: `${apiUrl}/api/automations` },
      { source: "/api/automations/:path*", destination: `${apiUrl}/api/automations/:path*` },
      { source: "/api/bio/:path*", destination: `${apiUrl}/api/bio/:path*` },
      { source: "/api/dashboard", destination: `${apiUrl}/api/dashboard` },
      { source: "/api/leads", destination: `${apiUrl}/api/leads` },
      { source: "/api/stories", destination: `${apiUrl}/api/stories` },
      { source: "/api/stories/:path*", destination: `${apiUrl}/api/stories/:path*` },
      { source: "/api/user", destination: `${apiUrl}/api/user` },
      { source: "/api/geo", destination: `${apiUrl}/api/geo` },
      { source: "/api/cron/:path*", destination: `${apiUrl}/api/cron/:path*` },
      { source: "/r/:slug", destination: `${apiUrl}/r/:slug` },
    ];
  },
};

export default nextConfig;
